import { createEnvironmentCatalogAtoms } from "@t3tools/client/state/connections";

import { connectionAtomRuntime } from "../runtime";

export const environmentCatalog = createEnvironmentCatalogAtoms(connectionAtomRuntime);
