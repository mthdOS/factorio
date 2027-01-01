import { assert, describe, it } from "@effect/vitest";
import { memoryStreams } from "@mthd/parade";

import { createRunner, type Steps } from "./loop.ts";

/** Stand-ins for the boxes and models: each attempt builds commit "c1", "c2", ... */
const world = (overrides: Partial<Steps> = {}) => {
  const merged: string[] = [];
  const tested: string[] = [];
  const feedback: (string | null)[] = [];
  const steps: Steps = {
    build: async (input) => {
      feedback.push(input.feedback);
      return { commit: `c${input.attempt}` };
    },
    changedPaths: async () => ["apps/server/a.ts"],
    test: async (commit) => {
      tested.push(commit);
      return { passed: true, log: "" };
    },
    review: async () => ({ approved: true, notes: "" }),
    merge: async (commit) => {
      merged.push(commit);
    },
    isMerged: async (commit) => merged.includes(commit),
    ...overrides,
  };
  return { steps, merged, tested, feedback };
};

const run = async (steps: Steps) => {
  const runner = createRunner({ streams: memoryStreams(), steps, maxAttempts: 2 });
  try {
    return await runner.run({ id: "task-1", goal: "add a thing" });
  } finally {
    await runner.stop();
  }
};

describe("loop", () => {
  it("merges a change that passes tests and review", async () => {
    const w = world();
    assert.deepStrictEqual(await run(w.steps), { status: "merged", commit: "c1", attempts: 1 });
    assert.deepStrictEqual(w.merged, ["c1"]);
  });

  it("never merges a change that fails tests, and sets the task aside", async () => {
    const w = world({ test: async () => ({ passed: false, log: "expected 2" }) });
    assert.deepStrictEqual(await run(w.steps), {
      status: "set-aside",
      reasons: ["tests failed: expected 2", "tests failed: expected 2"],
    });
    assert.deepStrictEqual(w.merged, []);
    assert.deepStrictEqual(w.feedback, [null, "tests failed: expected 2"]);
  });

  it("does not test or merge a change that edits kernel/", async () => {
    const w = world({ changedPaths: async () => ["kernel/evals/a.ts"] });
    const outcome = await run(w.steps);
    assert.strictEqual(outcome.status, "set-aside");
    assert.deepStrictEqual(w.tested, []);
    assert.deepStrictEqual(w.merged, []);
  });

  it("tries again when the reviewer rejects", async () => {
    let reviews = 0;
    const w = world({
      review: async () => ({ approved: ++reviews > 1, notes: "misses the goal" }),
    });
    assert.deepStrictEqual(await run(w.steps), { status: "merged", commit: "c2", attempts: 2 });
    assert.deepStrictEqual(w.feedback, [null, "review rejected: misses the goal"]);
  });

  it("counts a crashed build as a failed attempt", async () => {
    const w = world({
      build: async ({ attempt }) => {
        if (attempt === 1) throw new Error("model unavailable");
        return { commit: "c2" };
      },
    });
    assert.deepStrictEqual(await run(w.steps), { status: "merged", commit: "c2", attempts: 2 });
  });

  it("stops, without building again, when a merge may or may not have happened", async () => {
    const w = world({
      merge: async () => {
        throw new Error("connection lost");
      },
    });
    assert.deepStrictEqual(await run(w.steps), {
      status: "set-aside",
      reasons: ["merge of c1 unknown: check it before retrying"],
    });
    assert.deepStrictEqual(w.tested, ["c1"]);
  });
});
