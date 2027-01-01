import {
  defineSourceControlDriver,
  withOwnServices,
} from "@t3tools/source-control-core/server/driver";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { definition } from "../shared/definition.ts";

import * as GitCafeApi from "./api.ts";
import * as GitCafeCredentials from "./credentials.ts";
import * as GitCafeIssueTracker from "./issue-tracker.ts";
import * as GitCafePullRequestProvider from "./pull-request/provider.ts";
import * as GitCafeSourceControlProvider from "./provider.ts";

const services = GitCafeApi.layer.pipe(Layer.provideMerge(GitCafeCredentials.layer));

const makeInstance = Effect.all({
  sourceControl: GitCafeSourceControlProvider.make,
  discovery: GitCafeSourceControlProvider.makeDiscovery,
  pullRequests: GitCafePullRequestProvider.make,
  issues: GitCafeIssueTracker.make,
});

export const driver = defineSourceControlDriver({
  kind: definition.kind,
  definition,
  make: withOwnServices(makeInstance, services),
});
