import { scopeThreadRef } from "@t3tools/client/environment";
import { isAtomCommandInterrupted } from "@t3tools/client/state/runtime";
import { type EnvironmentId, type RunId, ThreadId } from "@t3tools/contracts/base-schemas";
import * as Haptics from "expo-haptics";
import { useGT } from "gt-react-native";
import { useState } from "react";

import * as Dialog from "../../../components/ui/dialog";
import { uuidv4 } from "../../../lib/uuid";
import { threadEnvironment } from "../../../state/threads";
import { useAtomCommand } from "../../../state/atom/use-command";
import { useSelectWorkspaceDetail } from "../../layout/workspace/select-workspace/use-detail";
import { waitForThreadShell, watchShownPage } from "../fork-navigation";

export function useForkFromRun(environmentId: EnvironmentId, sourceTitle: string) {
  const gt = useGT();
  const forkFromRun = useAtomCommand(threadEnvironment.forkFromRun, "fork from response");
  const selectDetail = useSelectWorkspaceDetail();
  const [busy, setBusy] = useState(false);
  const fork = ({ sourceThreadId, runId }: { sourceThreadId: ThreadId; runId: RunId }) => {
    if (busy) return;
    const targetThreadId = ThreadId.make(uuidv4());
    const stillOnSourcePage = watchShownPage();
    setBusy(true);
    void Haptics.selectionAsync();
    void forkFromRun({
      environmentId,
      input: {
        sourceThreadId,
        targetThreadId,
        runId,
        title: gt`${{ title: sourceTitle }} fork`,
        creationSource: "mobile",
      },
    })
      .then(async (result) => {
        if (isAtomCommandInterrupted(result)) return;
        if (result._tag !== "Success") {
          Dialog.alert(
            gt`Could not confirm fork`,
            gt`Reconnect and check the thread list before trying again.`,
          );
          return;
        }
        const targetThreadReady = await waitForThreadShell(
          scopeThreadRef(environmentId, targetThreadId),
        );
        if (!targetThreadReady) {
          Dialog.alert(
            gt`Fork created`,
            gt`Its thread data did not reach this client. Reconnect and try opening it from the thread list.`,
          );
          return;
        }
        if (!stillOnSourcePage()) return;
        selectDetail({
          name: "Thread",
          params: { environmentId, threadId: targetThreadId },
        });
      })
      .finally(() => setBusy(false));
  };
  return { fork, busy };
}
