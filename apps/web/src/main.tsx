import "./i18n/initialize-i18n";
import "./product/install/web-product";
import React from "react";
import ReactDOM from "react-dom/client";

import "@fontsource-variable/inter";
import "./index.css";

import { trackKeyboardLayout } from "@t3tools/shared/keyboard-layout";
import { appErrorReporter, installGlobalErrorTelemetry } from "./error-telemetry";
import { hasCloudPublicConfig, resolveCloudPublicConfig } from "./cloud/public-config";
import { isElectron } from "./env";
import { startAppServices } from "./app/init";
import { AppRoot } from "./app/root";
import { whenLocaleReady } from "./i18n/runtime";
import { chunkLoadState } from "./lib/chunk/reload-guard";

const stopTrackingKeyboardLayout = trackKeyboardLayout();
import.meta.hot?.dispose(stopTrackingKeyboardLayout);

installGlobalErrorTelemetry(window, {
  origin: window.location.origin,
  reporter: appErrorReporter,
});
const router = startAppServices();

const cloudConfig = resolveCloudPublicConfig();
const { clerkPublishableKey } = cloudConfig;

const app = <AppRoot router={router} />;

// Split by runtime to keep Clerk out of local startup and clerk-js out of browser builds.
const managedAuthShellModule = hasCloudPublicConfig(cloudConfig)
  ? isElectron
    ? import("./components/clerk/electron-managed/auth-shell")
    : import("./components/clerk/browser-managed/auth-shell")
  : null;

const initialRouteLoad = router.load();
if (isElectron) {
  // Preload the /_chat route chunk while Electron's root auth check waits on the local server.
  const chatRoute = router.routesById["/_chat"];
  const { matchedRoutes } = router.getMatchedRoutes(router.state.location.pathname);
  if (matchedRoutes.includes(chatRoute)) {
    void router.loadRouteChunk(chatRoute)?.catch(() => undefined);
  }
}

export const startup = Promise.all([
  managedAuthShellModule?.then((module) => module.default) ?? null,
  // Chained so settings have usually hydrated; English resolves without a chunk load.
  initialRouteLoad.then(whenLocaleReady),
])
  .then(([ManagedAuthShell]) => {
    // Route chunk failures resolve router.load() and surface later through the error boundary.
    if (chunkLoadState.reloadScheduled) return;
    ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
      <React.StrictMode>
        {ManagedAuthShell && clerkPublishableKey ? (
          <ManagedAuthShell publishableKey={clerkPublishableKey}>{app}</ManagedAuthShell>
        ) : (
          app
        )}
      </React.StrictMode>,
    );
  })
  .catch((error: unknown) => {
    if (chunkLoadState.reloadScheduled) return;
    throw error;
  });
