import { createFileRoute } from "@tanstack/react-router";
import { LabsSettingsPanel } from "../components/settings/labs/settings-panel";

export const Route = createFileRoute("/_chat/settings/labs")({ component: LabsSettingsPanel });
