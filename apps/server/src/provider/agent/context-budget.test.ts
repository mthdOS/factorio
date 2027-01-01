import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { expect, it } from "@effect/vitest";
import { ProviderInstanceId } from "@t3tools/contracts/provider/instance";
import * as McpProviderSessions from "@t3tools/provider-core/server/mcp/provider-sessions";
import * as SecretResolverCore from "@t3tools/secret-provider-core/server/secret-resolver";
import * as FeatureFlags from "@t3tools/shared/feature-flags";
import * as SourceControlRateLimit from "@t3tools/source-control-core/server/source-control/rate-limit";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as PubSub from "effect/PubSub";
import * as Stream from "effect/Stream";
import * as McpSchema from "effect/ai/McpSchema";
import * as McpServer from "effect/ai/McpServer";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";

import * as AssetSigner from "../../assets/signer.ts";
import * as ServerSecretStore from "../../auth/secret-store.ts";
import * as BackgroundPolicy from "../../background/policy.ts";
import * as HostPowerMonitor from "../../background/host/power-monitor.ts";
import * as CheckpointStore from "../../checkpointing/checkpoint/store.ts";
import * as CloudManagedEndpointRuntime from "../../cloud/managed/endpoint-runtime.ts";
import * as ServerConfig from "../../config.ts";
import * as DeviceService from "../../device/service.ts";
import * as ServerEnvironment from "../../environment/index.ts";
import * as EnvironmentThemeService from "../../environment-theme.ts";
import * as HomeWidgets from "../../home-widgets.ts";
import * as GitManager from "../../git/manager.ts";
import * as GitWorkflowService from "../../git/workflow-service.ts";
import * as IssueService from "../../issue/service.ts";
import * as IssueTrackerConnections from "../../issue/tracker/connections.ts";
import * as IssueTrackerRegistry from "../../issue/tracker/registry.ts";
import * as McpHttpServer from "../../mcp/http-server.ts";
import * as McpInvocationContext from "../../mcp/invocation-context.ts";
import * as McpSessionRegistryTestkit from "../../mcp/session-registry.testkit.ts";
import * as PreviewAutomationBroker from "../../mcp/preview/automation-broker.ts";
import * as MilestoneHub from "../../milestones/hub.ts";
import {
  CLAUDE_PROVIDER,
  makeClaudeQueryOptions,
} from "../../orchestration-v2/adapters/claude/adapter.ts";
import * as PendingSettleScripts from "../../orchestration-v2/pending/settle-scripts.ts";
import * as ProjectStore from "../../orchestration-v2/project/store.ts";
import * as ProjectionStoreV2 from "../../orchestration-v2/projection/store.ts";
import * as PullRequestSyncReactor from "../../orchestration-v2/pull-request/sync-reactor.ts";
import * as RuntimeLayer from "../../orchestration-v2/runtime/layer.ts";
import * as ThreadIssueService from "../../orchestration-v2/thread/issue-service.ts";
import * as ThreadSearch from "../../orchestration-v2/thread/search.ts";
import * as ThreadViewers from "../../orchestration-v2/thread/viewers.ts";
import * as PeerForwarding from "../../peer/forwarding.ts";
import * as PeerLinkRequests from "../../peer/link/requests.ts";
import * as PeerLinks from "../../peer/links.ts";
import * as PeerMcpClient from "../../peer/mcp-client.ts";
import * as RemoteDelegation from "../../peer/remote/delegation.ts";
import * as HandoffGit from "../../peer/handoff/git.ts";
import * as HandoffImport from "../../peer/handoff/import.ts";
import * as ThreadHandoff from "../../peer/handoff/thread-handoff.ts";
import * as IssueTrackerBindings from "../../persistence/issue/tracker-bindings.ts";
import * as PullRequestFilesViewed from "../../persistence/pull-request/files-viewed.ts";
import * as PullRequestReviewGuides from "../../persistence/pull-request/review-guides.ts";
import * as SqlitePersistence from "../../persistence/sqlite.ts";
import * as ManagedPolicy from "../../policy/managed/policy.ts";
import * as DesktopBrowserChannel from "../../preview/desktop/browser-channel.ts";
import * as PreviewManager from "../../preview/manager.ts";
import * as PortScanner from "../../preview/port-scanner.ts";
import * as PreviewAgentActivity from "../../preview/agent-activity.ts";
import * as PreviewBrowser from "../../preview/browser/preview-browser.ts";
import * as ServerBrowser from "../../preview/browser/server-browser.ts";
import * as ProcessRunner from "../../process-runner.ts";
import * as ProjectCloneTracker from "../../project/clone-tracker.ts";
import * as ProjectEnrichmentService from "../../project/enrichment-service.ts";
import * as ProjectFaviconResolver from "../../project/favicon-resolver.ts";
import * as RepositoryIdentityResolver from "../../project/repository/identity-resolver.ts";
import * as T3ProjectFileLoader from "../../project/t3-project/file-loader.ts";
import * as WorktreeSetupTracker from "../../project/worktree/setup-tracker.ts";
import * as PullRequestProviderRegistry from "../../pull-request/provider-registry.ts";
import * as PullRequestReadCache from "../../pull-request/read-cache.ts";
import * as PullRequestReviewGuideService from "../../pull-request/review/guide/service.ts";
import * as PullRequestService from "../../pull-request/service.ts";
import * as HostResources from "../../resource-telemetry/host-resources.ts";
import * as NativeTelemetryClient from "../../resource-telemetry/native/telemetry-client.ts";
import * as ServerSettings from "../../settings/index.ts";
import * as SourceControlBuiltInDrivers from "../../source-control/built/in-drivers.ts";
import * as ServerSourceControlHost from "../../source-control/host/index.ts";
import * as SourceControlProviderRegistry from "../../source-control/provider-registry.ts";
import * as SourceControlRepositoryService from "../../source-control/repository-service.ts";
import * as AnalyticsService from "../../telemetry/analytics-service.ts";
import * as TerminalManager from "../../terminal/manager.ts";
import * as TextGeneration from "../../text-generation/index.ts";
import * as GitVcsDriver from "../../vcs/git/driver/index.ts";
import * as VcsDriverRegistry from "../../vcs/driver/registry.ts";
import * as VcsProcess from "../../vcs/process.ts";
import * as VcsProjectConfig from "../../vcs/project-config.ts";
import * as VcsStatusBroadcaster from "../../vcs/status-broadcaster.ts";
import * as WorkflowForge from "../../workflows/forge/index.ts";
import * as LayoutCommandApprovals from "../../workspace/layout-command/approvals.ts";
import * as TaskFolders from "../../workspace/task/folders.ts";
import * as TaskFolderStore from "../../workspace/task/folder-store.ts";
import * as WorkspaceFolders from "../../workspace/folders.ts";
import * as WorkspacePaths from "../../workspace/paths.ts";
import { buildCodexAdditionalContext } from "../codex/developer-instructions.ts";
import * as DocumentText from "../document-text.ts";
import * as ModelManifest from "../model-manifest.ts";
import * as ProviderInstallationGate from "../installation/gate.ts";
import * as ProviderInstanceRegistry from "../instance-registry/index.ts";
import * as ProviderRegistry from "../registry.ts";
import * as ProviderSignIn from "../sign-in.ts";
import budget from "../agentContextBudget.json" with { type: "json" };

const layerOfflineHttpClient = Layer.succeed(
  HttpClient.HttpClient,
  HttpClient.make((request) =>
    Effect.succeed(HttpClientResponse.fromWeb(request, new Response(null, { status: 404 }))),
  ),
);

const layerEmptyProviderInstanceRegistry = Layer.succeed(
  ProviderInstanceRegistry.ProviderInstanceRegistry,
  {
    getInstance: () => Effect.undefined,
    listInstances: Effect.succeed([]),
    listUnavailable: Effect.succeed([]),
    streamChanges: Stream.empty,
    subscribeChanges: Effect.flatMap(PubSub.unbounded<void>(), PubSub.subscribe),
  },
);

const layerHostPowerMonitor = Layer.succeed(
  HostPowerMonitor.HostPowerMonitor,
  HostPowerMonitor.HostPowerMonitor.of({
    snapshot: Effect.succeed({
      source: "unknown",
      idle: "unknown",
      idleSeconds: null,
      locked: "unknown",
      suspended: false,
      onBattery: "unknown",
      lowPowerMode: "unknown",
      thermalState: "unknown",
      stale: true,
      updatedAt: DateTime.makeUnsafe("1970-01-01T00:00:00.000Z"),
    }),
    report: () => Effect.void,
    streamChanges: Stream.empty,
  }),
);

const layerCloudManagedEndpointRuntime = Layer.succeed(
  CloudManagedEndpointRuntime.CloudManagedEndpointRuntime,
  CloudManagedEndpointRuntime.CloudManagedEndpointRuntime.of({
    applyConfig: () => Effect.succeed({ status: "disabled" }),
    inspectConnector: Effect.succeed(null),
    readinessChanged: Stream.empty,
    recoveryRequests: Stream.empty,
    requestRecovery: () => Effect.void,
    restartConnector: () => Effect.succeed(false),
    tunnelConnected: Stream.empty,
    tunnelWanted: Stream.empty,
    withLinkStateLock: (effect) => effect,
  }),
);

const layerRoot = Layer.mergeAll(
  NodeServices.layer,
  NodeCrypto.layer,
  layerOfflineHttpClient,
  FeatureFlags.layer,
  ManagedPolicy.layerTest(),
  ServerSettings.layerTest(),
  ModelManifest.layerTest,
  ProviderRegistry.layerEmpty,
  layerEmptyProviderInstanceRegistry,
  ProviderInstallationGate.layer,
  ThreadViewers.layer,
  MilestoneHub.layer,
  WorktreeSetupTracker.layer,
  PortScanner.layerTest,
  McpProviderSessions.layer,
  McpSessionRegistryTestkit.layer,
  NativeTelemetryClient.layerTest(),
  layerCloudManagedEndpointRuntime,
  Layer.succeed(WorkflowForge.WorkflowForge, WorkflowForge.unavailable),
);

const layerBase = Layer.mergeAll(
  ProcessRunner.layer,
  SqlitePersistence.layerMemory,
  BackgroundPolicy.layer.pipe(Layer.provide(layerHostPowerMonitor)),
  SecretResolverCore.layer({ drivers: [], secretProviders: Effect.succeed({}) }),
  ServerConfig.layerTest(process.cwd(), { prefix: "t3-agent-context-budget-" }),
).pipe(Layer.provideMerge(layerRoot));

const layerSecrets = Layer.mergeAll(
  ServerSecretStore.layer,
  VcsProcess.layer,
  WorkspacePaths.layer,
  T3ProjectFileLoader.layer,
).pipe(Layer.provideMerge(layerBase));

const layerIdentityAndStores = Layer.mergeAll(
  ServerEnvironment.layer,
  AssetSigner.layer,
  AnalyticsService.layer,
  DocumentText.layer,
  EnvironmentThemeService.layer,
  HomeWidgets.layer,
  HostResources.layer,
  ProjectStore.layer,
  ProjectionStoreV2.layer,
  PendingSettleScripts.layer,
  ThreadSearch.layer,
  PreviewManager.layer,
  PreviewBrowser.layer,
  PreviewAutomationBroker.layer,
  DesktopBrowserChannel.layer,
  PreviewAgentActivity.layer,
  VcsProjectConfig.layer,
  TaskFolderStore.layer,
  LayoutCommandApprovals.layer,
  SourceControlRateLimit.layer,
  PullRequestFilesViewed.layer,
  PullRequestReadCache.layer,
  PullRequestReviewGuides.layer,
  IssueTrackerBindings.layer,
  ProjectFaviconResolver.layer,
  RepositoryIdentityResolver.layer,
).pipe(Layer.provideMerge(layerSecrets));

const layerVcs = Layer.mergeAll(
  ServerBrowser.layer,
  GitVcsDriver.layer,
  VcsDriverRegistry.layer,
  Layer.effect(DeviceService.DeviceService, DeviceService.makeWithHosts(new Map())),
  Layer.effect(
    TerminalManager.TerminalManager,
    Effect.flatMap(ServerConfig.ServerConfig, (config) =>
      TerminalManager.makeWithOptions({
        logsDir: config.terminalLogsDir,
        ptyAdapter: { spawn: () => Effect.die("unused pty") },
      }),
    ),
  ),
).pipe(Layer.provideMerge(layerIdentityAndStores));

const layerSourceControlDrivers = Layer.mergeAll(
  SourceControlBuiltInDrivers.layer,
  ServerSourceControlHost.layer,
  CheckpointStore.layer,
  WorkspaceFolders.layer,
).pipe(Layer.provideMerge(layerVcs));

const layerSourceControl = Layer.mergeAll(
  SourceControlProviderRegistry.layer,
  PullRequestProviderRegistry.layer,
  IssueTrackerRegistry.layer,
  ProjectEnrichmentService.layer,
).pipe(Layer.provideMerge(layerSourceControlDrivers));

const layerRepos = Layer.mergeAll(
  SourceControlRepositoryService.layer,
  IssueTrackerConnections.layer,
  TextGeneration.layer,
).pipe(Layer.provideMerge(layerSourceControl));

const layerProjectsAndGit = Layer.mergeAll(
  ProjectCloneTracker.layer,
  RuntimeLayer.layerProjectSetupScriptRunner,
).pipe(Layer.provideMerge(layerRepos));

const layerGitAndProjectService = RuntimeLayer.layerProjectService.pipe(
  Layer.provideMerge(layerProjectsAndGit),
);

const layerPullRequestsAndIssues = Layer.mergeAll(
  PullRequestService.layer,
  IssueService.layer,
).pipe(Layer.provideMerge(layerGitAndProjectService));

const layerGit = Layer.mergeAll(GitManager.layer, PullRequestReviewGuideService.layer).pipe(
  Layer.provideMerge(layerPullRequestsAndIssues),
);

const layerGitWorkflow = GitWorkflowService.layer.pipe(Layer.provideMerge(layerGit));

const layerVcsStatusAndTasks = Layer.mergeAll(
  VcsStatusBroadcaster.layer.pipe(Layer.provide(VcsStatusBroadcaster.layerAutoPullPolicy)),
  TaskFolders.layer,
).pipe(Layer.provideMerge(layerGitWorkflow));

const layerRuntime = RuntimeLayer.layerProduction.pipe(Layer.provideMerge(layerVcsStatusAndTasks));

const layerPeerCore = Layer.mergeAll(PeerLinks.layer, HandoffGit.layer).pipe(
  Layer.provideMerge(layerRuntime),
);

const layerPeerClients = PeerMcpClient.layer.pipe(Layer.provideMerge(layerPeerCore));

const layerPeerForwarding = PeerForwarding.layer.pipe(Layer.provideMerge(layerPeerClients));

const layerPeersAndHandoff = Layer.mergeAll(
  PeerLinkRequests.layer,
  RemoteDelegation.layer,
  ThreadHandoff.layer,
  HandoffImport.layer,
  ThreadIssueService.layer,
  ProviderSignIn.layer,
).pipe(Layer.provideMerge(layerPeerForwarding));

const layerAdvertisedTools = McpHttpServer.layerTools.pipe(
  Layer.provideMerge(McpHttpServer.layerInProcessMcpServer),
  Layer.provide(PullRequestSyncReactor.layer),
  Layer.provide(layerPeersAndHandoff),
);

const utf8Bytes = (text: string) => Buffer.byteLength(text, "utf8");

const claudeSystemAppend = () => {
  const { systemPrompt } = makeClaudeQueryOptions({
    modelSelection: {
      instanceId: ProviderInstanceId.make(CLAUDE_PROVIDER),
      model: "claude-opus-5-5",
    },
    nativeThreadId: "context-budget",
    resume: false,
    cwd: null,
    mcpServers: { "t3-code": { type: "http", url: "http://127.0.0.1/mcp" } },
  });
  return typeof systemPrompt === "object" && "append" in systemPrompt ? systemPrompt.append : "";
};

const codexAdditionalContext = () =>
  Object.values(
    buildCodexAdditionalContext(
      { model: "gpt-6.1-sol", modelName: "GPT-6.1 Sol", reasoningEffort: "high" },
      { browser: true, device: true },
    ),
  )
    .map((entry) => entry.value)
    .join("");

it.layer(layerAdvertisedTools)("AgentContextBudget", (it) => {
  // Claude Code loads these tools up front instead of behind ToolSearch, outside this budget.
  it.effect(
    "only t3_background_wait, request_secret, and send_to_user ask Claude Code to load them up front",
    () =>
      Effect.gen(function* () {
        const mcp = yield* McpServer.McpServer;
        const alwaysLoad = mcp.tools
          .filter(({ tool }) => tool._meta?.["anthropic/alwaysLoad"] !== undefined)
          .map(({ tool }) => [tool.name, tool._meta]);
        expect(alwaysLoad).toEqual([
          ["t3_background_wait", { "anthropic/alwaysLoad": true }],
          ["request_secret", { "anthropic/alwaysLoad": true }],
          ["send_to_user", { "anthropic/alwaysLoad": true }],
        ]);
      }),
  );

  // CI rejects a PR that raises any value above main's agentContextBudget.json, so growth
  // needs the agent-context-increase label. Lower the values when the text shrinks.
  it.effect("agent context matches the committed budget", () =>
    Effect.gen(function* () {
      const mcp = yield* McpServer.McpServer;
      const measured = {
        claudeSystemAppendBytes: utf8Bytes(claudeSystemAppend()),
        codexAdditionalContextBytes: utf8Bytes(codexAdditionalContext()),
        // The model sees these fields. outputSchema and annotations are protocol metadata.
        mcpToolListJsonBytes: utf8Bytes(
          JSON.stringify(
            mcp.tools
              // No agent in a thread is offered these, so they cost no agent any context.
              .filter(({ annotations }) => {
                const enabledWhen = Context.getOrUndefined(annotations, McpSchema.EnabledWhen);
                return (
                  enabledWhen !== McpInvocationContext.hiddenFromThreads &&
                  enabledWhen !== McpInvocationContext.linkedCallersOnly
                );
              })
              .map(({ tool }) => ({
                name: tool.name,
                description: tool.description,
                inputSchema: tool.inputSchema,
              })),
          ),
        ),
      };

      expect(measured, "Set agentContextBudget.json to the measured values.").toEqual(budget);
    }),
  );
});
