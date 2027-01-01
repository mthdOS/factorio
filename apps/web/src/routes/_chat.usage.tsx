import { createFileRoute } from "@tanstack/react-router";

import { UsagePage } from "../components/usage/page/index";

export const Route = createFileRoute("/_chat/usage")({
  component: UsagePage,
});
