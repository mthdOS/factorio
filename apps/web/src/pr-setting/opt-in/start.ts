import { getClientSettings, subscribeClientSettings } from "../../hooks/settings";
import { setPullRequestsOptedIn } from "./index";

/** Keeps the product flag reader's copy of the "Pull requests" switch current, for the app's life. */
export function startPullRequestsOptIn(): void {
  const sync = () => setPullRequestsOptedIn(getClientSettings().pullRequestsEnabled);
  subscribeClientSettings(sync);
  sync();
}
