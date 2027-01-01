import { Platform } from "react-native";

import { useAppearancePreferences } from "../../../features/settings/appearance/preferences-provider";
import { DEFAULT_BASE_FONT_SIZE } from "../../../lib/appearance-preferences";
import { resolveAndroidControlSizing } from "../../../lib/android/control-sizing";

export function useAndroidControlSizing() {
  const { appearance } = useAppearancePreferences();
  return resolveAndroidControlSizing(
    Platform.OS === "android" ? appearance.baseFontSize : DEFAULT_BASE_FONT_SIZE,
  );
}
