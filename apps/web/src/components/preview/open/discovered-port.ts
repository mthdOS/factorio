import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import type { DiscoveredLocalServer } from "@t3tools/contracts/preview";
import { mapAtomCommandResult, type AtomCommandResult } from "@t3tools/client/state/runtime";

import { resolveDiscoveredServerUrl } from "~/browser/target-resolver";
import type { BrowserSettingsReadError, OpenPreviewMutation } from "~/browser/open-file/in-preview";
import { recordVisitForThread } from "~/browser/history-store";
import { startPanelOpen, useRightPanelStore } from "~/right-panel/store";
import { openPreviewSession } from "./session";
import { previewRuntimeFor } from "~/browser/preview/runtime/index";

export async function openDiscoveredPort<E>(input: {
  readonly threadRef: ScopedThreadRef;
  readonly port: DiscoveredLocalServer;
  readonly openPreview: OpenPreviewMutation<E>;
}): Promise<AtomCommandResult<void, E | BrowserSettingsReadError>> {
  const openPanel = startPanelOpen();
  const resolvedUrl =
    previewRuntimeFor(input.threadRef.environmentId) === "server"
      ? input.port.url
      : resolveDiscoveredServerUrl(input.threadRef.environmentId, input.port.url);
  const result = await openPreviewSession({
    openPreview: input.openPreview,
    threadRef: input.threadRef,
    url: resolvedUrl,
  });
  return mapAtomCommandResult(result, (snapshot) => {
    recordVisitForThread(input.threadRef, input.port.url);
    openPanel(() => useRightPanelStore.getState().openBrowser(input.threadRef, snapshot.tabId));
  });
}
