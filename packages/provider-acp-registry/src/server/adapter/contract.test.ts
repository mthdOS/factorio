import { ProviderInstanceId } from "@t3tools/contracts/provider/instance";
import { makeAcpContractDriver } from "@t3tools/provider-acp/testing";
import * as AdapterContract from "@t3tools/provider-testing/adapter/contract";
import { resolveSelfInvocation } from "@t3tools/shared/node/runtime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientResponse from "effect/http/HttpClientResponse";

import { AcpRegistrySettings } from "../../settings.ts";
import * as AcpRegistrySupport from "../acp-registry/support.ts";
import { ACP_REGISTRY_PROVIDER, makeAcpRegistryAdapter } from "./index.ts";

const FIXTURE_SETTINGS = Schema.decodeSync(AcpRegistrySettings)({
  enabled: true,
  agentId: "fixture-agent",
});

const stubHttpLayer = Layer.succeed(
  HttpClient.HttpClient,
  HttpClient.make((request) =>
    Effect.succeed(
      HttpClientResponse.fromWeb(request, Response.json({ version: "1.0.0", agents: [] })),
    ),
  ),
);

const acpRegistryLayer = AcpRegistrySupport.layerFromHost.pipe(Layer.provide(stubHttpLayer));

AdapterContract.suite("AcpRegistryAdapter", {
  ...makeAcpContractDriver({
    driver: ACP_REGISTRY_PROVIDER,
    defaultModel: "default",
    makeAdapter: ({ attach }) =>
      Effect.gen(function* () {
        const selfInvocation = yield* resolveSelfInvocation();
        return yield* makeAcpRegistryAdapter({
          instanceId: ProviderInstanceId.make("acp-registry-contract"),
          settings: FIXTURE_SETTINGS,
          environment: {},
          selfInvocation,
          makeRuntime: (input) => Effect.succeed(attach(input)),
        });
      }),
  }),
  layer: acpRegistryLayer,
});
