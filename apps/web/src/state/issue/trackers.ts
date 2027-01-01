import { createIssueTrackerEnvironmentAtoms } from "@t3tools/client/state/issue/trackers";

import { connectionAtomRuntime } from "../../connection/runtime";

export const issueTrackerEnvironment = createIssueTrackerEnvironmentAtoms(connectionAtomRuntime);
