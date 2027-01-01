import { useAtomValue } from "@effect/atom-react";
import { useIsFocused } from "@react-navigation/native";
import type { EnvironmentThreadShell } from "@t3tools/client/state/shell";
import { EnvironmentId } from "@t3tools/contracts/base-schemas";
import type { ArtifactRef } from "@t3tools/tasks-client/artifacts/keys";
import type { ArtifactChat } from "@t3tools/tasks-client/artifacts/store";
import { ArtifactId } from "@t3tools/tasks-contracts/v1";
import { useEffect } from "react";

import { mobileNetworkState } from "../../connection/platform";
import { useAppForeground } from "../../lib/app/state";
import { scopedThreadKey } from "../../lib/scoped-entities";
import { environmentConnectedAtom } from "../../state/remote-environment/use-registry";
import { useSidePanel } from "../side-panel/store";
import { useTasksAccess } from "../tasks/rpc";
import { artifactStore } from "./data";
import { createArtifactPrefetch } from "./prefetch";

/** The chat's own messages load first. */
const DELAY_MS = 2_000;

const startPrefetch = createArtifactPrefetch({
  store: artifactStore,
  network: mobileNetworkState,
});

/** Loads the artifacts of the chat on screen ahead of need, again after each reply. */
export function ArtifactPrefetcher(props: { readonly thread: EnvironmentThreadShell }) {
  const { environmentId, id: threadId, latestRun } = props.thread;
  const { tabs } = useSidePanel(scopedThreadKey(environmentId, threadId));
  const connected = useAtomValue(environmentConnectedAtom(environmentId));
  const hasTasks = useTasksAccess(environmentId)?.availability === "enabled";
  const focused = useIsFocused();
  const foreground = useAppForeground();
  if (!focused || !connected || !hasTasks || !foreground) return null;
  const wanted = JSON.stringify({
    chat: { environmentId, threadId } satisfies ArtifactChat,
    tabs: tabs.flatMap(({ artifact }): ArtifactRef[] =>
      artifact
        ? [
            {
              environmentId: EnvironmentId.make(artifact.environmentId),
              id: ArtifactId.make(artifact.artifactId),
            },
          ]
        : [],
    ),
  });
  return <Prefetch key={`${latestRun?.completedAt}\n${wanted}`} wanted={wanted} />;
}

function Prefetch({ wanted }: { readonly wanted: string }) {
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- fills the disk cache from the server while the chat is on screen
  useEffect(() => {
    const { chat, tabs } = JSON.parse(wanted) as {
      readonly chat: ArtifactChat;
      readonly tabs: ReadonlyArray<ArtifactRef>;
    };
    let stop: (() => void) | undefined;
    const timer = setTimeout(() => {
      stop = startPrefetch(chat, tabs);
    }, DELAY_MS);
    return () => {
      clearTimeout(timer);
      stop?.();
    };
  }, [wanted]);
  return null;
}
