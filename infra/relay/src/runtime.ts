import * as Cause from "effect/Cause";
import * as Aead from "effect/crypto/Aead";
import * as Digest from "effect/crypto/Digest";
import * as Mac from "effect/crypto/Mac";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Signature from "effect/crypto/Signature";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Unify from "effect/Unify";
import * as Etag from "effect/http/Etag";
import * as HttpPlatform from "effect/http/HttpPlatform";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";

import { RelayApi } from "@t3tools/contracts/relay";

import * as AccountDeletion from "./accounts/deletion.ts";
import * as AgentActivityPublisher from "./agent-activity/publisher.ts";
import * as AgentActivityRows from "./agent-activity/rows.ts";
import * as ApnsClient from "./agent-activity/apns/client.ts";
import * as ApnsDeliveries from "./agent-activity/apns/deliveries.ts";
import * as ApnsDeliveryQueue from "./agent-activity/apns/delivery/queue.ts";
import * as ApnsProviderTokens from "./agent-activity/apns/provider-tokens.ts";
import * as DeliveryAttempts from "./agent-activity/delivery-attempts.ts";
import * as Devices from "./agent-activity/devices.ts";
import * as FcmAssertionSigner from "./agent-activity/fcm/assertion-signer.ts";
import * as FcmClient from "./agent-activity/fcm/client.ts";
import * as FcmDeliveries from "./agent-activity/fcm/deliveries.ts";
import * as LiveActivities from "./agent-activity/live-activities.ts";
import * as MobileRegistrations from "./agent-activity/mobile-registrations.ts";
import * as WebPushClient from "./agent-activity/web-push/client.ts";
import * as WebPushDeliveries from "./agent-activity/web-push/deliveries.ts";
import * as CloudMintSigner from "./auth/cloud-mint/signer.ts";
import * as DpopProofs from "./auth/dpop-proofs.ts";
import * as RelayTokens from "./auth/tokens.ts";
import * as RelayDb from "./db/index.ts";
import * as CloudflareApiPause from "./environments/cloudflare/api-pause.ts";
import * as EnvironmentConnector from "./environments/connector.ts";
import * as EnvironmentCredentials from "./environments/credentials.ts";
import * as EnvironmentLinker from "./environments/linker.ts";
import * as EnvironmentLinks from "./environments/links.ts";
import * as EnvironmentPublishSignatures from "./environments/publish-signatures.ts";
import * as HostRequests from "./environments/host-requests.ts";
import * as ManagedEndpointAllocations from "./environments/managed/endpoint/allocations.ts";
import * as ManagedEndpointConnectorTokens from "./environments/managed/endpoint/connector-tokens.ts";
import * as ManagedEndpointProvider from "./environments/managed/endpoint/provider.ts";
import * as ManagedEndpointReaper from "./environments/managed/endpoint/reaper.ts";
import * as ManagedTunnelLimits from "./environments/managed/tunnel/limits.ts";
import * as HeldHooks from "./hooks/held-hooks.ts";
import * as HookForwarder from "./hooks/forwarder.ts";
import * as RelayHttpApi from "./http/api.ts";
import * as DocsPage from "./http/docs-page.ts";
import * as MobileTelemetry from "./mobile-telemetry/index.ts";
import * as Observability from "./observability.ts";
import * as T3ChatAccounts from "./t3chat/t3/chat-accounts.ts";
import * as WebCrypto from "./web-crypto.ts";

export const layerWebcrypto = Layer.mergeAll(
  Aead.layerWebCrypto,
  Digest.layerWebCrypto,
  Mac.layerWebCrypto,
  Signature.layerWebCrypto,
).pipe(Layer.provideMerge(SecureRandom.layerWebCrypto));

export const layerHttpPlatformNotSupported = Layer.succeed(HttpPlatform.HttpPlatform, {
  platform: "web",
  compression: {
    algorithms: new Set<HttpPlatform.CompressionAlgorithm>(),
    compressResponse: (response) => Effect.succeed(response),
  },
  fileResponse: Effect.fn("HttpPlatform.fileResponse")(function () {
    return Effect.die("Relay API does not serve filesystem responses");
  }),
  fileWebResponse: Effect.fn("HttpPlatform.fileWebResponse")(function () {
    return Effect.die("Relay API does not serve file responses");
  }),
});

const layerRelayApi = Layer.mergeAll(
  RelayHttpApi.layerHealthApi,
  RelayHttpApi.layerMetadataApi,
  RelayHttpApi.layerMobileApi,
  RelayHttpApi.layerClientApi,
  RelayHttpApi.layerTokenApi,
  RelayHttpApi.layerDpopClientApi,
  RelayHttpApi.layerServerApi,
  RelayHttpApi.layerHostEnrollmentApi,
);

/**
 * Full relay domain runtime composed from only its external boundaries (`RelayDb`,
 * `RelayConfiguration`, `IdentityProvider`, `HttpClient`, `ManagedEndpointTunnelClient`,
 * `ManagedEndpointDnsClient`, `HookInbox`, `AccountEmails`, and the APNs, FCM and web
 * push queue senders).
 */
export const layerRelayRuntime = Layer.empty.pipe(
  Layer.provideMerge(MobileRegistrations.layer),
  Layer.provideMerge(AgentActivityPublisher.layer),
  Layer.provideMerge(EnvironmentConnector.layer),
  Layer.provideMerge(
    HostRequests.layer.pipe(
      Layer.provideMerge(EnvironmentLinker.layer),
      Layer.provideMerge(
        Layer.mergeAll(HostRequests.layerStore, HostRequests.layerAccountAddresses),
      ),
    ),
  ),
  Layer.provideMerge(
    Layer.mergeAll(
      EnvironmentPublishSignatures.layer,
      ManagedEndpointReaper.layer,
      HeldHooks.layer,
      AccountDeletion.layer,
    ),
  ),
  Layer.provideMerge(ManagedEndpointProvider.layer),
  Layer.provideMerge(DpopProofs.layer),
  Layer.provideMerge(ApnsDeliveries.layer),
  // Browsers (web push) get their deliveries through their own queue.
  Layer.provideMerge(
    WebPushDeliveries.layer.pipe(
      Layer.provideMerge(
        WebPushClient.layer.pipe(
          Layer.provide(Layer.succeed(WebCrypto.WebCrypto, { subtle: globalThis.crypto.subtle })),
        ),
      ),
    ),
  ),
  Layer.provideMerge(
    FcmDeliveries.layer.pipe(
      Layer.provideMerge(
        FcmClient.layer.pipe(
          Layer.provide(FcmAssertionSigner.layer),
          Layer.provide(Layer.succeed(WebCrypto.WebCrypto, { subtle: globalThis.crypto.subtle })),
        ),
      ),
    ),
  ),
  Layer.provideMerge(ApnsClient.layer.pipe(Layer.provideMerge(ApnsProviderTokens.layer))),
  Layer.provideMerge(ApnsDeliveryQueue.layer),
  Layer.provideMerge(Layer.mergeAll(AgentActivityRows.layer, Devices.layer)),
  Layer.provideMerge(EnvironmentCredentials.layer),
  Layer.provideMerge(
    Layer.mergeAll(
      CloudflareApiPause.layer,
      EnvironmentLinks.layer,
      ManagedEndpointAllocations.layer,
      ManagedEndpointConnectorTokens.layer,
      ManagedTunnelLimits.layer,
    ),
  ),
  Layer.provideMerge(Layer.mergeAll(LiveActivities.layer, T3ChatAccounts.layer)),
  Layer.provideMerge(DeliveryAttempts.layer),
  Layer.provideMerge(RelayTokens.layer.pipe(Layer.provideMerge(CloudMintSigner.layer))),
  Layer.provideMerge(RelayDb.RelayTransactions.layer),
  Layer.provideMerge(layerWebcrypto),
);

export const layerRelayHttpApp = Layer.mergeAll(
  layerRelayApi,
  HookForwarder.layerApi.pipe(Layer.provide(HookForwarder.layer)),
  MobileTelemetry.layerApi,
  AccountDeletion.layerApi,
).pipe(
  Layer.provideMerge(RelayHttpApi.layerClientAuth),
  Layer.provideMerge(RelayHttpApi.layerDpopClientAuth),
  Layer.provideMerge(RelayHttpApi.layerEnvironmentAuth),
);

type RelayHttpAppProvides = Layer.Success<typeof layerRelayHttpApp>;

export const makeRelayRoutes = <E, R>(layerApp: Layer.Layer<RelayHttpAppProvides, E, R>) =>
  Layer.merge(
    Layer.mergeAll(
      HttpApiBuilder.layer(RelayApi, { openapiPath: "/openapi.json" }).pipe(
        Layer.provide(layerApp),
      ),
      DocsPage.layer,
      RelayHttpApi.layerDocsRedirectRoute,
    ).pipe(Layer.provide([Etag.layerWeak, layerHttpPlatformNotSupported, RelayHttpApi.layerCors])),
    RelayHttpApi.layerNotFoundRoute,
  );

export const makeRelayHttpEffect = <E, R>(layerApp: Layer.Layer<RelayHttpAppProvides, E, R>) =>
  makeRelayRoutes(layerApp).pipe(
    HttpRouter.toHttpEffect,
    Effect.provideService(HttpRouter.RouterConfig, RelayHttpApi.RELAY_HTTP_ROUTER_CONFIG),
    RelayHttpApi.withoutCapturedParentSpan,
    Effect.map((httpEffect) =>
      RelayHttpApi.traceRelayHttpRequestWith(httpEffect, Layer.empty).pipe(
        Observability.withSchemaErrorSpanAttributes,
      ),
    ),
  );

export const runRelayCronPrune = Effect.partition(
  [
    DpopProofs.DpopProofReplay.use((proofs) => proofs.pruneExpired),
    AgentActivityRows.AgentActivityRows.use((rows) => rows.prune),
    DeliveryAttempts.DeliveryAttempts.use((attempts) => attempts.pruneExpired),
    HostRequests.HostRequests.use((requests) => requests.pruneExpired),
    LiveActivities.LiveActivities.use((activities) => activities.clearExpiredAggregates),
    Devices.Devices.use((devices) => devices.pruneTokenless),
    EnvironmentLinks.EnvironmentLinks.use((links) => links.pruneRevoked),
    EnvironmentCredentials.EnvironmentCredentials.use((credentials) => credentials.pruneRevoked),
  ],
  (cleanup) => Unify.unify(cleanup),
  { concurrency: "unbounded" },
).pipe(
  Effect.flatMap(([, failures]) =>
    failures.length > 0
      ? Effect.logWarning("Failed to prune expired relay state", {
          failures: failures.map((failure) => failure._tag),
        })
      : Effect.void,
  ),
  Effect.catchCause((cause) =>
    Cause.hasInterrupts(cause)
      ? Effect.interrupt
      : Effect.logWarning("Failed to prune expired relay state", { cause }),
  ),
);

export const runRelayCronAccountDeletions = AccountDeletion.AccountDeletion.pipe(
  Effect.flatMap((accounts) => accounts.processPending.pipe(Effect.timeout("2 minutes"))),
  Effect.tap((result) =>
    result.failed > 0
      ? Effect.logError("Account deletions failed; retrying next sweep", result)
      : Effect.void,
  ),
  Effect.catchCause((cause) =>
    Cause.hasInterrupts(cause)
      ? Effect.interrupt
      : Effect.logError("Failed to process account deletions", { cause }),
  ),
);

export const runRelayCronTunnelReaper = ManagedEndpointReaper.ManagedEndpointReaper.pipe(
  // Sweeps run every minute; ending inside it keeps one from overlapping the next.
  Effect.flatMap((reaper) => reaper.sweep.pipe(Effect.timeout("55 seconds"))),
  Effect.tap((result) =>
    result.scanned > 0 ? Effect.logInfo("Finished managed tunnel cleanup", result) : Effect.void,
  ),
  Effect.catchCause((cause) =>
    Cause.hasInterrupts(cause)
      ? Effect.interrupt
      : Effect.logWarning("Failed to clean up inactive managed tunnels", { cause }),
  ),
);

export const runRelayCronIdleLiveActivities = AgentActivityPublisher.AgentActivityPublisher.pipe(
  Effect.flatMap((publisher) => publisher.endIdleLiveActivities),
  Effect.catchCause((cause) =>
    Cause.hasInterrupts(cause)
      ? Effect.interrupt
      : Effect.logWarning("Failed to end idle Live Activities", { cause }),
  ),
);
