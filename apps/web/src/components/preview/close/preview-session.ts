import type { AtomCommandResult } from "@t3tools/client/state/runtime";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { PreviewCloseInput, PreviewSessionSnapshot } from "@t3tools/contracts/preview";

import { rendersServerTabNatively } from "~/browser/preview/runtime/index";
import { useClosedViewStore } from "~/closed/view-store";
import {
  beginPreviewSessionClose,
  cancelPreviewSessionClose,
  markPreviewSessionClosing,
} from "~/preview/state-store";
import { appAtomRegistry } from "~/rpc/atom-registry";
import { primaryEnvironmentIdAtom } from "~/state/primary-environment";

interface ClosePreviewSessionInput<E> {
  readonly closePreview: (input: {
    readonly environmentId: EnvironmentId;
    readonly input: PreviewCloseInput;
  }) => Promise<AtomCommandResult<void, E>>;
  readonly snapshot: PreviewSessionSnapshot | null;
  readonly tabId: string;
  readonly threadRef: ScopedThreadRef;
}

export async function closePreviewSession<E>(
  input: ClosePreviewSessionInput<E>,
): Promise<AtomCommandResult<void, E>> {
  // Unmounting a webview destroys its page, so a tab this window renders stays mounted until the
  // server has unloaded it.
  const keepMounted = rendersServerTabNatively(
    input.threadRef.environmentId,
    appAtomRegistry.get(primaryEnvironmentIdAtom),
    input.snapshot,
  );
  let fallbackTabId: string | undefined;
  if (keepMounted) markPreviewSessionClosing(input.threadRef, input.tabId);
  else fallbackTabId = beginPreviewSessionClose(input.threadRef, input.tabId);
  const result = await input.closePreview({
    environmentId: input.threadRef.environmentId,
    input: { threadId: input.threadRef.threadId, tabId: input.tabId },
  });
  if (result._tag === "Failure") {
    cancelPreviewSessionClose(input.threadRef, input.snapshot, input.tabId, fallbackTabId);
    return result;
  }
  if (keepMounted) beginPreviewSessionClose(input.threadRef, input.tabId);
  if (input.snapshot) {
    useClosedViewStore.getState().remember({
      kind: "browser",
      threadRef: input.threadRef,
      snapshot: input.snapshot,
    });
  }
  return result;
}
