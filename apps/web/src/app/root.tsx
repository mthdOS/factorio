import { RouterProvider } from "@tanstack/react-router";
import { isElectron } from "../env";
import { startDesktopUpdateLaunchNotice } from "../components/sidebar/update/everything/run";
import { useMessages } from "gt-react";
import { useEffect } from "react";

import { startBackgroundThreadAnnouncements } from "../components/background-thread/announcer";
import { startHostFreezeToasts } from "../components/host-freeze/toast-coordinator";
import { startLegacyThreadMigrationToast } from "../components/legacy-thread/migration-toast";
import { startPermissionUpdateNotices } from "../components/permission/update-notice";
import { startGuideRunNotifications } from "../components/pull-request/guide/pull-request/guide/run-coordinator";
import { installChatRouteCommands } from "../shortcuts/chat/route-commands";
import { installCommandPaletteCommands } from "../shortcuts/command/palette-commands";
import { useStableCallback } from "../hooks/stable/use-callback";
import { appAtomRegistry } from "../rpc/atom-registry";

import { ElectronBrowserHost } from "../browser/electron/browser-host";
import { QuitHoldOverlay } from "../components/quit/hold-overlay";
import { I18nProvider } from "../i18n/provider";
import { AppAtomRegistryProvider } from "../rpc/atom-registry";
import type { AppRouter } from "../router";

function AppNotifications({ router }: { readonly router: AppRouter }) {
  const m = useStableCallback(useMessages());
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Keep notification history and shortcut registrations across language changes.
  useEffect(() => {
    const stop = [
      installChatRouteCommands(router, m),
      installCommandPaletteCommands(router, { messages: m }),
      startBackgroundThreadAnnouncements(appAtomRegistry, router, m),
      startHostFreezeToasts(m),
      startLegacyThreadMigrationToast(m),
      startPermissionUpdateNotices(router, m),
      startGuideRunNotifications(appAtomRegistry, router, m),
    ];
    if (isElectron) stop.push(startDesktopUpdateLaunchNotice(m));
    return () => {
      for (const unsubscribe of stop) unsubscribe();
    };
  }, [router, m]);
  return null;
}

// Keep webviews outside the router but inside its atom registry so route changes preserve them.
export function AppRoot({ router }: { readonly router: AppRouter }) {
  return (
    <I18nProvider>
      <AppAtomRegistryProvider>
        <AppNotifications router={router} />
        <RouterProvider router={router} />
        <ElectronBrowserHost />
        <QuitHoldOverlay />
      </AppAtomRegistryProvider>
    </I18nProvider>
  );
}
