import * as Effect from "effect/Effect";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";

export class GitDiffFailed extends Schema.TaggedError<GitDiffFailed>()("GitDiffFailed", {
  commit: Schema.String,
  exitCode: Schema.Number,
}) {}

/** The paths `commit` changes since it left `base`. A rename counts as a delete and an add. */
export const gitChangedPaths = Effect.fn("Guard.gitChangedPaths")(function* (
  repoDir: string,
  base: string,
  commit: string,
) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const args = ["-C", repoDir, "diff", "--name-only", "--no-renames", "-z", `${base}...${commit}`];
  const git = yield* spawner.spawn(ChildProcess.make("git", args, { stderr: "ignore" }));
  const [stdout, exitCode] = yield* Effect.all(
    [Stream.mkString(Stream.decodeText(git.stdout)), git.exitCode],
    { concurrency: "unbounded" },
  );
  if (exitCode !== 0) return yield* new GitDiffFailed({ commit, exitCode });
  return stdout.split("\0").filter(Boolean);
}, Effect.scoped);

/** The changed paths the loop may not touch. Case is ignored, as some disks ignore it. */
export const kernelPaths = (paths: readonly string[]) =>
  paths.filter((path) => /^kernel(\/|$)/i.test(path));
