import type { ComposerHandleRef } from "../../../composer/handle-context";
import { useStableCallback } from "../../../hooks/stable/use-callback";
import { useOwnerWindow } from "../../../lib/owner-window";
import { isModelPickerOpen } from "../../../model/picker-visibility";

// Kept out of ChatView: a compiler-memoized closure there pins its render's scope, which pins the
// previous render's, so every thread copy ChatView showed stayed alive until it unmounted.
export function useComposerFocus(composerRef: ComposerHandleRef) {
  const view = useOwnerWindow();
  const focusComposer = useStableCallback(() => {
    composerRef.current?.focusAtEnd();
  });
  const scheduleComposerFocus = useStableCallback(() => {
    view.requestAnimationFrame(() => {
      // The model picker stays open through its own changes, so it keeps focus.
      if (!isModelPickerOpen(view.document)) focusComposer();
    });
  });
  return { focusComposer, scheduleComposerFocus };
}
