import { useAtomValue } from "@effect/atom-react";
import { useEffect } from "react";

import { composerAnalytics } from "../../composer/analytics";
import { useConnectedEnvironmentIds } from "../../state/environment/index";
import { primaryUsageDataAllowedAtom, serverEnvironment } from "../../state/server/index";
import { useAtomCommand } from "../../state/atom/use-command";

/**
 * Sends what the composers report, now or once the environment it belongs to connects. That
 * environment's server applies its own telemetry opt-out, and the primary one's applies to all.
 */
export function ComposerAnalyticsCoordinator() {
  const connectedEnvironmentIds = useConnectedEnvironmentIds();
  const usageDataAllowed = useAtomValue(primaryUsageDataAllowedAtom);
  const record = useAtomCommand(serverEnvironment.recordClientEvent, {
    reportFailure: false,
    reportDefect: false,
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- hands the module-level reporter the live connections to send over
  useEffect(() => {
    composerAnalytics.connect(connectedEnvironmentIds, usageDataAllowed, (environmentId, input) =>
      record({ environmentId, input }),
    );
  }, [connectedEnvironmentIds, record, usageDataAllowed]);

  return null;
}
