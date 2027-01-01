import {
  formatProviderSubagentStatus,
  type ProviderSubagentStatus,
} from "@t3tools/client/state/thread-execution";
import { isOrchestrationV2WorkActive } from "@t3tools/contracts/orchestration/v2";
import { T, useGT, useMessages } from "gt-react";
import { ArrowUpLeftIcon } from "lucide-react";
import type { ReactNode } from "react";

import { tickTextContent } from "~/lib/tick/text-content";
import type { ProviderInstanceEntry } from "../../../provider/instances";
import { Button } from "../../ui/button";
import { ProviderInstanceIcon } from "./instance-icon";
import {
  ReadOnlyComposerBar,
  ReadOnlyComposerLead,
  ReadOnlyComposerStatus,
} from "../read/only/composer-bar";

export function ProviderSubagentBar(props: {
  readonly provider: ProviderInstanceEntry | null;
  readonly showInstanceBadge: boolean;
  readonly modelLabel: string;
  readonly effortLabel: string | null;
  readonly status: ProviderSubagentStatus | null;
  readonly onOpenParent: (() => void) | null;
  readonly actions?: ReactNode;
}) {
  const { status } = props;
  const gt = useGT();
  const messages = useMessages();
  const live = status !== null && isOrchestrationV2WorkActive(status.status);
  const modelDescription =
    props.effortLabel === null ? props.modelLabel : `${props.modelLabel}, ${props.effortLabel}`;
  const announcement = formatProviderSubagentStatus(
    status === null ? null : { ...status, startedAt: null },
    0,
    messages,
  );

  return (
    <ReadOnlyComposerBar
      actions={
        <>
          <span role="status" className="sr-only">
            {gt`${{ model: modelDescription }} subagent: ${{ status: announcement }}`}
          </span>
          <span className="shrink-0 text-muted-foreground @max-[640px]/composer-surface:sr-only">
            <T>Runs on its own</T>
          </span>
          {props.actions}
          {props.onOpenParent ? (
            <Button size="sm" variant="ghost" onClick={props.onOpenParent}>
              <ArrowUpLeftIcon />
              <span className="@max-[320px]/composer-surface:sr-only">
                <T>Open parent</T>
              </span>
            </Button>
          ) : null}
        </>
      }
    >
      <ReadOnlyComposerLead>
        {props.provider ? (
          <ProviderInstanceIcon
            driverKind={props.provider.driverKind}
            displayName={props.provider.displayName}
            accentColor={props.provider.accentColor}
            acpRegistryAgentId={props.provider.acpRegistryAgentId}
            acpRegistryIconUrl={props.provider.acpRegistryIconUrl}
            showBadge={props.showInstanceBadge}
            className="h-4 shrink-0"
            size="compact"
            iconClassName="size-4"
          />
        ) : null}
        <span className="min-w-0 truncate font-medium text-foreground">{props.modelLabel}</span>
        {props.effortLabel === null ? null : (
          <span className="shrink-0 text-muted-foreground">{props.effortLabel}</span>
        )}
      </ReadOnlyComposerLead>
      <ReadOnlyComposerStatus
        ref={tickTextContent(
          (nowMs) => formatProviderSubagentStatus(status, nowMs, messages),
          live,
        )}
        aria-hidden
      />
    </ReadOnlyComposerBar>
  );
}
