import {
  defineSourceControlDriver,
  withOwnServices,
} from "@t3tools/source-control-core/server/driver";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { definition } from "../shared/definition.ts";

import * as TanStackSourceApi from "./tan-stack/source/api.ts";
import * as TanStackSourceCredentials from "./tan-stack/source/credentials.ts";
import * as TanStackSourceIssueTracker from "./tan-stack/source/issue-tracker.ts";
import * as TanStackSourceMediaFetch from "./tan-stack/source/media-fetch.ts";
import * as TanStackSourcePullRequestProvider from "./tan-stack/source/pull/request-provider.ts";
import * as TanStackSourceSourceControlProvider from "./tan-stack/source/control-provider.ts";

const services = TanStackSourceApi.layer.pipe(Layer.provideMerge(TanStackSourceCredentials.layer));

const makeInstance = Effect.all({
  sourceControl: TanStackSourceSourceControlProvider.make,
  discovery: TanStackSourceSourceControlProvider.makeDiscovery,
  pullRequests: TanStackSourcePullRequestProvider.make,
  issues: TanStackSourceIssueTracker.make,
  fetchMedia: TanStackSourceMediaFetch.make,
});

export const driver = defineSourceControlDriver({
  kind: definition.kind,
  definition,
  make: withOwnServices(makeInstance, services),
});
