import { useAtomValue } from "@effect/atom-react";
import { selectProjectGroupingSettings } from "@t3tools/client/state/project/grouping";
import { scopeProjectRef } from "@t3tools/client/environment";
import type { EnvironmentThreadShell } from "@t3tools/client/state/models";
import type { ProjectId } from "@t3tools/contracts/base-schemas";
import type { ThreadContextRecord } from "@t3tools/contracts/composer-context";
import { Link, useNavigate } from "@tanstack/react-router";
import { MessagesSquareIcon } from "lucide-react";
import { useGT } from "gt-react";

import { useClientSettings } from "~/hooks/settings";
import { useProjectIconFallbacks } from "~/state/project/index";
import { useOwnerWindow } from "~/lib/owner-window";
import { resolveThreadOpenRoute } from "~/lib/side-chat";
import { textDirection } from "~/text/direction";
import { buildThreadRouteParams } from "~/thread/routes";
import { readThreadShell, useProject } from "~/state/entities";
import { orchestrationEnvironment } from "~/state/orchestration/index";
import { useEnvironmentQuery } from "~/state/query";
import { environmentThreadShells } from "~/state/thread/index";
import { ContextChip, ContextChipLabel } from "../context/chip/index";
import { ProjectFavicon } from "../project/favicon";
import { ThreadChipHoverCard } from "./hover-card/chip";
import { ThreadHoverCardPopup } from "./hover-card/index";
import { Tooltip, TooltipTrigger } from "../ui/tooltip";

const selectShellTitle = (shell: EnvironmentThreadShell | null) =>
  shell === null ? null : shell.title.trim();
const selectShellProjectId = (shell: EnvironmentThreadShell | null) =>
  shell === null ? null : shell.projectId;

export function ThreadContextChip(props: {
  record: Pick<ThreadContextRecord, "environmentId" | "threadId" | "title">;
  projectId?: ProjectId | null;
  copyMarkdown?: string;
  unreadable?: boolean;
}) {
  const gt = useGT();
  const { environmentId, threadId } = props.record;
  const threadRef = { environmentId, threadId };
  const shellAtom = environmentThreadShells.quietThreadShellAtom(threadRef);
  const shellTitle = useAtomValue(shellAtom, selectShellTitle);
  const shellProjectId = useAtomValue(shellAtom, selectShellProjectId);
  const lookup = useEnvironmentQuery(
    shellTitle === null && props.projectId === undefined
      ? orchestrationEnvironment.threadLinkMetadata({
          environmentId,
          input: { threadIds: [threadId] },
        })
      : null,
  );
  const metadata = lookup.data?.[threadId];
  const projectId = shellProjectId ?? props.projectId ?? metadata?.projectId;
  const project = useProject(projectId ? scopeProjectRef(environmentId, projectId) : null);
  const groupingSettings = useClientSettings(selectProjectGroupingSettings);
  const iconFallbacks = useProjectIconFallbacks(project, groupingSettings);
  const title = shellTitle || metadata?.title.trim() || props.record.title;
  const navigate = useNavigate();
  const view = useOwnerWindow();
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <ContextChip
            kind="thread"
            {...(props.unreadable ? { state: "invalid" as const } : {})}
            render={
              <Link
                to="/$environmentId/$threadId"
                params={{ environmentId, threadId }}
                onClick={(event) => {
                  const shell = readThreadShell(threadRef);
                  if (shell?.lineage.sideChat !== true || event.button !== 0) return;
                  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  // A side chat opens as a tab beside its parent, not as its own page.
                  event.preventDefault();
                  void navigate({
                    to: "/$environmentId/$threadId",
                    params: buildThreadRouteParams(
                      resolveThreadOpenRoute(threadRef, shell, view !== window),
                    ),
                  });
                }}
                draggable={false}
              />
            }
            aria-label={gt`Thread, ${{ title }}`}
            data-markdown-copy={props.copyMarkdown}
            className="no-underline"
          >
            {project ? (
              <ProjectFavicon
                project={project}
                fallbackProjects={iconFallbacks}
                className="size-[1em] self-center"
              />
            ) : (
              <MessagesSquareIcon />
            )}
            <ContextChipLabel dir={textDirection(title)}>{title}</ContextChipLabel>
          </ContextChip>
        }
      />
      <ThreadHoverCardPopup side="top">
        <ThreadChipHoverCard
          threadRef={threadRef}
          title={title}
          project={project}
          iconFallbacks={iconFallbacks}
          unreadable={props.unreadable === true}
        />
      </ThreadHoverCardPopup>
    </Tooltip>
  );
}
