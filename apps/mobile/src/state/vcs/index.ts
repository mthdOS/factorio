import { createVcsActionManager, createVcsEnvironmentAtoms } from "@t3tools/client/state/vcs";

import { connectionAtomRuntime } from "../../connection/runtime";

export const vcsEnvironment = createVcsEnvironmentAtoms(connectionAtomRuntime);
export const vcsActionManager = createVcsActionManager(connectionAtomRuntime);
