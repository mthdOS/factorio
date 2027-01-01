import { createFileRoute } from "@tanstack/react-router";
import { ToolsSettingsPanel } from "../components/settings/tools/settings-panel";

export const Route = createFileRoute("/_chat/settings/tools")({ component: ToolsSettingsPanel });
