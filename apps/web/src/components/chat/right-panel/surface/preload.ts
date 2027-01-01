import { preloadChunk } from "../../../../lib/chunk/reload-guard";
import { lazyPanel } from "../../../../lib/lazy-panel";
import type { RightPanelSurface } from "../../../../right-panel/store";

export const loadPullRequestDetailPanel = () =>
  import("../../../pull-request/detail/panel").then((module) => ({
    default: module.PullRequestDetailPanel,
  }));

export function preloadPullRequestDetailPanel(): void {
  preloadChunk(loadPullRequestDetailPanel);
}

export const IssueDetailPanel = lazyPanel(async () => ({
  default: (await import("../../../issue/detail/panel")).IssueDetailPanel,
}));
export const preloadIssueDetailPanel = IssueDetailPanel.preload;

export const ThreadPullRequestsPanel = lazyPanel(async () => ({
  default: (await import("../../../pull-request/thread/pull/requests-panel"))
    .ThreadPullRequestsPanel,
}));
export const preloadThreadPullRequestsPanel = ThreadPullRequestsPanel.preload;

export function preloadRightPanelSurface(kind: RightPanelSurface["kind"]): void {
  switch (kind) {
    case "pull-request":
      preloadPullRequestDetailPanel();
      return;
    case "issue":
      preloadIssueDetailPanel();
      return;
    case "pull-requests":
      preloadThreadPullRequestsPanel();
      return;
    default:
      return;
  }
}
