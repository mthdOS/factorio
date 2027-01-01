import { createFileRoute } from "@tanstack/react-router";
import { ConnectionsSettings } from "../components/settings/connections-settings";

function SettingsAccessRoute() {
  return <ConnectionsSettings view="access" />;
}

export const Route = createFileRoute("/_chat/settings/access")({
  component: SettingsAccessRoute,
});
