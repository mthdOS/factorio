import { thrownErrorMessage } from "@t3tools/client/errors";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import { msg, useGT, useMessages } from "gt-react";

import { readHostEnvironmentId } from "~/state/primary-environment";

import { downloadMedia } from "../../media/content";
import { toastManager } from "../../ui/toast/index";
import { useFileUrl } from "./use-url";

export function useFileDownload(environmentId: EnvironmentId | null) {
  const m = useMessages();
  const gt = useGT();
  const fileUrl = useFileUrl(environmentId);
  if (fileUrl === null) return null;
  return (cwd: string, filePath: string | Promise<string>) => {
    let progressToast: string | undefined;
    const showProgress = () => {
      progressToast = toastManager.add({
        type: "loading",
        title: m(msg("Downloading file…")),
      });
    };
    // A file on this computer is usually done before a toast could be read.
    const isLocal = environmentId !== null && environmentId === readHostEnvironmentId();
    const timer = isLocal ? setTimeout(showProgress, 300) : undefined;
    if (!isLocal) showProgress();
    void (async () => {
      const path = await filePath;
      await downloadMedia(await fileUrl(cwd, path), path.split(/[\\/]/).at(-1) || path);
      if (progressToast !== undefined) toastManager.close(progressToast);
    })()
      .finally(() => clearTimeout(timer))
      .catch((cause: unknown) =>
        toastManager.add({
          id: progressToast,
          type: "error",
          title: gt`Could not download file`,
          description: thrownErrorMessage(cause, m) ?? gt`Please try again.`,
        }),
      );
  };
}
