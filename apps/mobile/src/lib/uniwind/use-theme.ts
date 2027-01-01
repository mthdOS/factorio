import { useAppearancePreferences } from "../../features/settings/appearance/preferences-provider";
import type { MobileThemeVariables } from "../theme/index";

export function useUniwindTheme(): MobileThemeVariables {
  return useAppearancePreferences().themeVariables;
}
