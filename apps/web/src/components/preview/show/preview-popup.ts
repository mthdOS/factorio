import type { ScopedThreadRef } from "@t3tools/contracts/environment";

import { browserMiniPlayerSource, usePreviewMiniPlayerStore } from "~/preview/mini/player-store";
import { whenPreviewTabKnown } from "~/preview/state-store";
import { startPanelOpen, useRightPanelStore } from "~/right-panel/store";

export function showPreviewPopup(
  threadRef: ScopedThreadRef,
  popupTabId: string,
  from: "panel" | "floating",
): void {
  const openPanel = startPanelOpen();
  whenPreviewTabKnown(threadRef, popupTabId, () => {
    if (from === "floating") {
      usePreviewMiniPlayerStore.getState().open(threadRef, browserMiniPlayerSource(popupTabId));
    } else {
      openPanel(() => useRightPanelStore.getState().openBrowser(threadRef, popupTabId));
    }
  });
}
