import type { ProjectFaviconTarget } from "@t3tools/client/project-favicon-cache";
import {
  createAssetEnvironmentAtoms,
  createProjectFaviconUrlAtomFamily,
} from "@t3tools/client/state/assets";
import { runAtomCommand } from "@t3tools/client/state/runtime";
import * as Atom from "effect/reactivity/Atom";

import { connectionAtomRuntime } from "../connection/runtime";
import { appAtomRegistry } from "../rpc/atom-registry";
import { projectFaviconCache } from "../assets/project/favicon-cache";
import { isElectron } from "../env";
import { subscribeDocumentReturn } from "../lib/document-activity";
import { primaryEnvironmentIdAtom } from "./primary-environment";
import { environmentProjectClonesAtom } from "./project-clones";
import { environmentSession } from "./session";

const localMediaEnvironment = Atom.make((get) => {
  if (!isElectron) return null;
  const environmentId = get(primaryEnvironmentIdAtom);
  if (environmentId === null) return null;
  const connection = get(environmentSession.preparedConnectionValueAtom(environmentId));
  const config = get(environmentSession.initialConfigValueAtom(environmentId));
  return connection._tag === "None" || config === null
    ? null
    : { environmentId, httpBaseUrl: connection.value.httpBaseUrl };
});

export const assetEnvironment = createAssetEnvironmentAtoms(
  connectionAtomRuntime,
  localMediaEnvironment,
  { subscribeWake: subscribeDocumentReturn },
);

export const projectFaviconUrlAtom = createProjectFaviconUrlAtomFamily({
  runtime: connectionAtomRuntime,
  imageCache: projectFaviconCache,
  projectClones: environmentProjectClonesAtom,
});

/**
 * Asks the server for a project's icon again. Choosing the icon path a project had before would
 * otherwise reuse that path's cached URL, which says "missing" if the file did not exist then.
 */
export function refreshProjectFaviconUrl(target: ProjectFaviconTarget) {
  void runAtomCommand(appAtomRegistry, projectFaviconUrlAtom.refresh, target, {
    reportFailure: false,
  });
}
