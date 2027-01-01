import { createMcpAppEnvironmentAtoms } from "@t3tools/client/state/mcp/apps";

import { connectionAtomRuntime } from "../../connection/runtime";

export const mcpAppEnvironment = createMcpAppEnvironmentAtoms(connectionAtomRuntime);
