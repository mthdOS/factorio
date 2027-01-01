import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { ThreadId } from "@t3tools/contracts/base-schemas";
import type { OrchestrationV2ThreadProjection } from "@t3tools/contracts/orchestration/v2";
import { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/provider/instance";
import * as IdAllocator from "@t3tools/provider-core/server/id-allocator";
import type * as ProviderAdapter from "@t3tools/provider-core/server/provider/adapter";
import * as TextGenerationOperations from "@t3tools/provider-core/server/text-generation/operations";
import * as SecretResolver from "@t3tools/secret-provider-core/server/secret-resolver";
import * as TestSourceControlHost from "@t3tools/source-control-testing/test-source/control-host";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as SqlClient from "effect/sql/SqlClient";
import * as SqlitePersistence from "../../src/persistence/sqlite.ts";

import * as ServerSecretStore from "../../src/auth/secret-store.ts";
import * as CheckpointStore from "../../src/checkpointing/checkpoint/store.ts";
import * as ServerConfig from "../../src/config.ts";
import * as GitWorkflow from "../../src/git/workflow-service.ts";
import { CodexProviderCapabilities } from "../../src/orchestration-v2/adapters/codex/support.ts";
import * as CommandReceiptStore from "../../src/orchestration-v2/command/receipt-store.ts";
import * as EffectOutbox from "../../src/orchestration-v2/effect/outbox.ts";
import * as EventSink from "../../src/orchestration-v2/event/sink.ts";
import * as EventStore from "../../src/orchestration-v2/event/store.ts";
import * as LegacyV1ThreadImporter from "../../src/orchestration-v2/legacy/v1/thread-importer.ts";
import * as ProjectionStore from "../../src/orchestration-v2/projection/store.ts";
import * as ProjectStore from "../../src/orchestration-v2/project/store.ts";
import * as ProviderAdapterRegistry from "../../src/orchestration-v2/provider/adapter-registry.ts";
import * as ThreadLaunchService from "../../src/orchestration-v2/thread/launch-service.ts";
import * as ThreadManagementService from "../../src/orchestration-v2/thread/management-service.ts";
import * as ThreadViewers from "../../src/orchestration-v2/thread/viewers.ts";
import * as TurnItemPositionStore from "../../src/orchestration-v2/turn/item/position-store.ts";
import * as ManagedPolicy from "../../src/policy/managed/policy.ts";
import * as ProcessRunner from "../../src/process-runner.ts";
import * as ManagedProjectFolders from "../../src/project/managed/project-folders.ts";
import * as ProjectCloneTracker from "../../src/project/clone-tracker.ts";
import * as ProjectEnrichmentService from "../../src/project/enrichment-service.ts";
import * as ProjectFaviconResolver from "../../src/project/favicon-resolver.ts";
import * as ProjectService from "../../src/project/service.ts";
import * as ProjectSetupScriptRunner from "../../src/project/setup/script-runner.ts";
import * as RepositoryIdentityResolver from "../../src/project/repository/identity-resolver.ts";
import * as T3ProjectFileLoader from "../../src/project/t3-project/file-loader.ts";
import * as WorktreeSetupTracker from "../../src/project/worktree/setup-tracker.ts";
import * as ProviderRegistry from "../../src/provider/registry.ts";
import * as ScheduledTaskService from "../../src/scheduled-tasks/service.ts";
import * as Scheduler from "../../src/scheduling/scheduler.ts";
import * as SecretRequests from "../../src/secrets/requests.ts";
import * as ServerSettings from "../../src/settings/index.ts";
import * as SourceControlProviderRegistry from "../../src/source-control/provider-registry.ts";
import * as SourceControlRepositoryService from "../../src/source-control/repository-service.ts";
import * as TerminalManager from "../../src/terminal/manager.ts";
import * as TextGeneration from "../../src/text-generation/index.ts";
import * as GitVcsDriver from "../../src/vcs/git/driver/index.ts";
import * as VcsDriverRegistry from "../../src/vcs/driver/registry.ts";
import * as VcsProcess from "../../src/vcs/process.ts";
import * as LayoutCommandApprovals from "../../src/workspace/layout-command/approvals.ts";
import * as TaskFolders from "../../src/workspace/task/folders.ts";
import * as TaskFolderStore from "../../src/workspace/task/folder-store.ts";
import * as WorkspacePaths from "../../src/workspace/paths.ts";
import * as ProviderReplayHarness from "../provider/replay/harness.ts";
import { makeThread } from "../persistence/fixtures.ts";

const defaultCodexAdapter: ProviderAdapter.ProviderAdapter["Service"] = {
  instanceId: ProviderInstanceId.make("codex"),
  driver: ProviderDriverKind.make("codex"),
  getCapabilities: () => Effect.succeed(CodexProviderCapabilities),
  planSelectionTransition: () => Effect.succeed({ type: "apply_on_next_turn" }),
  openSession: () => Effect.die("ScheduledTaskHarness does not run live provider turns"),
};

export interface ScheduledTaskDepsOptions {
  /** Supply an existing `SqlClient` to share one SQLite database across service restarts. */
  readonly sql?: SqlClient.SqlClient;
  readonly policy?: Parameters<typeof ManagedPolicy.layerTest>[0];
  readonly adapters?: ReadonlyArray<ProviderAdapter.ProviderAdapter["Service"]>;
  readonly scheduler?: Scheduler.Scheduler["Service"];
  readonly processRunner?: ProcessRunner.ProcessRunner["Service"];
  readonly decorateLaunch?: (
    real: ThreadLaunchService.ThreadLaunchService["Service"],
  ) => ThreadLaunchService.ThreadLaunchService["Service"];
  readonly decorateThreadManagement?: (
    real: ThreadManagementService.ThreadManagementService["Service"],
  ) => ThreadManagementService.ThreadManagementService["Service"];
  readonly decorateSecretRequests?: (
    real: SecretRequests.SecretRequests["Service"],
  ) => SecretRequests.SecretRequests["Service"];
  readonly decorateManagedFolders?: (
    real: ManagedProjectFolders.ManagedProjectFolders["Service"],
  ) => ManagedProjectFolders.ManagedProjectFolders["Service"];
}

/**
 * Wires the real `ThreadLaunchService`, `ThreadManagementService`, `ManagedProjectFolders`,
 * `SecretRequests`, `ServerSecretStore`, `ProjectService`, and `OrchestratorV2` over the caller's
 * `SqlClient`, allowing `ScheduledTaskService.layer` to be started or restarted against the same
 * SQLite database with zero `Layer.mock`.
 */
function makeScheduledTaskDepsLayer(options: ScheduledTaskDepsOptions = {}) {
  const layerNode = Layer.mergeAll(NodeServices.layer, NodeCrypto.layer);
  const layerConfig = ServerConfig.layerTest("/repo", {
    prefix: "t3-sched-test-",
  }).pipe(Layer.provide(layerNode));
  const layerServerSettings = ServerSettings.layerTest();
  const layerWorkspacePaths = WorkspacePaths.layer.pipe(Layer.provide(NodeServices.layer));
  const layerVcsProcess = VcsProcess.layer.pipe(Layer.provide(layerNode));
  const layerGit = GitVcsDriver.layer.pipe(
    Layer.provideMerge(layerConfig),
    Layer.provide(layerVcsProcess),
    Layer.provide(layerNode),
  );
  const layerVcsDriverRegistry = VcsDriverRegistry.layer.pipe(
    Layer.provide(layerVcsProcess),
    Layer.provide(layerConfig),
    Layer.provide(layerNode),
  );
  const layerGitWorkflow = GitWorkflow.layerGitOnly.pipe(
    Layer.provide(layerGit),
    Layer.provide(layerVcsDriverRegistry),
    Layer.provide(layerNode),
  );
  const layerCheckpointStore = CheckpointStore.layer.pipe(
    Layer.provide(layerGit),
    Layer.provide(layerVcsDriverRegistry),
    Layer.provide(layerNode),
  );
  const layerTerminalManager = Layer.effect(
    TerminalManager.TerminalManager,
    Effect.flatMap(ServerConfig.ServerConfig, (config) =>
      TerminalManager.makeWithOptions({
        logsDir: config.terminalLogsDir,
        ptyAdapter: { spawn: () => Effect.die("unused pty") },
      }),
    ),
  ).pipe(Layer.provide(ProcessRunner.layer), Layer.provide(layerConfig), Layer.provide(layerNode));

  const layerSecretStore = ServerSecretStore.layer.pipe(
    Layer.provide(layerConfig),
    Layer.provide(layerNode),
  );
  const layerSecretResolver = SecretResolver.layer({
    drivers: [],
    secretProviders: Effect.succeed({}),
  }).pipe(Layer.provide(layerNode));

  const layerIdentityResolver = Layer.succeed(
    RepositoryIdentityResolver.RepositoryIdentityResolver,
    RepositoryIdentityResolver.RepositoryIdentityResolver.of({
      resolve: () => Effect.succeed(null),
    }),
  );
  const layerProjectEnrichment = ProjectEnrichmentService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        layerIdentityResolver,
        ProjectFaviconResolver.layer.pipe(
          Layer.provide(
            Layer.mergeAll(
              layerWorkspacePaths,
              T3ProjectFileLoader.layer.pipe(Layer.provide(NodeServices.layer)),
              NodeServices.layer,
            ),
          ),
        ),
      ),
    ),
  );

  const layerDatabase =
    options.sql === undefined
      ? SqlitePersistence.layerMemory
      : Layer.succeed(SqlClient.SqlClient, options.sql);
  const layerManagedPolicy = ManagedPolicy.layerTest(options.policy);

  const layerStores = Layer.mergeAll(
    EventStore.layer,
    ProjectStore.layer,
    CommandReceiptStore.layer.pipe(Layer.provide(NodeCrypto.layerDigest)),
    EffectOutbox.layer,
    TurnItemPositionStore.layer,
  );
  const layerEventSink = EventSink.layerFromStores.pipe(
    Layer.provide(Layer.mergeAll(layerStores, ProjectionStore.layer, ThreadViewers.layer)),
  );
  const layerProjectService = ProjectService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        ProjectStore.layer,
        ProjectionStore.layer,
        layerEventSink,
        IdAllocator.layer,
        LegacyV1ThreadImporter.layer.pipe(Layer.provide(layerEventSink)),
        layerConfig,
        layerServerSettings,
        layerProjectEnrichment,
      ).pipe(
        Layer.provideMerge(layerDatabase),
        Layer.provideMerge(NodeCrypto.layer),
        Layer.provideMerge(layerWorkspacePaths),
        Layer.provideMerge(NodeServices.layer),
      ),
    ),
  );

  const layerBaseManagedFolders = ManagedProjectFolders.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        layerConfig,
        layerProjectService,
        layerWorkspacePaths,
        layerGit,
        layerGitWorkflow,
        layerNode,
      ),
    ),
  );
  const layerManagedFolders =
    options.decorateManagedFolders === undefined
      ? layerBaseManagedFolders
      : Layer.effect(
          ManagedProjectFolders.ManagedProjectFolders,
          Effect.map(
            Effect.service(ManagedProjectFolders.ManagedProjectFolders),
            options.decorateManagedFolders,
          ),
        ).pipe(Layer.provide(layerBaseManagedFolders));

  const layerOrchestrator = ProviderReplayHarness.layerWithRegistry(
    { name: "scheduled-task-harness" },
    ProviderAdapterRegistry.layerFromAdapters(options.adapters ?? [defaultCodexAdapter]),
    {
      databaseLayer: layerDatabase,
      runEffectWorker: false,
      ...(options.policy === undefined ? {} : { managedPolicy: options.policy }),
    },
  );
  const layerReceipts = CommandReceiptStore.layer.pipe(
    Layer.provide(NodeCrypto.layerDigest),
    Layer.provide(layerDatabase),
  );
  const layerOutbox = EffectOutbox.layer.pipe(Layer.provide(layerDatabase));

  const layerBaseThreadManagement = Layer.fresh(
    ThreadManagementService.layerWithLegacyImporter,
  ).pipe(
    Layer.provide(
      Layer.mergeAll(
        layerOrchestrator,
        layerReceipts,
        layerServerSettings,
        LegacyV1ThreadImporter.layer.pipe(
          Layer.provide(Layer.mergeAll(layerOrchestrator, layerDatabase)),
        ),
      ),
    ),
  );

  const layerThreadManagement =
    options.decorateThreadManagement === undefined
      ? layerBaseThreadManagement
      : Layer.effect(
          ThreadManagementService.ThreadManagementService,
          Effect.map(
            Effect.service(ThreadManagementService.ThreadManagementService),
            options.decorateThreadManagement,
          ),
        ).pipe(Layer.provide(layerBaseThreadManagement));

  const layerBaseSecretRequests = SecretRequests.layer.pipe(
    Layer.provide(
      Layer.mergeAll(layerSecretStore, layerThreadManagement, layerSecretResolver, layerNode),
    ),
  );
  const layerSecretRequests =
    options.decorateSecretRequests === undefined
      ? layerBaseSecretRequests
      : Layer.effect(
          SecretRequests.SecretRequests,
          Effect.map(Effect.service(SecretRequests.SecretRequests), options.decorateSecretRequests),
        ).pipe(Layer.provide(layerBaseSecretRequests));

  const layerTaskFolders = TaskFolders.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        layerConfig,
        layerGit,
        layerVcsDriverRegistry,
        layerProjectService,
        layerWorkspacePaths,
        TaskFolderStore.layer,
        LayoutCommandApprovals.layer,
        ProjectStore.layer,
        layerVcsProcess,
      ).pipe(
        Layer.provideMerge(layerGitWorkflow),
        Layer.provideMerge(layerOrchestrator),
        Layer.provideMerge(layerManagedPolicy),
        Layer.provideMerge(layerDatabase),
        Layer.provideMerge(layerNode),
      ),
    ),
  );

  const layerBaseThreadLaunch = ThreadLaunchService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        layerConfig,
        layerProjectService,
        layerManagedFolders,
        layerThreadManagement,
        layerReceipts,
        layerOutbox,
        layerGit,
        layerCheckpointStore,
        layerTerminalManager,
        layerTaskFolders,
        WorktreeSetupTracker.layer,
        ProviderRegistry.layerEmpty,
        ProjectCloneTracker.layer.pipe(
          Layer.provide(
            SourceControlRepositoryService.layer.pipe(
              Layer.provide(
                Layer.effect(
                  SourceControlProviderRegistry.SourceControlProviderRegistry,
                  SourceControlProviderRegistry.makeWithProviders([]),
                ).pipe(
                  Layer.provide(
                    Layer.mergeAll(
                      layerVcsDriverRegistry,
                      TestSourceControlHost.layer(),
                      layerConfig,
                      layerNode,
                    ),
                  ),
                ),
              ),
              Layer.provide(Layer.mergeAll(layerGit, layerConfig, layerNode)),
            ),
          ),
        ),
        Layer.succeed(ProjectSetupScriptRunner.ProjectSetupScriptRunner, {
          runForThread: () => Effect.succeed({ status: "no-script" as const }),
        }),
        Layer.succeed(
          TextGeneration.TextGeneration,
          TextGenerationOperations.fromRunner("ScheduledTaskHarness", (request) =>
            TextGenerationOperations.decodeJsonReply(
              request,
              "ScheduledTaskHarness",
              request.operation === "generateThreadTitle"
                ? JSON.stringify({ title: "Scheduled task" })
                : JSON.stringify({ branch: "scheduled-branch" }),
            ),
          ),
        ),
        IdAllocator.layer.pipe(Layer.provide(NodeCrypto.layerSecureRandom)),
      ).pipe(
        Layer.provideMerge(layerOrchestrator),
        Layer.provideMerge(layerGitWorkflow),
        Layer.provideMerge(layerServerSettings),
        Layer.provideMerge(layerManagedPolicy),
        Layer.provideMerge(layerNode),
      ),
    ),
  );

  const layerThreadLaunch =
    options.decorateLaunch === undefined
      ? layerBaseThreadLaunch
      : Layer.effect(
          ThreadLaunchService.ThreadLaunchService,
          Effect.map(
            Effect.service(ThreadLaunchService.ThreadLaunchService),
            options.decorateLaunch,
          ),
        ).pipe(Layer.provide(layerBaseThreadLaunch));

  const layerScheduler =
    options.scheduler === undefined
      ? Scheduler.layer
      : Layer.succeed(Scheduler.Scheduler, Scheduler.Scheduler.of(options.scheduler));

  const base = Layer.mergeAll(
    layerDatabase,
    layerScheduler,
    layerThreadLaunch,
    layerThreadManagement,
    layerManagedFolders,
    layerSecretRequests,
    layerSecretStore,
    layerProjectService,
  ).pipe(
    Layer.provideMerge(layerOrchestrator),
    Layer.provideMerge(layerManagedPolicy),
    Layer.provideMerge(NodeCrypto.layer),
  );

  return options.processRunner === undefined
    ? base
    : Layer.merge(
        base,
        Layer.succeed(
          ProcessRunner.ProcessRunner,
          ProcessRunner.ProcessRunner.of(options.processRunner),
        ),
      );
}

export function makeStubLaunchResult(
  threadId: ThreadId,
  input: ThreadLaunchService.ThreadLaunchInput,
  resumed = false,
): ThreadLaunchService.ThreadLaunchResult {
  const now = DateTime.makeUnsafe("2026-07-01T00:00:00.000Z");
  const projection: OrchestrationV2ThreadProjection = {
    thread: makeThread(threadId, now, {
      projectId: input.projectId,
      title: input.title,
      providerInstanceId: input.modelSelection.instanceId,
      modelSelection: input.modelSelection,
      runtimeMode: input.runtimeMode,
      interactionMode: input.interactionMode,
    }),
    runs: [],
    attempts: [],
    nodes: [],
    subagents: [],
    providerSessions: [],
    providerThreads: [],
    providerTurns: [],
    runtimeRequests: [],
    messages: [],
    plans: [],
    turnItems: [],
    checkpointScopes: [],
    checkpoints: [],
    contextHandoffs: [],
    contextTransfers: [],
    visibleTurnItems: [],
    updatedAt: now,
  };
  return { threadId, projection, resumed };
}

export function makeScheduledTaskServiceLayer(options: ScheduledTaskDepsOptions = {}) {
  return ScheduledTaskService.layer.pipe(Layer.provideMerge(makeScheduledTaskDepsLayer(options)));
}
