import { pullRequestChecksRefreshIntervalMs } from "@t3tools/client/pull-request-checks";
import type { PullRequestCheck } from "@t3tools/contracts/pull-request";

import { useLiveRefresh } from "../../live/use-refresh";

export function usePullRequestChecksRefresh(input: {
  refresh: (() => void) | null;
  enabled: boolean;
  key: string;
  checks: ReadonlyArray<PullRequestCheck>;
}) {
  useLiveRefresh(input.refresh, {
    key: input.key,
    enabled: input.enabled,
    intervalMs: pullRequestChecksRefreshIntervalMs(input.checks),
  });
}
