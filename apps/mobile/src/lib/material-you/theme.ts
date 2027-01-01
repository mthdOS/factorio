import type { MobileThemeAppearance, MobileThemeVariables } from "../theme/index";
import type { MaterialYouPalette } from "./palette";

export function materialYouPaletteToMobileThemeVariables(
  _palette: MaterialYouPalette,
  _appearance: MobileThemeAppearance,
  base: MobileThemeVariables,
): MobileThemeVariables {
  return base;
}
