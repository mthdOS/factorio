import { squashAtomCommandFailure } from "@t3tools/client/state/runtime";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import type { PullRequestDetail, PullRequestRef } from "@t3tools/contracts/pull-request";
import { useMessages, msg, T, useGT, select } from "gt-react";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { sourceControlClients } from "@t3tools/client/source-control-clients";

import { textDirection } from "~/text/direction";
import { pullRequestEnvironment } from "~/state/pull-requests";
import { useAtomCommand } from "~/state/atom/use-command";
import { Button } from "../ui/button";
import { Input } from "../ui/input/index";
import { toastManager } from "../ui/toast/index";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { PullRequestDetailTitleRow } from "./detail/layout";
import { PullRequestEditButton } from "./edit-button";
import { readableFailure } from "./detail/index.logic";
import { canEditPullRequestChangeRequest } from "@t3tools/client/pull-request-editing";

import { changeRequestTermKind } from "./change/request-term";

/** The pull request title, which the reader can rename in place when the host allows it. */
export function PullRequestTitleEditor({
  environmentId,
  reference,
  pullRequestKey,
  detail,
  canWriteSourceControl,
}: {
  environmentId: EnvironmentId;
  reference: PullRequestRef;
  pullRequestKey: string;
  detail: PullRequestDetail;
  canWriteSourceControl: boolean;
}) {
  const m = useMessages();
  const update = useAtomCommand(pullRequestEnvironment.update, { reportFailure: false });
  const [titleScope, setTitleScope] = useState<{
    readonly pullRequestKey: string;
    readonly text: string;
  } | null>(null);
  const titleDraft = titleScope?.pullRequestKey === pullRequestKey ? titleScope.text : null;
  const gt = useGT();
  const [titleSaving, setTitleSaving] = useState(false);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const closeTitleEditor = () => {
    flushSync(() => setTitleScope(null));
    editButtonRef.current?.focus({ preventScroll: true });
  };

  const saveTitle = async (next: string) => {
    const title = next.trim();
    if (!canWriteSourceControl || titleSaving) return;
    if (title.length === 0 || title === detail.title) {
      closeTitleEditor();
      return;
    }
    setTitleSaving(true);
    // The new title shows while the host takes it, so the editor closes at once.
    closeTitleEditor();
    const result = await update({ environmentId, input: { ...reference, title } });
    setTitleSaving(false);
    if (result._tag === "Failure") {
      setTitleScope({ pullRequestKey, text: title });
      toastManager.add({
        type: "error",
        title: m(msg("The title could not be saved")),
        description: readableFailure(
          squashAtomCommandFailure(result),
          m(msg("The host refused the new title.")),
        ),
      });
    }
  };

  if (titleDraft === null) {
    return (
      <PullRequestDetailTitleRow className="group gap-1">
        <SharedTooltipTrigger
          render={
            <h1
              className="line-clamp-2 min-w-0 flex-1 wrap-anywhere text-base font-semibold leading-snug"
              dir={textDirection(detail.title)}
            >
              {detail.title}
            </h1>
          }
          label={detail.title}
        />
        {canEditPullRequestChangeRequest(detail) ? (
          <PullRequestEditButton
            ref={editButtonRef}
            aria-label={gt`Edit title`}
            onClick={() => setTitleScope({ pullRequestKey, text: detail.title })}
          />
        ) : null}
      </PullRequestDetailTitleRow>
    );
  }
  return (
    <div
      className="space-y-2"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.nativeEvent.isComposing || event.keyCode === 229) {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        closeTitleEditor();
      }}
    >
      <Input
        autoFocus
        size="sm"
        disabled={titleSaving}
        value={titleDraft}
        dir={textDirection(titleDraft) ?? "auto"}
        aria-label={gt`${select(
          { term: changeRequestTermKind(sourceControlClients.get(detail.provider).changeRequest) },
          {
            mr: "Merge request",
            cr: "Change request",
            other: "Pull request",
          },
        )} title`}
        onChange={(event) => setTitleScope({ pullRequestKey, text: event.target.value })}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return;
          if (event.key === "Enter") {
            event.preventDefault();
            void saveTitle(titleDraft);
          }
        }}
      />
      <div className="flex justify-end gap-2">
        <Button size="xs" variant="ghost" disabled={titleSaving} onClick={closeTitleEditor}>
          <T>Cancel</T>
        </Button>
        <Button
          size="xs"
          variant="outline"
          disabled={!canWriteSourceControl || titleSaving || titleDraft.trim().length === 0}
          onClick={() => void saveTitle(titleDraft)}
        >
          {titleSaving ? gt`Saving...` : gt`Save`}
        </Button>
      </div>
    </div>
  );
}
