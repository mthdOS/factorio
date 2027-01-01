/**
 * Build-time server extension API for UpComputer product features.
 *
 * Features define contributions with these helpers and use the core services
 * re-exported below. An entry point composes its features with
 * `composeExperimentalServerFeatures` and passes the result to `runCli` in
 * `bin-cli.ts`. Keep this module light: feature packages import it, so it must
 * not pull in `server.ts` or the CLI.
 */
export * from "./product/feature/migrations.ts";
export * from "./product/feature/projects.ts";
export * from "./product/http/route-contribution.ts";
export * from "./product/rpc-contribution.ts";
export * from "./product/index.ts";
export type { AnyProviderDriver, ProviderDriver } from "@t3tools/provider-core/server/driver";
export type { BuiltInDriversEnv } from "./provider/built-in/drivers.ts";
export { McpInvocationContext, hiddenFromOutsideClients } from "./mcp/invocation-context.ts";
export * as McpToolAccess from "./mcp/tool/access.ts";
export { registerToolSearchFilter } from "./mcp/tool/exposure.ts";
export { resultToolkitRegistration } from "./mcp/http-server.ts";
export { PreviewAutomationBroker } from "./mcp/preview/automation-broker.ts";
export { ServerEnvironment } from "./environment/index.ts";
export { ProjectStoreV2 } from "./orchestration-v2/project/store.ts";
export { ManagedProjectFolders } from "./project/managed/project-folders.ts";
export {
  ThreadWorkspaceError,
  ThreadWorkspaceService,
} from "./project/thread-workspace/service.ts";
export {
  isActiveRun,
  latestActiveRun,
  ThreadManagementService,
} from "./orchestration-v2/thread/management-service.ts";
export { ProviderRegistry } from "./provider/registry.ts";
export {
  namesOrchestrationTool,
  registerOrchestrationInstructionsResolver,
} from "@t3tools/provider-core/server/orchestration-instructions";
export { setProjectUserInstructions } from "@t3tools/provider-core/server/user-instructions";
export { registerToolCallHintsResolver, type ToolCallHint } from "./provider/tool/call-hints.ts";
export {
  registerRestartContinuationGate,
  type RestartContinuationGate,
} from "./orchestration-v2/restart/continuation/gate.ts";
export { ServerSettingsService } from "./settings/index.ts";
export { noteToolFailure } from "./mcp/note/tool-failure.ts";
export { AnalyticsService, type TelemetryMilestone } from "./telemetry/analytics-service.ts";
export { registerHeartbeatCounts } from "./telemetry/heartbeat-counts.ts";
export {
  registerTurnContextResolver,
  TurnContextRefusal,
} from "./orchestration-v2/turn/context.ts";
export { registerThreadProjectMoveGate } from "./orchestration-v2/thread/project/move-gate.ts";
export { forkParked } from "./activation.ts";
export {
  UPCOMPUTER_PRODUCT_FLAGS,
  UPSTREAM_PRODUCT_FLAGS,
  type ProductFlags,
} from "@t3tools/shared/product-flags";
export { BackgroundNotices } from "./background/notices.ts";
export { ServerConfig } from "./config.ts";
export { makeIsServerInternalPath } from "./auth/internal-paths.ts";
export * as HtmlRender from "./html-render/index.ts";
export * as PreviewBrowser from "./preview/browser/preview-browser.ts";
export * as PreviewBrowserHost from "./preview/browser/host.ts";
export * as PeerForwarding from "./peer/forwarding.ts";
export * as PeerLinks from "./peer/links.ts";
export * as PeerMcpClient from "./peer/mcp-client.ts";
export { ProjectToolkit } from "./mcp/toolkits/project/tools.ts";
export { RepositoryIdentityResolver } from "./project/repository/identity-resolver.ts";
