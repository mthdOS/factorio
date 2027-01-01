import { useCommitOnBlur } from "~/hooks/commit-on/use-blur";
import { Input, type InputProps } from "./input/index";

export type DraftInputProps = Omit<InputProps, "value" | "onChange" | "defaultValue"> & {
  readonly value: string;
  readonly onCommit: (next: string) => void;
  readonly normalizeDraft?: (previous: string, next: string) => string;
};

/** Commit drafts without settings-wide rerenders or server round trips per keystroke. */
export function DraftInput({ value, onCommit, normalizeDraft, ...rest }: DraftInputProps) {
  const bag = useCommitOnBlur(value, onCommit, normalizeDraft);
  return <Input {...rest} {...bag} />;
}
