import { useAtomValue } from "@effect/atom-react";

import { subscribeAtomChanges } from "../../rpc/atom-registry";
import {
  environmentThemeDefinitionsAtom,
  storePublishedEnvironmentThemes,
  type ThemeDefinition,
} from "../../theme/palette";
import { refreshTheme } from "../use-theme";

export function useEnvironmentThemeDefinitions(): ReadonlyArray<ThemeDefinition> {
  return useAtomValue(environmentThemeDefinitionsAtom);
}

/**
 * The palette is painted from a snapshot taken when the theme last changed, so new colors
 * only land if the active theme is re-applied.
 */
export function startEnvironmentThemeRepaint(): () => void {
  return subscribeAtomChanges(environmentThemeDefinitionsAtom, (definitions) => {
    storePublishedEnvironmentThemes(definitions);
    refreshTheme({ preservePreview: true });
  });
}
