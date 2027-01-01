import * as AtomRegistry from "effect/reactivity/AtomRegistry";

import { disposeOnFoundationReplace, type FoundationHotModule } from "../../lib/fast-refresh";

declare const module: { readonly hot?: FoundationHotModule } | undefined;

export const appAtomRegistry = AtomRegistry.make();

disposeOnFoundationReplace(typeof module === "undefined" ? undefined : module.hot, () =>
  appAtomRegistry.dispose(),
);
