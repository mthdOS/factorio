import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import { formatAttachmentSize } from "@t3tools/client/state/attachments";
import { useFormattingLocale } from "~/i18n/provider";
import { useMessages } from "gt-react";

import { useFileMetadata } from "../../../hooks/file/use-metadata";
import { TooltipPath } from "../../ui/tooltip";
import { PierreEntryIcon } from "../pierre/entry-icon";

export function WorkspaceEntryIcon(props: {
  path: string;
  environmentId?: EnvironmentId | null | undefined;
  cwd?: string | undefined;
  theme: "light" | "dark";
}) {
  const metadata = useFileMetadata(props.environmentId, props.path, props.cwd);
  return (
    <PierreEntryIcon
      pathValue={props.path}
      kind={metadata?.kind === "directory" ? "directory" : "file"}
      mimeType={metadata?.mimeType}
      theme={props.theme}
    />
  );
}

export function WorkspaceEntryTooltip(props: {
  path: string;
  label?: string;
  environmentId?: EnvironmentId | null | undefined;
  cwd?: string | undefined;
}) {
  const metadata = useFileMetadata(props.environmentId, props.path, props.cwd);
  const messages = useMessages();
  const locale = useFormattingLocale();
  return (
    <>
      <TooltipPath>{props.label ?? props.path}</TooltipPath>
      {metadata?.byteLength === undefined
        ? null
        : ` · ${formatAttachmentSize(metadata.byteLength, messages, locale)}`}
    </>
  );
}
