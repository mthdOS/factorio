import * as Workspace from "@t3tools/client/state/workspace";

import { mSource } from "gt-react-native";
import type { WorkspaceState } from "../../../state/workspace/model";

export type { WorkspaceConnectionStatusPresentation } from "@t3tools/client/state/workspace";

export function workspaceConnectionStatusPresentation(
  state: WorkspaceState,
  resolve = mSource,
  syncingRows = false,
) {
  return Workspace.workspaceConnectionStatusPresentation(state, resolve, syncingRows);
}
