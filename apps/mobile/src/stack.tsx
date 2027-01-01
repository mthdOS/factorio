import { isDraftThreadRoute } from "./features/threads/route/state";
import { ComponentCatalogScreen } from "./features/development/component/catalog-screen";
import { PullRequestGuideStopScreen } from "./features/pull-requests/guide/pull-request/guide-screen";
import { PullRequestInlineCommentScreen } from "./features/pull-requests/inline/comment-screen";
import { PullRequestDiscussionScreen } from "./features/pull-requests/discussion-screen";
import { createWorkspaceStackNavigator } from "./features/layout/workspace-stack/create-navigator";
import {
  createPathConfigForStaticNavigation,
  getPathFromState,
  NavigationState,
  StackActions,
  useNavigation,
} from "@react-navigation/native";
import { createNativeStackScreen } from "@react-navigation/native-stack";
import { msg, T, useGT, useMessages, type Msg } from "gt-react-native";
import type { ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import { initialWindowMetrics } from "react-native-safe-area-context";
import { useResolveClassNames } from "uniwind";

import { AppText as Text } from "./components/ui/app/text";
import { androidWorkspaceDestinationAnimation } from "./lib/android/workspace-navigation";
import { FILE_PATH_LINK_PARAM } from "./lib/app/linking";
import { getCompactBrandHeaderOptions } from "./features/layout/workspace/brand/header-options";
import { WorkspaceConnectionStatusProvider } from "./features/home/workspace-connection/title";
import { WorkspaceRootScreen } from "./features/layout/workspace/root-screen";
import {
  recordHomeFocus,
  recordHomeTransitionEnd,
  recordHomeTransitionStart,
} from "./features/home/route/visibility";
import { AndroidWorkspaceTabsProvider } from "./features/layout/workspace/android-workspace/tabs/provider";
import {
  PullRequestRouteScreen,
  PullRequestFileRouteScreen,
} from "./features/pull-requests/route-screen";
import { PullRequestFilesSheet } from "./features/pull-requests/files/index";
import { PullRequestReviewSheet } from "./features/pull-requests/review-sheet";
import { PullRequestReviewersScreen } from "./features/pull-requests/reviewers-screen";
import { PullRequestLabelsScreen } from "./features/pull-requests/labels-screen";
import { PullRequestEditScreen } from "./features/pull-requests/edit-screen";
import { PullRequestFilterSearchScreen } from "./features/pull-requests/filter/search-screen";
import { IssueAssigneesScreen } from "./features/issues/assignees-screen";
import { IssueEditScreen } from "./features/issues/edit-screen";
import { IssueLabelsScreen } from "./features/issues/labels-screen";
import { IssueFilterSearchScreen } from "./features/issues/filter/search-screen";
import { IssueRouteScreen } from "./features/issues/route-screen";
import { TASK_SCREENS } from "./features/tasks/routes";
import {
  RenderErrorBoundary,
  RenderFailureView,
  type RenderFailureProps,
} from "./components/render/error-boundary";
import { ArchivedThreadsRouteScreen } from "./features/archive/archived/threads/route-screen";
import { ConnectOnboardingRouteScreen } from "./features/cloud/connect-onboarding/route-screen";
import { AttachmentFileScreen } from "./features/files/attachment/screen";
import { ThreadFilesTreeScreen, ThreadFileScreen } from "./features/files/thread/route-screen";
import { AdaptiveWorkspaceLayout } from "./features/layout/adaptive-workspace/layout";
import {
  HardwareKeyboardCommandOverlay,
  HardwareKeyboardCommandProvider,
} from "./features/keyboard/hardware-keyboard/command-provider";
import { ReviewCommentComposerSheet } from "./features/review/comment/composer-sheet";
import { ReviewSheet } from "./features/review/sheet";
import { ThreadTerminalRouteScreen } from "./features/terminal/thread-terminal/route-screen";
import { DevicePreviewRouteScreen } from "./features/devices/preview/route-screen";
import { BrowserPreviewRouteScreen } from "./features/browser/preview/route-screen";
import { LocalPreviewRouteScreen } from "./features/browser/local-preview/route-screen";
import { GitBranchesSheet } from "./features/threads/git/branches-sheet";
import { GitCommitSheet } from "./features/threads/git/commit-sheet";
import { GitConfirmSheet } from "./features/threads/git/confirm-sheet";
import { AndroidUpdateSheet } from "./features/android-update/sheet";
import { GitOverviewSheet } from "./features/threads/git/overview-sheet";
import { ThreadPullRequestsSheet } from "./features/threads/pull/requests-sheet";
import { ThreadGroupEditSheet } from "./features/threads/group/edit-sheet";
import { ThreadAgentsSheet } from "./features/threads/agents/sheet";
import { LinkedThreadSheet } from "./features/threads/linked/sheet";
import { ThreadGuestShareSheet } from "./features/threads/guest/share/sheet";
import { ThreadWorkspaceSheet } from "./features/threads/workspace/sheet";
import { ThreadHandoffSheet } from "./features/threads/handoff/sheet";
import { ThreadBackgroundWorkSheet } from "./features/threads/background/work-sheet";
import { ThreadQueueSheet } from "./features/threads/queue-control/index";
import { FullscreenThreadRouteScreen, ThreadRouteScreen } from "./features/threads/route/screen";
import { McpAppFullscreenScreen } from "./features/threads/mcp/app/fullscreen-screen";
import { ConnectionsRouteScreen } from "./features/connection/route-screen";
import { WelcomeRouteScreen } from "./features/connection/welcome/route-screen";
import { ConnectionsNewRouteScreen } from "./features/connection/new/route-screen";
import { AddProjectDestinationRoute } from "./features/projects/add-project/destination-route";
import {
  AddProjectLocalRoute,
  ThreadWorkspaceFolderRoute,
} from "./features/projects/add-project/local-route";
import { AddProjectNewRoute } from "./features/projects/add-project/new-route";
import { AddProjectRepositoryRoute } from "./features/projects/add-project/repository-route";
import { AddProjectSourceRoute } from "./features/projects/add-project/source-route";
import {
  NewTaskBranchPickerRouteScreen,
  NewTaskEnvironmentPickerRouteScreen,
  NewTaskRepositoriesPickerRouteScreen,
} from "./features/threads/new-task/context/picker-screens";
import {
  ExistingThreadSettingsRouteScreen,
  NewTaskThreadSettingsRouteScreen,
} from "./features/threads/settings/sheet/index";
import { NewTaskFlowProvider } from "./features/threads/new-task/flow/provider";
import { newTaskFlowKey } from "./features/threads/new-task/flow/state";
import { NewTaskRouteScreen } from "./features/threads/new-task/route-screen";
import { SettingsNavigationRouteScreen } from "./features/settings/navigation/route-screen";
import { SettingsThreadRowsRouteScreen } from "./features/settings/thread/rows/route-screen";
import { SettingsAppearanceRouteScreen } from "./features/settings/appearance/route-screen";
import { SettingsClientStorageRouteScreen } from "./features/settings/client-storage/route-screen";
import { SettingsDiagnosticsRouteScreen } from "./features/diagnostics/settings-diagnostics/route-screen";
import { SettingsProviderEnvironmentsRouteScreen } from "./features/settings/provider/environments/route-screen";
import { SettingsProviderAccountsRouteScreen } from "./features/settings/provider/accounts/route-screen";
import { SettingsProviderModelsRouteScreen } from "./features/settings/provider/models/route-screen";
import { SettingsProviderRouteScreen } from "./features/settings/provider/route-screen";
import { SettingsProviderSessionsRouteScreen } from "./features/settings/provider/sessions/route-screen";
import { AccountRouteScreen, AccountSheetHost } from "./features/layout/account-presentation";
import { SettingsAccessClientRouteScreen } from "./features/settings/access/client/route-screen";
import {
  SettingsAccessPermissionsRouteScreen,
  SettingsAccessRouteScreen,
} from "./features/settings/access/route-screen";
import { SettingsPairingLinkRouteScreen } from "./features/settings/access/pairing-link/route-screen";
import { SettingsEnvironmentDetailRouteScreen } from "./features/settings/environment/detail/route-screen";
import {
  SettingsIssueTrackerRouteScreen,
  SettingsSourceControlProviderRouteScreen,
} from "./features/settings/source-control/detail/route-screens";
import { SettingsEnvironmentsRouteScreen } from "./features/settings/environments/route-screen";
import { SettingsFollowUpRouteScreen } from "./features/settings/follow-up/route-screen";
import { SettingsLanguageRouteScreen } from "./features/settings/language/route-screen";
import {
  SettingsEnvironmentMaintenanceRouteScreen,
  SettingsThreadsRouteScreen,
  SettingsWorktreesRouteScreen,
  SettingsEnvironmentSourceControlRouteScreen,
} from "./features/settings/server-controls/route-screen";
import {
  SettingsScheduledTasksRouteScreen,
  SettingsScheduledTaskNewRouteScreen,
  SettingsScheduledTaskEditRouteScreen,
} from "./features/settings/scheduled/tasks/route-screen";
import { SettingsTextGeneratorModelsRouteScreen } from "./features/settings/text/generator/models/route-screen";
import { SettingsTextGeneratorRouteScreen } from "./features/settings/text/generator/route-screen";
import { SettingsUsageSourceRouteScreen } from "./features/settings/usage/source/route-screen";
import { SettingsToolsServerRouteScreen } from "./features/settings/tools/server/route-screen";
import { SettingsToolsRouteScreen } from "./features/settings/tools/route-screen";
import {
  ScheduledTaskModelPickerRouteScreen,
  ScheduledTaskBranchPickerRouteScreen,
  ScheduledTaskThreadPickerRouteScreen,
} from "./features/settings/scheduled/task/picker-screens";
import { SettingsKeyboardRouteScreen } from "./features/settings/keyboard/route-screen";
import { SettingsLegalRouteScreen } from "./features/settings/legal/route-screen";
import {
  SettingsVoiceAdvancedRouteScreen,
  SettingsVoiceRouteScreen,
} from "./features/settings/voice/route-screen";
import { SettingsVoiceModelsRouteScreen } from "./features/settings/voice/models/route-screen";
import {
  SettingsOpenSourceLicenseRouteScreen,
  SettingsOpenSourceLicensesRouteScreen,
} from "./features/settings/open/source-licenses/route-screen";
import { SettingsProjectGroupingRouteScreen } from "./features/settings/project/grouping/route-screen";
import { SettingsProjectOverviewRouteScreen } from "./features/settings/project/overview/route-screen";
import { UsageLimitAccountScreen } from "./features/usage/limits/pooled";
import { UsageRouteScreen } from "./features/usage/route-screen";
import { WorkflowRunRouteScreen } from "./features/workflows/run/route-screen";
import { WorkflowStepSheet } from "./features/workflows/step/sheet";
import { SettingsAboutRouteScreen } from "./features/settings/about/route-screen";
import { SettingsNotificationsRouteScreen } from "./features/settings/notifications/route-screen";
import { SettingsRouteScreen } from "./features/settings/route-screen";
import { SettingsLabsRouteScreen } from "./features/settings/thread/sections";
import { SettingsEnvironmentFilterProvider } from "./features/settings/environment/filter";
import {
  isSettingsRoute,
  openSettings,
  settingsOpenIn,
} from "./features/settings/navigation/index";
import { DEFAULT_SETTINGS_PAGE } from "./features/layout/workspace/tab/navigation";
import {
  isWorkspaceOverlayRoute,
  registerPresentedRoutes,
} from "./features/layout/workspace/overlay-routes";
import { ShowcaseReadyMarker } from "./features/showcase/capture/coordinator";
import { immersiveRoute, modalRoute, pageRoute, sheetRoute } from "./features/layout/route-options";
import { deriveLayout, settingsHasColumns } from "./lib/layout/index";
import { useNativeLayoutMetrics } from "./native/layout/metrics";
import { isPresentedRoute } from "./native/workspace/stack-projection";
import { workspaceDetailRouter } from "./features/layout/workspace/detail-selection";

const settingsPage = () => pageRoute({ itemStyle: "standard" });

const { title: _compactBrandTitle, ...compactBrandHeaderOptions } = getCompactBrandHeaderOptions();

// Resolved in the rendered Navigator's screenOptions so each header title follows the UI language;
// route options stay plain objects because registerPresentedRoutes reads them at load.
const ROUTE_TITLES: Readonly<Record<string, string | Msg>> = {
  Settings: msg("Settings"),
  SettingsEnvironments: msg("Environments"),
  SettingsEnvironmentDetail: msg("Environment"),
  SettingsAccess: msg("Sharing & access"),
  SettingsAccessClient: msg("Client"),
  SettingsAccessPermissions: msg("Your permissions"),
  SettingsPairingLink: msg("New pairing link"),
  SettingsEnvironmentNewThreads: msg("Threads"),
  SettingsEnvironmentSourceControl: msg("Source control & issues"),
  SettingsSourceControlProvider: msg({
    context: "settings page of one source control provider",
  })`Provider`,
  SettingsIssueTracker: msg("Issue tracker"),
  SettingsEnvironmentAgentBehavior: msg("Threads"),
  SettingsWorktrees: msg("Worktrees"),
  SettingsLabs: msg("Labs"),
  SettingsProviderAccounts: msg("Providers"),
  SettingsProviderEnvironments: msg("Account"),
  SettingsUsageSource: msg("Usage source"),
  SettingsTextGenerator: msg("Text generator"),
  SettingsProviderModels: msg("Models"),
  SettingsProviderSessions: msg("Native sessions"),
  SettingsProvider: msg({ context: "settings page of one coding agent provider" })`Provider`,
  SettingsEnvironmentMaintenance: msg("Maintenance"),
  SettingsNotifications: msg("Notifications"),
  SettingsThreads: msg("Threads"),
  SettingsAbout: msg("About"),
  SettingsEnvironmentNew: msg("Add Environment"),
  SettingsArchive: msg({ context: "noun, settings page of archived threads" })`Archive`,
  SettingsNavigation: msg("Navigation tabs"),
  SettingsThreadRows: msg("Thread rows"),
  SettingsAppearance: msg("Appearance"),
  SettingsProjectGrouping: msg("General"),
  SettingsOrganization: msg("General"),
  SettingsLanguage: msg("Language"),
  SettingsProjectOverview: msg("Projects"),
  SettingsKeyboard: msg("Keyboard"),
  SettingsVoice: msg("Voice"),
  SettingsVoiceAdvanced: msg("Advanced"),
  SettingsFollowUp: msg({ context: "noun, settings page title" })`Chat`,
  SettingsScheduledTasks: msg("Scheduled prompts"),
  SettingsTools: msg("Tools"),
  SettingsToolsServer: msg("MCP server"),
  SettingsScheduledTaskNew: msg("New prompt"),
  SettingsScheduledTaskEdit: msg("Edit prompt"),
  SettingsScheduledTaskBranch: msg("Base branch"),
  SettingsScheduledTaskThread: msg("Destination"),
  SettingsClientStorage: msg("Client Storage"),
  SettingsDiagnostics: msg("Diagnostics"),
  SettingsUsageAccount: msg("Account"),
  SettingsOpenSourceLicenses: msg("Open source licenses"),
  SettingsOpenSourceLicense: msg("License notice"),
  SettingsUsage: msg("Usage"),
  ComponentCatalog: msg("UI components"),
  NewTaskProject: msg("Choose project"),
  NewTaskEnvironment: msg("Environment"),
  NewTaskBranch: msg("Branch"),
  NewTaskRepositories: msg("Repositories"),
  AddProject: msg("Add project"),
  ThreadFiles: msg("Files"),
  WorkflowRun: msg({ context: "noun, page title for one workflow run" })`Run`,
  SettingsLegal: msg("Privacy policy"),
  ConnectOnboarding: msg`Set up ${{ product: "UpComputer Connect" }}`,
  Connections: msg("Environments"),
  ConnectionsNew: msg("Add Environment"),
};

// Native stack takes a fraction of the safe height. Nitro keeps at least 620pt for the list and options.
function modelPickerDetent() {
  if (Platform.OS !== "ios" || Platform.isPad || !initialWindowMetrics) return 0.8;
  const { frame, insets } = initialWindowMetrics;
  const height = frame.height - insets.top - insets.bottom;
  return height <= 620 ? "full" : Math.max(0.8, 620 / height);
}

const THREAD_SETTINGS_ROUTE = {
  ...sheetRoute({ detent: modelPickerDetent(), header: "none", android: "card", spansRail: true }),
  sheetExpandsWhenScrolledToEdge: false,
};

// Search sheets push on Android like the branch picker; a formSheet there leaves the list's
// header peeking above it once the keyboard opens.
const SEARCH_SHEET_ROUTE = sheetRoute({ detent: 0.75, android: "card", itemStyle: "editor" });

const SETTINGS_SCREENS = {
  Settings: createNativeStackScreen({
    screen: SettingsRouteScreen,
    linking: "settings",
    options: {
      ...pageRoute({ itemStyle: "standard", root: true }),
      ...(Platform.OS === "android" ? { animation: "none" as const } : {}),
    },
  }),
  SettingsEnvironments: createNativeStackScreen({
    screen: SettingsEnvironmentsRouteScreen,
    linking: "settings/environments",
    options: settingsPage(),
  }),
  SettingsEnvironmentDetail: createNativeStackScreen({
    screen: SettingsEnvironmentDetailRouteScreen,
    linking: "settings/environments/:environmentId",
    options: settingsPage(),
  }),
  SettingsAccess: createNativeStackScreen({
    screen: SettingsAccessRouteScreen,
    linking: "settings/access",
    options: settingsPage(),
  }),
  SettingsAccessClient: createNativeStackScreen({
    screen: SettingsAccessClientRouteScreen,
    options: settingsPage(),
  }),
  SettingsAccessPermissions: createNativeStackScreen({
    screen: SettingsAccessPermissionsRouteScreen,
    options: settingsPage(),
  }),
  SettingsPairingLink: createNativeStackScreen({
    screen: SettingsPairingLinkRouteScreen,
    options: settingsPage(),
  }),
  // Old links to New threads and Agent behavior open Threads, which absorbed them.
  SettingsEnvironmentNewThreads: createNativeStackScreen({
    screen: SettingsThreadsRouteScreen,
    linking: "settings/new-threads",
    options: settingsPage(),
  }),
  SettingsEnvironmentSourceControl: createNativeStackScreen({
    screen: SettingsEnvironmentSourceControlRouteScreen,
    linking: "settings/source-control",
    options: settingsPage(),
  }),
  SettingsSourceControlProvider: createNativeStackScreen({
    screen: SettingsSourceControlProviderRouteScreen,
    options: settingsPage(),
  }),
  SettingsIssueTracker: createNativeStackScreen({
    screen: SettingsIssueTrackerRouteScreen,
    options: settingsPage(),
  }),
  SettingsEnvironmentAgentBehavior: createNativeStackScreen({
    screen: SettingsThreadsRouteScreen,
    linking: "settings/agent-behavior",
    options: settingsPage(),
  }),
  SettingsWorktrees: createNativeStackScreen({
    screen: SettingsWorktreesRouteScreen,
    linking: "settings/worktrees",
    options: settingsPage(),
  }),
  SettingsLabs: createNativeStackScreen({
    screen: SettingsLabsRouteScreen,
    linking: "settings/labs",
    options: settingsPage(),
  }),
  SettingsProviderAccounts: createNativeStackScreen({
    screen: SettingsProviderAccountsRouteScreen,
    linking: "settings/provider-accounts",
    options: settingsPage(),
  }),
  SettingsProviderEnvironments: createNativeStackScreen({
    screen: SettingsProviderEnvironmentsRouteScreen,
    options: settingsPage(),
  }),
  SettingsTextGenerator: createNativeStackScreen({
    screen: SettingsTextGeneratorRouteScreen,
    options: settingsPage(),
  }),
  SettingsUsageSource: createNativeStackScreen({
    screen: SettingsUsageSourceRouteScreen,
    options: settingsPage(),
  }),
  SettingsProviderSessions: createNativeStackScreen({
    screen: SettingsProviderSessionsRouteScreen,
    options: settingsPage(),
  }),
  SettingsProvider: createNativeStackScreen({
    screen: SettingsProviderRouteScreen,
    options: settingsPage(),
  }),
  SettingsProviderModels: createNativeStackScreen({
    screen: SettingsProviderModelsRouteScreen,
    options: settingsPage(),
  }),
  SettingsEnvironmentMaintenance: createNativeStackScreen({
    screen: SettingsEnvironmentMaintenanceRouteScreen,
    linking: "settings/maintenance",
    options: settingsPage(),
  }),
  SettingsNotifications: createNativeStackScreen({
    screen: SettingsNotificationsRouteScreen,
    linking: "settings/notifications",
    options: settingsPage(),
  }),
  SettingsThreads: createNativeStackScreen({
    screen: SettingsThreadsRouteScreen,
    linking: "settings/thread-preferences",
    options: settingsPage(),
  }),
  SettingsAbout: createNativeStackScreen({
    screen: SettingsAboutRouteScreen,
    linking: "settings/about",
    options: settingsPage(),
  }),
  SettingsEnvironmentNew: createNativeStackScreen({
    screen: ConnectionsNewRouteScreen,
    linking: "settings/environment-new",
    options: settingsPage(),
  }),
  SettingsArchive: createNativeStackScreen({
    screen: ArchivedThreadsRouteScreen,
    linking: "settings/archive",
    options: settingsPage(),
  }),
  SettingsNavigation: createNativeStackScreen({
    screen: SettingsNavigationRouteScreen,
    linking: "settings/navigation-tabs",
    options: settingsPage(),
  }),
  SettingsThreadRows: createNativeStackScreen({
    screen: SettingsThreadRowsRouteScreen,
    linking: "settings/thread-rows",
    options: settingsPage(),
  }),
  SettingsAppearance: createNativeStackScreen({
    screen: SettingsAppearanceRouteScreen,
    linking: "settings/appearance",
    options: settingsPage(),
  }),
  SettingsProjectGrouping: createNativeStackScreen({
    screen: SettingsProjectGroupingRouteScreen,
    linking: "settings/project-grouping",
    options: settingsPage(),
  }),
  SettingsOrganization: createNativeStackScreen({
    screen: SettingsProjectGroupingRouteScreen,
    linking: "settings/organization",
    options: settingsPage(),
  }),
  SettingsLanguage: createNativeStackScreen({
    screen: SettingsLanguageRouteScreen,
    linking: "settings/language",
    options: settingsPage(),
  }),
  SettingsProjectOverview: createNativeStackScreen({
    screen: SettingsProjectOverviewRouteScreen,
    linking: "settings/project",
    options: settingsPage(),
  }),
  SettingsKeyboard: createNativeStackScreen({
    screen: SettingsKeyboardRouteScreen,
    linking: "settings/keyboard",
    options: settingsPage(),
  }),
  SettingsVoice: createNativeStackScreen({
    screen: SettingsVoiceRouteScreen,
    linking: { path: "settings/voice", alias: ["settings/microphone"] },
    options: settingsPage(),
  }),
  SettingsVoiceAdvanced: createNativeStackScreen({
    screen: SettingsVoiceAdvancedRouteScreen,
    linking: "settings/voice/advanced",
    options: settingsPage(),
  }),
  SettingsTextGeneratorModels: createNativeStackScreen({
    screen: SettingsTextGeneratorModelsRouteScreen,
    options: SEARCH_SHEET_ROUTE,
  }),
  SettingsVoiceModels: createNativeStackScreen({
    screen: SettingsVoiceModelsRouteScreen,
    options: SEARCH_SHEET_ROUTE,
  }),
  SettingsFollowUp: createNativeStackScreen({
    screen: SettingsFollowUpRouteScreen,
    linking: "settings/follow-ups",
    options: settingsPage(),
  }),
  SettingsTools: createNativeStackScreen({
    screen: SettingsToolsRouteScreen,
    linking: "settings/tools",
    options: settingsPage(),
  }),
  SettingsToolsServer: createNativeStackScreen({
    screen: SettingsToolsServerRouteScreen,
    options: settingsPage(),
  }),
  SettingsScheduledTasks: createNativeStackScreen({
    screen: SettingsScheduledTasksRouteScreen,
    linking: "settings/scheduled-tasks",
    options: {
      ...settingsPage(),
      headerTitleStyle: { fontSize: 16, fontWeight: "800" },
    },
  }),
  SettingsScheduledTaskNew: createNativeStackScreen({
    screen: SettingsScheduledTaskNewRouteScreen,
    linking: "settings/scheduled-tasks/new",
    options: settingsPage(),
  }),
  SettingsScheduledTaskEdit: createNativeStackScreen({
    screen: SettingsScheduledTaskEditRouteScreen,
    options: settingsPage(),
  }),
  SettingsScheduledTaskBranch: createNativeStackScreen({
    screen: ScheduledTaskBranchPickerRouteScreen,
    options: settingsPage(),
  }),
  SettingsScheduledTaskThread: createNativeStackScreen({
    screen: ScheduledTaskThreadPickerRouteScreen,
    options: settingsPage(),
  }),
  SettingsScheduledTaskModel: createNativeStackScreen({
    screen: ScheduledTaskModelPickerRouteScreen,
    options: THREAD_SETTINGS_ROUTE,
  }),
  SettingsClientStorage: createNativeStackScreen({
    screen: SettingsClientStorageRouteScreen,
    linking: "settings/client-storage",
    options: settingsPage(),
  }),
  SettingsDiagnostics: createNativeStackScreen({
    screen: SettingsDiagnosticsRouteScreen,
    linking: "settings/diagnostics",
    options: settingsPage(),
  }),
  // These params snapshot the tap time, local filters, and freshly aggregated pools.
  // A linking path would round-trip them as URL query strings and preserve stale values.
  SettingsUsageAccount: createNativeStackScreen({
    screen: UsageLimitAccountScreen,
    options: settingsPage(),
  }),
  SettingsOpenSourceLicenses: createNativeStackScreen({
    screen: SettingsOpenSourceLicensesRouteScreen,
    linking: "settings/open-source-licenses",
    options: settingsPage(),
  }),
  SettingsOpenSourceLicense: createNativeStackScreen({
    screen: SettingsOpenSourceLicenseRouteScreen,
    linking: "settings/open-source-licenses/:entryKey",
    options: settingsPage(),
  }),
  SettingsUsage: createNativeStackScreen({
    screen: UsageRouteScreen,
    linking: "settings/usage",
    options: settingsPage(),
  }),
  SettingsAuth: createNativeStackScreen({
    screen: AccountRouteScreen,
    linking: "settings/auth",
    options: { headerShown: false, presentation: "modal" },
  }),
  SettingsWaitlist: createNativeStackScreen({
    screen: AccountRouteScreen,
    linking: "settings/waitlist",
    options: { headerShown: false, presentation: "modal" },
  }),
};

// iOS 26 header morphing requires one UINavigationBar; nested stacks make the whole screen slide.
const THREAD_LINKING_PREFIX = "threads/:environmentId/:threadId";

export function workspaceLocationFromState(state: NavigationState) {
  const routes = state.routes.filter((route) => !isWorkspaceOverlayRoute(route.name));
  const effectiveState =
    routes.length > 0 && routes.length !== state.routes.length
      ? ({ ...state, routes, index: routes.length - 1 } as NavigationState)
      : state;
  const path = getPathFromState(effectiveState, navigationPathConfig);
  const route = effectiveState.routes[effectiveState.index];
  return {
    pathname: path.startsWith("/") ? path : `/${path}`,
    routeKey: route?.key,
    routeName: route?.name,
  };
}

export function rootPathnameFromState(state: NavigationState): string {
  const path = getPathFromState(state, navigationPathConfig);
  return path.startsWith("/") ? path : `/${path}`;
}

function RootStackLayout(props: {
  readonly children: React.ReactNode;
  readonly state: NavigationState;
}) {
  const pathname = rootPathnameFromState(props.state);
  const workspaceLocation = workspaceLocationFromState(props.state);
  const settingsOpen = settingsOpenIn(
    props.state.routes
      .slice(0, props.state.index + 1)
      .filter((route) => !isWorkspaceOverlayRoute(route.name)),
  );
  // The flow follows the draft route even while a pushed Thread covers it, so
  // its state lives exactly as long as the route.
  const draftRoute = props.state.routes.findLast(isDraftThreadRoute);
  const draftRouteOnTop =
    draftRoute !== undefined &&
    props.state.routes.findLast((route) => route.name === "Thread") === draftRoute;
  const draftParams = (
    draftRoute?.params as { draft?: { draftId?: string | string[] } } | undefined
  )?.draft;
  const routeDraftId = Array.isArray(draftParams?.draftId)
    ? draftParams.draftId[0]
    : draftParams?.draftId;

  return (
    <NewTaskFlowProvider
      active={draftRouteOnTop}
      flowKey={draftRoute === undefined ? undefined : newTaskFlowKey(draftRoute)}
      routeDraftId={routeDraftId}
    >
      <HardwareKeyboardCommandProvider pathname={pathname}>
        <ShowcaseReadyMarker />
        <SettingsEnvironmentFilterProvider open={settingsOpen}>
          <WorkspaceConnectionStatusProvider>
            <AndroidWorkspaceTabsProvider state={props.state}>
              <AdaptiveWorkspaceLayout
                pathname={workspaceLocation.pathname}
                workspaceRouteKey={workspaceLocation.routeKey}
                workspaceRouteName={workspaceLocation.routeName}
              >
                {props.children}
                <HardwareKeyboardCommandOverlay />
              </AdaptiveWorkspaceLayout>
            </AndroidWorkspaceTabsProvider>
          </WorkspaceConnectionStatusProvider>
        </SettingsEnvironmentFilterProvider>
      </HardwareKeyboardCommandProvider>
    </NewTaskFlowProvider>
  );
}

function NotFoundScreen() {
  const navigation = useNavigation();
  const screenBgStyle = StyleSheet.flatten(useResolveClassNames("bg-screen"));
  const primaryBgStyle = StyleSheet.flatten(useResolveClassNames("bg-primary"));
  const returnHomeButtonStyle = StyleSheet.flatten([
    {
      borderRadius: 999,
      paddingHorizontal: 20,
      paddingVertical: 14,
    },
    primaryBgStyle,
  ]);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        flexGrow: 1,
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        paddingHorizontal: 24,
        paddingVertical: 32,
      }}
      style={[{ flex: 1 }, screenBgStyle]}
    >
      <Text className="text-3xl font-t3-bold text-foreground" selectable>
        <T>Route not found</T>
      </Text>
      <Pressable
        style={returnHomeButtonStyle}
        onPress={() => navigation.dispatch(StackActions.replace("Home"))}
      >
        <Text className="text-base font-t3-bold text-primary-foreground">
          <T>Return home</T>
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const RootStackConfig = createWorkspaceStackNavigator({
  initialRouteName: "Home",
  UNSTABLE_router: workspaceDetailRouter,
  // React Navigation calls layouts inline; compiled components would share the navigator's memo cache.
  layout: (props) => <RootStackLayout {...props} />,
  screenOptions: { headerShown: false },
  screens: {
    ...(__DEV__
      ? {
          ComponentCatalog: createNativeStackScreen({
            screen: ComponentCatalogScreen,
            linking: "dev/components",
          }),
        }
      : {}),
    Home: createNativeStackScreen({
      screen: WorkspaceRootScreen,
      linking: "",
      listeners: ({ navigation }) => ({
        transitionStart: ({ data }) => recordHomeTransitionStart(data.closing),
        transitionEnd: ({ data }) => recordHomeTransitionEnd(data.closing, navigation.isFocused()),
        focus: recordHomeFocus,
      }),
      options: {
        ...pageRoute({ duoMinimize: "never", root: true }),
        contentStyle: { backgroundColor: "transparent" },
        ...compactBrandHeaderOptions,
      },
    }),
    PullRequest: createNativeStackScreen({
      screen: PullRequestRouteScreen,
      linking: {
        path: "pull-requests/:environmentId/:projectId/:repository/:number",
        parse: { number: Number },
      },
      options: pageRoute({ duoMinimize: "never" }),
    }),
    PullRequestGuideStop: createNativeStackScreen({
      screen: PullRequestGuideStopScreen,
      options: pageRoute(),
    }),
    PullRequestFile: createNativeStackScreen({
      screen: PullRequestFileRouteScreen,
      options: pageRoute(),
    }),
    PullRequestFiles: createNativeStackScreen({
      screen: PullRequestFilesSheet,
      options: sheetRoute({ detent: 0.6 }),
    }),
    PullRequestReviewers: createNativeStackScreen({
      screen: PullRequestReviewersScreen,
      options: sheetRoute({ detent: 0.75, itemStyle: "editor", duoMinimize: "never" }),
    }),
    PullRequestLabels: createNativeStackScreen({
      screen: PullRequestLabelsScreen,
      options: SEARCH_SHEET_ROUTE,
    }),
    PullRequestFilterSearch: createNativeStackScreen({
      screen: PullRequestFilterSearchScreen,
      options: SEARCH_SHEET_ROUTE,
    }),
    PullRequestDiscussion: createNativeStackScreen({
      screen: PullRequestDiscussionScreen,
      options: pageRoute(),
    }),
    PullRequestInlineComment: createNativeStackScreen({
      screen: PullRequestInlineCommentScreen,
      options: sheetRoute({ detent: 0.75, android: "fullScreen" }),
    }),
    PullRequestReview: createNativeStackScreen({
      screen: PullRequestReviewSheet,
      options: sheetRoute({ detent: 0.75, androidFit: true }),
    }),
    PullRequestEdit: createNativeStackScreen({
      screen: PullRequestEditScreen,
      options: sheetRoute({ detent: 0.75, androidFit: true }),
    }),
    Issue: createNativeStackScreen({
      screen: IssueRouteScreen,
      linking: "issues/:environmentId/:projectId/:tracker/:scope/:issueKey",
      options: pageRoute({ duoMinimize: "never" }),
    }),
    IssueEdit: createNativeStackScreen({
      screen: IssueEditScreen,
      options: sheetRoute({ detent: 0.75, androidFit: true }),
    }),
    IssueLabels: createNativeStackScreen({
      screen: IssueLabelsScreen,
      options: SEARCH_SHEET_ROUTE,
    }),
    IssueAssignees: createNativeStackScreen({
      screen: IssueAssigneesScreen,
      options: SEARCH_SHEET_ROUTE,
    }),
    IssueFilterSearch: createNativeStackScreen({
      screen: IssueFilterSearchScreen,
      options: SEARCH_SHEET_ROUTE,
    }),
    ...TASK_SCREENS,
    Thread: createNativeStackScreen({
      screen: ThreadRouteScreen,
      linking: { path: "threads/:environmentId?/:threadId?", alias: ["new/draft"] },
      options: pageRoute({ duoMinimize: "onScrollUp" }),
    }),
    NewTaskProject: createNativeStackScreen({
      screen: NewTaskRouteScreen,
      linking: { path: "new", alias: ["new/project"] },
      options: pageRoute(),
    }),
    NewTaskEnvironment: createNativeStackScreen({
      linking: "new/draft/environment",
      screen: NewTaskEnvironmentPickerRouteScreen,
      options: pageRoute(),
    }),
    NewTaskBranch: createNativeStackScreen({
      linking: "new/draft/branch",
      screen: NewTaskBranchPickerRouteScreen,
      options: pageRoute(),
    }),
    NewTaskRepositories: createNativeStackScreen({
      linking: "new/draft/repositories",
      screen: NewTaskRepositoriesPickerRouteScreen,
      options: pageRoute(),
    }),
    AddProject: createNativeStackScreen({
      linking: "new/add-project",
      screen: AddProjectSourceRoute,
      // Up.computer: a sheet over the Chats list, as the desktop's Add project dialog.
      options: sheetRoute({ detent: "full", android: "card" }),
    }),
    AddProjectRepository: createNativeStackScreen({
      linking: "new/add-project/repository",
      screen: AddProjectRepositoryRoute,
      options: pageRoute(),
    }),
    AddProjectDestination: createNativeStackScreen({
      linking: "new/add-project/destination",
      screen: AddProjectDestinationRoute,
      options: pageRoute(),
    }),
    AddProjectLocal: createNativeStackScreen({
      linking: "new/add-project/local",
      screen: AddProjectLocalRoute,
      options: pageRoute(),
    }),
    AddProjectNew: createNativeStackScreen({
      linking: "new/add-project/new",
      screen: AddProjectNewRoute,
      options: pageRoute(),
    }),
    NewTaskFiles: createNativeStackScreen({
      linking: "new/draft/files",
      screen: ThreadFilesTreeScreen,
      options: pageRoute({ header: "solid" }),
    }),
    NewTaskFile: createNativeStackScreen({
      linking: `new/draft/files/${FILE_PATH_LINK_PARAM}`,
      screen: ThreadFileScreen,
      options: pageRoute({ header: "solid" }),
    }),
    NewTaskAttachment: createNativeStackScreen({
      screen: AttachmentFileScreen,
      linking: "new/draft/attachments/:attachmentId",
      options: pageRoute({ header: "solid" }),
    }),
    NewTaskThreadSettings: createNativeStackScreen({
      screen: NewTaskThreadSettingsRouteScreen,
      linking: "new/draft/settings",
      options: THREAD_SETTINGS_ROUTE,
    }),
    ThreadTerminal: createNativeStackScreen({
      screen: ThreadTerminalRouteScreen,
      linking: `${THREAD_LINKING_PREFIX}/terminal`,
      options: pageRoute({ header: "solid" }),
    }),
    ThreadInspectorFullscreen: createNativeStackScreen({
      screen: FullscreenThreadRouteScreen,
      options: modalRoute({ header: "glass", itemStyle: "editor", duoMinimize: "onScrollUp" }),
    }),
    ThreadDevicePreview: createNativeStackScreen({
      screen: DevicePreviewRouteScreen,
      linking: `${THREAD_LINKING_PREFIX}/devices`,
      options: immersiveRoute({ hideSystemBars: true }),
    }),
    ThreadBrowserPreview: createNativeStackScreen({
      screen: BrowserPreviewRouteScreen,
      linking: `${THREAD_LINKING_PREFIX}/browser`,
      options: immersiveRoute({ fullWidth: true }),
    }),
    ThreadLocalPreview: createNativeStackScreen({
      screen: LocalPreviewRouteScreen,
      linking: "environments/:environmentId/local-preview",
      options: immersiveRoute({ fullWidth: true }),
    }),
    ThreadReview: createNativeStackScreen({
      screen: ReviewSheet,
      linking: `${THREAD_LINKING_PREFIX}/review`,
      options: pageRoute(),
    }),
    ThreadReviewComment: createNativeStackScreen({
      screen: ReviewCommentComposerSheet,
      linking: `${THREAD_LINKING_PREFIX}/review-comment`,
      options: sheetRoute({ detent: 0.55, android: "fullScreen" }),
    }),
    ThreadFiles: createNativeStackScreen({
      screen: ThreadFilesTreeScreen,
      linking: `${THREAD_LINKING_PREFIX}/files`,
      options: pageRoute(),
    }),
    ThreadFile: createNativeStackScreen({
      screen: ThreadFileScreen,
      linking: `${THREAD_LINKING_PREFIX}/files/${FILE_PATH_LINK_PARAM}`,
      options: pageRoute(),
    }),
    ThreadMcpApp: createNativeStackScreen({
      screen: McpAppFullscreenScreen,
      linking: `${THREAD_LINKING_PREFIX}/apps/:itemId`,
      options: { ...modalRoute({ header: "solid" }), gestureEnabled: false },
    }),
    ThreadAttachment: createNativeStackScreen({
      screen: AttachmentFileScreen,
      linking: `${THREAD_LINKING_PREFIX}/attachments/:attachmentId`,
      options: pageRoute({ header: "solid" }),
    }),
    ThreadSettingsSheet: createNativeStackScreen({
      screen: ExistingThreadSettingsRouteScreen,
      options: THREAD_SETTINGS_ROUTE,
    }),
    ThreadQueue: createNativeStackScreen({
      screen: ThreadQueueSheet,
      options: sheetRoute({ detent: 0.65, androidMaxDetent: 0.95 }),
    }),
    WorkflowRun: createNativeStackScreen({
      screen: WorkflowRunRouteScreen,
      linking: { path: "workflows/:environmentId/:runId" },
      options: pageRoute(),
    }),
    WorkflowStep: createNativeStackScreen({
      screen: WorkflowStepSheet,
      options: sheetRoute({ detent: 0.6, androidMaxDetent: 0.95 }),
    }),
    ThreadBackgroundWork: createNativeStackScreen({
      screen: ThreadBackgroundWorkSheet,
      options: sheetRoute({ detent: 0.82, androidMaxDetent: 0.95 }),
    }),
    ThreadGroupEdit: createNativeStackScreen({
      screen: ThreadGroupEditSheet,
      options: sheetRoute({ detent: 0.82, itemStyle: "editor" }),
    }),
    ThreadAgents: createNativeStackScreen({
      screen: ThreadAgentsSheet,
      options: sheetRoute({ detent: 0.5, androidMaxDetent: 0.9 }),
    }),
    LinkedThread: createNativeStackScreen({
      screen: LinkedThreadSheet,
      options: sheetRoute({ detent: 0.9, android: "fullScreen" }),
    }),
    // Maximized from the inspector, like ThreadInspectorFullscreen.
    LinkedThreadFullscreen: createNativeStackScreen({
      screen: LinkedThreadSheet,
      options: modalRoute({ header: "glass", itemStyle: "editor", duoMinimize: "onScrollUp" }),
    }),
    ThreadGuestShare: createNativeStackScreen({
      screen: ThreadGuestShareSheet,
      options: sheetRoute({ detent: 0.5 }),
    }),
    ThreadWorkspaceFolder: createNativeStackScreen({
      screen: ThreadWorkspaceFolderRoute,
      options: pageRoute(),
    }),
    ThreadWorkspace: createNativeStackScreen({
      screen: ThreadWorkspaceSheet,
      options: sheetRoute({ detent: 0.62, androidMaxDetent: 0.9 }),
    }),
    ThreadHandoff: createNativeStackScreen({
      screen: ThreadHandoffSheet,
      options: sheetRoute({ detent: 0.5, androidMaxDetent: 0.9 }),
    }),
    GitOverview: createNativeStackScreen({
      screen: GitOverviewSheet,
      linking: `${THREAD_LINKING_PREFIX}/git`,
      options: sheetRoute({ detent: 0.55 }),
    }),
    ThreadPullRequests: createNativeStackScreen({
      screen: ThreadPullRequestsSheet,
      linking: `${THREAD_LINKING_PREFIX}/pull-requests`,
      options: sheetRoute({ detent: 0.55 }),
    }),
    GitCommit: createNativeStackScreen({
      screen: GitCommitSheet,
      linking: `${THREAD_LINKING_PREFIX}/git/commit`,
      options: sheetRoute({ detent: 0.8, androidFit: true }),
    }),
    GitBranches: createNativeStackScreen({
      screen: GitBranchesSheet,
      linking: `${THREAD_LINKING_PREFIX}/git/branches`,
      options: sheetRoute({ detent: 0.55, androidFit: true }),
    }),
    AndroidUpdate: createNativeStackScreen({
      screen: AndroidUpdateSheet,
      options: sheetRoute({ header: "none", detent: 0.6, androidFit: true }),
    }),
    GitConfirm: createNativeStackScreen({
      screen: GitConfirmSheet,
      linking: `${THREAD_LINKING_PREFIX}/git-confirm`,
      options: sheetRoute({ detent: 0.55, maxDetent: 0.7, androidFit: true }),
    }),
    ...SETTINGS_SCREENS,
    SettingsLegal: createNativeStackScreen({
      screen: SettingsLegalRouteScreen,
      linking: "settings/legal",
      options: modalRoute({ header: "solid" }),
    }),
    Welcome: createNativeStackScreen({
      screen: WelcomeRouteScreen,
      options: {
        ...immersiveRoute({ spansRail: true }),
        animation: "none",
      },
    }),
    ConnectOnboarding: createNativeStackScreen({
      screen: ConnectOnboardingRouteScreen,
      linking: "connect-onboarding",
      options: sheetRoute({
        header: "solid",
        detent: 0.6,
        androidMaxDetent: 0.95,
      }),
    }),
    Connections: createNativeStackScreen({
      screen: ConnectionsRouteScreen,
      linking: "connections",
      options: sheetRoute({ detent: 0.55, maxDetent: 0.7, android: "card" }),
    }),
    ConnectionsNew: createNativeStackScreen({
      screen: ConnectionsNewRouteScreen,
      linking: "connections/new",
      options: ({ route }) =>
        route.params?.mode === "direct"
          ? sheetRoute({ detent: "full" })
          : sheetRoute({ detent: 0.55, maxDetent: 0.7 }),
    }),
    NotFound: createNativeStackScreen({
      screen: NotFoundScreen,
      linking: "*",
    }),
  },
});

function GuardedScreenLayout(props: {
  readonly children: ReactNode;
  readonly route: { readonly name: string; readonly params?: object | undefined };
}) {
  return (
    <RenderErrorBoundary
      resetKeys={[props.route.params]}
      renderFallback={(fallback) => (
        <ScreenRenderFallback {...fallback} routeName={props.route.name} />
      )}
    >
      {props.children}
      {FULL_SCREEN_MODAL_ROUTES.has(props.route.name) ? <AccountSheetHost /> : null}
    </RenderErrorBoundary>
  );
}

function ScreenRenderFallback(props: RenderFailureProps & { readonly routeName: string }) {
  const navigation = useNavigation();
  const gt = useGT();
  const exit = navigation.canGoBack()
    ? { label: gt`Go back`, onPress: () => navigation.goBack() }
    : props.routeName === "Home"
      ? // Home itself failed, and the Settings list renders inside it; open a Settings page.
        {
          label: gt`Open settings`,
          onPress: () => openSettings(navigation, DEFAULT_SETTINGS_PAGE),
        }
      : {
          label: gt`Return home`,
          onPress: () => navigation.dispatch(StackActions.replace("Home")),
        };

  return <RenderFailureView {...props} exit={exit} />;
}

registerPresentedRoutes(
  Object.entries(RootStackConfig.config.screens ?? {}).flatMap(([name, screen]) => {
    const options = (screen as { readonly options?: unknown }).options;
    return options && typeof options === "object" && isPresentedRoute(options) ? [name] : [];
  }),
);

// A full-screen modal takes the root's views out of the window, so it hosts the account sheet.
const FULL_SCREEN_MODAL_ROUTES = new Set(
  Object.entries(RootStackConfig.config.screens ?? {}).flatMap(([name, screen]) => {
    const options = (screen as { readonly options?: { readonly presentation?: string } }).options;
    return options?.presentation === "fullScreenModal" ? [name] : [];
  }),
);

export const RootStack = RootStackConfig.with(function AdaptiveRootStack({ Navigator }) {
  const { width, height } = useWindowDimensions();
  const nativeMetrics = useNativeLayoutMetrics();
  const layout = deriveLayout({ width, height, nativeMetrics });
  const resolve = useMessages();

  /* oxlint-disable react/no-unstable-nested-components -- React Navigation invokes screenLayout as a render callback. */
  return (
    <Navigator
      screenLayout={(props) => <GuardedScreenLayout {...props} />}
      screenOptions={({ route, navigation, theme }) => {
        const title =
          route.name === "Home"
            ? getCompactBrandHeaderOptions(undefined, resolve).title
            : ROUTE_TITLES[route.name] === undefined
              ? undefined
              : resolve(ROUTE_TITLES[route.name]);
        return {
          ...(title === undefined ? {} : { title }),
          // In release builds react-native-screens decides the iOS status bar style, and its
          // "auto" style can follow the phone's appearance instead of the app's theme.
          ...(Platform.OS === "ios" ? { statusBarStyle: theme.dark ? "light" : "dark" } : {}),
          ...(Platform.OS === "android"
            ? {
                animation: androidWorkspaceDestinationAnimation(
                  route,
                  navigation.getState().routes,
                  isSettingsRoute(route.name)
                    ? settingsHasColumns(Platform.OS, layout)
                    : layout.usesSplitView,
                ),
              }
            : {}),
        };
      }}
    />
  );

  /* oxlint-enable react/no-unstable-nested-components */
});

type RootStackType = typeof RootStack;

const navigationPathConfig = {
  screens: createPathConfigForStaticNavigation(RootStack) ?? {},
};

declare module "@react-navigation/native" {
  interface RootNavigator extends RootStackType {}
}
