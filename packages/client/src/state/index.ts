import * as Layer from "effect/Layer";

import * as AssetUrlMinter from "./asset/url-minter.ts";
import * as EnvironmentServers from "./environment/servers.ts";
import * as EnvironmentShells from "./environment/shells.ts";
import * as EnvironmentThreads from "./environment/threads.ts";
import * as ProjectFaviconUrls from "./project/favicon-urls.ts";
import * as PullRequestRefreshes from "./pull/request/refreshes.ts";
import * as ThreadCommandQueue from "./thread/command-queue.ts";
import * as VcsStatuses from "./vcs/statuses.ts";

/** The client's sync engines, one per environment or thread, shared by every atom over them. */
export const layer = (subscription?: EnvironmentServers.ServerConfigSubscriptionOptions) =>
  Layer.mergeAll(
    ThreadCommandQueue.layer.pipe(Layer.provideMerge(EnvironmentShells.layer)),
    EnvironmentThreads.layer,
    EnvironmentServers.layer(subscription),
    VcsStatuses.layer,
    PullRequestRefreshes.layer,
    ProjectFaviconUrls.layer.pipe(Layer.provideMerge(AssetUrlMinter.layer)),
  );
