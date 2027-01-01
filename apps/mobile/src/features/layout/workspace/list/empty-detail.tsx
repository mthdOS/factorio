import { useGT } from "gt-react-native";
import { Platform } from "react-native";

import { AppBar } from "../../../../components/ui/app/bar/index";
import { Toolbar } from "../../../../components/ui/toolbar/index";
import { NativeStackScreenOptions } from "../../../../native/stack-header";
import { useWorkspacePaneState } from "../../adaptive-workspace/context";
import { WorkspaceEmptyDetail } from "../empty-detail";

/**
 * The thread list's route in split view, where the list is the sidebar beside it: an empty
 * detail. iOS clears the list's bar and keeps only New task.
 */
export function WorkspaceListEmptyDetail(props: {
  readonly hasConnections: boolean;
  readonly onAddConnection: () => void;
  readonly onStartNewTask: () => void;
}) {
  const gt = useGT();
  const { panes } = useWorkspacePaneState();
  return (
    <>
      <NativeStackScreenOptions
        options={{
          title: "",
          headerTitle: "",
          unstable_headerLeftItems: () => [],
          headerSearchBarOptions: undefined,
          unstable_headerRightItems: () => [],
          unstable_headerToolbarItems: () => [],
        }}
      />
      <Toolbar placement="left">
        <Toolbar.Button
          accessibilityLabel={gt`New task`}
          icon="square.and.pencil"
          onPress={props.onStartNewTask}
        />
      </Toolbar>
      <AppBar embedded title={gt({ context: "screen title, list of chat threads" })`Threads`} />
      <WorkspaceEmptyDetail
        onAddConnection={
          Platform.OS === "android" && !props.hasConnections ? props.onAddConnection : undefined
        }
        onStartNewTask={
          Platform.OS === "android" && panes.primarySidebarVisible
            ? undefined
            : props.onStartNewTask
        }
      />
    </>
  );
}
