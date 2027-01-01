import type { PullRequestChangeBreakdown } from "@t3tools/contracts/pull-request";
import { summarizeChangedFiles } from "@t3tools/shared/changed/file-kind";
import type { ProviderFileStats } from "@t3tools/source-control-core/server/pull-request/provider";

export function toChangeBreakdown(stats: ProviderFileStats): PullRequestChangeBreakdown {
  if (stats.truncated) return null;
  return summarizeChangedFiles(stats.files);
}
