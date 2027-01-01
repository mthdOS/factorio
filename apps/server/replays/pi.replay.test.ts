import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as Effect from "effect/Effect";
import { describe } from "@effect/vitest";

import { PiOrchestratorReplayHarness } from "../src/orchestration-v2/adapters/pi-adapter.testkit.ts";
import { itRunsReplayFixtures, runReplayFixture } from "../testkit/provider/replay/fixtures.ts";

describe("Pi replay fixtures", () => {
  itRunsReplayFixtures("pi", (input) =>
    runReplayFixture({ ...input, harness: PiOrchestratorReplayHarness }).pipe(
      Effect.provide(NodeCrypto.layerSecureRandom),
    ),
  );
});
