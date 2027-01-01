import type { ReactNode } from "react";
import { type NavigationTab } from "./navigation/tab-order";
import { NativeStackScreenOptions } from "../../../native/stack-header";
import { UsageRouteScreen } from "../../usage/route-screen";
import { WorkflowsScreen } from "../../workflows/screen";

export function WorkspaceExtraTab(props: {
  readonly tab: Extract<NavigationTab, "usage" | "workflows">;
  readonly headerTrailing?: ReactNode;
}) {
  return (
    <>
      <NativeStackScreenOptions options={{ headerSearchBarOptions: undefined }} />
      {props.tab === "workflows" ? (
        <WorkflowsScreen />
      ) : (
        <UsageRouteScreen workspace headerTrailing={props.headerTrailing} />
      )}
    </>
  );
}
