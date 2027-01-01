import { safeErrorLogAttributes } from "@t3tools/client/errors";
import { Persistence } from "@t3tools/client/platform";
import { clearIssueCommentDraftsEnvironment } from "@t3tools/client/state/issues";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";

import { artifactDiskCache } from "../../../features/artifacts/disk-cache";
import { savedBotLists } from "../../../features/bots/saved/bot-lists";
import { forgetSidePanels } from "../../../features/side-panel/store";
import { appAtomRegistry } from "../../../state/atom-registry";
import { clearThreadComposerErrorsForEnvironment } from "../../../state/thread/composer-error";
import { clearThreadOutboxEnvironment } from "../../../state/thread/outbox/removal";
import { clearComposerDraftsEnvironment } from "../../../state/composer/use-drafts";
import { mobileThreadTriageOutboxStore } from "../../../state/thread/triage/outbox-storage";

class EnvironmentOwnedDataClearError extends Schema.TaggedError<EnvironmentOwnedDataClearError>()(
  "EnvironmentOwnedDataClearError",
  { cause: Schema.Defect() },
) {}

export const layer = Layer.succeed(
  Persistence.EnvironmentOwnedDataCleanup,
  Persistence.EnvironmentOwnedDataCleanup.of({
    clear: Effect.fn("Persistence.EnvironmentOwnedDataCleanup.clear")(function (environmentId) {
      // Each clear settles on its own: a failure must not interrupt a clear that is still running.
      const settle = (
        operation: "outbox" | "drafts" | "artifacts",
        clear: (environmentId: EnvironmentId) => Promise<void>,
      ) =>
        Effect.tryPromise({
          try: () => clear(environmentId),
          catch: (cause) => new EnvironmentOwnedDataClearError({ cause }),
        }).pipe(
          Effect.catch((error) =>
            Effect.logWarning("Could not clear mobile environment-owned data.", {
              environmentId,
              operation,
              ...safeErrorLogAttributes(error.cause),
            }),
          ),
        );
      return Effect.all(
        [
          settle("outbox", clearThreadOutboxEnvironment),
          settle("drafts", clearComposerDraftsEnvironment),
          settle("artifacts", artifactDiskCache.clearEnvironment),
          Effect.sync(() => clearIssueCommentDraftsEnvironment(appAtomRegistry, environmentId)),
          Effect.sync(() => clearThreadComposerErrorsForEnvironment(environmentId)),
          Effect.ignore(mobileThreadTriageOutboxStore.clearEnvironment(environmentId)),
          Effect.sync(() => savedBotLists.forget(environmentId)),
          Effect.sync(() => forgetSidePanels(environmentId)),
        ],
        { concurrency: "unbounded", discard: true },
      );
    }),
  }),
);
