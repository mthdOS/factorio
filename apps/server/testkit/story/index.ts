import * as ProviderOps from "./provider/ops.ts";
import { ProviderEvents } from "./provider/events.ts";
import * as Runner from "./runner.ts";
import * as Step from "./step.ts";

export { Thread } from "./thread-commands.ts";
export type { StoryOptions, StoryRunner } from "./runner.ts";
export type { Steps } from "./step.ts";
export type { StoryProviderConfig } from "./stub-adapter.ts";

export const Story = {
  make: Runner.make,
  when: Step.when,
  rejected: Step.rejected,
  call: Step.call,
  tag: Step.tag,
  succeed: Step.succeed,
  fail: Step.fail,
  emit: Step.emit,
  projection: Step.projection,
  shell: Step.shell,
  events: Step.events,
  runs: Step.runs,
  absent: Step.absent,
  browserFocus: Step.browserFocus,
  resumeQueuedRuns: Step.resumeQueuedRuns,
  advance: Step.advance,
  reconcile: Step.reconcile,
  runningTurn: Step.runningTurn,
  turnStarts: Step.turnStarts,
  turnInterrupts: Step.turnInterrupts,
};

/** The provider boundary: operation tokens matching any instance, error builders, and events. */
export const Provider = {
  ...Step.anyProvider,
  ...ProviderEvents,
  steerError: ProviderOps.steerError,
  steerDeclined: ProviderOps.steerDeclined,
  startError: ProviderOps.startError,
  openSessionError: ProviderOps.openSessionError,
  ensureThreadError: ProviderOps.ensureThreadError,
  interruptError: ProviderOps.interruptError,
  forkError: ProviderOps.forkError,
};
