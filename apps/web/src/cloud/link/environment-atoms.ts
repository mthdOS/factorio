import { createCloudLinkCommands } from "@t3tools/client/cloud-link";
import * as Effect from "effect/Effect";
import { getMessages } from "gt-react";

import { connectionAtomRuntime } from "../../connection/runtime";
import { resolveCloudPublicConfig } from "../public-config";
import { ensureRelayClientAvailable } from "../relay-client/install/index";

export const cloudLinkCommands = createCloudLinkCommands(
  connectionAtomRuntime,
  "web",
  Effect.map(
    Effect.promise(() => getMessages()),
    (m) => ({
      relayUrl: resolveCloudPublicConfig().relayUrl,
      m,
      prepareTunnel: ensureRelayClientAvailable,
    }),
  ),
);

export const {
  link: linkEnvironment,
  unlink: unlinkEnvironment,
  updatePreferences: updateEnvironmentPreferences,
  checkReachability,
  readLinkState,
} = cloudLinkCommands;
