import { createFileRoute } from "@tanstack/react-router";

import { SourceControlSettingsPanel } from "../components/settings/source-control/settings";

export const Route = createFileRoute("/_chat/settings/source-control")({
  component: SourceControlSettingsPanel,
});
