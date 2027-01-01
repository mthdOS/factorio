import { secretRequestPrivacyNote } from "@t3tools/client/secret-request";
import { useMessages } from "gt-react";
import { LockIcon } from "lucide-react";
import { ContextChip, ContextChipLabel } from "../../context/chip/index";

export function SavedSecretChip({ name, copyMarkdown }: { name: string; copyMarkdown?: string }) {
  const messages = useMessages();
  return (
    <ContextChip
      data-markdown-copy={copyMarkdown}
      className={copyMarkdown ? "select-all" : undefined}
      title={secretRequestPrivacyNote({ delivery: "file" }, messages)}
    >
      <LockIcon aria-hidden className="text-success" />
      <ContextChipLabel>{name}</ContextChipLabel>
    </ContextChip>
  );
}
