import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";

import ChatMarkdown from "~/components/chat/markdown/index";
import type { MarkdownExtensions } from "~/markdown/words/hast";
import { resolvePathLinkTarget } from "@t3tools/shared/file/links";
import { isWindowsAbsolutePath } from "@t3tools/shared/path";
import { maskMarkdownFrontmatter } from "@t3tools/shared/markdown/frontmatter";

/** The folder a Markdown file's relative links and images resolve from. */
export function fileMarkdownBaseDir(cwd: string, relativePath: string): string {
  const slash = relativePath.lastIndexOf("/");
  const lastSeparator = isWindowsAbsolutePath(cwd)
    ? Math.max(slash, relativePath.lastIndexOf("\\"))
    : slash;
  return lastSeparator >= 0
    ? resolvePathLinkTarget(relativePath.slice(0, lastSeparator + 1), cwd)
    : cwd;
}

export function FileMarkdownPreview(props: {
  readonly cwd: string;
  readonly relativePath: string;
  readonly text: string;
  /** Without a thread, files load through `environmentId` and links go to `onOpenFile`. */
  readonly threadRef: ScopedThreadRef | undefined;
  readonly environmentId?: EnvironmentId | undefined;
  readonly onOpenFile?: ((path: string, line?: number) => void) | undefined;
  readonly workspaceMutationId: string | null;
  readonly className?: string;
  readonly extensions?: MarkdownExtensions | undefined;
  readonly onTaskListChange?:
    | ((input: { readonly markerOffset: number; readonly checked: boolean }) => void)
    | undefined;
}) {
  const imageBaseDir = fileMarkdownBaseDir(props.cwd, props.relativePath);

  return (
    <ChatMarkdown
      text={maskMarkdownFrontmatter(props.text)}
      cwd={props.cwd}
      imageBaseDir={imageBaseDir}
      threadRef={props.threadRef}
      environmentId={props.threadRef ? undefined : props.environmentId}
      onOpenFile={props.threadRef ? undefined : props.onOpenFile}
      workspaceMutationId={props.workspaceMutationId}
      className={props.className ?? "mx-auto max-w-4xl px-6 py-5"}
      {...(props.extensions ? { extensions: props.extensions } : {})}
      onTaskListChange={props.onTaskListChange}
    />
  );
}
