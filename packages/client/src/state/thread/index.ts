import type {
  EnvironmentId as EnvironmentIdType,
  ThreadId as ThreadIdType,
} from "@t3tools/contracts/base-schemas";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as Atom from "effect/reactivity/Atom";

import { parseThreadKey, threadKey } from "../entities.ts";
import * as EnvironmentThreads from "../environment/threads.ts";
import { EMPTY_ENVIRONMENT_THREAD_STATE } from "./state.ts";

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
export * as ThreadCommandQueue from "./command/queue.ts";
export * as ThreadShellUpdates from "./shell/updates.ts";
export * from "../archived-threads.ts";
export * from "../checkpoint-diff.ts";
export * as BoundedThreadSnapshotLoader from "./bounded-snapshot.ts";
export * as ThreadHistoryController from "./history/controller.ts";
export type { ThreadHistoryLoadEarlierResult } from "./history/controller.ts";
export * from "./history/auto-load.ts";
export * from "./history/merge.ts";
export * from "./snapshot-http.ts";
export * from "../composer/path-search.ts";
export * from "./command/index.ts";
export * from "./feedback.ts";
export * from "./detail.ts";
export * from "./families.ts";
export { holdThreadWindowView } from "./window/index.ts";
export * from "./older-settled.ts";
export * from "./shell/index.ts";
export * from "./state.ts";
export * from "./tag-filter.ts";
export * from "./idle-pages.ts";
