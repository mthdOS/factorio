import type { EnvironmentId } from "@t3tools/contracts/base-schemas";

import { useWorkspaceState } from "../../../state/workspace/index";
import { chooseTasksEnvironment, tasksEnvironments } from "../list/state";
import { useTasksPreferences } from "../preferences";

/** The computer the Tasks tab shows, and the ones it can show. */
export function useTasksEnvironment() {
  const { environments } = useWorkspaceState();
  const picked = useTasksPreferences().environmentId as EnvironmentId | null;
  const choices = tasksEnvironments(environments);
  const environmentId = chooseTasksEnvironment(choices, picked);
  const environment = choices.find((choice) => choice.environmentId === environmentId) ?? null;
  return {
    choices,
    environmentId,
    environment,
    connected: environment?.connectionState === "connected",
  };
}
