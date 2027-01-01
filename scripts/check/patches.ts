#!/usr/bin/env node
// Bun installs without complaint when a patch no longer applies to anything, so check here.
// A patch on a fork tarball is a second source of truth that the next tarball drops.
// oxlint-disable effecttsgo/node-builtin-import, effecttsgo/global-console -- Runs before any Effect runtime.
import * as NodeFS from "node:fs";
import * as NodePath from "node:path";

const root = NodePath.resolve(import.meta.dirname, "../..");
const read = (file: string) => NodeFS.readFileSync(NodePath.join(root, file), "utf8");

const patched = Object.keys(JSON.parse(read("package.json")).patchedDependencies ?? {});
const lockfile = read("bun.lock");
const forks = ["apps/mobile", "apps/web"].flatMap((app) =>
  Object.entries<string>(JSON.parse(read(`${app}/package.json`)).dependencies ?? {})
    .filter(([, spec]) => spec.startsWith("file:deps/"))
    .map(([name]) => name),
);

const problems = patched.flatMap((key) => {
  if (forks.some((name) => key.startsWith(`${name}@`))) {
    return [`${key} patches a fork tarball. Change the fork instead (see its deps/README.md).`];
  }
  return lockfile.includes(`["${key}",`)
    ? []
    : [`${key} is patched but bun.lock resolves no such version.`];
});

for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exit(1);
