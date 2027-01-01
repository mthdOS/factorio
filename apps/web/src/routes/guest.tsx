import { createFileRoute } from "@tanstack/react-router";

import { GuestPage } from "../components/guest/page";

export const Route = createFileRoute("/guest")({
  component: GuestPage,
});
