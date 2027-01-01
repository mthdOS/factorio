import { assert, describe, it } from "@effect/vitest";
import * as SqlError from "effect/sql/SqlError";

import { toPersistenceSqlError } from "../../persistence/errors.ts";
import { userFacingDispatchErrorMessage } from "./facing-errors.ts";

describe("userFacingDispatchErrorMessage", () => {
  it("keeps unknown SQL failures contextual without exposing driver text or parameters", () => {
    const cause = Object.assign(new Error("private-query-data"), { errcode: 1 });
    const error = new SqlError.SqlError({ reason: SqlError.classifySqliteError(cause) });
    const message = userFacingDispatchErrorMessage({
      cause: toPersistenceSqlError("OrchestrationEventStore.append:query")(error),
    });

    assert.include(message, "server could not complete this database request");
    assert.include(message, "server logs");
    assert.notInclude(message, "private-query-data");
  });
});
