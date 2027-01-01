import { createPreviewEnvironmentAtoms } from "@t3tools/client/state/preview";

import { connectionAtomRuntime } from "../../connection/runtime";

export const previewEnvironment = createPreviewEnvironmentAtoms(connectionAtomRuntime);
