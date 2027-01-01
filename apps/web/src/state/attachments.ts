import { createAttachmentEnvironmentAtoms } from "@t3tools/client/state/attachment";

import { connectionAtomRuntime } from "../connection/runtime";

export const attachmentEnvironment = createAttachmentEnvironmentAtoms(connectionAtomRuntime);
