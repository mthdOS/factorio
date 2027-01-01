import { makeThreadPullRequests } from "@t3tools/source-control-core/shared/thread/pull-requests";

import { sourceControlDefinitions } from "../definitions.ts";

export { visibleThreadPullRequests } from "@t3tools/shared/thread/pull-requests";

export const {
  normalizeThreadPullRequestKey,
  legacyThreadPullRequestKey,
  threadPullRequestKeysEqual,
  threadPullRequestKeyOf,
  resolveThreadPullRequestChains,
  threadPullRequestsOf,
  applyThreadPullRequestLinkUpdate,
} = makeThreadPullRequests(sourceControlDefinitions);
