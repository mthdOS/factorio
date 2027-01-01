import { createFileRoute, redirect } from "@tanstack/react-router";

import { connectCliAuthRoutesEnabled } from "../cloud/connect/cli-auth";
import { ConnectCliAuthorizeSurface } from "../components/cloud/connect/cli/auth-surface";

export const Route = createFileRoute("/connect")({
  beforeLoad: () => {
    if (!connectCliAuthRoutesEnabled()) {
      throw redirect({ to: "/", replace: true });
    }
  },
  component: ConnectCliAuthorizeSurface,
});
