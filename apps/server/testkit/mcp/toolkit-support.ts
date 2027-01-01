import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { EnvironmentId, ProviderThreadId, ProviderTurnId } from "@t3tools/contracts/base-schemas";
import type { ExecutionEnvironmentDescriptor } from "@t3tools/contracts/environment";
import type { OrchestrationV2ProviderCapabilities } from "@t3tools/contracts/orchestration/v2";
import { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/provider/instance";
import * as IdAllocator from "@t3tools/provider-core/server/id-allocator";
import type * as ProviderAdapter from "@t3tools/provider-core/server/provider/adapter";
import * as ProviderContinuationRequests from "@t3tools/provider-core/server/provider/continuation-requests";
import * as FeatureFlags from "@t3tools/shared/feature-flags";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";
import * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";

import * as PendingUploadOwners from "../../src/assets/pending/upload-owners.ts";
import * as ServerSecretStore from "../../src/auth/secret-store.ts";
import * as CheckpointStore from "../../src/checkpointing/checkpoint/store.ts";
import * as ServerConfig from "../../src/config.ts";
import * as ServerEnvironment from "../../src/environment/index.ts";
import * as GitWorkflow from "../../src/git/workflow-service.ts";
import * as CommandReceiptStore from "../../src/orchestration-v2/command/receipt-store.ts";
import * as EventSink from "../../src/orchestration-v2/event/sink.ts";
import * as EventStore from "../../src/orchestration-v2/event/store.ts";
import * as LegacyV1ThreadImporter from "../../src/orchestration-v2/legacy/v1/thread-importer.ts";
import * as ProjectionStore from "../../src/orchestration-v2/projection/store.ts";
import * as ProjectStore from "../../src/orchestration-v2/project/store.ts";
import * as ProviderAdapterRegistry from "../../src/orchestration-v2/provider/adapter-registry.ts";
import * as ThreadImportService from "../../src/orchestration-v2/thread/import-service.ts";
import * as ThreadLaunch from "../../src/orchestration-v2/thread/launch-service.ts";
import * as ThreadManagementService from "../../src/orchestration-v2/thread/management-service.ts";
import * as ThreadSearch from "../../src/orchestration-v2/thread/search.ts";
import * as HandoffGit from "../../src/peer/handoff/git.ts";
import * as HandoffImport from "../../src/peer/handoff/import.ts";
import * as ThreadHandoff from "../../src/peer/handoff/thread-handoff.ts";
import * as PeerForwarding from "../../src/peer/forwarding.ts";
import * as PeerLinkRequests from "../../src/peer/link/requests.ts";
import * as PeerLinks from "../../src/peer/links.ts";
import * as PeerMcpClient from "../../src/peer/mcp-client.ts";
import * as RemoteDelegation from "../../src/peer/remote/delegation.ts";
import * as SqlitePersistence from "../../src/persistence/sqlite.ts";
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
import * as ProviderInstallationGate from "../../src/provider/installation/gate.ts";
import * as ProviderInstanceRegistry from "../../src/provider/instance-registry/index.ts";
import * as ProviderRegistry from "../../src/provider/registry.ts";
import * as ScheduledTaskService from "../../src/scheduled-tasks/service.ts";
import * as Scheduler from "../../src/scheduling/scheduler.ts";
import * as SecretRequests from "../../src/secrets/requests.ts";
import * as SecretResolver from "../../src/secrets/resolver.ts";
import * as ServerSettings from "../../src/settings/index.ts";
import * as SourceControlBuiltInDrivers from "../../src/source-control/built/in-drivers.ts";
import * as SourceControlProviderRegistry from "../../src/source-control/provider-registry.ts";
import * as SourceControlRepositoryService from "../../src/source-control/repository-service.ts";
import * as TerminalManager from "../../src/terminal/manager.ts";
import * as TextGeneration from "../../src/text-generation/index.ts";
import * as GitVcsDriver from "../../src/vcs/git/driver/index.ts";
import * as VcsDriverRegistry from "../../src/vcs/driver/registry.ts";
import * as VcsProcess from "../../src/vcs/process.ts";
import * as VcsProjectConfig from "../../src/vcs/project-config.ts";
import * as LayoutCommandApprovals from "../../src/workspace/layout-command/approvals.ts";
import * as TaskFolders from "../../src/workspace/task/folders.ts";
import * as TaskFolderStore from "../../src/workspace/task/folder-store.ts";
import * as WorkspacePaths from "../../src/workspace/paths.ts";
import * as ProviderReplayHarness from "../provider/replay/harness.ts";
import { makeProviderSession, makeProviderThread } from "../persistence/fixtures.ts";

const layerTerminalManager = Layer.effect(
  TerminalManager.TerminalManager,
  Effect.flatMap(ServerConfig.ServerConfig, (config) =>
    TerminalManager.makeWithOptions({
      logsDir: config.terminalLogsDir,
      ptyAdapter: { spawn: () => Effect.die("unused pty") },
    }),
  ),
);

const layerFoundation = Layer.mergeAll(
  ManagedPolicy.layerTest(),
  FeatureFlags.layer,
  ProcessRunner.layer,
  VcsProcess.layer,
  VcsProjectConfig.layer,
  WorkspacePaths.layer,
  T3ProjectFileLoader.layer,
  IdAllocator.layer,
  ProjectStore.layer,
  LegacyV1ThreadImporter.layer,
  WorktreeSetupTracker.layer,
  TaskFolderStore.layer,
  LayoutCommandApprovals.layer,
  ProviderInstanceRegistry.layerEmpty,
  ProviderRegistry.layerEmpty,
  ProviderAdapterRegistry.layerFromAdapters([]),
  PendingUploadOwners.layer,
  ThreadSearch.layer,
  ThreadImportService.layer,
  SecretResolver.layer,
  Scheduler.layer,
);

const layerVcsBase = Layer.mergeAll(GitVcsDriver.layer, VcsDriverRegistry.layer).pipe(
  Layer.provideMerge(layerFoundation),
);

const layerSourceControlDrivers = SourceControlBuiltInDrivers.layer.pipe(
  Layer.provideMerge(layerVcsBase),
);

const layerVcsDerived = Layer.mergeAll(
  RepositoryIdentityResolver.layer,
  ProjectFaviconResolver.layer,
  layerTerminalManager,
  Layer.fresh(HandoffGit.layer),
  SecretRequests.layer,
  Layer.fresh(PeerForwarding.layer),
  Layer.fresh(PeerLinkRequests.layer),
).pipe(Layer.provideMerge(layerSourceControlDrivers));

const layerProjectAndGit = Layer.mergeAll(
  GitWorkflow.layerGitOnly,
  CheckpointStore.layer,
  ProjectEnrichmentService.layer,
  SourceControlProviderRegistry.layer,
  ProviderInstallationGate.layer,
  Layer.fresh(HandoffImport.layer),
).pipe(Layer.provideMerge(layerVcsDerived));

const layerWorkspaceServices = Layer.mergeAll(
  ProjectService.layer,
  SourceControlRepositoryService.layer,
  TextGeneration.layer,
  Layer.fresh(TaskFolders.layer),
).pipe(Layer.provideMerge(layerProjectAndGit));

const layerProjectOrchestration = Layer.mergeAll(
  ProjectCloneTracker.layer,
  ProjectSetupScriptRunner.layer,
  Layer.fresh(RemoteDelegation.layer),
  Layer.fresh(ThreadHandoff.layer),
).pipe(
  Layer.provideMerge(ManagedProjectFolders.layer.pipe(Layer.provideMerge(layerWorkspaceServices))),
);

const layerLaunch = ThreadLaunch.layer.pipe(Layer.provideMerge(layerProjectOrchestration));

/**
 * Real supporting service graph for MCP orchestrator / project / thread toolkits over an
 * environment's own SQLite database, settings, secrets, orchestration, and peer-link layers.
 * Tests that customize a service can provide their override before providing this layer.
 */
export const layerMcpToolkitSupport = ScheduledTaskService.layer.pipe(
  Layer.provideMerge(layerLaunch),
);

const defaultEnvironmentDescriptor: ExecutionEnvironmentDescriptor = {
  environmentId: EnvironmentId.make("env-local"),
  label: "Test",
  platform: { os: "linux", arch: "x64" },
  serverVersion: "0.0.0",
  capabilities: { repositoryIdentity: false },
};

export const makeMcpTestBaseLayer = (options?: {
  readonly prefix?: string;
  readonly name?: string;
  readonly baseDir?: string;
  readonly environmentDescriptor?: ExecutionEnvironmentDescriptor;
  readonly settings?: Parameters<typeof ServerSettings.layerTest>[0];
  readonly managedPolicy?: Parameters<typeof ManagedPolicy.layerTest>[0];
  readonly runEffectWorker?: boolean;
  readonly recoverOnStartup?: boolean;
  readonly databaseLayer?: ProviderReplayHarness.ProviderReplayLayerOptions["databaseLayer"];
  readonly adapterRegistry?: Layer.Layer<ProviderAdapterRegistry.ProviderAdapterRegistryV2>;
  readonly providerRegistry?: Layer.Layer<ProviderRegistry.ProviderRegistry>;
}) => {
  const descriptor = options?.environmentDescriptor ?? defaultEnvironmentDescriptor;
  const layerConfig = ServerConfig.layerTest(options?.baseDir ?? process.cwd(), {
    prefix: options?.prefix ?? "t3-mcp-test-",
  }).pipe(Layer.provide(NodeServices.layer));
  const layerDatabase =
    options?.databaseLayer ?? SqlitePersistence.layerMemory.pipe(Layer.provide(NodeServices.layer));
  const layerAdapters = options?.adapterRegistry ?? ProviderAdapterRegistry.layerFromAdapters([]);
  const layerStores = Layer.mergeAll(
    EventStore.layer,
    ProjectionStore.layer.pipe(Layer.provide(NodeCrypto.layer)),
  ).pipe(Layer.provideMerge(layerDatabase));
  const layerOrchestrator = ProviderReplayHarness.layerWithRegistry(
    { name: options?.name ?? "mcp-test" },
    layerAdapters,
    {
      databaseLayer: layerDatabase,
      ...(options?.recoverOnStartup === true
        ? { recoverOnStartup: true }
        : { runEffectWorker: options?.runEffectWorker ?? false }),
      ...(options?.managedPolicy !== undefined ? { managedPolicy: options.managedPolicy } : {}),
      ...(options?.settings !== undefined ? { settings: options.settings } : {}),
      continuationRequests: Layer.succeed(
        ProviderContinuationRequests.ProviderContinuationRequests,
        { offer: () => Effect.void, take: Effect.never },
      ),
    },
  );
  const layerSecrets = ServerSecretStore.layer.pipe(
    Layer.provideMerge(layerConfig),
    Layer.provide(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
  );
  const layerManagedPolicy = ManagedPolicy.layerTest(options?.managedPolicy);
  const layerSettings = ServerSettings.layerTest(options?.settings).pipe(
    Layer.provide(layerManagedPolicy),
  );
  const layerThreads = ThreadManagementService.layer.pipe(
    Layer.provideMerge(CommandReceiptStore.layer.pipe(Layer.provide(layerDatabase))),
    Layer.provideMerge(Layer.mergeAll(layerOrchestrator, layerSettings, layerManagedPolicy)),
    Layer.provideMerge(EventSink.layer.pipe(Layer.provide(layerStores))),
    Layer.provideMerge(layerStores),
    Layer.provideMerge(layerSecrets),
    Layer.provide(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
  );
  const layerEnv = Layer.succeed(
    ServerEnvironment.ServerEnvironment,
    ServerEnvironment.ServerEnvironment.of({
      getEnvironmentId: Effect.succeed(descriptor.environmentId),
      getDescriptor: Effect.succeed(descriptor),
    }),
  );
  const layerPeerLinks = PeerMcpClient.layer.pipe(
    Layer.provideMerge(PeerLinks.layer),
    Layer.provide(FetchHttpClient.layer),
  );
  const layerBase = layerMcpToolkitSupport.pipe(
    Layer.provideMerge(layerPeerLinks),
    Layer.provideMerge(layerEnv),
    Layer.provideMerge(layerThreads),
    Layer.provide(FetchHttpClient.layer),
    Layer.provideMerge(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
  );
  return Layer.mergeAll(
    layerBase,
    layerAdapters,
    ...(options?.providerRegistry === undefined ? [] : [options.providerRegistry]),
  );
};

export interface ScriptedStartedTurn {
  readonly turn: ProviderAdapter.ProviderAdapterTurnInput;
  readonly events: Queue.Queue<ProviderAdapter.ProviderAdapterEvent>;
}

/** Minimal in-memory provider adapter for MCP/recovery tests that drive turn events directly. */
export const makeScriptedProviderAdapter = (options: {
  readonly instanceId: ProviderInstanceId;
  readonly driver: ProviderDriverKind;
  readonly model: string;
  readonly cwd: string;
  readonly capabilities: OrchestrationV2ProviderCapabilities;
  readonly turns: Array<ScriptedStartedTurn>;
  readonly onInterrupt?: (
    input: ProviderAdapter.ProviderAdapterInterruptInput,
  ) => Effect.Effect<void>;
}): ProviderAdapter.ProviderAdapter["Service"] => ({
  instanceId: options.instanceId,
  driver: options.driver,
  getCapabilities: () => Effect.succeed(options.capabilities),
  planSelectionTransition: () => Effect.succeed({ type: "apply_on_next_turn" }),
  openSession: (input) =>
    Effect.gen(function* () {
      const now = yield* DateTime.now;
      const events = yield* Queue.unbounded<ProviderAdapter.ProviderAdapterEvent>();
      return {
        instanceId: options.instanceId,
        driver: options.driver,
        providerSessionId: input.providerSessionId,
        providerSession: makeProviderSession(input.providerSessionId, now, {
          driver: options.driver,
          providerInstanceId: options.instanceId,
          cwd: options.cwd,
          model: options.model,
          capabilities: options.capabilities,
        }),
        events: Stream.fromQueue(events),
        ensureThread: ({ threadId }) => {
          const id = ProviderThreadId.make(`provider-thread:${threadId}`);
          return Effect.succeed(
            makeProviderThread(threadId, id, now, {
              driver: options.driver,
              providerInstanceId: options.instanceId,
              providerSessionId: input.providerSessionId,
              nativeThreadRef: {
                driver: options.driver,
                nativeId: `native:${threadId}`,
                strength: "strong",
              },
              firstRunOrdinal: null,
              lastRunOrdinal: null,
            }),
          );
        },
        resumeThread: ({ providerThread }) => Effect.succeed(providerThread),
        startTurn: (turn) =>
          Effect.gen(function* () {
            options.turns.push({ turn, events });
            yield* Queue.offer(events, {
              type: "provider_turn.updated",
              driver: options.driver,
              providerTurn: {
                id: ProviderTurnId.make(`provider-turn:${turn.attemptId}`),
                providerThreadId: turn.providerThread.id,
                nodeId: turn.rootNodeId,
                runAttemptId: turn.attemptId,
                nativeTurnRef: null,
                ordinal: turn.providerTurnOrdinal,
                status: "running",
                startedAt: now,
                completedAt: null,
              },
            });
          }),
        steerTurn: () => Effect.die("steerTurn is not exercised by this scripted adapter"),
        interruptTurn: (interrupt) => options.onInterrupt?.(interrupt) ?? Effect.void,
        respondToRuntimeRequest: () =>
          Effect.die("respondToRuntimeRequest is not exercised by this scripted adapter"),
        readThreadSnapshot: () =>
          Effect.die("readThreadSnapshot is not exercised by this scripted adapter"),
        rollbackThread: () =>
          Effect.die("rollbackThread is not exercised by this scripted adapter"),
        forkThread: () => Effect.die("forkThread is not exercised by this scripted adapter"),
      };
    }),
});
