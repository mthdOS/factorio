import { createFileRoute } from "@tanstack/react-router";

import { SnapShotSettings } from "../components/settings/snapshot/settings";

function SettingsSnapShotRoute() {
  return <SnapShotSettings />;
}

export const Route = createFileRoute("/_chat/settings/snap-shot")({
  component: SettingsSnapShotRoute,
});
