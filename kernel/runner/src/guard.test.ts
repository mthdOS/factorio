import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import { gitChangedPaths, kernelPaths } from "./guard.ts";

const repoWith = Effect.fn(function* (files: Record<string, string>) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const dir = yield* fs.makeTempDirectoryScoped({ prefix: "guard-" });
  const git = (...args: string[]) =>
    spawner
      .string(ChildProcess.make("git", ["-C", dir, ...args]))
      .pipe(Effect.map((s) => s.trim()));
  const commit = Effect.fn(function* (next: Record<string, string>) {
    for (const [name, text] of Object.entries(next)) {
      yield* fs.makeDirectory(path.dirname(path.join(dir, name)), { recursive: true });
      yield* fs.writeFileString(path.join(dir, name), text);
    }
    yield* git("add", "-A");
    yield* git("commit", "-qm", "change");
    return yield* git("rev-parse", "HEAD");
  });
  yield* git("init", "-q");
  yield* git("config", "user.email", "test@example.com");
  yield* git("config", "user.name", "test");
  yield* git("config", "commit.gpgsign", "false");
  return { dir, git, commit, base: yield* commit(files) };
});

describe("kernel guard", () => {
  it.effect("reports a file moved out of kernel/ as a change to it", () =>
    Effect.gen(function* () {
      const repo = yield* repoWith({ "kernel/evals/a.ts": "ok\n", "apps/web.ts": "1\n" });
      yield* repo.git("mv", "kernel/evals/a.ts", "apps/a.ts");
      const head = yield* repo.commit({});
      const changed = yield* gitChangedPaths(repo.dir, repo.base, head);
      assert.deepStrictEqual(kernelPaths(changed), ["kernel/evals/a.ts"]);
    }).pipe(Effect.provide(NodeServices.layer)),
  );

  it.effect("fails, rather than reporting no changes, when git cannot compare", () =>
    Effect.gen(function* () {
      const repo = yield* repoWith({ "a.ts": "1\n" });
      const error = yield* Effect.flip(gitChangedPaths(repo.dir, repo.base, "0123456789"));
      assert.strictEqual(error._tag, "GitDiffFailed");
    }).pipe(Effect.provide(NodeServices.layer)),
  );

  it("allows changes outside kernel/", () => {
    assert.deepStrictEqual(kernelPaths(["apps/kernel.ts", "packages/harness/kernel/x.ts"]), []);
  });

  it("catches kernel/ replaced by a file or written in another case", () => {
    assert.deepStrictEqual(kernelPaths(["kernel", "Kernel/runner/x.ts"]), [
      "kernel",
      "Kernel/runner/x.ts",
    ]);
  });
});
