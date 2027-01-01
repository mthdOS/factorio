import { createFileRoute, notFound, useLocation } from "@tanstack/react-router";

import { ProductSettingsPage } from "../product/slots";
import { WEB_PRODUCT } from "../product/entry";
import { findExperimentalWebSettingsPage } from "../product/index";

function ProductSettingsRouteView() {
  const pathname = useLocation({ select: (location) => location.pathname });
  return <ProductSettingsPage pathname={pathname} />;
}

// Settings sections of the web product's features; core sections match first.
export const Route = createFileRoute("/_chat/settings/$section")({
  beforeLoad: ({ location }) => {
    if (findExperimentalWebSettingsPage(WEB_PRODUCT, location.pathname) === undefined) {
      throw notFound();
    }
  },
  component: ProductSettingsRouteView,
});
