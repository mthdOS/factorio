import {
  defineSourceControlDriver,
  withOwnServices,
} from "@t3tools/source-control-core/server/driver";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { definition } from "../shared/definition.ts";

import * as TanStackSourceApi from "./api.ts";
import * as TanStackSourceCredentials from "./credentials.ts";
import * as TanStackSourceIssueTracker from "./issue-tracker.ts";
import * as TanStackSourceMediaFetch from "./media-fetch.ts";
import * as TanStackSourcePullRequestProvider from "./pull-request.ts";
import * as TanStackSourceSourceControlProvider from "./provider.ts";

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
