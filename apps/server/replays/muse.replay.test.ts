import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as Effect from "effect/Effect";
import { describe } from "@effect/vitest";

import {
  materializeMuseReplayWorkspace,
  MuseOrchestratorReplayHarness,
} from "../src/orchestration-v2/adapters/muse-adapter.testkit.ts";
import { itRunsReplayFixtures, runReplayFixture } from "../testkit/provider/replay/fixtures.ts";

describe("Muse replay fixtures", () => {
  itRunsReplayFixtures("muse", (input) =>
    runReplayFixture({
      ...input,
      harness: MuseOrchestratorReplayHarness,
      materializeWorkspace: materializeMuseReplayWorkspace,
    }).pipe(Effect.provide(NodeCrypto.layerSecureRandom)),
  );
});
