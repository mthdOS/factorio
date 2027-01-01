import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as McpProviderSessions from "@t3tools/provider-core/server/mcp/provider-sessions";
import {
  defaultProviderContinuationIdentity,
  type ProviderInstance,
} from "@t3tools/provider-core/server/driver";
import * as IdAllocator from "@t3tools/provider-core/server/id-allocator";
import { makeManualOnlyProviderMaintenanceCapabilities } from "@t3tools/provider-core/server/maintenance/resolver";
import { fromRunner } from "@t3tools/provider-core/server/text-generation/operations";
import * as FeatureFlags from "@t3tools/shared/feature-flags";
import * as SourceControlRateLimit from "@t3tools/source-control-core/server/source-control/rate-limit";
import { AuthEnvironmentScope } from "@t3tools/contracts/auth";
import {
  AuthSessionId,
  EventId,
  NodeId,
  RunId,
  TurnItemId,
  type EnvironmentId,
} from "@t3tools/contracts/base-schemas";
import { ORCHESTRATION_PROTOCOL_VERSION } from "@t3tools/contracts/environment";
import type { VcsStatusLocalResult, VcsStatusRemoteResult } from "@t3tools/contracts/git";
import type { ProjectEntry } from "@t3tools/contracts/project";
import { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/provider/instance";
import type { PullRequestDiffResult } from "@t3tools/contracts/pull-request";
import {
  CALM_HOST_PRESSURE,
  type ResourceMonitorSnapshotEvent,
} from "@t3tools/contracts/resource-telemetry";
import type { ReviewDiffPreviewResult } from "@t3tools/contracts/review";
import type { ServerProvider } from "@t3tools/contracts/server";
import { VcsProcessSpawnError } from "@t3tools/contracts/vcs";
import * as Clock from "effect/Clock";
import type * as DateTime from "effect/DateTime";
import * as Deferred from "effect/Deferred";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as PubSub from "effect/PubSub";
import type * as Queue from "effect/Queue";
import * as Stream from "effect/Stream";
import * as FetchHttpClient from "effect/http/FetchHttpClient";

import * as EnvironmentAuth from "../../../src/auth/environment-auth/index.ts";
import * as PairingGrantStore from "../../../src/auth/pairing/grant-store.ts";
import * as ServerSecretStore from "../../../src/auth/secret-store.ts";
import * as SessionStore from "../../../src/auth/session-store.ts";
import * as BackgroundNotices from "../../../src/background/notices.ts";
import * as BackgroundPolicy from "../../../src/background/policy.ts";
import * as HostPowerMonitor from "../../../src/background/host/power-monitor.ts";
import * as CheckpointStore from "../../../src/checkpointing/checkpoint/store.ts";
import * as ServerConfigModule from "../../../src/config.ts";
import * as DirectEndpoints from "../../../src/environment/direct/endpoints.ts";
import * as RemoteOpenTargets from "../../../src/environment/remote/open-targets.ts";
import * as ServerEnvironment from "../../../src/environment/index.ts";
import * as EnvironmentTheme from "../../../src/environment-theme.ts";
import * as HomeWidgets from "../../../src/home-widgets.ts";
import * as GitWorkflowService from "../../../src/git/workflow-service.ts";
import * as Keybindings from "../../../src/keybindings.ts";
import * as EventLoopMonitor from "../../../src/observability/event/loop-monitor.ts";
import { CodexProviderCapabilities } from "../../../src/orchestration-v2/adapters/codex/support.ts";
import * as CommandOutputHub from "../../../src/orchestration-v2/command/output-hub.ts";
import * as CommandReceiptStore from "../../../src/orchestration-v2/command/receipt-store.ts";
import * as EventSink from "../../../src/orchestration-v2/event/sink.ts";
import * as LegacyV1ThreadImporter from "../../../src/orchestration-v2/legacy/v1/thread-importer.ts";
import * as ProjectStore from "../../../src/orchestration-v2/project/store.ts";
import * as ProviderAdapterRegistry from "../../../src/orchestration-v2/provider/adapter-registry.ts";
import * as ThreadLaunchService from "../../../src/orchestration-v2/thread/launch-service.ts";
import * as ThreadManagementService from "../../../src/orchestration-v2/thread/management-service.ts";
import * as ThreadViewers from "../../../src/orchestration-v2/thread/viewers.ts";
import * as OrchestrationCommandReceipts from "../../../src/persistence/orchestration/command-receipts.ts";
import * as OrchestrationEventStore from "../../../src/persistence/orchestration/event-store.ts";
import * as PullRequestFilesViewed from "../../../src/persistence/pull-request/files-viewed.ts";
import * as SqlitePersistence from "../../../src/persistence/sqlite.ts";
import * as ManagedPolicy from "../../../src/policy/managed/policy.ts";
import * as ExternalLauncher from "../../../src/process/external-launcher.ts";
import * as ProcessRunner from "../../../src/process-runner.ts";
import * as ManagedProjectFolders from "../../../src/project/managed/project-folders.ts";
import * as ProjectCloneTracker from "../../../src/project/clone-tracker.ts";
import * as ProjectEnrichmentService from "../../../src/project/enrichment-service.ts";
import * as ProjectFaviconResolver from "../../../src/project/favicon-resolver.ts";
import * as ProjectService from "../../../src/project/service.ts";
import * as ProjectSetupScriptRunner from "../../../src/project/setup/script-runner.ts";
import * as RepositoryIdentityResolver from "../../../src/project/repository/identity-resolver.ts";
import * as T3ProjectFileLoader from "../../../src/project/t3-project/file-loader.ts";
import * as WorktreeSetupTracker from "../../../src/project/worktree/setup-tracker.ts";
import * as DocumentText from "../../../src/provider/document-text.ts";
import * as ProviderInstallationGate from "../../../src/provider/installation/gate.ts";
import * as ProviderInstanceRegistry from "../../../src/provider/instance-registry/index.ts";
import * as ProviderRegistry from "../../../src/provider/registry.ts";
import * as PullRequestProviderRegistry from "../../../src/pull-request/provider-registry.ts";
import * as PullRequestReadCache from "../../../src/pull-request/read-cache.ts";
import * as PullRequestService from "../../../src/pull-request/service.ts";
import * as DesktopTelemetryReceiver from "../../../src/resource-telemetry/desktop/telemetry-receiver.ts";
import * as HostResources from "../../../src/resource-telemetry/host-resources.ts";
import * as NativeTelemetryClient from "../../../src/resource-telemetry/native/telemetry-client.ts";
import * as ResourceAttribution from "../../../src/resource-telemetry/resource/attribution.ts";
import * as ResourceTelemetry from "../../../src/resource-telemetry/index.ts";
import * as ReviewService from "../../../src/review/service.ts";
import * as SecretResolver from "../../../src/secrets/resolver.ts";
import * as ServerLifecycleEvents from "../../../src/lifecycle-events.ts";
import * as ServerRuntimeStartup from "../../../src/runtime/startup.ts";
import * as ServerSettings from "../../../src/settings/index.ts";
import * as SourceControlBuiltInDrivers from "../../../src/source-control/built/in-drivers.ts";
import * as SourceControlProviderRegistry from "../../../src/source-control/provider-registry.ts";
import * as SourceControlRepositoryService from "../../../src/source-control/repository-service.ts";
import { layerTestAnalytics } from "../../../testkit/analytics-fixtures.ts";
import * as TerminalManager from "../../../src/terminal/manager.ts";
import * as TextGeneration from "../../../src/text-generation/index.ts";
import * as UsageLimitSources from "../../../src/usage/limit-sources.ts";
import * as GitVcsDriver from "../../../src/vcs/git/driver/index.ts";
import * as VcsAutomaticFetchInterval from "../../../src/vcs/automatic/fetch-interval.ts";
import * as VcsDriverRegistry from "../../../src/vcs/driver/registry.ts";
import * as VcsProcess from "../../../src/vcs/process.ts";
import * as VcsProjectConfig from "../../../src/vcs/project-config.ts";
import * as VcsStatusBroadcaster from "../../../src/vcs/status-broadcaster.ts";
import * as KnownWorkspaces from "../../../src/workspace/known-workspaces.ts";
import * as LayoutCommandApprovals from "../../../src/workspace/layout-command/approvals.ts";
import { layerThreadWorktreeRestore } from "../../../src/workspace/restore/missing-worktree.ts";
import * as TaskFolders from "../../../src/workspace/task/folders.ts";
import * as TaskFolderStore from "../../../src/workspace/task/folder-store.ts";
import * as WorkspaceEntries from "../../../src/workspace/entries.ts";
import * as WorkspacePaths from "../../../src/workspace/paths.ts";
import * as ProviderReplayHarness from "../../../testkit/provider/replay/harness.ts";
import { FLEET_PROJECT_IDENTITY } from "../../transfer-budget/v2/fixture.integration.ts";
import type { WireTransportMode } from "./report.integration.ts";

const CODEX_PROVIDER = ProviderDriverKind.make("codex");
const CLAUDE_PROVIDER = ProviderDriverKind.make("claudeAgent");

function makeBenchmarkProviderInstance(provider: ServerProvider): ProviderInstance {
  return {
    instanceId: provider.instanceId,
    driverKind: provider.driver,
    continuationIdentity: defaultProviderContinuationIdentity({
      driverKind: provider.driver,
      instanceId: provider.instanceId,
    }),
    displayName: provider.displayName,
    enabled: provider.enabled,
    snapshot: {
      resolveMaintenance: Effect.fn("wireBench.ProviderInstance.resolveMaintenance")(() =>
        Effect.succeed(
          makeManualOnlyProviderMaintenanceCapabilities({
            provider: provider.driver,
            packageName: null,
          }),
        ),
      ),
      getSnapshot: Effect.succeed(provider),
      refresh: Effect.succeed(provider),
      streamChanges: Stream.empty,
      applyUsageLimits: Effect.fn("wireBench.ProviderInstance.applyUsageLimits")(() => Effect.void),
    },
    snapshotForCwd: Effect.fn("wireBench.ProviderInstance.snapshotForCwd")(() =>
      Effect.die("snapshotForCwd is not exercised by wire benchmarks"),
    ),
    orchestrationAdapter: {
      instanceId: provider.instanceId,
      driver: provider.driver,
      getCapabilities: Effect.fn("wireBench.ProviderInstance.getCapabilities")(() =>
        Effect.succeed(CodexProviderCapabilities),
      ),
      planSelectionTransition: Effect.fn("wireBench.ProviderInstance.planSelectionTransition")(() =>
        Effect.succeed({ type: "apply_on_next_turn" as const }),
      ),
      openSession: Effect.fn("wireBench.ProviderInstance.openSession")(() =>
        Effect.die("openSession is not exercised by wire benchmarks"),
      ),
    },
    textGeneration: fromRunner("wire-benchmark", () =>
      Effect.die("textGeneration is not exercised by wire benchmarks"),
    ),
  };
}

interface WireBenchmarkServicesInput {
  readonly mode: WireTransportMode;
  readonly sessionSubject: string;
  readonly terminalCwd: string;
  readonly terminalManager: TerminalManager.TerminalManager["Service"];
  readonly initialProviders: ReadonlyArray<ServerProvider>;
  readonly providerChanges: Queue.Queue<ReadonlyArray<ServerProvider>>;
  readonly lateEditorsGate: Deferred.Deferred<void>;
  readonly lateRemoteTargetsGate: Deferred.Deferred<void>;
  readonly lateDirectEndpointsGate: Deferred.Deferred<void>;
  readonly getCurrentVcsLocalStatus: () => VcsStatusLocalResult;
  readonly getVcsRefStamp: () => string;
  readonly vcsRemoteStatus: VcsStatusRemoteResult;
  readonly telemetrySnapshots: ReadonlyArray<ResourceMonitorSnapshotEvent>;
  readonly fixedTelemetryClock: Clock.Clock;
  readonly prDiffFixture: PullRequestDiffResult;
  readonly reviewDiffFixture: ReviewDiffPreviewResult;
  readonly workspaceEntriesFixture: ReadonlyArray<ProjectEntry>;
  readonly benchEnvId: EnvironmentId;
  readonly benchWorkspaceRoot: string;
  readonly fixedTime: DateTime.Utc;
}

export function makeWireBenchmarkServicesLayer(input: WireBenchmarkServicesInput) {
  const dispatchRunId = RunId.make("bench-dispatch-run-1");
  const dispatchNodeId = NodeId.make("bench-dispatch-node-1");
  const dispatchUserItemId = TurnItemId.make("bench-dispatch-user-item-1");

  const benchmarkInstances = input.initialProviders
    .filter((provider) => provider.driver === CODEX_PROVIDER || provider.driver === CLAUDE_PROVIDER)
    .map(makeBenchmarkProviderInstance);

  const stageRoot = Layer.mergeAll(
    NodeCrypto.layer,
    FetchHttpClient.layer,
    SqlitePersistence.layerMemory,
    ServerConfigModule.layerTest(input.terminalCwd, {
      prefix: `t3-wire-bench-cfg-${input.mode}-`,
    }),
    ManagedPolicy.layerTest(),
    FeatureFlags.layer,
  ).pipe(Layer.provideMerge(NodeServices.layer));

  const stageHarness = Layer.mergeAll(
    ServerSecretStore.layer,
    ProviderReplayHarness.layerWithRegistry(
      { name: `wire-benchmark-${input.mode}` },
      ProviderAdapterRegistry.layerFromAdapters([]),
      { runEffectWorker: false, databaseLayer: SqlitePersistence.layerMemory },
    ),
  ).pipe(Layer.provideMerge(stageRoot));

  const stagePlatform = Layer.mergeAll(
    DesktopTelemetryReceiver.layerTest(),
    ProcessRunner.layer,
    WorkspacePaths.layer,
    T3ProjectFileLoader.layer,
    McpProviderSessions.layer,
    EventLoopMonitor.layer,
    ServerLifecycleEvents.layer,
    ThreadViewers.layer,
    CommandOutputHub.layer,
    WorktreeSetupTracker.layer,
    ProviderInstallationGate.layer,
    SourceControlRateLimit.layer,
    PullRequestReadCache.layer,
    VcsProjectConfig.layer,
    TaskFolderStore.layer,
    LayoutCommandApprovals.layer,
    Layer.succeed(
      VcsProcess.VcsProcess,
      VcsProcess.VcsProcess.of({
        run: Effect.fn("wireBench.VcsProcess.run")((proc) =>
          Effect.fail(
            new VcsProcessSpawnError({
              operation: proc.operation,
              command: proc.command,
              cwd: proc.cwd,
              cause: "No VCS subprocesses in wire benchmark",
            }),
          ),
        ),
      }),
    ),
  ).pipe(Layer.provideMerge(stageHarness));

  const stageBaseServices = Layer.mergeAll(
    Keybindings.layer,
    DocumentText.layer,
    OrchestrationEventStore.layer,
    OrchestrationCommandReceipts.layer,
    ProjectStore.layer,
    IdAllocator.layer,
    HostPowerMonitor.layer,
    GitVcsDriver.layer,
    PullRequestFilesViewed.layer,
    NativeTelemetryClient.layerTest({
      readHistory: () => Effect.succeed(input.telemetrySnapshots),
    }),
    ResourceAttribution.layer,
    BackgroundNotices.layer,
    layerTestAnalytics,
    Layer.effect(
      ProviderRegistry.ProviderRegistry,
      Effect.map(ProviderRegistry.ProviderRegistry, (base) =>
        ProviderRegistry.ProviderRegistry.of({
          ...base,
          getProviders: Effect.succeed(input.initialProviders),
          streamChanges: Stream.fromQueue(input.providerChanges),
        }),
      ),
    ).pipe(Layer.provide(ProviderRegistry.layerEmpty)),
    Layer.effect(
      ProviderInstanceRegistry.ProviderInstanceRegistry,
      Effect.map(ProviderInstanceRegistry.ProviderInstanceRegistry, (base) =>
        ProviderInstanceRegistry.ProviderInstanceRegistry.of({
          ...base,
          listInstances: Effect.succeed(benchmarkInstances),
        }),
      ),
    ).pipe(Layer.provide(ProviderInstanceRegistry.layerEmpty)),
    Layer.succeed(ServerEnvironment.ServerEnvironmentIdentity, {
      getEnvironmentId: Effect.succeed(input.benchEnvId),
    }),
    Layer.succeed(
      ServerEnvironment.ServerEnvironment,
      ServerEnvironment.ServerEnvironment.of({
        getEnvironmentId: Effect.succeed(input.benchEnvId),
        getDescriptor: Effect.succeed({
          environmentId: input.benchEnvId,
          label: "Wire Benchmark Host",
          platform: { os: "linux", arch: "x64", machine: "server" },
          serverVersion: "0.1.14",
          orchestrationProtocolVersion: ORCHESTRATION_PROTOCOL_VERSION,
          capabilities: {
            repositoryIdentity: true,
            connectionProbe: true,
            pullRequests: true,
            commandOutputStreaming: true,
            shellThreadFamilies: true,
            shellOlderSettled: true,
            providerWorkspaceSnapshotsOnDemand: true,
            environmentThemes: true,
          },
        }),
      }),
    ),
    Layer.succeed(TerminalManager.TerminalManager, input.terminalManager),
    Layer.succeed(
      HostResources.HostResources,
      HostResources.HostResources.of({
        read: Effect.succeed({
          sampledAt: 0,
          cpuUtilization: null,
          cpuCount: 1,
          availableMemoryBytes: 0,
          totalMemoryBytes: 0,
          diskFreeBytes: null,
          diskTotalBytes: null,
        }),
        pressure: Stream.never,
        readPressure: Effect.succeed(CALM_HOST_PRESSURE),
      }),
    ),
    Layer.succeed(
      ServerRuntimeStartup.ServerRuntimeStartup,
      ServerRuntimeStartup.ServerRuntimeStartup.of({
        awaitCommandReady: Effect.void,
        markHttpListening: Effect.void,
        enqueueCommand: Effect.fn("wireBench.ServerRuntimeStartup.enqueueCommand")(
          (effect) => effect,
        ),
      }),
    ),
    Layer.succeed(
      UsageLimitSources.UsageLimitSources,
      UsageLimitSources.UsageLimitSources.of({
        current: Effect.succeed([]),
        streamChanges: Stream.make([]),
        refresh: Effect.void,
        consumeResetCredit: Effect.fn("wireBench.UsageLimitSources.consumeResetCredit")(() =>
          Effect.succeed({ outcome: "noCredit" as const }),
        ),
      }),
    ),
    Layer.effect(
      ExternalLauncher.ExternalLauncher,
      Effect.map(ExternalLauncher.ExternalLauncher, (base) =>
        ExternalLauncher.ExternalLauncher.of({
          ...base,
          resolveAvailableEditors: Effect.fn("wireBench.ExternalLauncher.resolveAvailableEditors")(
            () =>
              Deferred.await(input.lateEditorsGate).pipe(
                Effect.as(["cursor", "vscode", "zed", "file-manager"] as const),
              ),
          ),
          resolveSettledAvailableEditors: Effect.fn(
            "wireBench.ExternalLauncher.resolveSettledAvailableEditors",
          )(() =>
            Deferred.await(input.lateEditorsGate).pipe(
              Effect.as(["cursor", "vscode", "zed", "file-manager"] as const),
            ),
          ),
          resolveFileManagerRevealKind: Effect.fn(
            "wireBench.ExternalLauncher.resolveFileManagerRevealKind",
          )(() => Effect.succeed("file-explorer" as const)),
          resolveSettledFileManagerRevealKind: Effect.fn(
            "wireBench.ExternalLauncher.resolveSettledFileManagerRevealKind",
          )(() => Effect.succeed("file-explorer" as const)),
        }),
      ),
    ).pipe(Layer.provide(ExternalLauncher.layer)),
    Layer.succeed(
      RemoteOpenTargets.RemoteOpenTargets,
      RemoteOpenTargets.RemoteOpenTargets.of({
        resolveTargets: Effect.fn("wireBench.RemoteOpenTargets.resolveTargets")(() =>
          Deferred.await(input.lateRemoteTargetsGate).pipe(
            Effect.as([{ kind: "mdns" as const, host: "bench.local" }]),
          ),
        ),
        resolveSettledTargets: Effect.fn("wireBench.RemoteOpenTargets.resolveSettledTargets")(() =>
          Deferred.await(input.lateRemoteTargetsGate).pipe(
            Effect.as([{ kind: "mdns" as const, host: "bench.local" }]),
          ),
        ),
      }),
    ),
    Layer.succeed(
      DirectEndpoints.DirectEndpoints,
      DirectEndpoints.DirectEndpoints.of({
        resolveAvailable: Effect.fn("wireBench.DirectEndpoints.resolveAvailable")(() =>
          Effect.succeed([{ kind: "lan" as const, httpBaseUrl: "http://127.0.0.1:3773/" }]),
        ),
        resolve: Effect.fn("wireBench.DirectEndpoints.resolve")(() =>
          Deferred.await(input.lateDirectEndpointsGate).pipe(
            Effect.as([
              { kind: "lan" as const, httpBaseUrl: "http://127.0.0.1:3773/" },
              { kind: "tailnet" as const, httpBaseUrl: "https://bench.ts.net/" },
            ]),
          ),
        ),
      }),
    ),
  ).pipe(Layer.provideMerge(stagePlatform));

  const stageVcsAndSettings = Layer.mergeAll(
    ServerSettings.layer,
    CommandReceiptStore.layerFromApplicationReceipts,
    VcsDriverRegistry.layer,
    Layer.effect(
      SessionStore.SessionStore,
      Effect.map(SessionStore.SessionStore, (base) =>
        SessionStore.SessionStore.of({
          ...base,
          markConnected: Effect.fn("wireBench.SessionStore.markConnected")(() => Effect.void),
          markDisconnected: Effect.fn("wireBench.SessionStore.markDisconnected")(() => Effect.void),
          awaitInvalidation: Effect.fn("wireBench.SessionStore.awaitInvalidation")(
            () => Effect.never,
          ),
        }),
      ),
    ).pipe(Layer.provide(SessionStore.layer)),
    PairingGrantStore.layer,
    Layer.effect(
      ResourceTelemetry.ResourceTelemetry,
      Effect.map(ResourceTelemetry.ResourceTelemetry, (service) =>
        ResourceTelemetry.ResourceTelemetry.of({
          ...service,
          readHistory: Effect.fn("wireBench.ResourceTelemetry.readHistory")((req) =>
            service
              .readHistory(req)
              .pipe(Effect.provideService(Clock.Clock, input.fixedTelemetryClock)),
          ),
        }),
      ),
    ).pipe(Layer.provide(ResourceTelemetry.layer)),
  ).pipe(Layer.provideMerge(stageBaseServices));

  const stageAuthAndDrivers = Layer.mergeAll(
    SecretResolver.layer,
    BackgroundPolicy.layer,
    LegacyV1ThreadImporter.layer,
    SourceControlBuiltInDrivers.layer,
    PullRequestProviderRegistry.layer,
    RepositoryIdentityResolver.layer,
    ProjectFaviconResolver.layer,
    Layer.effect(
      EnvironmentTheme.EnvironmentThemeService,
      Effect.map(EnvironmentTheme.EnvironmentThemeService, (base) =>
        EnvironmentTheme.EnvironmentThemeService.of({
          ...base,
          streamChanges: Stream.never,
        }),
      ),
    ).pipe(Layer.provide(EnvironmentTheme.layer)),
    HomeWidgets.layer,
    Layer.effect(
      EnvironmentAuth.EnvironmentAuth,
      Effect.map(EnvironmentAuth.EnvironmentAuth, (base) =>
        EnvironmentAuth.EnvironmentAuth.of({
          ...base,
          getDescriptor: Effect.fn("wireBench.EnvironmentAuth.getDescriptor")(() =>
            Effect.succeed({
              policy: "loopback-browser",
              bootstrapMethods: [],
              sessionMethods: ["browser-session-cookie"],
              sessionCookieName: "wire-bench-session",
            }),
          ),
          authenticateWebSocketUpgrade: Effect.fn(
            "wireBench.EnvironmentAuth.authenticateWebSocketUpgrade",
          )(() =>
            Effect.succeed({
              sessionId: AuthSessionId.make(`wire-bench-${input.mode}`),
              subject: input.sessionSubject,
              method: "bearer-access-token",
              scopes: [...AuthEnvironmentScope.literals],
            }),
          ),
        }),
      ),
    ).pipe(Layer.provide(EnvironmentAuth.layer)),
  ).pipe(Layer.provideMerge(stageVcsAndSettings));

  const stageGitAndEnrichment = Layer.mergeAll(
    CheckpointStore.layer,
    SourceControlProviderRegistry.layer,
    Layer.effect(
      GitWorkflowService.GitWorkflowService,
      Effect.map(GitWorkflowService.GitWorkflowService, (base) =>
        GitWorkflowService.GitWorkflowService.of({
          ...base,
          localStatus: Effect.fn("wireBench.GitWorkflow.localStatus")(() =>
            Effect.sync(input.getCurrentVcsLocalStatus),
          ),
          repositoryRoot: Effect.fn("wireBench.GitWorkflow.repositoryRoot")(() =>
            Effect.succeed(input.benchWorkspaceRoot),
          ),
          currentBranch: Effect.fn("wireBench.GitWorkflow.currentBranch")(() =>
            Effect.sync(() => input.getCurrentVcsLocalStatus().refName),
          ),
          readStatusRefreshRefs: Effect.fn("wireBench.GitWorkflow.readStatusRefreshRefs")(() =>
            Effect.sync(input.getVcsRefStamp),
          ),
          readStatusPoll: Effect.fn("wireBench.GitWorkflow.readStatusPoll")((_cwd, branch) =>
            Effect.sync(() => ({
              inputStamp: input.getVcsRefStamp(),
              inputStampAfterLookup: Effect.succeed(input.getVcsRefStamp()),
              refsGeneration: 1,
              details: {
                isRepo: true,
                branch,
                hasPrimaryRemote: true,
                defaultBranch: "main",
                isDefaultBranch: false,
                upstreamRef: "origin/feat/wire-transfer-benchmarks",
                hasUpstream: true,
                aheadCount: 4,
                behindCount: 0,
                aheadOfDefaultCount: 4,
              },
            })),
          ),
          readRefSnapshot: Effect.fn("wireBench.GitWorkflow.readRefSnapshot")(() =>
            Effect.sync(() => `${input.getVcsRefStamp()}\0wt`),
          ),
          upstreamDivergence: Effect.fn("wireBench.GitWorkflow.upstreamDivergence")(() =>
            Effect.succeed({
              refName: "feat/wire-transfer-benchmarks",
              aheadCount: 4,
              behindCount: 0,
              details: {
                isRepo: true,
                hasPrimaryRemote: true,
                defaultBranch: "main",
                isDefaultBranch: false,
                branch: "feat/wire-transfer-benchmarks",
                upstreamRef: "origin/feat/wire-transfer-benchmarks",
                hasUpstream: true,
                aheadCount: 4,
                behindCount: 0,
                aheadOfDefaultCount: 4,
              },
            }),
          ),
          remoteStatus: Effect.fn("wireBench.GitWorkflow.remoteStatus")(() =>
            Effect.succeed(input.vcsRemoteStatus),
          ),
          invalidateLocalStatus: Effect.fn("wireBench.GitWorkflow.invalidateLocalStatus")(
            () => Effect.void,
          ),
          invalidateRemoteStatus: Effect.fn("wireBench.GitWorkflow.invalidateRemoteStatus")(
            () => Effect.void,
          ),
          invalidateStatus: Effect.fn("wireBench.GitWorkflow.invalidateStatus")(() => Effect.void),
          headPath: Effect.fn("wireBench.GitWorkflow.headPath")(() => Effect.succeed(null)),
        }),
      ),
    ).pipe(Layer.provide(GitWorkflowService.layerGitOnly)),
    Layer.effect(
      ProjectEnrichmentService.ProjectEnrichmentService,
      Effect.gen(function* () {
        const base = yield* ProjectEnrichmentService.ProjectEnrichmentService;
        const changes = yield* PubSub.unbounded<ProjectEnrichmentService.ProjectEnrichmentChange>();
        const available: ProjectEnrichmentService.ProjectEnrichment = {
          repositoryIdentity: FLEET_PROJECT_IDENTITY,
          faviconPath: null,
          repositoryIdentityResolved: true,
        };
        return ProjectEnrichmentService.ProjectEnrichmentService.of({
          ...base,
          peek: Effect.fn("wireBench.ProjectEnrichment.peek")(() => Effect.succeed(available)),
          request: Effect.fn("wireBench.ProjectEnrichment.request")(() => Effect.void),
          getAvailable: Effect.fn("wireBench.ProjectEnrichment.getAvailable")(() =>
            Effect.succeed(available),
          ),
          readRepositoryIdentity: Effect.fn("wireBench.ProjectEnrichment.readRepositoryIdentity")(
            () => Effect.succeed(FLEET_PROJECT_IDENTITY),
          ),
          invalidate: Effect.fn("wireBench.ProjectEnrichment.invalidate")(() => Effect.void),
          refreshRepositoryIdentity: Effect.fn(
            "wireBench.ProjectEnrichment.refreshRepositoryIdentity",
          )(() => Effect.void),
          subscribeChanges: PubSub.subscribe(changes),
        });
      }),
    ).pipe(Layer.provide(ProjectEnrichmentService.layer)),
  ).pipe(Layer.provideMerge(stageAuthAndDrivers));

  const stageProjectsAndWorkspaces = Layer.mergeAll(
    ProjectService.layer,
    SourceControlRepositoryService.layer,
    TaskFolders.layer,
    KnownWorkspaces.layer,
    Layer.effect(
      WorkspaceEntries.WorkspaceEntries,
      Effect.map(WorkspaceEntries.WorkspaceEntries, (base) =>
        WorkspaceEntries.WorkspaceEntries.of({
          ...base,
          list: Effect.fn("wireBench.WorkspaceEntries.list")(() =>
            Effect.succeed({ entries: input.workspaceEntriesFixture, truncated: false }),
          ),
        }),
      ),
    ).pipe(Layer.provide(WorkspaceEntries.layer)),
  ).pipe(Layer.provideMerge(stageGitAndEnrichment));

  const stageProjectDerived = Layer.mergeAll(
    ProjectCloneTracker.layer,
    ProjectSetupScriptRunner.layer,
    TextGeneration.layer,
    Layer.effect(
      ManagedProjectFolders.ManagedProjectFolders,
      Effect.map(ManagedProjectFolders.ManagedProjectFolders, (base) =>
        ManagedProjectFolders.ManagedProjectFolders.of({
          ...base,
          scratchRoot: Effect.succeedNone,
          namedProjectsRoot: input.terminalCwd,
        }),
      ),
    ).pipe(Layer.provide(ManagedProjectFolders.layer)),
    Layer.effect(
      PullRequestService.PullRequestService,
      Effect.map(PullRequestService.PullRequestService, (base) =>
        PullRequestService.PullRequestService.of({
          ...base,
          diff: Effect.fn("wireBench.PullRequestService.diff")(() =>
            Effect.succeed(input.prDiffFixture),
          ),
        }),
      ),
    ).pipe(Layer.provide(PullRequestService.layer)),
    Layer.effect(
      ReviewService.ReviewService,
      Effect.map(ReviewService.ReviewService, (base) =>
        ReviewService.ReviewService.of({
          ...base,
          getDiffPreview: Effect.fn("wireBench.ReviewService.getDiffPreview")(() =>
            Effect.succeed(input.reviewDiffFixture),
          ),
        }),
      ),
    ).pipe(Layer.provide(ReviewService.layer)),
    Layer.effect(
      ThreadManagementService.ThreadManagementService,
      Effect.gen(function* () {
        const base = yield* ThreadManagementService.ThreadManagementService;
        const sink = yield* EventSink.EventSinkV2;
        return ThreadManagementService.ThreadManagementService.of({
          ...base,
          dispatch: Effect.fn("wireBench.ThreadManagement.dispatch")((command) => {
            if (command.type === "message.dispatch") {
              const providerInstanceId = ProviderInstanceId.make(CODEX_PROVIDER);
              const modelSelection = command.modelSelection ?? {
                instanceId: providerInstanceId,
                model: "gpt-5.4",
              };
              const common = {
                threadId: command.threadId,
                runId: dispatchRunId,
                nodeId: dispatchNodeId,
                driver: CODEX_PROVIDER,
                providerInstanceId,
                occurredAt: input.fixedTime,
              };
              return sink
                .write({
                  events: [
                    {
                      ...common,
                      id: EventId.make(`bench-dispatch-run:${command.commandId}`),
                      type: "run.created",
                      payload: {
                        id: dispatchRunId,
                        threadId: command.threadId,
                        ordinal: 2,
                        providerInstanceId,
                        modelSelection,
                        providerThreadId: null,
                        userMessageId: command.messageId,
                        rootNodeId: dispatchNodeId,
                        activeAttemptId: null,
                        status: "running",
                        requestedAt: input.fixedTime,
                        startedAt: input.fixedTime,
                        completedAt: null,
                        checkpointId: null,
                        contextHandoffId: null,
                      },
                    },
                    {
                      ...common,
                      id: EventId.make(`bench-dispatch-msg:${command.commandId}`),
                      type: "message.updated",
                      payload: {
                        id: command.messageId,
                        threadId: command.threadId,
                        runId: dispatchRunId,
                        nodeId: dispatchNodeId,
                        role: "user",
                        text: command.text,
                        attachments: [],
                        streaming: false,
                        createdAt: input.fixedTime,
                        updatedAt: input.fixedTime,
                        createdBy: "user",
                        creationSource: "web",
                      },
                    },
                    {
                      ...common,
                      id: EventId.make(`bench-dispatch-item:${command.commandId}`),
                      type: "turn-item.updated",
                      payload: {
                        id: dispatchUserItemId,
                        type: "user_message",
                        createdBy: "user",
                        creationSource: "web",
                        inputIntent: "turn_start",
                        threadId: command.threadId,
                        runId: dispatchRunId,
                        nodeId: dispatchNodeId,
                        providerThreadId: null,
                        providerTurnId: null,
                        nativeItemRef: null,
                        parentItemId: null,
                        ordinal: 1,
                        status: "completed",
                        title: null,
                        messageId: command.messageId,
                        text: command.text,
                        attachments: [],
                        startedAt: input.fixedTime,
                        completedAt: input.fixedTime,
                        updatedAt: input.fixedTime,
                      },
                    },
                  ],
                })
                .pipe(
                  Effect.map((stored) => ({
                    sequence: stored.at(-1)?.sequence ?? 1,
                    storedEvents: stored,
                  })),
                  Effect.orDie,
                );
            }
            return Effect.succeed({ sequence: 1, storedEvents: [] });
          }),
        });
      }),
    ).pipe(Layer.provide(ThreadManagementService.layerWithLegacyImporter)),
  ).pipe(Layer.provideMerge(stageProjectsAndWorkspaces));

  return Layer.mergeAll(
    ThreadLaunchService.layer,
    layerThreadWorktreeRestore,
    VcsStatusBroadcaster.layer.pipe(
      Layer.provide(
        Layer.succeed(
          VcsAutomaticFetchInterval.VcsAutomaticFetchInterval,
          Effect.succeed(Duration.hours(1)),
        ),
      ),
    ),
  ).pipe(Layer.provideMerge(stageProjectDerived));
}
