import { createOrchestrationEnvironmentAtoms } from "@t3tools/client/state/orchestration";

import { connectionAtomRuntime } from "../connection/runtime";
import { environmentShell } from "./shell";
import { recordReviewTurnDiffAnswer } from "./review/turn-diffs";

export const orchestrationEnvironment = createOrchestrationEnvironmentAtoms(connectionAtomRuntime, {
  shellState: environmentShell.stateValueAtom,
  onCheckpointDiffAnswer: recordReviewTurnDiffAnswer,
});
