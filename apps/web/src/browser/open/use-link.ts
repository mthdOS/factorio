import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { isAtomCommandInterrupted, squashAtomCommandFailure } from "@t3tools/client/state/runtime";
import { recordVisitForThread } from "~/browser/history-store";
import { previewEnvironment } from "~/state/preview/index";
import { useAtomCommand } from "~/state/atom/use-command";

import {
  canOpenLinksInApp,
  resolveBrowserLinkTargetPreference,
  resolveLinkTarget,
  type ResolveLinkTargetInput,
} from "../link-target";
import { isBrowserSettingsReadError, openUrlInPreview } from "../open-file/in-preview";
import { useOpenInSystemBrowser } from "../open-in/system/use-browser";

const NO_MODIFIER = { metaKey: false, ctrlKey: false } as const;

/** Rejects on settings read failure without opening a browser, or if the system-browser fallback fails. */
export function useOpenLink(threadRef: ScopedThreadRef | null | undefined): (
  url: string,
  options?: {
    readonly event?: ResolveLinkTargetInput["event"];
    readonly threadRef?: ScopedThreadRef | undefined;
  },
) => Promise<void> {
  const openPreview = useAtomCommand(previewEnvironment.open, { reportFailure: false });
  const openInSystemBrowser = useOpenInSystemBrowser(threadRef?.environmentId ?? null);
  return async (url, options = {}) => {
    const targetThreadRef = options.threadRef ?? threadRef;
    const target = resolveLinkTarget({
      url,
      event: options.event ?? NO_MODIFIER,
      preference: await resolveBrowserLinkTargetPreference(),
      canOpenInApp: canOpenLinksInApp(targetThreadRef),
    });
    if (target === "app" && targetThreadRef) {
      const result = await openUrlInPreview({ threadRef: targetThreadRef, url, openPreview });
      if (isAtomCommandInterrupted(result)) return;
      if (result._tag === "Success") {
        recordVisitForThread(targetThreadRef, url);
        return;
      }
      const failure = squashAtomCommandFailure(result);
      if (isBrowserSettingsReadError(failure)) throw failure;
      console.error(result.cause);
    }
    await openInSystemBrowser(url);
  };
}
