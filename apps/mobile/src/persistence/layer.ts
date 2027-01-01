import * as Layer from "effect/Layer";

import * as PullRequestCacheStore from "../connection/pull-request/cache-store";
import * as EnvironmentCacheStore from "../connection/environment/cache-store";
import * as MobileDatabase from "./database";
import * as MobilePreferences from "./preferences";
import * as MobileSecureStorage from "./secure-storage";
import * as MobileStorage from "./storage";

const layerBase = Layer.merge(MobileDatabase.layer, MobileSecureStorage.layer);
const layerDependent = Layer.mergeAll(
  MobilePreferences.layer,
  MobileStorage.layer,
  EnvironmentCacheStore.layer,
  PullRequestCacheStore.layer,
).pipe(Layer.provide(layerBase));

export const layer = Layer.merge(layerBase, layerDependent);
