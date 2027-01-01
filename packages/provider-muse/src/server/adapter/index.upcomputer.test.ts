import { assert, it } from "@effect/vitest";
import { ProjectId } from "@t3tools/contracts/base-schemas";
import { MUSE_DEFAULT_MODEL } from "@t3tools/contracts/model";
import { ProviderInstanceId } from "@t3tools/contracts/provider/instance";
import { setProjectUserInstructions } from "@t3tools/provider-core/server/user-instructions";
import * as Effect from "effect/Effect";

import { makeFakeMuse, MUSE_TEST_LAYER, openMuseHarness } from "../fake/muse-host.ts";

it.effect("sends the thread's project its own All chats instructions", () =>
  Effect.gen(function* () {
    const projectId = ProjectId.make("project-muse-instructions");
    setProjectUserInstructions(projectId, "Use pnpm.");
    yield* Effect.addFinalizer(() => Effect.sync(() => setProjectUserInstructions(projectId, "")));
    const fake = yield* makeFakeMuse({ defaultModelId: MUSE_DEFAULT_MODEL });
    const { thread } = yield* openMuseHarness(fake, {
      modelSelection: { instanceId: ProviderInstanceId.make("muse"), model: MUSE_DEFAULT_MODEL },
    });
    yield* thread.startTurn("Hello", { runtimePolicy: { projectId } });
    const { params } = yield* fake.takeCall("turn/start");
    assert.include(JSON.stringify(params.input), "For this project:\\n\\nUse pnpm.");
  }).pipe(Effect.scoped, Effect.provide(MUSE_TEST_LAYER)),
);
