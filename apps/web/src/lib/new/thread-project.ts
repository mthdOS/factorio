import { scopeProjectRef } from "@t3tools/client/environment";
import {
  projectHasReadyProvider,
  resolveNewThreadProject,
} from "@t3tools/client/state/new-thread-project";
import { selectProjectGroupingSettings } from "@t3tools/client/state/project-grouping";
import type { EnvironmentProject } from "@t3tools/client/state/shell";
import { AuthOrchestrationOperateScope } from "@t3tools/contracts/auth";
import type { ScopedProjectRef } from "@t3tools/contracts/environment";

import { getClientSettings } from "../../hooks/use-settings";
import { appAtomRegistry } from "../../rpc/atom-registry";
import { readProject, readProjects } from "../../state/entities";
import { environmentSummaries } from "../../state/presentation";
import { environmentServerConfigsAtom } from "../../state/server/index";
import { readEnvironmentScope } from "../../state/session";

/** Where a new thread opens when the user named `project` but not a machine. */
export function readNewThreadProject(project: EnvironmentProject): EnvironmentProject {
  const configs = appAtomRegistry.get(environmentServerConfigsAtom);
  const connectedIds = appAtomRegistry.get(environmentSummaries.connectedEnvironmentIdsAtom);
  return resolveNewThreadProject({
    project,
    projects: readProjects(),
    settings: selectProjectGroupingSettings(getClientSettings()),
    hasReadyProvider: ({ environmentId, id }) =>
      projectHasReadyProvider(
        connectedIds.includes(environmentId) &&
          readEnvironmentScope(environmentId, AuthOrchestrationOperateScope),
        configs.get(environmentId),
        id,
      ),
  });
}

export function readNewThreadProjectRef(projectRef: ScopedProjectRef): ScopedProjectRef {
  const project = readProject(projectRef);
  if (project === null) return projectRef;
  const target = readNewThreadProject(project);
  return target === project ? projectRef : scopeProjectRef(target.environmentId, target.id);
}
