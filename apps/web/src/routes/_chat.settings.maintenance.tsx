import { createFileRoute } from "@tanstack/react-router";
import { MaintenanceSettingsPanel } from "../components/settings/panels";

export const Route = createFileRoute("/_chat/settings/maintenance")({
  component: MaintenanceSettingsPanel,
});
