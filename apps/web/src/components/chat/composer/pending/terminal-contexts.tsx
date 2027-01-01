import { type TerminalContextDraft, isTerminalContextExpired } from "~/lib/terminal/context";
import type { ContextPresentationCapability } from "../../../context/presentation-registry";
import { TerminalContextInlineChip } from "../../terminal/context/inline-chip";

interface ComposerPendingTerminalContextChipProps {
  context: TerminalContextDraft;
  detailsMode: ContextPresentationCapability["details"];
}

export function ComposerPendingTerminalContextChip({
  context,
  detailsMode,
}: ComposerPendingTerminalContextChipProps) {
  const expired = isTerminalContextExpired(context);

  return (
    <TerminalContextInlineChip
      terminalLabel={context.terminalLabel}
      lineStart={context.lineStart}
      lineEnd={context.lineEnd}
      text={context.text}
      expired={expired}
      detailsMode={detailsMode}
    />
  );
}
