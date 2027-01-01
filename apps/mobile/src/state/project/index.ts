import { createEnvironmentProjectAtoms } from "@t3tools/client/state/project";
import { createProjectEnvironmentAtoms } from "@t3tools/client/state/project";

import { environmentCatalog } from "../../connection/catalog/index";
import { connectionAtomRuntime } from "../../connection/runtime";
import { environmentSnapshotAtom } from "../shell";
import { serverEnvironment } from "../server";

export const environmentProjects = createEnvironmentProjectAtoms({
  catalogValueAtom: environmentCatalog.catalogValueAtom,
  snapshotAtom: environmentSnapshotAtom,
  serverConfigValueAtom: serverEnvironment.configValueAtom,
});
export const projectEnvironment = createProjectEnvironmentAtoms(connectionAtomRuntime, {
  projectAtom: environmentProjects.projectAtom,
});
