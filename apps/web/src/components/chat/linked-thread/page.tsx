import { scopeThreadRef } from "@t3tools/client/environment";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts/base-schemas";
import { Navigate } from "@tanstack/react-router";
import { useGT } from "gt-react";

import { isElectron } from "~/env";
import { textDirection } from "~/text/direction";
import { linkedThreadSurface } from "../../../thread/linked-surface";
import { useEnvironmentConnected, useEnvironmentLabel } from "../../../state/environment/index";
import { useLinkedEnvironments } from "../../../state/peer/links";
import { buildThreadRouteParams } from "../../../thread/routes";
import { SidebarInset } from "../../ui/sidebar/index";
import { WorkspaceBreadcrumb, WorkspaceBreadcrumbItem } from "../../workspace/breadcrumb";
import { WorkspacePageHeader } from "../../workspace/page/header";
import { LinkedThread } from "./pane";

/**
 * A linked environment's thread on the main screen, read through `viaEnvironmentId`. Once this
 * client is connected to the thread's own environment, the thread opens there instead.
 */
export function LinkedThreadPage(props: {
  readonly viaEnvironmentId: EnvironmentId;
  readonly environmentId: EnvironmentId;
  readonly threadId: ThreadId;
  /** Pair with the thread's environment at once instead of waiting for "Connect to interact". */
  readonly autoConnect?: boolean;
}) {
  const { viaEnvironmentId, environmentId, threadId } = props;
  const gt = useGT();
  const ownLabel = useEnvironmentLabel(environmentId);
  const connected = useEnvironmentConnected(environmentId);
  const linkedLabel = useLinkedEnvironments(connected ? null : viaEnvironmentId, environmentId).get(
    environmentId,
  );
  if (connected) {
    return (
      <Navigate
        to="/$environmentId/$threadId"
        params={buildThreadRouteParams(scopeThreadRef(environmentId, threadId))}
        replace
      />
    );
  }
  const surface = linkedThreadSurface({
    viaEnvironmentId,
    environmentId,
    threadId,
    label: ownLabel ?? linkedLabel ?? gt`a linked environment`,
    title: null,
  });
  return (
    <SidebarInset className="h-dvh min-h-0 overflow-hidden overscroll-y-none">
      <LinkedThread
        key={surface.id}
        panelRef={null}
        surface={surface}
        visible
        autoConnect={props.autoConnect === true}
        renderHeader={(title) => (
          <WorkspacePageHeader electron={isElectron} className="relative bg-background">
            <WorkspaceBreadcrumb ariaLabel={gt`Thread breadcrumb`}>
              <WorkspaceBreadcrumbItem current>
                <h1 className="truncate" dir={textDirection(title)}>
                  {title}
                </h1>
              </WorkspaceBreadcrumbItem>
            </WorkspaceBreadcrumb>
          </WorkspacePageHeader>
        )}
      />
    </SidebarInset>
  );
}
