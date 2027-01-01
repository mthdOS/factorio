import { WEB_PRODUCT } from "./entry";
import type { ExperimentalWebThreadAccessoryProps } from "./feature/index";
import { collectExperimentalWebThreadActions } from "./index";

export { runExperimentalWebThreadAction as runProductThreadAction } from "./index";

/** The product features' entries for a thread's action menu; `translate` is `useMessages()`. */
export const productThreadActions = (
  thread: ExperimentalWebThreadAccessoryProps,
  translate: (message: string) => string,
) => collectExperimentalWebThreadActions(WEB_PRODUCT, thread, translate);
