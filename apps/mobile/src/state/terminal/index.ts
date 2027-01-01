import { createTerminalEnvironmentAtoms } from "@t3tools/client/state/terminal";

import { connectionAtomRuntime } from "../../connection/runtime";

export const terminalEnvironment = createTerminalEnvironmentAtoms(connectionAtomRuntime);
