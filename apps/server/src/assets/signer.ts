import * as Context from "effect/Context";
import * as Layer from "effect/Layer";

import * as PayloadSigner from "../auth/payload-signer.ts";
import type * as ServerSecretStore from "../auth/secret-store.ts";

/** Signs asset and attachment-upload URLs; both share one key. */
export class AssetSigner extends Context.Service<
  AssetSigner,
  PayloadSigner.PayloadSigner<ServerSecretStore.SecretStoreError>
>()("t3/assets/signer/AssetSigner") {}

export const layer = Layer.effect(AssetSigner, PayloadSigner.make("asset-access-signing-key"));
