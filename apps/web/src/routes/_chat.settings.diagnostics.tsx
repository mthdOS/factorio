import { createFileRoute } from "@tanstack/react-router";

import { DiagnosticsSettingsPanel } from "../components/settings/diagnostics-settings";

export const Route = createFileRoute("/_chat/settings/diagnostics")({
  component: DiagnosticsSettingsPanel,
});
