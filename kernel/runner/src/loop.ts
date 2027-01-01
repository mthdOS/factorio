import { agent, capability, createSwarm, knownFailure, type Streams } from "@mthd/parade";
import * as Schema from "effect/Schema";

import { kernelPaths } from "./guard.ts";

/** What the loop needs from boxes, models and git. */
export interface Steps {
  /** Does the task in a fresh box and returns the commit. Safe to run again. */
  readonly build: (
    input: { taskId: string; goal: string; attempt: number; feedback: string | null },
    signal: AbortSignal,
  ) => Promise<{ commit: string }>;
  /** Read from the runner's own clone, never from what the box reports. */
  readonly changedPaths: (commit: string) => Promise<readonly string[]>;
  readonly test: (commit: string) => Promise<{ passed: boolean; log: string }>;
  readonly review: (input: {
    commit: string;
    goal: string;
  }) => Promise<{ approved: boolean; notes: string }>;
  readonly merge: (commit: string) => Promise<void>;
  readonly isMerged: (commit: string) => Promise<boolean>;
}

export type Outcome =
  | { status: "merged"; commit: string; attempts: number }
  | { status: "set-aside"; reasons: string[] };

const Task = Schema.Struct({ id: Schema.String, goal: Schema.String });
const BuildInput = Schema.Struct({
  taskId: Schema.String,
  goal: Schema.String,
  attempt: Schema.Number,
  feedback: Schema.NullOr(Schema.String),
});
const Commit = Schema.Struct({ commit: Schema.String });

export const createRunner = (options: {
  streams: Streams;
  steps: Steps;
  maxAttempts: number;
  /** A build on a local model can take hours. */
  stepTimeoutMs?: number;
}) => {
  const { steps, maxAttempts } = options;
  const authorize = () => true;

  const build = capability({
    name: "box.build",
    input: Schema.toStandardSchemaV1(BuildInput),
    authorize,
    // A failed build leaves nothing behind but a box to delete, so it is not "unknown".
    execute: async (input, { signal }) => {
      try {
        return await steps.build(input, signal);
      } catch (cause) {
        throw knownFailure(cause);
      }
    },
    recover: "repeat",
  });

  const merge = capability({
    name: "git.merge",
    input: Schema.toStandardSchemaV1(Commit),
    authorize,
    execute: async ({ commit }) => {
      await steps.merge(commit);
      return {};
    },
    recover: async ({ commit }) => ((await steps.isMerged(commit)) ? { result: {} } : undefined),
  });

  const task = agent({
    name: "task",
    input: Schema.toStandardSchemaV1(Task),
    run: async ({ id, goal }, run): Promise<Outcome> => {
      const reasons: string[] = [];
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const feedback = reasons.at(-1) ?? null;
        const built = await run.act(build, { taskId: id, goal, attempt, feedback });
        if (built.status !== "succeeded") {
          reasons.push(`build ${built.status}`);
          continue;
        }
        const { commit } = built.result;
        const rejected = await run.step(`check ${attempt}`, async () => {
          // Before testing: a change to the kernel could alter what the tests mean.
          const blocked = kernelPaths(await steps.changedPaths(commit));
          if (blocked.length > 0) return `edits the kernel: ${blocked.join(", ")}`;
          const tests = await steps.test(commit);
          if (!tests.passed) return `tests failed: ${tests.log}`;
          const review = await steps.review({ commit, goal });
          return review.approved ? null : `review rejected: ${review.notes}`;
        });
        if (rejected !== null) {
          reasons.push(rejected);
          continue;
        }
        const merged = await run.act(merge, { commit });
        if (merged.status === "succeeded") return { status: "merged", commit, attempts: attempt };
        // Building again could merge the same work twice.
        reasons.push(`merge of ${commit} ${merged.status}: check it before retrying`);
        break;
      }
      return { status: "set-aside", reasons };
    },
  });

  const swarm = createSwarm({ streams: options.streams, agents: [task] });
  const worker = swarm.work({ stepTimeoutMs: options.stepTimeoutMs ?? 4 * 60 * 60 * 1000 });

  return {
    /** Runs one task to its end. Starting the same id again resumes or returns it. */
    run: async (input: { id: string; goal: string }): Promise<Outcome> => {
      const started = await swarm.start(task, {
        runId: input.id,
        input,
        principalId: "runner",
        // A build, a check and a merge for each attempt.
        budget: maxAttempts * 3,
      });
      const outcome = await started.outcome();
      if (outcome.status === "failed") throw outcome.error;
      return outcome.result;
    },
    stop: () => worker.stop(),
  };
};
