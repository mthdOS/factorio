import * as Workspace from "@t3tools/client/state/workspace";

import { mSource } from "gt-react-native";
import type { WorkspaceState } from "../../state/workspace/model";

export type { HomeEmptyState } from "@t3tools/client/state/workspace";

export function deriveHomeEmptyState(
  catalogState: WorkspaceState,
  projectCount: number,
  resolve = mSource,
) {
  return Workspace.deriveHomeEmptyState(catalogState, projectCount, resolve);
}
