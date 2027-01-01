import { createFileRoute, redirect } from "@tanstack/react-router";

import { IssuesPage } from "../components/issue/page";
import { issuesSearchFromUrl } from "../components/issue/search.logic";
import { ensureClientSettingsHydrated } from "../hooks/use-settings";
import { areIssuesShown } from "../issues-setting/issues-shown";

export const Route = createFileRoute("/_chat/issues")({
  beforeLoad: async () => {
    // A reload on /issues must read the saved switch, not the defaults.
    await ensureClientSettingsHydrated().catch(() => undefined);
    if (!areIssuesShown()) throw redirect({ to: "/", replace: true });
  },
  validateSearch: issuesSearchFromUrl,
  component: IssuesPage,
});
