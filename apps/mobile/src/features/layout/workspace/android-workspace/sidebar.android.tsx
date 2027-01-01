import { useAndroidFloatingTabs } from "../../../settings/appearance/preferences-provider";
import { WorkspaceNoTabs } from "../no-tabs";
import { useEnabledNavigationTabs } from "../navigation/tabs";
import { NAVIGATION_TAB_ORDER } from "../navigation/tab-order";
import { workspaceUsesColumns } from "../tabs/state";
import { useNavigationState } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAndroidControlSizing } from "../../../../components/ui/android-control/use-sizing";
import { FLOATING_TABS } from "../floating/tabs";
import { View } from "react-native";
import { ScreenContent } from "../../../../components/ui/screen/content";
import { PullRequestsScreen } from "../../../pull-requests/screen";
import { ListSearchToolbar } from "../list/search-toolbar.android";
import { IssuesScreen } from "../../../issues/screen";
import { selectedIssueKey } from "../../../issues/params";
import { selectedPullRequestKey } from "../../../pull-requests/selection";
import { AndroidHomeFabLayout } from "../../../home/android/fab";
import { useAdaptiveWorkspaceLayout } from "../../adaptive-workspace/context";
import { useAndroidWorkspaceRoot } from "./tabs/provider";
import {
  WorkspaceTabsContext,
  useWorkspaceTabControls,
  useWorkspaceTabsSelector,
} from "../tabs/context";
import { WorkspaceTabPanes } from "../tab/panes";
import { WorkspaceThreadSidebar } from "../thread-sidebar";
import { WorkspaceAppBarScope } from "../../../../components/ui/workspace/app-bar.android";
import { androidWorkspacePageTab } from "./tabs/index";

/** The Home route in the sidebar column: the selected tab's list. */
export function AndroidWorkspaceSidebar() {
  const floatingTabsEnabled = useAndroidFloatingTabs();
  const controls = useWorkspaceTabControls()!;
  const selectedTab = useWorkspaceTabsSelector((state) => state.selectedTab)!;
  const enabled = useEnabledNavigationTabs();
  const insets = useSafeAreaInsets();
  const { fabSize } = useAndroidControlSizing();
  const { revealPrimarySidebar, startNewTask } = useAdaptiveWorkspaceLayout();
  const selectedPullRequest = useNavigationState(selectedPullRequestKey);
  const selectedIssue = useNavigationState(selectedIssueKey);
  // Settings and the one-page tabs cover the sidebar.
  const coveredByPage =
    (useAndroidWorkspaceRoot()?.settingsOpen ?? false) ||
    !workspaceUsesColumns(selectedTab) ||
    androidWorkspacePageTab(selectedTab);
  const bottomClearance = floatingTabsEnabled
    ? insets.bottom + FLOATING_TABS.bottom + FLOATING_TABS.edge + fabSize
    : 16;
  const context = { ...controls, bottomClearance };
  if (enabled.length === 0) return <WorkspaceNoTabs />;
  return (
    <AndroidHomeFabLayout sidebar disabled={coveredByPage} onStartNewTask={startNewTask}>
      <WorkspaceAppBarScope>
        <WorkspaceTabPanes
          tabs={NAVIGATION_TAB_ORDER}
          selected={selectedTab}
          renderTab={(tab) =>
            tab === "threads" ? (
              <WorkspaceThreadSidebar />
            ) : tab === "workflows" || androidWorkspacePageTab(tab) ? (
              <View className="flex-1 bg-screen" />
            ) : tab === "issues" ? (
              <WorkspaceTabsContext value={context}>
                <IssuesScreen
                  sidebar
                  selectedIssueKey={selectedIssue}
                  renderFrame={(filters, list) => (
                    <View className="flex-1 bg-screen">
                      <ListSearchToolbar
                        tab="issues"
                        filters={filters}
                        onRequestVisibility={revealPrimarySidebar}
                      />
                      <ScreenContent>{list}</ScreenContent>
                    </View>
                  )}
                />
              </WorkspaceTabsContext>
            ) : (
              <WorkspaceTabsContext value={context}>
                <PullRequestsScreen
                  sidebar
                  selectedPullRequestKey={selectedPullRequest}
                  renderFrame={(filters, list) => (
                    <View className="flex-1 bg-screen">
                      <ListSearchToolbar
                        tab="pullRequests"
                        filters={filters}
                        onRequestVisibility={revealPrimarySidebar}
                      />
                      <ScreenContent>{list}</ScreenContent>
                    </View>
                  )}
                />
              </WorkspaceTabsContext>
            )
          }
        />
      </WorkspaceAppBarScope>
    </AndroidHomeFabLayout>
  );
}
