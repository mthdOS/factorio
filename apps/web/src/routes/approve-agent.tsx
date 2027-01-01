import { createFileRoute, redirect } from "@tanstack/react-router";

import { hasCloudPublicConfig } from "../cloud/public-config";
import { ApproveAgentSurface } from "../components/auth/approve/agent-surface";
import { isHostedStaticApp } from "../hosted-pairing";

export const Route = createFileRoute("/approve-agent")({
  beforeLoad: () => {
    if (!isHostedStaticApp() || !hasCloudPublicConfig()) {
      throw redirect({ to: "/", replace: true });
    }
  },
  component: ApproveAgentSurface,
});
