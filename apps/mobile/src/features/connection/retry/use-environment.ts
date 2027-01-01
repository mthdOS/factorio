import { useAtomValue } from "@effect/atom-react";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";

import { environmentCatalog } from "../../../connection/catalog/index";
import { useAtomCommand } from "../../../state/atom/use-command";

export function useRetryEnvironment() {
  const catalog = useAtomValue(environmentCatalog.catalogValueAtom);
  const retryNow = useAtomCommand(environmentCatalog.retryNow, "environment retry");
  const setEnabled = useAtomCommand(environmentCatalog.setEnabled, "environment toggle");

  return (environmentId: EnvironmentId) =>
    // A retry does nothing while the environment is switched off.
    catalog.entries.get(environmentId)?.enabled === false
      ? setEnabled({ environmentId, enabled: true })
      : retryNow(environmentId);
}
