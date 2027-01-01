import type {
  EnvironmentId as EnvironmentIdType,
  ThreadId as ThreadIdType,
} from "@t3tools/contracts/base-schemas";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Atom from "effect/reactivity/Atom";

import { parseThreadKey, threadKey } from "../entities.ts";
import * as EnvironmentThreads from "../environment/threads.ts";
import { EMPTY_ENVIRONMENT_THREAD_STATE } from "../thread/state.ts";

export function createEnvironmentThreadStateAtoms<R, E>(
  runtime: Atom.AtomRuntime<EnvironmentThreads.EnvironmentThreads | R, E>,
) {
  const family = Atom.family((key: string) => {
    const ref = parseThreadKey(key);
    return runtime
      .atom(
        Stream.unwrap(
          Effect.map(EnvironmentThreads.EnvironmentThreads, (threads) => threads.changes(ref)),
        ),
        { initialValue: EMPTY_ENVIRONMENT_THREAD_STATE },
      )
      .pipe(Atom.setIdleTTL(0), Atom.withLabel(`environment-thread-state:${key}`));
  });

  return {
    stateAtom: (environmentId: EnvironmentIdType, threadId: ThreadIdType) =>
      family(threadKey({ environmentId, threadId })),
  };
}

export { HISTORY_LOAD_ERROR, threadErrorText } from "../environment/threads.ts";
export * as EnvironmentThreads from "../environment/threads.ts";
export * as ThreadCommandQueue from "../thread/command-queue.ts";
export * as ThreadShellUpdates from "../thread/shell/updates.ts";
export * from "../archived-threads.ts";
export * from "../checkpoint-diff.ts";
export * as BoundedThreadSnapshotLoader from "../bounded-thread/snapshot-http.ts";
export * as ThreadHistoryController from "../thread/history/controller.ts";
export type { ThreadHistoryLoadEarlierResult } from "../thread/history/controller.ts";
export * from "../thread/history/auto-load.ts";
export * from "../thread/history/merge.ts";
export * from "../thread/snapshot-http.ts";
export * from "../composer/path-search.ts";
export * from "../thread/commands.ts";
export * from "../thread/feedback.ts";
export * from "../thread/detail.ts";
export * from "../thread/families.ts";
export { holdThreadWindowView } from "../thread/window/index.ts";
export * from "../older/settled-threads.ts";
export * from "../thread/shell/index.ts";
export * from "../thread/state.ts";
export * from "../thread/tag-filter.ts";
export * from "../idle/thread-pages.ts";
