import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as Effect from "effect/Effect";
import { describe } from "@effect/vitest";

import { KiroOrchestratorReplayHarness } from "../src/orchestration-v2/adapters/kiro-adapter.testkit.ts";
import { itRunsReplayFixtures, runReplayFixture } from "../testkit/provider/replay/fixtures.ts";

describe("Kiro replay fixtures", () => {
  itRunsReplayFixtures("kiro", (input) =>
    runReplayFixture({ ...input, harness: KiroOrchestratorReplayHarness }).pipe(
      Effect.provide(NodeCrypto.layerSecureRandom),
    ),
  );
});
