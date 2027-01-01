import { createFileRoute } from "@tanstack/react-router";
import { ProjectsSettings } from "../components/settings/project/settings";

export const Route = createFileRoute("/_chat/settings/projects")({
  component: ProjectsSettings,
});
