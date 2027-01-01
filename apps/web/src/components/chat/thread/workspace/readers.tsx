import type { ComponentProps, ReactNode } from "react";

import {
  type ThreadWorkspace,
  useThreadFilesMutationId,
  useThreadWorkspaceRevision,
  useWorkspaceMutationId,
} from "../../../../hooks/workspace/use-revision";
import { FilePreviewDialogHost } from "../../../files/preview/dialog";
import { WorkspaceMutationIdContext } from "../../markdown/media";
import { RightPanelSurfaceContent } from "../../right-panel/surface/content";
import { ThreadDetailsPanel } from "../details/panel/index";

// Each finished tool changes the workspace mutation id. These read it themselves, so the change
// renders the reader and not the chat view around it.

export function ThreadWorkspaceMutationIdProvider(props: {
  readonly workspace: ThreadWorkspace;
  readonly children: ReactNode;
}) {
  return (
    <WorkspaceMutationIdContext value={useWorkspaceMutationId(props.workspace.detailRef)}>
      {props.children}
    </WorkspaceMutationIdContext>
  );
}

export function ThreadRightPanelSurfaceContent(
  props: Omit<
    ComponentProps<typeof RightPanelSurfaceContent>,
    "workspaceMutationId" | "workspaceRevision"
  > & { readonly workspace: ThreadWorkspace; readonly filesHead: string | null },
) {
  const { workspace, filesHead, ...rest } = props;
  return (
    <RightPanelSurfaceContent
      {...rest}
      workspaceMutationId={useThreadFilesMutationId(workspace.detailRef, filesHead)}
      workspaceRevision={useThreadWorkspaceRevision(workspace)}
    />
  );
}

export function ThreadDetailsPanelHost(
  props: Omit<ComponentProps<typeof ThreadDetailsPanel>, "workspaceMutationId"> & {
    readonly workspace: ThreadWorkspace;
  },
) {
  const { workspace, ...rest } = props;
  return (
    <ThreadDetailsPanel {...rest} workspaceMutationId={useThreadWorkspaceRevision(workspace)} />
  );
}

export function ThreadFilePreviewDialogHost(
  props: Omit<ComponentProps<typeof FilePreviewDialogHost>, "workspaceMutationId"> & {
    readonly workspace: ThreadWorkspace;
    readonly filesHead: string | null;
  },
) {
  const { workspace, filesHead, ...rest } = props;
  return (
    <FilePreviewDialogHost
      {...rest}
      workspaceMutationId={useThreadFilesMutationId(workspace.detailRef, filesHead)}
    />
  );
}
