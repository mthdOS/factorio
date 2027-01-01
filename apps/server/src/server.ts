import * as ProviderEventLoggers from "@t3tools/provider-core/server/provider/event-loggers";
import * as DatabaseMigrationProgress from "./persistence/database/migration/progress.ts";
import * as Random from "effect/Random";
import * as EnvironmentKeys from "./cloud/environment-keys.ts";
import * as AssetSigner from "./assets/signer.ts";
import * as WorkspacePreviewRevisions from "./assets/workspace/preview-revisions.ts";
import * as DatabaseStorage from "./persistence/database/storage.ts";
import * as StorageCleanup from "./storage-cleanup.ts";
import * as PullRequestSyncReactor from "./orchestration-v2/pull-request/sync-reactor.ts";
import * as PullRequestWatchReactor from "./orchestration-v2/pull-request/watch/reactor.ts";
import * as DelegatedTaskQuestionReactor from "./orchestration-v2/delegated-task/question-reactor.ts";
import * as MilestoneHub from "./milestones/hub.ts";
import * as OrchestrationMilestones from "./milestones/orchestration-milestones.ts";
// Effect wraps this raw Node HTTP server after its startup and write-error guards attach.
// oxlint-disable effecttsgo/node-builtin-import
import * as NodeHttp from "node:http";

import * as NodeHttpServer from "@effect/platform-node/NodeHttpServer";
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import type { RepositoryIdentity } from "@t3tools/contracts/environment";
import { EnvironmentHttpApi } from "@t3tools/contracts/environment/http";
import { isAgentMcpServerOff } from "@t3tools/shared/agent/tools";
import * as FeatureFlags from "@t3tools/shared/feature-flags";
import * as HostProcess from "@t3tools/shared/host/process";
import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Exit from "effect/Exit";
import * as Option from "effect/Option";
import * as Ref from "effect/Ref";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";
import * as FetchHttpClient from "effect/http/FetchHttpClient";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";

import * as BackgroundNotices from "./background/notices.ts";
import * as UncleanExitNotice from "./background/unclean/exit-notice.ts";
import * as BackgroundPolicy from "./background/policy.ts";
import * as HostPowerMonitor from "./background/host/power-monitor.ts";
import * as KeepAwake from "./background/keep-awake.ts";
import * as ServerConfig from "./config.ts";
import { withRootRequestSpans, withUntracedRequests } from "./http/index.ts";
import * as ServerHttp from "./http/index.ts";
import {
  exemptLongUploadsFromRequestTimeout,
  guardHttpResponseWriteErrors,
  keepIdleConnections,
  rejectRequestsUntilServing,
} from "./http/response/error-guard.ts";
import { claimLoopback, needsLoopbackClaim } from "./loopback-claim.ts";
import * as Ws from "./ws.ts";
import * as AgentScopeLive from "./process/agent-scope.ts";
import * as ExternalLauncher from "./process/external-launcher.ts";
import * as AsarSafeFileSystem from "./asar-safe/file-system.ts";
import * as ProcessLauncher from "./process/launcher.ts";
import * as SpawnWorker from "./process/spawn/worker.ts";
import * as NodePtyAdapter from "./terminal/node-pty/adapter.ts";
import * as PullRequestHttp from "./pull-request/http.ts";
import * as PreviewHttp from "./preview/http.ts";
import * as ThreadBrowser from "./preview/thread-browser.ts";
import * as SpeechCleanupTagger from "./speech/cleanup/tagger.ts";
import * as SpeechModelStore from "./speech/model/store.ts";
import * as LocalSpeechSynthesis from "./speech/local/synthesis/index.ts";
import * as MathSpeech from "./speech/math-speech.ts";
import * as SpeechAligner from "./speech/aligner.ts";
import * as SpeechService from "./speech/service.ts";
import * as CloudSpeech from "./speech/cloud-speech.ts";
import { speechHttpApiLayer } from "./speech/http.ts";
import * as OpenRouterSignIn from "./speech/open-router/sign-in.ts";
import { speechStreamRouteLayer } from "./speech/stream.ts";
import * as SpeechSynthesisStreams from "./speech/synthesis/streams.ts";
import * as PullRequestProviderRegistry from "./pull-request/provider-registry.ts";
import * as PullRequestService from "./pull-request/service.ts";
import * as IssueService from "./issue/service.ts";
import * as IssueTrackerConnections from "./issue/tracker/connections.ts";
import * as IssueTrackerBindings from "./persistence/issue/tracker-bindings.ts";
import * as IssueTrackerRegistry from "./issue/tracker/registry.ts";
import * as SqlitePersistence from "./persistence/sqlite.ts";
import * as PullRequestFilesViewed from "./persistence/pull-request/files-viewed.ts";
import * as PullRequestReviewGuides from "./persistence/pull-request/review-guides.ts";
import * as PullRequestReviewGuideService from "./pull-request/review/guide/service.ts";
import * as ServerLifecycleEvents from "./lifecycle-events.ts";
import * as AnalyticsService from "./telemetry/analytics-service.ts";
import * as ErrorTelemetry from "./telemetry/error-telemetry.ts";
import * as ProviderTelemetry from "./telemetry/provider/telemetry.ts";
import * as DelegatedTaskAnalytics from "./telemetry/delegated/task-analytics.ts";
import * as ProviderUsageAnalytics from "./telemetry/provider/usage-analytics.ts";
import * as ModelManifest from "./provider/model-manifest.ts";
import * as ResetCreditCoordinator from "./provider/reset/credit-coordinator.ts";
import * as EventNdjsonLogger from "./provider/event/ndjson-logger.ts";
import * as ProviderLatestVersions from "@t3tools/provider-core/server/provider/latest-versions";
import * as McpProviderSessions from "@t3tools/provider-core/server/mcp/provider-sessions";
import * as OpenCodeRuntime from "@t3tools/provider-opencode/server/opencode/runtime";
import * as OpenCodeServerLedger from "@t3tools/provider-opencode/server/opencode/ledger";
import * as ProviderHostLive from "./provider/host/live.ts";
import * as ProviderAutoUpdate from "./provider/auto-update.ts";
import * as ProviderMaintenanceRunner from "./provider/maintenance/runner.ts";
import * as DocumentText from "./provider/document-text.ts";
import * as AcpRegistrySupport from "@t3tools/provider-acp-registry/server/acp-registry/support";
import * as CheckpointDiffQuery from "./checkpointing/checkpoint/diff-query.ts";
import * as NativeChildWorkQuery from "./orchestration-v2/native-child/work-query.ts";
import * as ThreadCommandExecutor from "./orchestration-v2/thread/command-executor.ts";
import * as CheckpointStore from "./checkpointing/checkpoint/store.ts";
import * as SourceControlBuiltInDrivers from "./source-control/built/in-drivers.ts";
import * as SourceControlSignIn from "./source-control/sign-in.ts";
import { sourceControlDefinitions } from "./source-control/definitions.ts";
import * as TextGeneration from "./text-generation/index.ts";
import * as SecretCheck from "./secrets/check.ts";
import * as SecretResolver from "./secrets/resolver.ts";
import * as ProviderInstanceRegistryHydration from "./provider/instance-registry/hydration.ts";
import * as ProviderHostPathWatcher from "./provider/host/path-watcher.ts";
import * as ProjectSettingsOverrideSweep from "./provider/project-settings/override-sweep.ts";
import * as TerminalManager from "./terminal/manager.ts";
import * as ProviderSignIn from "./provider/sign-in.ts";
import * as McpHttpServer from "./mcp/http-server.ts";
import * as PeerForwarding from "./peer/forwarding.ts";
import * as RemoteDelegation from "./peer/remote/delegation.ts";
import * as PeerClientPairing from "./peer/client-pairing.ts";
import * as PeerClientPairingHttp from "./peer/http.ts";
import * as PeerLinkRequests from "./peer/link/requests.ts";
import * as HandoffGit from "./peer/handoff/git.ts";
import * as HandoffImport from "./peer/handoff/import.ts";
import * as ThreadHandoff from "./peer/handoff/thread-handoff.ts";
import * as PeerLinks from "./peer/links.ts";
import * as PeerMcpClient from "./peer/mcp-client.ts";
import * as PeerThreadRelay from "./peer/thread-relay.ts";
import * as McpSessionRegistry from "./mcp/session-registry.ts";
import * as McpClientOAuth from "./mcp/client/oauth.ts";
import * as CommandRelay from "./mcp/command-relay.ts";
import * as McpGateway from "./mcp/gateway/index.ts";
import * as AgentMcpServers from "./mcp/agent/mcp-servers.ts";
import * as McpServerIcons from "./mcp/icons.ts";
import * as McpSignInNotices from "./mcp/sign/in-notices.ts";
import * as McpGatewayHttp from "./mcp/gateway/http.ts";
import * as PreviewAutomationBroker from "./mcp/preview/automation-broker.ts";
import * as DeviceService from "./device/service.ts";
import * as DeviceHubProxy from "./device/hub/proxy.ts";
import * as PreviewManager from "./preview/manager.ts";
import * as PortScanner from "./preview/port-scanner.ts";
import * as PreviewTunnel from "./preview/tunnel.ts";
import * as ServerBrowser from "./preview/browser/server-browser.ts";
import * as PreviewAgentActivity from "./preview/agent-activity.ts";
import * as DesktopBrowserChannel from "./preview/desktop/browser-channel.ts";
import * as ServerBrowserStream from "./preview/browser/stream.ts";
import * as PreviewBrowser from "./preview/browser/preview-browser.ts";
import * as ProcessRunner from "./process-runner.ts";
import * as GitManager from "./git/manager.ts";
import * as EnvironmentTheme from "./environment-theme.ts";
import * as HomeWidgets from "./home-widgets.ts";
import * as Keybindings from "./keybindings.ts";
import * as ServerRuntimeStartup from "./runtime/startup.ts";
import * as ServerOwnership from "./ownership.ts";
import * as AgentAwarenessRelay from "./relay/agent/awareness-relay.ts";
import { hasCloudPublicConfig } from "./cloud/public-config.ts";
import * as ServerSettings from "./settings/index.ts";
import * as ManagedLimits from "./policy/managed/limits.ts";
import * as ManagedPolicy from "./policy/managed/policy.ts";
import * as ProjectEnrichmentService from "./project/enrichment-service.ts";
import * as NativeAppIconResolver from "./assets/native-app/icon-resolver.ts";
import * as AntigravityInstallation from "./provider/antigravity/installation.ts";
import * as ProviderInstallation from "./provider/installation/index.ts";
import * as VendorCliInstallation from "./provider/vendor/cli-installation.ts";
import * as CodexInstallation from "./provider/codex/installation.ts";
import * as OpenCodeInstallation from "./provider/opencode-installation.ts";
import * as ProviderInstallationGate from "./provider/installation/gate.ts";
import * as ProviderInstanceRegistry from "./provider/instance-registry/index.ts";
import * as ProviderAdapterRegistry from "./orchestration-v2/provider/adapter-registry.ts";
import * as ProviderRegistry from "./provider/registry.ts";
import * as ProviderUsageLimitsIngestion from "./provider/usage/limits-ingestion.ts";
import * as UsageLimitSources from "./usage/limit-sources.ts";
import * as ProjectFaviconResolver from "./project/favicon-resolver.ts";
import * as T3ProjectFileLoader from "./project/t3-project/file-loader.ts";
import * as RepositoryIdentityResolver from "./project/repository/identity-resolver.ts";
import * as WorkspaceEntries from "./workspace/entries.ts";
import * as WorkspaceFolders from "./workspace/folders.ts";
import * as LayoutCommandApprovals from "./workspace/layout-command/approvals.ts";
import * as LayoutCommandApprovalWrites from "./workspace/layout-command/approval-writes.ts";
import * as TaskFolders from "./workspace/task/folders.ts";
import * as TaskFolderStore from "./workspace/task/folder-store.ts";
import * as KnownWorkspaces from "./workspace/known-workspaces.ts";
import * as WorkspaceFileSystem from "./workspace/file/system.ts";
import * as WorkspacePaths from "./workspace/paths.ts";
import * as GitVcsDriver from "./vcs/git/driver/index.ts";
import * as VcsAutomaticFetchInterval from "./vcs/automatic/fetch-interval.ts";
import * as VcsDriverRegistry from "./vcs/driver/registry.ts";
import * as VcsProjectConfig from "./vcs/project-config.ts";
import * as VcsProcess from "./vcs/process.ts";
import * as VcsProvisioningService from "./vcs/provisioning-service.ts";
import * as VcsStatusBroadcaster from "./vcs/status-broadcaster.ts";
import * as ProjectCloneTracker from "./project/clone-tracker.ts";
import * as GitWorkflowService from "./git/workflow-service.ts";
import * as ReviewService from "./review/service.ts";
import * as SourceControlProviderRegistry from "./source-control/provider-registry.ts";
import * as PullRequestReadCache from "./pull-request/read-cache.ts";
import * as SourceControlRateLimit from "@t3tools/source-control-core/server/source-control/rate-limit";
import * as SourceControlRepositoryService from "./source-control/repository-service.ts";
import * as WorktreeSetupTracker from "./project/worktree/setup-tracker.ts";
import * as Observability from "./observability/index.ts";
import * as HeapSnapshot from "./observability/heap/snapshot.ts";
import * as EventLoopMonitor from "./observability/event/loop-monitor.ts";
import * as ServerEnvironment from "./environment/index.ts";
import * as DirectEndpoints from "./environment/direct/endpoints.ts";
import * as PrivateNetworkListener from "./environment/private/network-listener.ts";
import * as RemoteOpenTargets from "./environment/remote/open-targets.ts";
import * as AuthHttp from "./auth/http.ts";
import * as ReplayMarkers from "./auth/replay-markers.ts";
import * as ServerSecretStore from "./auth/secret-store.ts";
import * as CodexManagedTokenBroker from "./provider/codex/managed/token/broker.ts";
import * as WebhookRoute from "./scheduled-tasks/webhook/route.ts";
import * as RelayDeliveryProof from "./scheduled-tasks/relay/delivery-proof.ts";
import * as HeldHooksWaker from "./relay/held/hooks-waker.ts";
import * as McpOAuth from "./auth/mcp-oauth/index.ts";
import * as McpOAuthHttp from "./auth/mcp-oauth/http.ts";
import { relayHookBaseUrl, ScheduledTaskWebhookOrigin } from "./scheduled-tasks/service.ts";
import {
  CLOUD_ENDPOINT_RUNTIME_CONFIG,
  decodeRuntimeConfig,
  RELAY_URL_SECRET,
} from "./cloud/config.ts";
import * as EnvironmentAuth from "./auth/environment-auth/index.ts";
import * as EnvironmentAuthPolicy from "./auth/environment-auth/policy.ts";
import * as CloudHttp from "./cloud/http.ts";
import * as GuestHttp from "./guest/http.ts";
import * as LinkThreadHttp from "./peer/link/thread-http.ts";
import * as CloudLink from "./cloud/link/index.ts";
import * as HostEnrollment from "./cloud/host-enrollment.ts";
import * as ConnectReachability from "./cloud/connect-reachability.ts";
import { pendingServiceUpdateExists } from "./cloud/update-handoff.ts";
import * as RelayTracing from "./cloud/relay/tracing.ts";
import * as CloudManagedEndpointRuntime from "./cloud/managed/endpoint-runtime.ts";
import * as RelayClientLedger from "./cloud/relay/client-ledger.ts";
import {
  MANAGED_TUNNEL_FIRST_REGISTRATION_JITTER,
  makeManagedTunnelRecovery,
  managedTunnelStartupAction,
  retryDesiredLinkReconcile,
  retryManagedTunnelRegistration,
  watchManagedTunnelOrigin,
} from "./cloud/managed/tunnel-startup.ts";
import * as CloudCliTokenManager from "./cloud/cli/token-manager.ts";
import * as CloudCliState from "./cloud/cli/state.ts";
import * as ServerSelfUpdate from "./cloud/self-update.ts";
import * as DesktopAppUpdate from "./desktop-update/desktop/app-update.ts";
import * as ServiceLauncherClient from "./cloud/service/launcher-client.ts";
import * as ProcessDiagnostics from "./diagnostics/process/diagnostics.ts";
import * as HistoryReads from "./diagnostics/history-reads.ts";
import * as HostResources from "./resource-telemetry/host-resources.ts";
import * as ProcessResourceMonitor from "./diagnostics/process/resource-monitor.ts";
import * as TraceDiagnostics from "./diagnostics/trace-diagnostics.ts";
import * as TriageService from "./triage/service.ts";
import * as DesktopTelemetryReceiver from "./resource-telemetry/desktop/telemetry-receiver.ts";
import * as NativeTelemetryClient from "./resource-telemetry/native/telemetry-client.ts";
import * as ResourceAttribution from "./resource-telemetry/resource/attribution.ts";
import * as ResourceMonitorBinary from "./resource-telemetry/resource/monitor-binary.ts";
import * as ProcessGroupMetrics from "./resource-telemetry/process/group-metrics.ts";
import * as ResourceTelemetry from "./resource-telemetry/index.ts";
import * as AntigravityUsage from "./provider/drivers/antigravity/usage/index.ts";
import * as MuseUsageHome from "@t3tools/provider-muse/server/muse/usage-home";
import * as CursorAccountReader from "@t3tools/provider-cursor/server/cursor/account-reader";
import * as CursorUsageAccounts from "@t3tools/provider-cursor/server/cursor/usage-accounts";
import * as UsageService from "./usage/service.ts";
import * as CodexUsageHistory from "./usage/codex/history.ts";
import * as RuntimeLayer from "./orchestration-v2/runtime/layer.ts";
import * as ThreadViewers from "./orchestration-v2/thread/viewers.ts";
import * as WorkflowForge from "./workflows/forge/index.ts";
import * as ProjectStore from "./orchestration-v2/project/store.ts";
import * as ThreadSearch from "./orchestration-v2/thread/search.ts";
import * as PendingSettleScripts from "./orchestration-v2/pending/settle-scripts.ts";
import * as ThreadSettlementService from "./orchestration-v2/thread/settlement-service.ts";
import * as IdleCompactionService from "./orchestration-v2/idle-compaction/service.ts";
import { OrchestratorV2 } from "./orchestration-v2/orchestrator.ts";
import * as BackgroundCompactionService from "./orchestration-v2/background-compaction/service.ts";
import * as ThreadPullRequestService from "./orchestration-v2/thread/pull/request-service.ts";
import * as ThreadIssueService from "./orchestration-v2/thread/issue-service.ts";
import * as RunFinalizationService from "./orchestration-v2/run/finalization-service.ts";
import * as ProjectionMaintenance from "./orchestration-v2/projection/maintenance.ts";
import * as ProjectionStoreV2 from "./orchestration-v2/projection/store.ts";
import * as IdAllocator from "@t3tools/provider-core/server/id-allocator";
import { makePersistedServerRuntimeState } from "./runtime/state.ts";
import { closeNonPrivateNetworkConnections, loopbackUrlHostForAddress } from "./startup/access.ts";
import * as OrchestrationHttp from "./orchestration-v2/http.ts";
import * as ProjectHttp from "./project/http.ts";
import * as NetService from "@t3tools/shared/net";
import * as RelayClient from "@t3tools/shared/relay/client";
import { manageTailscaleServe } from "@t3tools/tailscale";
import * as ServerActivation from "./activation.ts";
import {
  isProductFeatureShown,
  productFeatureLayer,
  productHttpRoutesLayer,
  whenProductFeature,
  whenProductFeatureOr,
} from "./product/index.ts";
import { hiddenMcpOAuthLayer, hiddenWebhooksLayer } from "./product/hidden/http-groups.ts";
import * as UserInstructions from "./provider/user/instructions.ts";
import * as FreeAgentSetup from "./provider/free/agent-setup.ts";
import { cutoverV1OnServerStart } from "./upcomputer-cutover/v1-cutover.ts";

// Escaped MCP handoff provenance can exceed find-my-way's 100-character segment default.
const HTTP_ROUTER_CONFIG = {
  maxParamLength: 512,
} as const;

// Skip Effect's default 20 s grace; WebSocket scope finalizers already close connections gracefully.
const HTTP_PREEMPTIVE_SHUTDOWN_GRACE_MS = 0;
const layerResourceAttribution = ResourceAttribution.layer;
const layerApplicationObservability = Observability.layer.pipe(
  Layer.provideMerge(layerResourceAttribution),
);

// Share rotation state so driver loggers cannot race.
const layerProviderEventLoggers = Layer.effect(
  ProviderEventLoggers.ProviderEventLoggers,
  Effect.gen(function* () {
    const { providerEventLogPath } = yield* ServerConfig.ServerConfig;
    const attribution = yield* ResourceAttribution.ResourceAttribution;
    const store = yield* EventNdjsonLogger.makeEventNdjsonLogStore(providerEventLogPath, {
      attribution,
    }).pipe(
      Effect.catch((error) =>
        Effect.logWarning(error.message, { error }).pipe(
          Effect.annotateLogs({ scope: "provider-observability" }),
          Effect.as(undefined),
        ),
      ),
    );
    if (!store) return ProviderEventLoggers.NoOpProviderEventLoggers;
    yield* Effect.addFinalizer(() => store.close());
    return { native: store.logger("native"), canonical: store.logger("canonical") };
  }),
);

const layerPtyAdapter = NodePtyAdapter.layer;

const layerServerSettings = ServerSettings.layer.pipe(
  Layer.provide(ServerSecretStore.layer),
  Layer.provideMerge(ManagedPolicy.layer),
  Layer.provideMerge(SqlitePersistence.layerConfig),
);

const layerNativeTelemetry = NativeTelemetryClient.layer.pipe(
  Layer.provide(ResourceMonitorBinary.layer),
);
const layerDesktopTelemetryReceiver = DesktopTelemetryReceiver.layer.pipe(
  Layer.provideMerge(layerServerSettings),
);

// The launcher reads the receiver optionally, so the dependency has to be provided by hand.
const layerExternalLauncher = ExternalLauncher.layer.pipe(
  Layer.provide(layerDesktopTelemetryReceiver),
);

const layerResourceTelemetry = ResourceTelemetry.layer.pipe(
  Layer.provideMerge(layerNativeTelemetry),
  Layer.provideMerge(layerDesktopTelemetryReceiver),
);

const layerHostPowerMonitor = HostPowerMonitor.layer.pipe(
  Layer.provide(layerDesktopTelemetryReceiver),
);

// A fresh receiver layer would open a second reader on the desktop telemetry fd.
const layerDesktopAppUpdate = DesktopAppUpdate.layer.pipe(
  Layer.provide(layerDesktopTelemetryReceiver),
);

const layerBackground = BackgroundPolicy.layer.pipe(
  Layer.provide(layerHostPowerMonitor),
  Layer.provideMerge(layerServerSettings),
);

const layerUsage = UsageService.layer.pipe(
  Layer.provide(
    Layer.mergeAll(
      AntigravityUsage.layer,
      MuseUsageHome.layer,
      CodexUsageHistory.layer,
      CursorUsageAccounts.layer.pipe(Layer.provide(CursorAccountReader.layer)),
    ).pipe(Layer.provide(ProviderHostLive.layer.pipe(Layer.provide(ServerSecretStore.layer)))),
  ),
  Layer.provide(layerServerSettings),
);

const layerResourceDiagnostics = Layer.mergeAll(
  HostResources.layer.pipe(Layer.provide(layerNativeTelemetry)),
  layerResourceTelemetry,
  ProcessDiagnostics.layer.pipe(Layer.provide(layerResourceTelemetry)),
  ProcessResourceMonitor.layer.pipe(Layer.provide(layerResourceTelemetry)),
  ProcessGroupMetrics.layer.pipe(Layer.provide(layerResourceTelemetry)),
);

const layerRelayClient = Layer.unwrap(
  Effect.gen(function* () {
    const config = yield* ServerConfig.ServerConfig;
    const policy = yield* ManagedPolicy.ManagedPolicy;
    const layerCloudflared = RelayClient.layerCloudflared({ baseDir: config.baseDir });
    if (ManagedLimits.allowsConnect(policy)) return layerCloudflared;
    // The connector only carries T3 Connect, so a policy without Connect never installs one.
    const refused = Effect.fn("RelayClient.installRefusedByPolicy")(function* () {
      return yield* new RelayClient.RelayClientInstallError({
        reason: "managed_by_policy",
        message: ManagedLimits.refuseConnect(policy).message,
      });
    });
    return Layer.effect(
      RelayClient.RelayClient,
      Effect.gen(function* () {
        const relayClient = yield* RelayClient.RelayClient;
        return RelayClient.RelayClient.of({
          ...relayClient,
          install: refused(),
          installWithProgress: refused,
        });
      }),
    ).pipe(Layer.provide(layerCloudflared));
  }),
).pipe(Layer.provide(ManagedPolicy.layer));

// NodeServices and NodeHttpServer each output Node's own spawner and file system, so each is
// followed by these.
const layerFileSystem = AsarSafeFileSystem.layer.pipe(Layer.provide(NodeServices.layer));

const layerHttpServer = Layer.unwrap(
  Effect.gen(function* () {
    const config = yield* ServerConfig.ServerConfig;
    const migrationProgress = yield* DatabaseMigrationProgress.DatabaseMigrationProgress;
    // Before binding: a host the policy does not allow must never listen, not even briefly.
    const policy = yield* ManagedPolicy.ManagedPolicy;
    const bindHost = yield* ManagedLimits.checkServerReachability(policy, {
      authPolicy: EnvironmentAuthPolicy.resolveServerAuthPolicy(config),
      host: config.host,
      tailscaleServeEnabled: config.tailscaleServeEnabled,
      privateNetworkOnly: config.privateNetworkOnly,
    });
    yield* ManagedLimits.closeTailscaleServeTo(policy, { host: bindHost, port: config.port });
    const runSync = Effect.runSyncWith(yield* Effect.context<never>());
    let httpServer: NodeHttp.Server | undefined;
    const layerListen = NodeHttpServer.layer(
      () => {
        const server = rejectRequestsUntilServing(
          exemptLongUploadsFromRequestTimeout(
            keepIdleConnections(guardHttpResponseWriteErrors(NodeHttp.createServer())),
          ),
          () => Ref.getUnsafe(migrationProgress.current),
        );
        if (config.privateNetworkOnly) {
          runSync(closeNonPrivateNetworkConnections(server));
        }
        httpServer = server;
        return server;
      },
      {
        host: bindHost,
        port: config.port,
        gracefulShutdownTimeout: HTTP_PREEMPTIVE_SHUTDOWN_GRACE_MS,
        // Context takeover stays enabled (ws default) so the compression
        // window is shared across frames — that also makes small frames cheap
        // to compress, so no size threshold is set (ws only honors
        // `threshold` when context takeover is disabled).
        websocket: { perMessageDeflate: true },
      },
    );
    const layerServe = needsLoopbackClaim(yield* HostProcess.Platform, bindHost)
      ? Layer.effectDiscard(Effect.suspend(() => claimLoopback(httpServer!))).pipe(
          Layer.provideMerge(layerListen),
        )
      : layerListen;
    return PrivateNetworkListener.layer(() => httpServer!).pipe(
      Layer.provideMerge(layerServe),
      Layer.merge(SpawnWorker.layerServer),
      Layer.merge(layerFileSystem),
    );
  }),
).pipe(
  Layer.provide(ManagedPolicy.layer),
  // NodeHttpServer.layer also outputs NodeServices, whose spawner would shadow the wrapped one.
  (layer) => ProcessLauncher.layerServer.pipe(Layer.provideMerge(layer)),
);

const layerPlatformServices = DocumentText.layer.pipe(
  Layer.provideMerge(ProcessLauncher.layerServer),
  Layer.provideMerge(
    Layer.mergeAll(NodeServices.layer, NodeCrypto.layer, SpawnWorker.layerServer, layerFileSystem),
  ),
);

const layerPersistence = Layer.empty.pipe(Layer.provideMerge(SqlitePersistence.layerConfig));

const layerVcsDriverRegistry = VcsDriverRegistry.layer.pipe(Layer.provide(VcsProjectConfig.layer));

const layerSourceControlProviderRegistry = SourceControlProviderRegistry.layer.pipe(
  Layer.provideMerge(SourceControlBuiltInDrivers.layer),
  Layer.provideMerge(GitVcsDriver.layer),
  Layer.provideMerge(layerVcsDriverRegistry),
);

const layerRepositoryIdentityResolver = Layer.effect(
  RepositoryIdentityResolver.RepositoryIdentityResolver,
  Effect.gen(function* () {
    const registry = yield* SourceControlProviderRegistry.SourceControlProviderRegistry;
    return yield* RepositoryIdentityResolver.make({
      refine: Effect.fn(function* (identity: RepositoryIdentity) {
        const claimed = identity.provider !== undefined && identity.provider !== "unknown";
        for (const { kind } of sourceControlDefinitions.definitions) {
          // A host refines only identities it claimed or no host did, so others stay unloaded.
          if (claimed && kind !== identity.provider) continue;
          const provider = yield* registry.get(kind);
          if (provider.refineRepositoryIdentity === undefined) continue;
          const refined = yield* provider.refineRepositoryIdentity({
            identity,
            resolveContext: (input) =>
              registry.resolveHandle(input).pipe(Effect.map((handle) => handle.context)),
          });
          if (refined !== identity) return refined;
        }
        return identity;
      }),
    });
  }),
).pipe(Layer.provide(layerSourceControlProviderRegistry), Layer.provide(ProcessRunner.layer));

const layerPullRequestService = PullRequestService.layer.pipe(
  Layer.provide(PullRequestProviderRegistry.layer),
  Layer.provide(PullRequestFilesViewed.layer),
  Layer.provide(PullRequestReadCache.layer),
  Layer.provide(layerSourceControlProviderRegistry),
  Layer.provide(SourceControlRateLimit.layer),
);

// Both read the one registry, so a standalone tracker connected in Settings is the same
// instance the listing reads through.
const layerIssueService = Layer.merge(IssueService.layer, IssueTrackerConnections.layer).pipe(
  Layer.provide(Layer.merge(IssueTrackerRegistry.layer, IssueTrackerBindings.layer)),
);

// One instance serves MCP link calls and refreshes snapshots on thread events.
const layerThreadIssueService = ThreadIssueService.layer;

const layerGitManager = GitManager.layer.pipe(
  Layer.provide(Layer.merge(ProjectionStoreV2.layer, ProjectStore.layer)),
  Layer.provide(layerPullRequestService.pipe(Layer.provide(RuntimeLayer.layerProjectService))),
  Layer.provideMerge(RuntimeLayer.layerProjectSetupScriptRunner),
  Layer.provideMerge(WorktreeSetupTracker.layer),
  Layer.provideMerge(GitVcsDriver.layer),
  Layer.provideMerge(layerSourceControlProviderRegistry),
  Layer.provideMerge(TextGeneration.layer.pipe(Layer.provide(layerSourceControlProviderRegistry))),
);

const layerGit = Layer.empty.pipe(
  Layer.provideMerge(layerGitManager),
  Layer.provideMerge(GitVcsDriver.layer),
);

const layerGitWorkflow = GitWorkflowService.layer.pipe(
  Layer.provideMerge(layerVcsDriverRegistry),
  Layer.provideMerge(layerGit),
);

const layerSourceControlRepositoryService = SourceControlRepositoryService.layer.pipe(
  Layer.provideMerge(GitVcsDriver.layer),
  Layer.provideMerge(layerSourceControlProviderRegistry),
);

const layerProjectCloneTracker = ProjectCloneTracker.layer.pipe(
  Layer.provide(layerSourceControlRepositoryService),
);

const layerKnownWorkspaces = KnownWorkspaces.layer.pipe(
  Layer.provide(ProjectStore.layer),
  Layer.provide(GitVcsDriver.layer),
);

const layerReview = ReviewService.layer.pipe(
  Layer.provideMerge(layerKnownWorkspaces),
  Layer.provideMerge(GitVcsDriver.layer),
  Layer.provideMerge(layerVcsDriverRegistry),
);

const layerVcs = Layer.empty.pipe(
  Layer.provideMerge(VcsProjectConfig.layer),
  Layer.provideMerge(layerVcsDriverRegistry),
  Layer.provideMerge(VcsProvisioningService.layer.pipe(Layer.provide(layerVcsDriverRegistry))),
  Layer.provideMerge(layerGitWorkflow),
  Layer.provideMerge(layerReview),
  Layer.provideMerge(layerSourceControlRepositoryService),
  Layer.provideMerge(
    SourceControlSignIn.layer.pipe(Layer.provide(layerSourceControlProviderRegistry)),
  ),
  Layer.provideMerge(layerProjectCloneTracker),
  Layer.provideMerge(
    VcsStatusBroadcaster.layer.pipe(
      Layer.provide(layerGitWorkflow),
      // The orchestration runtime also consumes the broadcaster (run
      // finalization), so the policy cannot read the store from the runtime's
      // output.
      Layer.provide(
        VcsStatusBroadcaster.layerAutoPullPolicy.pipe(Layer.provide(ProjectStore.layer)),
      ),
    ),
  ),
);

const layerCheckpointStore = CheckpointStore.layer.pipe(Layer.provide(layerVcsDriverRegistry));

const layerPortScanner = PortScanner.layer.pipe(
  Layer.provide(ProcessRunner.layer),
  Layer.provide(layerBackground),
);

const layerTerminal = TerminalManager.layer(
  ProviderInstanceRegistryHydration.deriveProviderInstanceConfigMap,
).pipe(
  Layer.provide(layerPtyAdapter),
  Layer.provide(layerPortScanner),
  Layer.provide(layerNativeTelemetry),
);

const layerPreview = Layer.empty.pipe(
  Layer.provideMerge(PreviewTunnel.layer),
  Layer.provideMerge(PreviewManager.layer),
  Layer.provideMerge(layerPortScanner),
);

const layerDevice = DeviceService.layer.pipe(
  Layer.provide(layerServerSettings),
  Layer.provide(ProcessRunner.layer),
  Layer.provide(NetService.layer),
);

const layerWorkspaceEntries = WorkspaceEntries.layer.pipe(Layer.provide(WorkspacePaths.layer));

const layerWorkspaceFileSystem = WorkspaceFileSystem.layer.pipe(
  Layer.provide(WorkspacePaths.layer),
  Layer.provide(layerWorkspaceEntries),
  Layer.provide(layerKnownWorkspaces),
);

const layerWorkspace = Layer.mergeAll(
  WorkspacePaths.layer,
  layerWorkspaceEntries,
  layerWorkspaceFileSystem,
  WorkspaceFolders.layer.pipe(
    Layer.provide(Layer.mergeAll(ProjectStore.layer, TaskFolderStore.layer, GitVcsDriver.layer)),
  ),
);

const layerProjectFaviconResolver = ProjectFaviconResolver.layer.pipe(
  Layer.provide(WorkspacePaths.layer),
  Layer.provide(T3ProjectFileLoader.layer),
);

const layerServerEnvironment = ServerEnvironment.layer.pipe(
  Layer.provide(ServerSecretStore.layer),
  Layer.provide(layerServerSettings),
);

const layerAuth = EnvironmentAuth.layer.pipe(
  Layer.provideMerge(layerPersistence),
  Layer.provide(layerServerEnvironment),
  Layer.provide(ServerSecretStore.layer),
);

const layerCloudManagedEndpointRuntime = Layer.mergeAll(
  layerRelayClient,
  CloudManagedEndpointRuntime.layer.pipe(
    Layer.provide(ServerSecretStore.layer),
    Layer.provide(layerRelayClient),
    Layer.provide(
      Layer.unwrap(
        Effect.gen(function* () {
          const config = yield* ServerConfig.ServerConfig;
          return RelayClientLedger.layer({ stateDir: config.stateDir });
        }),
      ),
    ),
  ),
);

const layerScheduledTaskWebhookOrigin = Layer.effect(
  ScheduledTaskWebhookOrigin,
  Effect.gen(function* () {
    const secrets = yield* ServerSecretStore.ServerSecretStore;
    return Effect.gen(function* () {
      const [relayUrl, tunnelConfig] = yield* Effect.all([
        secrets.get(RELAY_URL_SECRET),
        secrets.get(CLOUD_ENDPOINT_RUNTIME_CONFIG),
      ]).pipe(Effect.orElseSucceed(() => [Option.none(), Option.none()] as const));
      if (Option.isNone(relayUrl) || Option.isNone(tunnelConfig)) {
        return { relayHookBaseUrl: null };
      }
      const config = decodeRuntimeConfig(new TextDecoder().decode(tunnelConfig.value));
      return {
        relayHookBaseUrl: relayHookBaseUrl({
          relayUrl: new TextDecoder().decode(relayUrl.value),
          tunnelName: Option.isSome(config) ? config.value.tunnelName : undefined,
        }),
      };
    });
  }),
);

const layerTaskFolders = TaskFolders.layer.pipe(
  Layer.provide(
    Layer.mergeAll(
      TaskFolderStore.layer,
      LayoutCommandApprovals.layer,
      ManagedPolicy.layer,
      ProjectStore.layer,
      ProjectionStoreV2.layer,
      VcsProcess.layer,
    ),
  ),
  Layer.provide(layerGitWorkflow),
);

const layerOrchestrationV2Runtime = RuntimeLayer.layerProduction.pipe(
  Layer.provide(
    WorkflowForge.layer.pipe(
      Layer.provide(layerIssueService),
      Layer.provide(layerPullRequestService),
      Layer.provide(RuntimeLayer.layerProjectService),
    ),
  ),
  Layer.provide(UsageLimitSources.layerResetFallback),
  Layer.provide(layerTaskFolders),
  Layer.provide(layerScheduledTaskWebhookOrigin),
  Layer.provide(ProviderUsageAnalytics.layer),
  Layer.provide(ProviderTelemetry.layerProviderReadinessAnalytics),
  Layer.provide(layerCheckpointStore),
  Layer.provide(layerGitWorkflow),
  Layer.provide(
    RunFinalizationService.layerObserver.pipe(
      Layer.provide(ProjectionStoreV2.layer),
      Layer.provide(layerPullRequestService),
      Layer.provide(RuntimeLayer.layerProjectService),
    ),
  ),
);

const layerOrchestrationApplication = Layer.merge(
  CheckpointDiffQuery.layer,
  NativeChildWorkQuery.layer,
).pipe(Layer.provideMerge(layerCheckpointStore), Layer.provideMerge(layerOrchestrationV2Runtime));

const layerThreadSettlementWorker = Layer.effectDiscard(
  ThreadSettlementService.make.pipe(Effect.flatMap((service) => service.start())),
).pipe(Layer.provide(layerPullRequestService), Layer.provide(ProjectionStoreV2.layer));

const layerIdleCompactionWorker = Layer.effectDiscard(
  IdleCompactionService.make.pipe(Effect.flatMap((service) => service.start())),
).pipe(Layer.provide(ProjectionStoreV2.layer));

const layerBackgroundCompactionWorker = Layer.effectDiscard(
  Effect.gen(function* () {
    const orchestrator = yield* OrchestratorV2;
    const service = yield* BackgroundCompactionService.make;
    yield* service.start(orchestrator.streamReactorEvents("withTurnItems"));
  }),
).pipe(Layer.provide(ProjectionStoreV2.layer));

const layerThreadPullRequestWorker = Layer.effectDiscard(
  ThreadPullRequestService.make.pipe(Effect.flatMap((service) => service.start())),
).pipe(Layer.provide(layerPullRequestService));

const layerProviderInstallationRefresh = Layer.effectDiscard(
  Effect.gen(function* () {
    const antigravity = yield* AntigravityInstallation.AntigravityInstallation;
    const codex = yield* CodexInstallation.CodexInstallation;
    const instances = yield* ProviderInstanceRegistry.ProviderInstanceRegistry;
    const providers = yield* ProviderRegistry.ProviderRegistry;
    yield* Stream.merge(
      antigravity.changes.pipe(
        Stream.changesWith((a, b) => a.installedVersion === b.installedVersion),
        Stream.drop(1),
      ),
      codex.changes.pipe(
        Stream.changesWith((a, b) => a.installedVersion === b.installedVersion),
        Stream.drop(1),
      ),
    ).pipe(
      Stream.runForEach((state) =>
        instances.listInstances.pipe(
          Effect.flatMap((entries) =>
            Effect.forEach(
              entries.filter((instance) => instance.driverKind === state.driver),
              (instance) => providers.refreshInstance(instance.instanceId),
              { discard: true },
            ),
          ),
        ),
      ),
      Effect.forkScoped,
    );
  }),
);

// The desktop app and the background service start the server again after it exits.
const layerServerRestart = Layer.effect(
  DatabaseStorage.ServerRestart,
  Effect.gen(function* () {
    const config = yield* ServerConfig.ServerConfig;
    const launcher = yield* ServiceLauncherClient.ServiceLauncherClient;
    // As in runServerCommand, only the desktop app passes a bootstrap token; `serve --mode desktop` by hand has no supervisor.
    const desktopLaunched = config.mode === "desktop" && config.desktopBootstrapToken !== undefined;
    if (!desktopLaunched && !launcher.managed) return null;
    // Stop as a SIGTERM would: runMain's listener interrupts the server, so its shutdown path runs.
    return Effect.sync(() => void process.emit("SIGTERM"));
  }),
);

const layerRuntimeCoreDependenciesBase = Layer.mergeAll(
  AgentAwarenessRelay.layer,
  ProviderHostPathWatcher.layer.pipe(Layer.provide(layerDesktopTelemetryReceiver)),
  HeldHooksWaker.layer,
  whenProductFeature("threadSettlement", layerThreadSettlementWorker),
  layerIdleCompactionWorker,
  StorageCleanup.layer.pipe(
    Layer.provide(Layer.merge(ProjectionStoreV2.layer, ThreadCommandExecutor.layer)),
  ),
  DatabaseStorage.layer.pipe(
    Layer.provide(ProjectionMaintenance.layer),
    Layer.provide(layerServerRestart),
  ),
  whenProductFeature("pullRequestAgentTools", layerThreadPullRequestWorker),
  KeepAwake.layer,
  DelegatedTaskAnalytics.layer,
  Layer.effectDiscard(
    Effect.gen(function* () {
      if (!(yield* isProductFeatureShown("pullRequestAgentTools"))) return;
      const service = yield* PullRequestSyncReactor.PullRequestSyncReactor;
      yield* service.start();
    }),
  ).pipe(
    Layer.provideMerge(PullRequestSyncReactor.layer),
    Layer.provide(layerPullRequestService),
    Layer.provide(ProjectionStoreV2.layer),
  ),
  Layer.effectDiscard(
    Effect.gen(function* () {
      if (!(yield* isProductFeatureShown("pullRequestAgentTools"))) return;
      const service = yield* PullRequestWatchReactor.PullRequestWatchReactor;
      yield* service.start();
    }),
  ).pipe(
    Layer.provide(PullRequestWatchReactor.layer),
    Layer.provide(layerPullRequestService),
    Layer.provide(ProjectionStoreV2.layer),
  ),
  Layer.effectDiscard(
    Effect.gen(function* () {
      const service = yield* DelegatedTaskQuestionReactor.DelegatedTaskQuestionReactor;
      yield* service.start();
    }),
  ).pipe(Layer.provide(DelegatedTaskQuestionReactor.layer), Layer.provide(ProjectionStoreV2.layer)),
  Layer.effectDiscard(
    Effect.gen(function* () {
      yield* (yield* OrchestrationMilestones.OrchestrationMilestones).start();
    }),
  ).pipe(Layer.provide(OrchestrationMilestones.layer), Layer.provide(ProjectionStoreV2.layer)),
  ProviderUsageLimitsIngestion.layer,
  layerProviderInstallationRefresh,
  OpenCodeInstallation.layerOpenCodeActivation,
  ProviderInstallation.layer,
  ReplayMarkers.layer,
  UserInstructions.layer,
  FreeAgentSetup.layer,
  // Product features see every core runtime service; their services reach the routes.
  productFeatureLayer,
  Layer.effectDiscard(ProjectSettingsOverrideSweep.sweep),
  ProviderTelemetry.layerProviderStatusTelemetry,
  ProviderTelemetry.layerProviderInstallTelemetry,
  Layer.effectDiscard(
    Effect.gen(function* () {
      const settings = yield* ServerSettings.ServerSettingsService;
      const sessions = yield* McpProviderSessions.McpProviderSessions;
      // A removed or disabled server won't start again to report recovery.
      const changes = yield* settings.subscribeChanges;
      let previous = yield* settings.getSettings.pipe(Effect.orElseSucceed(() => undefined));
      yield* changes.pipe(
        Stream.runForEach((current) => {
          const before = previous;
          previous = current;
          return sessions.clearStartupFailures(({ name, definedBy, projectId }) => {
            if (definedBy === "agent") return isAgentMcpServerOff(current, name);
            if (before === undefined) return false;
            const config = (value: typeof current) =>
              projectId === null
                ? value.mcpServers[name]
                : value.projectSettingsOverrides[projectId]?.mcpServers?.[name];
            return JSON.stringify(config(before)) !== JSON.stringify(config(current));
          });
        }),
        Effect.forkScoped,
      );
    }),
  ),
).pipe(
  Layer.provideMerge(layerOrchestrationApplication),
  // One hub, which the feeders above and the workflow store inside the runtime publish to.
  Layer.provideMerge(MilestoneHub.layer),
  Layer.provideMerge(Layer.merge(layerTaskFolders, LayoutCommandApprovalWrites.layer)),
  Layer.provideMerge(RuntimeLayer.layerEventInfrastructure),
  // Settlement registers queued settle scripts in PendingSettleScripts; storage cleanup reads them.
  Layer.provideMerge(
    Layer.mergeAll(ProjectStore.layer, ThreadSearch.layer, PendingSettleScripts.layer),
  ),
  Layer.provideMerge(SecretCheck.layer),
  Layer.provideMerge(SecretResolver.layer),
  // Above the settings it writes when a theme is applied.
  Layer.provideMerge(Layer.merge(EnvironmentTheme.layer, HomeWidgets.layer)),
  Layer.provideMerge(layerServerSettings),
  Layer.provideMerge(layerSourceControlProviderRegistry),
  Layer.provideMerge(layerGit),
  Layer.provideMerge(layerVcs),
  Layer.provideMerge(Layer.mergeAll(layerTerminal, layerPreview, layerDevice)),
  Layer.provideMerge(HistoryReads.layer.pipe(Layer.provideMerge(layerPersistence))),
  Layer.provideMerge(Layer.mergeAll(Keybindings.layer, UsageLimitSources.layer)),
  Layer.provideMerge(ProviderRegistry.layer),
  Layer.provideMerge(
    ProviderInstanceRegistryHydration.layer.pipe(
      Layer.provide(SqlitePersistence.layerConfig),
      Layer.provide(layerNativeTelemetry),
    ),
  ),
  // One gate for the server, below hydration so the Claude adapter sees it: layers memoize by
  // reference, so the runtime layer shares it.
  Layer.provideMerge(ProviderInstallationGate.layer),
  // Provider hydration builds the Claude runner, which reports agents to the same scanner the
  // terminal and preview layers share.
  Layer.provideMerge(layerPortScanner),
  Layer.provideMerge(
    Layer.mergeAll(
      AntigravityInstallation.AntigravityInstallation.layer.pipe(
        Layer.provide(layerServerSettings),
      ),
      CodexInstallation.CodexInstallation.layer,
      OpenCodeInstallation.OpenCodeInstallation.layer,
      VendorCliInstallation.layer,
    ),
  ),
);

const layerRuntimeCoreDependencies = layerRuntimeCoreDependenciesBase.pipe(
  Layer.provideMerge(layerPtyAdapter),
  Layer.provideMerge(AcpRegistrySupport.layerFromHost.pipe(Layer.provide(ProviderHostLive.layer))),
  Layer.provideMerge(
    Layer.mergeAll(
      layerProviderEventLoggers,
      ModelManifest.layerModelCatalog.pipe(Layer.provideMerge(ModelManifest.layer)),
      ResetCreditCoordinator.layer,
      ProviderLatestVersions.layer,
      McpProviderSessions.layer,
    ),
  ),
  Layer.provideMerge(
    OpenCodeRuntime.layer.pipe(
      Layer.provide(
        Layer.unwrap(
          Effect.gen(function* () {
            const config = yield* ServerConfig.ServerConfig;
            return OpenCodeServerLedger.layer({ stateDir: config.stateDir });
          }),
        ),
      ),
    ),
  ),
  Layer.provideMerge(layerWorkspace),
  Layer.provideMerge(ProjectEnrichmentService.layer),
  Layer.provideMerge(Layer.mergeAll(NativeAppIconResolver.layer, layerProjectFaviconResolver)),
  Layer.provideMerge(layerRepositoryIdentityResolver),
  Layer.provideMerge(CodexManagedTokenBroker.layer),
  Layer.provideMerge(layerServerEnvironment),
  Layer.provideMerge(layerAuth),
  Layer.provideMerge(
    Layer.mergeAll(AssetSigner.layer, EnvironmentKeys.layer, WorkspacePreviewRevisions.layer),
  ),
  Layer.provideMerge(ServerSecretStore.layer),
  Layer.provideMerge(
    Layer.mergeAll(
      CloudCliTokenManager.layer.pipe(
        Layer.provide(ServerSecretStore.layer),
        Layer.provide(layerExternalLauncher),
      ),
      layerCloudManagedEndpointRuntime,
    ),
  ),
);

const layerRuntimeDependencies = layerRuntimeCoreDependencies.pipe(
  Layer.provideMerge(layerUsage),
  Layer.provideMerge(layerBackground),
  // The same layer the event sink uses; memoized, subscriptions and batch ranking share it.
  Layer.provideMerge(ThreadViewers.layer),
  Layer.provideMerge(layerResourceDiagnostics),
  Layer.provideMerge(TraceDiagnostics.layer),
  // UpComputer: the launcher's telemetry receiver reports through ErrorTelemetry, below it.
  Layer.provideMerge(layerExternalLauncher),
  Layer.provideMerge(ErrorTelemetry.layer),
  Layer.provideMerge(TriageService.layer.pipe(Layer.provide(GitVcsDriver.layer))),
  // Layers memoize by reference, so this is the same policy the settings layer reads.
  // The event loop monitor reports stalls to analytics, so it is built over it. UpComputer:
  // upstream's HealthTelemetry stays out, its events are Full only and ours come from UncleanExit
  // and ErrorTelemetry.
  Layer.provideMerge(
    EventLoopMonitor.layer.pipe(
      Layer.provideMerge(AnalyticsService.layer.pipe(Layer.provide(ManagedPolicy.layer))),
    ),
  ),
  Layer.provideMerge(RemoteOpenTargets.layer.pipe(Layer.provide(ProcessRunner.layer))),
  Layer.provideMerge(
    DirectEndpoints.layer.pipe(
      Layer.provide(layerServerEnvironment),
      Layer.provide(layerCloudManagedEndpointRuntime.pipe(Layer.provide(ManagedPolicy.layer))),
      Layer.provide(layerServerSettings),
    ),
  ),
  Layer.provideMerge(ServerLifecycleEvents.layer),
  // GitVcsDriver.layer is memoized and some of its build sites live outside this file, so the
  // fetch interval goes in context here, before the first build captures it.
  Layer.provideMerge(VcsAutomaticFetchInterval.layer.pipe(Layer.provide(layerServerSettings))),
  Layer.provideMerge(
    Layer.merge(
      BackgroundNotices.layer,
      UncleanExitNotice.layer.pipe(Layer.provide(BackgroundNotices.layer)),
    ),
  ),
  Layer.provide(NetService.layer),
);

const layerCommandReadiness = HttpRouter.middleware(
  (httpEffect) =>
    Effect.flatMap(ServerRuntimeStartup.ServerRuntimeStartup, (startup) =>
      startup.awaitCommandReady.pipe(Effect.orDie, Effect.andThen(httpEffect)),
    ),
  { global: true },
);

const layerMakeRoutes = Layer.mergeAll(
  Layer.mergeAll(
    HttpApiBuilder.layer(EnvironmentHttpApi).pipe(
      Layer.provide(AuthHttp.layer),
      Layer.provide(
        whenProductFeatureOr(
          "mcpOAuth",
          McpOAuthHttp.layer.pipe(Layer.provide(McpOAuth.layer)),
          hiddenMcpOAuthLayer,
        ),
      ),
      Layer.provide(PeerClientPairingHttp.layer.pipe(Layer.provide(PeerClientPairing.layerIssuer))),
      Layer.provide(CloudHttp.layer),
      Layer.provide(OrchestrationHttp.layer),
      Layer.provide(PullRequestHttp.layer),
      Layer.provide(PreviewHttp.layer.pipe(Layer.provide(ThreadBrowser.layer))),
      Layer.provide(ProjectHttp.layer),
      Layer.provide(speechHttpApiLayer),
      Layer.provide(ServerHttp.layerServerEnvironmentHttpApi),
      Layer.provide(
        whenProductFeatureOr(
          "scheduledTaskWebhooks",
          WebhookRoute.layer.pipe(Layer.provide(RelayDeliveryProof.layer)),
          hiddenWebhooksLayer,
        ),
      ),
      Layer.provide(AuthHttp.layerAuthenticatedAuth),
      Layer.provide(ServerHttp.layerApiBodyLimit),
    ),
    ServerHttp.layerOtlpTracesProxyRoute,
    ServerHttp.layerDesktopReadinessProofRoute,
    ServerHttp.layerAssetRoute,
    ServerHttp.layerAttachmentUploadRoute,
    GuestHttp.layer,
    LinkThreadHttp.layer,
    DeviceHubProxy.layer,
    ServerBrowserStream.routeLayer,
    PreviewTunnel.routeLayer,
    ServerHttp.layerStaticAndDevRoute,
    Ws.layer,
    speechStreamRouteLayer,
    productHttpRoutesLayer,
    SpeechSynthesisStreams.speechSynthesisAudioRouteLayer,
  ),
  McpGatewayHttp.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        ProjectionStoreV2.layer,
        McpSignInNotices.layer.pipe(
          Layer.provide(
            Layer.mergeAll(ProjectionStoreV2.layer, RuntimeLayer.layerEventSink, IdAllocator.layer),
          ),
        ),
      ),
    ),
  ),
  McpHttpServer.layer.pipe(
    Layer.provide(ProviderAdapterRegistry.layerFromProviderInstanceRegistry),
    Layer.provide(whenProductFeature("mcpOAuth", McpOAuth.layerMcpClientAuthenticator)),
    Layer.provide(ProjectionStoreV2.layer),
  ),
  // Follows delegated tasks running in linked environments, including after a restart.
  Layer.effectDiscard(
    RemoteDelegation.RemoteDelegation.pipe(Effect.flatMap((remote) => remote.start())),
  ),
  // Runs moves that waited for a turn to end, and settles any a restart cut short.
  Layer.effectDiscard(
    ThreadHandoff.ThreadHandoff.pipe(Effect.flatMap((handoff) => handoff.start_())),
  ),
  // Shares the WebSocket's ProviderMaintenanceRunner, so its updates queue behind manual ones.
  ProviderAutoUpdate.layer,
)
  .pipe(
    Layer.provide(
      PullRequestReviewGuideService.layer.pipe(Layer.provide(PullRequestReviewGuides.layer)),
    ),
    // delegate_task to a linked environment, from /mcp and the follower above.
    Layer.provide(RemoteDelegation.layer.pipe(Layer.provide(ProjectionStoreV2.layer))),
    // Links agents ask for: shown in a thread from /mcp, answered over WebSocket.
    Layer.provide(PeerLinkRequests.layer),
    Layer.provide(ProviderSignIn.layer),
    // Moving a thread to a linked environment, from Settings, menus and agents,
    // and applying one moved here (t3_thread_import).
    Layer.provide(
      Layer.merge(
        ThreadHandoff.layer.pipe(Layer.provide(ProjectionStoreV2.layer)),
        HandoffImport.layer,
      ).pipe(Layer.provideMerge(HandoffGit.layer)),
    ),
    // Share the service so HTTP/WS clients single-flight reads and invalidate each other's cached patches.
    Layer.provide(layerPullRequestService),
    Layer.provide(layerThreadIssueService),
    Layer.provide(layerIssueService),
    // The same activity instance RunExecutionService reports to, by layer memoization.
    Layer.provide(
      ServerBrowser.layer.pipe(
        Layer.provide(Layer.merge(DesktopBrowserChannel.layer, PreviewAgentActivity.layer)),
      ),
    ),
    Layer.provide(PreviewBrowser.layer),
    // Links to other environments, shared by clients (WebSocket) and agents (/mcp).
    Layer.provide(
      Layer.mergeAll(PeerForwarding.layer, PeerThreadRelay.layer, PeerClientPairing.layer).pipe(
        Layer.provideMerge(PeerMcpClient.layer),
        Layer.provideMerge(PeerLinks.layer),
      ),
    ),
    Layer.provide(
      SpeechSynthesisStreams.layer.pipe(
        Layer.provideMerge(
          Layer.mergeAll(
            SpeechService.layer.pipe(
              Layer.provide(layerServerSettings),
              Layer.provide(SpeechCleanupTagger.layer),
            ),
            SpeechAligner.layer.pipe(Layer.provideMerge(LocalSpeechSynthesis.layer)),
            MathSpeech.layer,
          ).pipe(Layer.provide(SpeechModelStore.layer)),
        ),
      ),
    ),
    Layer.provide(
      OpenRouterSignIn.layer.pipe(
        Layer.provideMerge(CloudSpeech.layer.pipe(Layer.provide(SecretResolver.layer))),
      ),
    ),
  )
  .pipe(
    Layer.provide(layerServerSettings),
    Layer.provide(PreviewAutomationBroker.layer),
    Layer.provide(
      ServerSelfUpdate.layer.pipe(
        Layer.provide(layerDesktopAppUpdate),
        Layer.provide(ServerSecretStore.layer),
      ),
    ),
    Layer.provide(ProviderMaintenanceRunner.layer),
    Layer.provide(layerCommandReadiness),
    Layer.provide(ServerHttp.layerBrowserApiCors),
    Layer.provide(ServerHttp.layerHttpCompression),
    Layer.provide(ServerHttp.layerUnloggedWebhookRequests),
  );

/** `startup/index.ts` provides the ownership and prepares the environment these services copy. */
export const layerApplication = Layer.unwrap(
  Effect.gen(function* () {
    const config = yield* ServerConfig.ServerConfig;
    const ownership = yield* ServerOwnership.ServerOwnership;
    // Up.computer: a V1 home moves onto v2 before anything opens the v2 database.
    yield* cutoverV1OnServerStart;
    const activation = yield* Deferred.make<void>();
    const awaitActivation = Deferred.await(activation);
    const layerActivation = Layer.succeed(ServerActivation.ServerActivation, awaitActivation);
    const runtimeStateParked = yield* Deferred.make<void>();
    const tailscaleParked = yield* Deferred.make<void>();
    const tailscaleServePublished = yield* Deferred.make<boolean>();
    const cloudLinkParked = yield* Deferred.make<void>();
    const routesReady = yield* Deferred.make<void>();
    const layerLauncher = ServiceLauncherClient.layer;

    const layerHttpListening = Layer.effectDiscard(
      Effect.gen(function* () {
        yield* HttpServer.HttpServer;
        const startup = yield* ServerRuntimeStartup.ServerRuntimeStartup;
        yield* startup.markHttpListening;
      }),
    );
    const layerDesktopReadySignal = Layer.effectDiscard(
      Effect.gen(function* () {
        const startup = yield* ServerRuntimeStartup.ServerRuntimeStartup;
        const receiver = yield* DesktopTelemetryReceiver.DesktopTelemetryReceiver;
        yield* startup.awaitCommandReady.pipe(
          Effect.andThen(receiver.announceServerReady),
          Effect.ignore,
          Effect.forkScoped,
        );
      }),
    );
    const layerRuntimeState = Layer.effectDiscard(
      Effect.gen(function* () {
        yield* Deferred.succeed(runtimeStateParked, undefined).pipe(Effect.orDie);
        yield* awaitActivation;
        const server = yield* HttpServer.HttpServer;
        const address = server.address;
        if (typeof address === "string" || !("port" in address)) {
          return;
        }

        const launcher = yield* ServiceLauncherClient.ServiceLauncherClient;
        const state = yield* makePersistedServerRuntimeState({
          config,
          port: address.port,
          serviceManaged: launcher.managed,
          // Only the desktop app hands over a bootstrap token.
          ...(config.desktopBootstrapToken === undefined ? {} : { desktopParentPid: process.ppid }),
          managedPolicy: yield* ManagedPolicy.loadedPolicy(yield* ManagedPolicy.ManagedPolicy),
        });
        // A failed write must stay eligible for the next identical reachability check.
        let published: typeof state | undefined;
        const publish = Effect.fn("Server.publishRuntimeState")(
          function* (next: typeof state) {
            if (Equal.equals(published, next)) return;
            yield* ownership.publish(next);
            published = next;
          },
          Effect.catchCause((cause) =>
            Effect.logWarning("Failed to persist server runtime state", { cause }),
          ),
        );
        yield* publish(state);

        // The CLI can read this machine's public address without creating a client session.
        const reachability = yield* ConnectReachability.ConnectReachability;
        yield* reachability.tunnelChanges.pipe(
          Stream.runForEach((connectTunnel) =>
            publish(connectTunnel ? { ...state, connectTunnel } : state),
          ),
          Effect.forkScoped,
        );
      }),
    );
    const layerTailscaleServe = config.tailscaleServeEnabled
      ? Layer.effectDiscard(
          Effect.gen(function* () {
            yield* Deferred.succeed(tailscaleParked, undefined).pipe(Effect.orDie);
            yield* awaitActivation;
            yield* Effect.gen(function* () {
              const server = yield* HttpServer.HttpServer;
              const address = server.address;
              if (typeof address === "string" || !("port" in address)) {
                return false;
              }
              return yield* manageTailscaleServe({
                localPort: address.port,
                servePort: config.tailscaleServePort,
                localHost: loopbackUrlHostForAddress(address),
              });
            }).pipe(
              Effect.onExit((exit) =>
                Deferred.succeed(tailscaleServePublished, Exit.isSuccess(exit) && exit.value),
              ),
            );
          }),
        ).pipe(Layer.provide(NetService.layer))
      : Layer.empty;
    const layerCloudDesiredLinkReconcile = Layer.effectDiscard(
      Effect.gen(function* () {
        const cloudLink = yield* CloudLink.CloudLink;
        // CloudLink unlinks on startup when the policy turns Connect off; nothing to restore.
        if (!ManagedLimits.allowsConnect(yield* ManagedPolicy.ManagedPolicy)) {
          yield* Deferred.succeed(cloudLinkParked, undefined).pipe(Effect.orDie);
          return;
        }
        const releaseManagedTunnel = cloudLink.releaseManagedTunnelOnShutdown().pipe(
          Effect.timeout("10 seconds"),
          Effect.tap((released) =>
            released ? Effect.logInfo("Released the managed tunnel on shutdown") : Effect.void,
          ),
          Effect.catchCause((cause) =>
            Effect.logWarning(
              "Failed to release the managed tunnel on shutdown; the next link reuses it",
              { errors: Cause.prettyErrors(cause).map((error) => error.message) },
            ),
          ),
          Effect.asVoid,
        );
        // Trials own cleanup immediately after the old server exits, retaining tunnels for commit/rollback unless explicitly stopped.
        // Other runtimes wait for activation so failed standbys cannot tear down active tunnels.
        const cleanupBeforeActivation = yield* pendingServiceUpdateExists;
        if (cleanupBeforeActivation) {
          yield* Effect.addFinalizer(() => releaseManagedTunnel);
        }
        yield* ServerActivation.forkParked(
          Effect.gen(function* () {
            if (!cleanupBeforeActivation) {
              yield* Effect.addFinalizer(() => releaseManagedTunnel);
            }
            const server = yield* HttpServer.HttpServer;
            const address = server.address;
            if (typeof address === "string" || !("port" in address)) return;
            const localOrigin = `http://${loopbackUrlHostForAddress(address)}:${address.port}`;
            const endpointRuntime = yield* CloudManagedEndpointRuntime.CloudManagedEndpointRuntime;
            const runManagedTunnelRecovery = yield* makeManagedTunnelRecovery({
              recover: (config, { onRelayRequest }) =>
                cloudLink.recoverManagedTunnel(localOrigin, config, {
                  retryRuntimeFailures: true,
                  onRelayRequest,
                }),
              isRetryable: (error) =>
                CloudLink.shouldRetryCloudLink(error) &&
                error._tag !== "CloudLinkEndpointUnavailableError",
            });
            const recoverManagedTunnel = (
              request: CloudManagedEndpointRuntime.CloudManagedEndpointRecoveryRequest,
            ) =>
              runManagedTunnelRecovery(request.config, request).pipe(
                Effect.tap((recovered) =>
                  recovered
                    ? Effect.logInfo("UpComputer Connect managed tunnel recovered")
                    : Effect.void,
                ),
                Effect.catchCause((cause) =>
                  Cause.hasInterrupts(cause)
                    ? Effect.interrupt
                    : Effect.logWarning("Failed to recover the UpComputer Connect managed tunnel", {
                        cause,
                      }),
                ),
              );
            yield* endpointRuntime.recoveryRequests.pipe(
              Stream.runForEach(recoverManagedTunnel),
              Effect.forkScoped,
            );
            yield* watchManagedTunnelOrigin({
              localOrigin,
              readIngressOrigin: endpointRuntime.inspectConnector.pipe(
                Effect.map((connector) => connector?.origin ?? null),
              ),
              // Like startup, a publish-only link never routes the tunnel to this host.
              register: CloudCliState.readCliDesiredLinkMode.pipe(
                Effect.flatMap((mode) =>
                  mode === "publish_only"
                    ? Effect.void
                    : cloudLink
                        .registerManagedTunnelRecovery(localOrigin)
                        .pipe(
                          Effect.flatMap((registration) =>
                            registration.status === "recovery_required"
                              ? endpointRuntime.requestRecovery(registration.config)
                              : Effect.void,
                          ),
                        ),
                ),
              ),
            }).pipe(Effect.forkScoped);
            const wantsCliLink = hasCloudPublicConfig
              ? yield* CloudCliState.readCliDesiredCloudLink.pipe(
                  Effect.catch((cause) =>
                    Effect.logWarning("Failed to read the desired UpComputer Connect link", {
                      cause,
                    }).pipe(Effect.as(false)),
                  ),
                )
              : false;
            // Recover reads so this fiber still registers and consumes recovery requests.
            const desiredCliLinkMode = wantsCliLink
              ? yield* CloudCliState.readCliDesiredLinkMode.pipe(
                  Effect.catch((cause) =>
                    Effect.logWarning("Failed to read the desired UpComputer Connect link mode", {
                      cause,
                    }).pipe(Effect.as("managed" as const)),
                  ),
                )
              : null;
            const startConfirmedManagedTunnel = cloudLink
              .startManagedTunnelIfOriginConfirmed(localOrigin)
              .pipe(
                Effect.catch((cause) =>
                  Effect.logWarning("Failed to start the confirmed UpComputer Connect tunnel", {
                    cause,
                  }).pipe(Effect.as(false)),
                ),
              );
            // Publish-only links must not expose the host through old managed configs.
            const startedConfirmed =
              desiredCliLinkMode === "publish_only" ? false : yield* startConfirmedManagedTunnel;
            const registerManagedTunnel = retryManagedTunnelRegistration(
              cloudLink.registerManagedTunnelRecovery(localOrigin, {
                retryRuntimeFailures: true,
              }),
              (error) =>
                CloudLink.shouldRetryCloudLink(error) &&
                error._tag !== "CloudLinkEndpointUnavailableError",
              // Keeps retrying past the window; a connector starts meanwhile only for its confirmed
              // origin, never for an unconfirmed one.
              startedConfirmed ? Effect.void : Effect.asVoid(startConfirmedManagedTunnel),
            ).pipe(
              Effect.tap((result) =>
                result.status === "ready"
                  ? Effect.logInfo("UpComputer Connect managed tunnel recovery registered")
                  : Effect.void,
              ),
              Effect.catchCause((cause) =>
                Cause.hasInterrupts(cause)
                  ? Effect.interrupt
                  : Effect.logWarning(
                      "Failed to register UpComputer Connect managed tunnel recovery",
                      {
                        cause,
                      },
                    ).pipe(Effect.as({ status: "unavailable" as const })),
              ),
            );
            const registerAfterLink = registerManagedTunnel.pipe(
              Effect.flatMap((registration) =>
                registration.status === "recovery_required"
                  ? endpointRuntime.requestRecovery(registration.config)
                  : Effect.void,
              ),
            );
            if (hasCloudPublicConfig) {
              yield* HostEnrollment.runHostEnrollment((record, challenge) =>
                cloudLink
                  .linkFromHostRequest(localOrigin, {
                    relayUrl: record.relayUrl,
                    requestId: record.requestId,
                    challenge,
                  })
                  .pipe(
                    // A failed install can still leave a usable link; let registration recover it.
                    Effect.tapError(() => registerAfterLink),
                    Effect.tap((linked) =>
                      linked
                        ? Effect.logInfo("UpComputer Connect host request linked").pipe(
                            Effect.andThen(registerAfterLink),
                          )
                        : Effect.void,
                    ),
                  ),
              ).pipe(Effect.forkScoped);
            }
            // Jitter registrations so update waves do not hit the relay simultaneously.
            if (!startedConfirmed && desiredCliLinkMode !== "publish_only") {
              const jitter = yield* Random.nextIntBetween(
                0,
                Duration.toMillis(MANAGED_TUNNEL_FIRST_REGISTRATION_JITTER),
              );
              yield* Effect.sleep(Duration.millis(jitter));
            }
            const registration =
              desiredCliLinkMode === "publish_only"
                ? { status: "not_linked" as const }
                : yield* registerManagedTunnel;
            if (registration.status === "unavailable" && !startedConfirmed) {
              yield* startConfirmedManagedTunnel;
            }
            const startupAction = managedTunnelStartupAction({ wantsCliLink, registration });
            if (startupAction.action === "request_recovery") {
              yield* endpointRuntime.requestRecovery(startupAction.config);
            }
            if (startupAction.action === "reconcile_link") {
              const reconciledMode = yield* cloudLink
                .reconcileDesiredLinkIfStillDesired(localOrigin)
                .pipe(
                  (reconcile) =>
                    retryDesiredLinkReconcile(reconcile, CloudLink.shouldRetryCloudLink, (cause) =>
                      Effect.logWarning(
                        "UpComputer Connect relay is still unavailable; retrying the desired link in the background",
                        { cause },
                      ),
                    ),
                  Effect.tap((mode) =>
                    mode === null
                      ? Effect.void
                      : Effect.logInfo("UpComputer Connect desired link reconciled on startup"),
                  ),
                  Effect.catch((cause) =>
                    Effect.logWarning(
                      "Failed to reconcile UpComputer Connect desired link on startup",
                      {
                        cause,
                      },
                    ).pipe(Effect.as(null)),
                  ),
                );
              if (reconciledMode === "managed") {
                yield* registerAfterLink;
              }
            }
          }),
        );
        yield* Deferred.succeed(cloudLinkParked, undefined).pipe(Effect.orDie);
      }),
    );

    const layerRuntimeServices = ServerRuntimeStartup.layerWithOptions({
      activate: Deferred.succeed(activation, undefined).pipe(Effect.asVoid),
      abort: (error) => Deferred.die(activation, error).pipe(Effect.asVoid),
      awaitTailscaleServePublished: Deferred.await(tailscaleServePublished),
      awaitAuxiliaryParked: Effect.all(
        [
          Deferred.await(runtimeStateParked),
          Deferred.await(cloudLinkParked),
          Deferred.await(routesReady),
          ...(config.tailscaleServeEnabled ? [Deferred.await(tailscaleParked)] : []),
        ],
        { concurrency: "unbounded" },
      ).pipe(Effect.asVoid),
    }).pipe(Layer.provideMerge(layerRuntimeDependencies), Layer.provide(layerLauncher));

    const layerRoutes = HttpRouter.serve(layerMakeRoutes.pipe(Layer.provide(layerLauncher)), {
      disableLogger: !config.logWebSocketEvents,
      routerConfig: HTTP_ROUTER_CONFIG,
    }).pipe(
      withUntracedRequests,
      withRootRequestSpans,
      Layer.tap(() => Deferred.succeed(routesReady, undefined).pipe(Effect.orDie)),
    );
    const layerServerApplication = Layer.mergeAll(
      // Discard unused forks before runtime shutdown closes the provider connections.
      layerBackgroundCompactionWorker,
      layerRoutes,
      layerHttpListening,
      layerDesktopReadySignal,
      layerRuntimeState.pipe(Layer.provide(layerLauncher)),
      layerCloudDesiredLinkReconcile,
      HeapSnapshot.layer,
    );

    return layerServerApplication.pipe(
      Layer.provide(CloudLink.layer.pipe(Layer.provideMerge(ConnectReachability.layer))),
      Layer.provideMerge(layerRuntimeServices),
      // Serve and session recovery can shut down together while the HTTP listener still owns its port.
      Layer.merge(layerTailscaleServe),
      // One gateway for the sessions that route through it and the /mcp/up route that serves them.
      Layer.provideMerge(
        CommandRelay.layer.pipe(
          Layer.provideMerge(McpGateway.layer),
          Layer.provideMerge(McpClientOAuth.layer.pipe(Layer.provide(ServerSecretStore.layer))),
        ),
      ),
      Layer.provideMerge(AgentMcpServers.layer.pipe(Layer.provide(layerServerSettings))),
      Layer.provideMerge(McpServerIcons.layer),
      Layer.provideMerge(McpSessionRegistry.layer.pipe(Layer.provide(layerServerEnvironment))),
      Layer.provide(layerActivation),
      Layer.provideMerge(
        RelayTracing.layerServerRelayBroker.pipe(
          Layer.provide(ManagedPolicy.layer),
          Layer.provide(layerServerSettings),
        ),
      ),
      Layer.provideMerge(
        Layer.merge(layerHttpServer, ServiceLauncherClient.layerReportTrialMigrations),
      ),
      Layer.provide(DatabaseMigrationProgress.layer),
      Layer.provide(layerApplicationObservability),
      Layer.provideMerge(FetchHttpClient.layer),
      Layer.provide(VcsProcess.layer),
      Layer.provideMerge(AgentScopeLive.layer),
      Layer.provideMerge(layerPlatformServices),
      Layer.provideMerge(FeatureFlags.layer),
    );
  }),
);
