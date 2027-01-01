import {
  defineSourceControlDriver,
  withOwnServices,
} from "@t3tools/source-control-core/server/driver";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import { definition } from "../shared/definition.ts";

import * as AzureDevOpsCli from "./azure/devops/cli.ts";
import * as AzureDevOpsPullRequestCli from "./azure/devops/pull/request/cli.ts";
import * as AzureDevOpsIssueTracker from "./azure/devops/issue/tracker.ts";
import * as AzureDevOpsPullRequestProvider from "./azure/devops/pull/request/provider.ts";
import * as AzureDevOpsSourceControlProvider from "./azure/devops/source/control-provider.ts";

const services = AzureDevOpsPullRequestCli.layer.pipe(Layer.provideMerge(AzureDevOpsCli.layer));

const makeInstance = Effect.all({
  sourceControl: AzureDevOpsSourceControlProvider.make,
  discovery: Effect.succeed(AzureDevOpsSourceControlProvider.discovery),
  pullRequests: AzureDevOpsPullRequestProvider.make,
  issues: AzureDevOpsIssueTracker.make,
});

export const driver = defineSourceControlDriver({
  kind: definition.kind,
  definition,
  make: withOwnServices(makeInstance, services),
});
