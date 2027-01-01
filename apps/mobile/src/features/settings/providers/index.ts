import { useAtomValue } from "@effect/atom-react";
import { createAcpAgentSearchAtom } from "@t3tools/client/acp-agents";
import { matrixEnvironmentIds } from "@t3tools/client/environment-matrix";
import {
  buildProviderRows,
  createProvidersEnvironmentsAtom,
  providersEnvironmentsInScope,
} from "@t3tools/client/providers-matrix";

import { environmentPresentations } from "../../../state/presentation";
import { serverEnvironment } from "../../../state/server";
import { environmentSession } from "../../../state/session";
import { useSettingsEnvironmentFilter } from "../environment/filter";

const providersEnvironmentsAtom = createProvidersEnvironmentsAtom({
  presentationsAtom: environmentPresentations.presentationsAtom,
  providersValueAtom: serverEnvironment.providersValueAtom,
  sessionStateAtom: environmentSession.sessionStateAtom,
});

export const acpAgentSearchAtom = createAcpAgentSearchAtom(serverEnvironment.searchAcpRegistry);

/** The environments and project the Settings filter counts, and their provider accounts. */
export function useProviderAccounts() {
  const { selectedIds, selectedProjectKey, projectGroups } = useSettingsEnvironmentFilter();
  const presentations = useAtomValue(environmentPresentations.presentationsAtom);
  const all = useAtomValue(
    providersEnvironmentsAtom(JSON.stringify(matrixEnvironmentIds(presentations, selectedIds))),
  );
  const environments = providersEnvironmentsInScope(all, projectGroups, selectedProjectKey);
  return {
    environments,
    online: environments.filter((environment) => environment.online),
    rows: buildProviderRows(environments, projectGroups, selectedProjectKey),
    projectSelected: selectedProjectKey !== null,
  };
}
