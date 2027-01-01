import type { ScopedThreadRef } from "@t3tools/contracts/environment";

import { closeThreadDevTools } from "../../browser/desktop/tab-lifetime";
import {
  floatPanelSurfaceOnClose,
  panelSurfaceMiniPlayerSource,
} from "../../components/preview/agent/opened-previews";
import { getClientSettings } from "../../hooks/use-settings";
import { readThreadPreviewState } from "../../preview/state-store";
import { type RightPanelSurface, useRightPanelStore } from "../../right-panel/store";
import { readLoadedDeviceState } from "../../state/device";

/**
 * Closes the thread's panel and its tabs' DevTools, floating the browser or device that
 * `activeSurface` shows.
 */
export function closeRightPanel(
  threadRef: ScopedThreadRef,
  activeSurface: RightPanelSurface | null,
): void {
  const source = panelSurfaceMiniPlayerSource(activeSurface);
  if (source) {
    floatPanelSurfaceOnClose(threadRef, source, {
      autoShowFloatingPreview: getClientSettings().browserAutoShowFloatingPreview,
      previewState: readThreadPreviewState(threadRef),
      deviceState: source.kind === "device" ? readLoadedDeviceState(threadRef.environmentId) : null,
    });
  }
  closeThreadDevTools(threadRef);
  const panels = useRightPanelStore.getState();
  panels.setMaximized(threadRef, false);
  panels.close(threadRef);
}
