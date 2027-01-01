import type { EnvironmentId } from "@t3tools/contracts/base-schemas";

import { useEnvironmentShellReadiness } from "../../../state/shell";
import { useConnectionsReady, useWorkspaceEnvironments } from "../../../state/workspace/index";
import { stampedEnvironmentProjectsLoading } from "../new-task/flow/state";

/** See `stampedEnvironmentProjectsLoading`. */
export function useEnvironmentProjectsLoading(environmentId: EnvironmentId | null): boolean {
  const connectionsReady = useConnectionsReady();
  const connectionState =
    useWorkspaceEnvironments().find((environment) => environment.environmentId === environmentId)
      ?.connectionState ?? null;
  const shell = useEnvironmentShellReadiness(environmentId);
  return stampedEnvironmentProjectsLoading({
    connectionsReady,
    connectionState,
    shellCacheRead: shell.cacheRead,
    shellStatus: shell.status,
    shellHasError: shell.hasError,
  });
}
