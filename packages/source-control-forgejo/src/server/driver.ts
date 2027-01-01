import {
  defineSourceControlDriver,
  withOwnServices,
} from "@t3tools/source-control-core/server/driver";
import * as Effect from "effect/Effect";

import { definition } from "../shared/definition.ts";

import * as ForgejoCli from "./forgejo/cli.ts";
import * as ForgejoIssueTracker from "./forgejo/issue/tracker.ts";
import * as ForgejoPullRequestProvider from "./forgejo/pull/request/provider.ts";
import * as ForgejoSourceControlProvider from "./forgejo/source/control-provider.ts";

const services = ForgejoCli.layer;

const makeInstance = Effect.all({
  sourceControl: ForgejoSourceControlProvider.make,
  discovery: ForgejoSourceControlProvider.makeDiscovery,
  pullRequests: ForgejoPullRequestProvider.make,
  issues: ForgejoIssueTracker.make,
});

export const driver = defineSourceControlDriver({
  kind: definition.kind,
  definition,
  make: withOwnServices(makeInstance, services),
});
