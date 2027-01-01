import { createSourceControlEnvironmentAtoms } from "@t3tools/client/state/source-control";

import { connectionAtomRuntime } from "../../connection/runtime";

export const sourceControlEnvironment = createSourceControlEnvironmentAtoms(connectionAtomRuntime);
