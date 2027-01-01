import { useGT, useMessages } from "gt-react-native";
import { AndroidHomeFabLayout } from "../../home/android/fab";
import { useAndroidFloatingTabs } from "../../settings/appearance/preferences-provider";
import { WorkspaceNoTabs } from "./no-tabs";
import { WORKSPACE_TAB_LABELS, useEnabledNavigationTabs } from "./navigation/tabs";
import { NAVIGATION_TAB_ORDER } from "./navigation/tab-order";
import { WorkspaceExtraTab } from "./extra-tab";
import { useMemo, type ReactNode } from "react";
import { View } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenOptions } from "../../../native/stack-header";
import { AppBar } from "../../../components/ui/app/bar/index";
import { WorkspaceEmptyDetail } from "./empty-detail";
import { ScreenContent } from "../../../components/ui/screen/content";
import { useAndroidControlSizing } from "../../../components/ui/android-control/use-sizing";
import { HomeRouteScreen } from "../../home/route/screen";
import { PullRequestsScreen } from "../../pull-requests/screen";
import { ListSearchToolbar } from "./list/search-toolbar.android";
import { IssuesScreen } from "../../issues/screen";
import { useAdaptiveWorkspaceLayout } from "../adaptive-workspace/layout";
import { WorkspaceSettledContentWidthContext } from "./content-width";
import {
  AndroidWorkspaceNavigation,
  FloatingWorkspaceTabs,
} from "./android-workspace/navigation/index";
import { FLOATING_TABS } from "./floating/tabs";
import {
  WorkspaceTabsContext,
  useWorkspaceTabControls,
  useWorkspaceTabsSelector,
} from "./tabs/context";
import { WorkspaceTabPanes } from "./tab/panes";
import { WorkspaceAppBarScope } from "../../../components/ui/workspace/app-bar.android";
import { usePaneRole } from "../../../components/ui/pane/index";
import { AndroidWorkspaceSidebar } from "./android-workspace/sidebar.android";
import { workspaceUsesColumns, type WorkspaceTab } from "./tabs/state";
import { useSelectWorkspaceTab } from "./select-workspace/use-tab";
import { useHardwareBack } from "../../../lib/back-handler";
import { androidWorkspacePageTab } from "./android-workspace/tabs/index";
import { MORE_TAB, openedFromMore } from "./more/tab";
import { MoreScreen } from "./more/screen";
import { NotificationsScreen } from "../../notifications/screen";
import { TasksScreen } from "../../tasks/screen";
import { TasksOwnsAppBarContext } from "../../tasks/app-bar/context";

const TABS: readonly WorkspaceTab[] = NAVIGATION_TAB_ORDER;

export function WorkspaceRootScreen() {
  return usePaneRole() === "sidebar" ? <AndroidWorkspaceSidebar /> : <WorkspaceRoot />;
}

function WorkspaceRoot() {
  const gt = useGT();
  const floatingTabsEnabled = useAndroidFloatingTabs();
  const { layout, startNewTask, workspacePageWidth } = useAdaptiveWorkspaceLayout();
  const controls = useWorkspaceTabControls()!;
  const tab = useWorkspaceTabsSelector((state) => state.selectedTab)!;
  const searchResting = useWorkspaceTabsSelector(
    (state) => state.tabs[state.selectedTab].searchMode === "resting",
  );
  const enabled = useEnabledNavigationTabs();
  const insets = useSafeAreaInsets();
  const { fabSize } = useAndroidControlSizing();
  // Each pane gets values for its own tab, so switching tabs leaves every pane's context alone
  // and hidden panes do not re-render.
  const panes = useMemo(() => {
    const paneFor = (paneTab: WorkspaceTab) => {
      const bottomClearance = layout.usesSplitView
        ? controls.bottomClearance
        : floatingTabsEnabled
          ? insets.bottom + FLOATING_TABS.bottom + FLOATING_TABS.edge + fabSize
          : 16;
      return {
        context: { ...controls, bottomClearance },
        insets: layout.usesSplitView
          ? insets
          : floatingTabsEnabled
            ? !workspaceUsesColumns(paneTab) || androidWorkspacePageTab(paneTab)
              ? { ...insets, bottom: bottomClearance }
              : insets
            : { ...insets, bottom: 0 },
      };
    };
    return Object.fromEntries(TABS.map((paneTab) => [paneTab, paneFor(paneTab)])) as Record<
      WorkspaceTab,
      ReturnType<typeof paneFor>
    >;
  }, [controls, layout.usesSplitView, floatingTabsEnabled, insets, fabSize]);
  const selectTab = useSelectWorkspaceTab();
  // Tabs are panes of Home, not routes, so Back has nothing to pop and would leave the app.
  // Sections More opened go back to More. An open search keeps Back for itself.
  useHardwareBack(
    tab !== "threads" && enabled.includes("threads") && searchResting === true,
    () => {
      selectTab(openedFromMore(tab, false) ? MORE_TAB : "threads");
      return true;
    },
  );

  const renderPane = (tab: WorkspaceTab) =>
    tab === "threads" ? (
      <HomeRouteScreen />
    ) : tab === "usage" || tab === "workflows" ? (
      <WorkspacePageFrame width={workspacePageWidth ?? null}>
        <WorkspaceExtraTab tab={tab} />
      </WorkspacePageFrame>
    ) : androidWorkspacePageTab(tab) ? (
      <WorkspacePageFrame width={workspacePageWidth ?? null}>
        <WorkspaceTabPage tab={tab} />
      </WorkspacePageFrame>
    ) : layout.usesSplitView ? (
      <>
        <NativeStackScreenOptions options={{ headerShown: false }} />
        <AppBar
          embedded
          title={
            tab === "issues"
              ? gt({ context: "screen title, list of issues" })`Issues`
              : gt`Pull requests`
          }
        />
        <WorkspaceEmptyDetail tab={tab} />
      </>
    ) : tab === "issues" ? (
      <IssuesScreen
        renderFrame={(filters, list) => (
          <>
            <ListSearchToolbar tab="issues" filters={filters} />
            <ScreenContent>{list}</ScreenContent>
          </>
        )}
      />
    ) : (
      <PullRequestsScreen
        renderFrame={(filters, list) => (
          <>
            <ListSearchToolbar tab="pullRequests" filters={filters} />
            <ScreenContent>{list}</ScreenContent>
          </>
        )}
      />
    );

  return (
    <WorkspaceTabsContext value={panes[tab].context}>
      <View className="flex-1 bg-screen">
        {!layout.usesSplitView ? (
          <NativeStackScreenOptions options={{ headerShown: false }} />
        ) : null}
        {enabled.length === 0 ? (
          <SafeAreaInsetsContext value={panes[tab].insets}>
            {layout.usesSplitView ? <View className="flex-1 bg-screen" /> : <WorkspaceNoTabs />}
          </SafeAreaInsetsContext>
        ) : (
          <WorkspaceAppBarScope
            // Up.computer: beside a list the detail draws its own bar, with the sidebar's toggle.
            enabled={
              !layout.usesSplitView || !workspaceUsesColumns(tab) || androidWorkspacePageTab(tab)
            }
          >
            <WorkspaceTabPanes
              tabs={TABS}
              selected={tab}
              renderTab={(tab) => (
                <WorkspaceTabsContext value={panes[tab].context}>
                  <SafeAreaInsetsContext value={panes[tab].insets}>
                    <AndroidHomeFabLayout
                      disabled={layout.usesSplitView}
                      reserveSafeAreaBottom={!workspaceUsesColumns(tab)}
                      onStartNewTask={startNewTask}
                    >
                      {renderPane(tab)}
                    </AndroidHomeFabLayout>
                  </SafeAreaInsetsContext>
                </WorkspaceTabsContext>
              )}
            />
          </WorkspaceAppBarScope>
        )}
        {layout.usesSplitView ? null : floatingTabsEnabled ? (
          <FloatingWorkspaceTabs capsule onNewThread={startNewTask} />
        ) : (
          <AndroidWorkspaceNavigation onNewThread={startNewTask} />
        )}
      </View>
    </WorkspaceTabsContext>
  );
}

/** Tasks, Notifications and More: the shared screens under Android's own app bar. */
function WorkspaceTabPage(props: { readonly tab: "tasks" | "notifications" | "more" }) {
  const m = useMessages();
  if (props.tab === "tasks")
    return (
      // The view's toolbar draws the bar, with its + and menu.
      <ScreenContent>
        <TasksOwnsAppBarContext value>
          <TasksScreen />
        </TasksOwnsAppBarContext>
      </ScreenContent>
    );
  return (
    <>
      <AppBar title={m(WORKSPACE_TAB_LABELS[props.tab])} />
      <ScreenContent>
        {props.tab === "notifications" ? <NotificationsScreen /> : <MoreScreen />}
      </ScreenContent>
    </>
  );
}

// Hidden, the page sits in the narrower pane beside the list; laying it out at the width it opens
// at keeps measured bars and breakpoints from catching up a frame after it appears.
function WorkspacePageFrame(props: {
  readonly width: number | null;
  readonly children: ReactNode;
}) {
  if (props.width === null) return props.children;
  return (
    <WorkspaceSettledContentWidthContext value={props.width}>
      <View style={{ flex: 1, width: props.width }}>{props.children}</View>
    </WorkspaceSettledContentWidthContext>
  );
}
