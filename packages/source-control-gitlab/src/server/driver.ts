import {
  defineSourceControlDriver,
  withOwnServices,
} from "@t3tools/source-control-core/server/driver";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { definition } from "../shared/definition.ts";

import * as GitLabCli from "./cli.ts";
import * as GitLabCredentials from "./credentials.ts";
import * as GitLabMediaFetch from "./media-fetch.ts";
import * as GitLabPullRequestCli from "./pull-request/cli.ts";
import * as GitLabIssueTracker from "./issue/tracker.ts";
import * as GitLabPullRequestProvider from "./pull-request/provider.ts";
import * as GitLabSourceControlProvider from "./provider.ts";

const services = Layer.merge(
  GitLabPullRequestCli.layer.pipe(Layer.provideMerge(GitLabCli.layer)),
  GitLabCredentials.layer,
);

const makeInstance = Effect.all({
  sourceControl: GitLabSourceControlProvider.make,
  discovery: Effect.succeed(GitLabSourceControlProvider.discovery),
  pullRequests: GitLabPullRequestProvider.make,
  fetchMedia: GitLabMediaFetch.make,
  issues: GitLabIssueTracker.make,
});

export const driver = defineSourceControlDriver({
  kind: definition.kind,
  definition,
  make: withOwnServices(makeInstance, services),
});
