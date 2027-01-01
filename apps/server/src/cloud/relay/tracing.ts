import type { ManagedPolicySummary } from "@t3tools/contracts/managed-policy";
import type { TelemetryTier } from "@t3tools/contracts/settings";
import * as HostProcess from "@t3tools/shared/host/process";
import {
  nodeProcessRuntimeAttributes,
  processServiceInstanceId,
} from "@t3tools/shared/observability";
import { isRelayTracingEnabled } from "@t3tools/shared/otel-environment";
import * as RelayTracing from "@t3tools/shared/relay/tracing";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Stream from "effect/Stream";

import * as ManagedPolicy from "../../policy/managed/policy.ts";
import * as ServerSettings from "../../settings/index.ts";
import * as TelemetryOptOut from "../../telemetry/opt-out.ts";
import { resolveRelayClientTracingConfig } from "../public-config.ts";
import { relayTracesWanted } from "./traces-wanted.ts";

const relayClientTracingConfig = resolveRelayClientTracingConfig();

/**
 * `false` once the environment, the saved telemetry tier or a managed policy opted out. Until
 * the desktop has read the login shell, a shell-profile opt-out is still unknown, so tracing
 * stays off.
 */
export const allowedFor = (
  env: Readonly<Record<string, string | undefined>>,
  policy: ManagedPolicySummary | undefined,
  configuredTier?: TelemetryTier,
) =>
  policy?.limits?.telemetry !== false &&
  env.T3CODE_DESKTOP_SHELL_DISCOVERY_PENDING !== "1" &&
  isRelayTracingEnabled(env, { configuredTier });

/** Gives `set` the saved tier now and after each settings change. Unreadable settings read `off`. */
const followSavedTier = Effect.fn("RelayTracing.followSavedTier")(function* (
  set: (tier: TelemetryTier) => void,
) {
  const settings = yield* ServerSettings.ServerSettingsService;
  // Subscribed before the first read, so a change between the two is not lost.
  const changes = yield* settings.subscribeChanges;
  set(
    yield* settings.getSettings.pipe(
      Effect.map((saved) => saved.telemetryTier),
      Effect.orElseSucceed((): TelemetryTier => "off"),
    ),
  );
  yield* Stream.runForEach(changes, (saved) => Effect.sync(() => set(saved.telemetryTier))).pipe(
    Effect.forkScoped,
  );
});

/** For one-shot CLI commands, which run without the settings service. */
const readSavedTier = (set: (tier: TelemetryTier) => void) =>
  Effect.map(ServerSettings.readServerSettingsFromDisk, (saved) => set(saved.telemetryTier));

/** Relay traces leave the machine for T3 Connect, so a policy or the `off` tier stops them. */
export const relayLayer = <E, R>(
  resource: Omit<RelayTracing.RelayClientTracingResource, "serviceInstanceId">,
  savedTier: (set: (tier: TelemetryTier) => void) => Effect.Effect<void, E, R>,
  tracingConfig = relayClientTracingConfig,
) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const policy = yield* ManagedPolicy.ManagedPolicy;
      const optOut = yield* TelemetryOptOut.load;
      const wanted = yield* relayTracesWanted(resource.client);
      // Desktop shell discovery updates this record in place, so it is reread per span.
      const environment = yield* HostProcess.Environment;
      let configuredTier: TelemetryTier = "off";
      // UpComputer: the Settings switch stops relay traces at once, including queued ones.
      const consent = RelayTracing.makeConsent(
        () =>
          allowedFor(environment, undefined, configuredTier) &&
          wanted() &&
          !TelemetryOptOut.isOptedOutUnsafe(optOut.filePath),
      );
      yield* savedTier((tier) => {
        configuredTier = tier;
        consent.update();
      });
      return RelayTracing.layer(
        ManagedPolicy.deniedBy(policy, "telemetry") === undefined ? tracingConfig : null,
        // Never the operator's own `service.instance.id`: it names their machine for their receiver.
        { ...resource, serviceInstanceId: processServiceInstanceId() },
        { consent },
      );
    }),
  );

export const layerHeadlessRelayClient = relayLayer(
  {
    serviceName: "t3code-server",
    runtime: "node",
    attributes: nodeProcessRuntimeAttributes(),
    client: "headless-cli",
  },
  readSavedTier,
);

export const layerServerRelayBroker = relayLayer(
  {
    serviceName: "t3code-server",
    runtime: "node",
    attributes: nodeProcessRuntimeAttributes(),
    client: "environment-server",
    component: "relay-broker",
  },
  followSavedTier,
);
