import * as Effect from "effect/Effect";

import * as McpInvocationContext from "../../invocation-context.ts";
import * as McpToolAccess from "../../tool/access.ts";
import * as McpToolExposure from "../../tool/exposure.ts";
import { ToolSearchToolkit } from "./tools.ts";

export const layer = McpToolAccess.toLayer(ToolSearchToolkit, {
  tool_search: McpToolAccess.readsAsCaller(({ query }) =>
    Effect.gen(function* () {
      const scope = yield* McpInvocationContext.McpInvocationContext.pipe(
        Effect.flatMap((current) =>
          McpInvocationContext.requireThreadScope(current, "tool_search"),
        ),
      );
      const exposure = yield* McpToolExposure.McpToolExposure;
      // Loaded tools are kept per thread, so a restarted provider session keeps them.
      return yield* exposure.search(scope.thread.threadId, query, {
        mode: scope.toolExposure,
      });
    }),
  ),
});
