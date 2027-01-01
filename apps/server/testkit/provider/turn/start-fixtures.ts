import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as IdAllocator from "@t3tools/provider-core/server/id-allocator";
import * as FeatureFlags from "@t3tools/shared/feature-flags";
import * as SourceControlRateLimit from "@t3tools/source-control-core/server/source-control/rate-limit";
import * as TestSourceControlHost from "@t3tools/source-control-testing/test-source/control-host";
import * as Effect from "effect/Effect";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as Layer from "effect/Layer";

import * as ServerConfig from "../../../src/config.ts";
import * as GitManager from "../../../src/git/manager.ts";
import * as GitWorkflow from "../../../src/git/workflow-service.ts";
import * as BackgroundCompactionService from "../../../src/orchestration-v2/background-compaction/service.ts";
import * as CommandReceiptStore from "../../../src/orchestration-v2/command/receipt-store.ts";
import * as EffectOutbox from "../../../src/orchestration-v2/effect/outbox.ts";
import * as EventSink from "../../../src/orchestration-v2/event/sink.ts";
import * as EventStore from "../../../src/orchestration-v2/event/store.ts";
import * as LegacyV1ThreadImporter from "../../../src/orchestration-v2/legacy/v1/thread-importer.ts";
import * as ProjectionStore from "../../../src/orchestration-v2/projection/store.ts";
import * as ProjectStore from "../../../src/orchestration-v2/project/store.ts";
import * as ThreadCommandExecutor from "../../../src/orchestration-v2/thread/command-executor.ts";
import * as ThreadViewers from "../../../src/orchestration-v2/thread/viewers.ts";
import * as TurnItemPositionStore from "../../../src/orchestration-v2/turn/item/position-store.ts";
import * as PullRequestFilesViewed from "../../../src/persistence/pull-request/files-viewed.ts";
import * as SqlitePersistence from "../../../src/persistence/sqlite.ts";
import * as ManagedPolicy from "../../../src/policy/managed/policy.ts";
import * as ProjectEnrichmentService from "../../../src/project/enrichment-service.ts";
import * as ProjectFaviconResolver from "../../../src/project/favicon-resolver.ts";
import * as ProjectService from "../../../src/project/service.ts";
import * as ProjectSetupScriptRunner from "../../../src/project/setup/script-runner.ts";
import * as RepositoryIdentityResolver from "../../../src/project/repository/identity-resolver.ts";
import * as T3ProjectFileLoader from "../../../src/project/t3-project/file-loader.ts";
import * as ProviderInstallationGate from "../../../src/provider/installation/gate.ts";
import * as ProviderInstanceRegistry from "../../../src/provider/instance-registry/index.ts";
import * as ProviderRegistry from "../../../src/provider/registry.ts";
import * as PullRequestProviderRegistry from "../../../src/pull-request/provider-registry.ts";
import * as PullRequestReadCache from "../../../src/pull-request/read-cache.ts";
import * as PullRequestService from "../../../src/pull-request/service.ts";
import * as ServerSettings from "../../../src/settings/index.ts";
import * as SourceControlProviderRegistry from "../../../src/source-control/provider-registry.ts";
import * as TextGeneration from "../../../src/text-generation/index.ts";
import * as GitVcsDriver from "../../../src/vcs/git/driver/index.ts";
import * as VcsDriverRegistry from "../../../src/vcs/driver/registry.ts";
import * as VcsProcess from "../../../src/vcs/process.ts";
import * as VcsProjectConfig from "../../../src/vcs/project-config.ts";
import * as LayoutCommandApprovals from "../../../src/workspace/layout-command/approvals.ts";
import * as TaskFolders from "../../../src/workspace/task/folders.ts";
import * as TaskFolderStore from "../../../src/workspace/task/folder-store.ts";
import * as WorkspacePaths from "../../../src/workspace/paths.ts";

const layerNode = Layer.mergeAll(NodeServices.layer, NodeCrypto.layer);

const layerNoScriptRunner = Layer.succeed(
  ProjectSetupScriptRunner.ProjectSetupScriptRunner,
  ProjectSetupScriptRunner.ProjectSetupScriptRunner.of({
    runForThread: () => Effect.succeed({ status: "no-script" as const }),
  }),
);

const layerEmptyIdentityResolver = Layer.succeed(
  RepositoryIdentityResolver.RepositoryIdentityResolver,
  RepositoryIdentityResolver.RepositoryIdentityResolver.of({
    resolve: () => Effect.succeed(null),
  }),
);

const makeIsolatedSupport = (prefix: string) => {
  const layerConfig = ServerConfig.layerTest(process.cwd(), { prefix }).pipe(
    Layer.provide(NodeServices.layer),
  );
  const layerSettings = ServerSettings.layerTest();
  const layerPolicy = ManagedPolicy.layerTest();
  const layerDatabase = SqlitePersistence.layerMemory;
  const layerBase = Layer.mergeAll(
    layerConfig,
    layerSettings,
    layerPolicy,
    layerDatabase,
    FeatureFlags.layer,
    FetchHttpClient.layer,
  ).pipe(Layer.provideMerge(layerNode));
  const layerWorkspacePaths = WorkspacePaths.layer.pipe(Layer.provide(layerNode));
  const layerVcsProcess = VcsProcess.layer.pipe(Layer.provide(layerNode));
  const layerGitVcsDriver = GitVcsDriver.layer.pipe(
    Layer.provide(layerVcsProcess),
    Layer.provide(layerNode),
  );
  const layerVcsRegistry = VcsDriverRegistry.layer.pipe(
    Layer.provide(VcsProjectConfig.layer),
    Layer.provide(layerVcsProcess),
    Layer.provide(layerNode),
  );
  const layerSourceControlRegistry = Layer.effect(
    SourceControlProviderRegistry.SourceControlProviderRegistry,
    SourceControlProviderRegistry.makeWithProviders([]),
  ).pipe(
    Layer.provide(Layer.mergeAll(layerVcsRegistry, TestSourceControlHost.layer())),
    Layer.provide(layerBase),
  );
  const layerProjectionStore = ProjectionStore.layer.pipe(Layer.provide(layerBase));
  const layerProjectStore = ProjectStore.layer.pipe(Layer.provide(layerBase));
  const layerEventSink = EventSink.layerFromStores.pipe(
    Layer.provide(
      Layer.mergeAll(
        EventStore.layer,
        CommandReceiptStore.layer,
        EffectOutbox.layer,
        TurnItemPositionStore.layer,
        ThreadViewers.layer,
      ),
    ),
    Layer.provide(Layer.mergeAll(layerProjectStore, layerProjectionStore)),
    Layer.provide(layerBase),
  );
  const layerProjectEnrichment = ProjectEnrichmentService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        layerEmptyIdentityResolver,
        ProjectFaviconResolver.layer.pipe(
          Layer.provide(Layer.mergeAll(layerWorkspacePaths, T3ProjectFileLoader.layer)),
        ),
      ),
    ),
    Layer.provide(layerNode),
  );
  const layerProjectService = ProjectService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        layerProjectStore,
        layerProjectionStore,
        layerEventSink,
        IdAllocator.layer,
        LegacyV1ThreadImporter.layer.pipe(Layer.provide(layerEventSink)),
        ThreadCommandExecutor.layer,
        layerWorkspacePaths,
        layerProjectEnrichment,
      ),
    ),
    Layer.provide(layerBase),
  );
  const layerPullRequestService = PullRequestService.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        PullRequestProviderRegistry.layer,
        PullRequestFilesViewed.layer,
        PullRequestReadCache.layer,
        SourceControlRateLimit.layer,
        layerProjectService,
        layerEmptyIdentityResolver,
      ),
    ),
    Layer.provide(layerSourceControlRegistry),
    Layer.provide(layerBase),
  );
  const layerTextGeneration = TextGeneration.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        ProviderInstanceRegistry.layerEmpty,
        layerSourceControlRegistry,
        ProviderInstallationGate.layer,
        FetchHttpClient.layer,
      ),
    ),
    Layer.provide(layerBase),
  );
  const layerGitWorkflow = GitWorkflow.layer.pipe(
    Layer.provide(
      GitManager.layer.pipe(
        Layer.provide(
          Layer.mergeAll(
            layerSourceControlRegistry,
            layerTextGeneration,
            ProviderRegistry.layerEmpty,
            layerNoScriptRunner,
            layerProjectionStore,
            layerProjectStore,
            layerPullRequestService,
          ),
        ),
      ),
    ),
    Layer.provide(Layer.mergeAll(layerVcsRegistry, layerGitVcsDriver, layerVcsProcess)),
    Layer.provide(layerBase),
  );
  const layerTaskFolders = TaskFolders.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        TaskFolderStore.layer,
        LayoutCommandApprovals.layer,
        layerProjectStore,
        layerProjectionStore,
        layerGitWorkflow,
        layerGitVcsDriver,
        layerVcsProcess,
      ),
    ),
    Layer.provide(layerBase),
  );

  return {
    layerConfig,
    layerGitVcsDriver,
    layerVcsProcess,
    layerGitWorkflow,
    layerProjectService,
    layerTaskFolders,
  };
};

// Build isolated support layers in a private MemoMap so internal stores/services
// never collide with the caller's memoized layers (e.g. SqlitePersistence, ProjectService).
const isolateMemoMap = <A, E, R>(layer: Layer.Layer<A, E, R>): Layer.Layer<A, E, R> =>
  Layer.fromBuild((_, scope) =>
    Effect.flatMap(Layer.makeMemoMap, (isolatedMemoMap) =>
      Layer.buildWithMemoMap(layer, isolatedMemoMap, scope),
    ),
  );

// Keep repository detection, branch selection and worktree creation on the real Git path.
export const layerRealGit = isolateMemoMap(
  Layer.unwrap(
    Effect.sync(() => {
      const support = makeIsolatedSupport("t3-recreate-");
      return support.layerGitWorkflow.pipe(
        Layer.provideMerge(support.layerGitVcsDriver),
        Layer.provideMerge(support.layerVcsProcess),
        Layer.provideMerge(support.layerConfig),
        Layer.provideMerge(layerNode),
      );
    }),
  ).pipe(Layer.orDie),
);

// Real TaskFolders over an empty isolated SQLite store: no project tracks folders unless created.
export const layerNoTaskFolders = isolateMemoMap(
  Layer.unwrap(Effect.sync(() => makeIsolatedSupport("t3-task-folders-").layerTaskFolders)).pipe(
    Layer.orDie,
  ),
);

export const layer = Layer.mergeAll(
  BackgroundCompactionService.layer,
  layerNoScriptRunner,
  isolateMemoMap(
    Layer.unwrap(
      Effect.sync(() => {
        const support = makeIsolatedSupport("t3-turn-start-");
        return Layer.mergeAll(
          support.layerTaskFolders,
          support.layerGitWorkflow,
          support.layerProjectService,
        );
      }),
    ).pipe(Layer.orDie),
  ),
);
