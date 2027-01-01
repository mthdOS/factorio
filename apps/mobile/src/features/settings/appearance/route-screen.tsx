import { useAtomValue } from "@effect/atom-react";
import {
  botMessagePreviewsAtom,
  saveMobilePreferences,
  usageLimitsShowUsedAtom,
} from "../../../state/preferences";
import { useAtomCommand } from "../../../state/atom/use-command";
import { SettingsSwitchRow } from "../components/switch-row";
import { useGT } from "gt-react-native";
import { Platform } from "react-native";
import { AndroidNavigationAppearanceSection } from "./sections/android-navigation/appearance-section";
import { ScreenScrollView as ScrollView } from "../../../components/ui/screen/scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SettingsRow } from "../components/row";
import { SettingsScreen } from "../components/screen";
import { SettingsSection } from "../components/section";
import { CodeAppearanceSection } from "./sections/code/appearance-section";
import { TerminalAppearanceSection } from "./sections/terminal/appearance-section";
import { TextAppearanceSection } from "./sections/text/appearance-section";
import { ThemeAppearanceSection } from "./sections/theme/appearance-section";
import { ToolCallsAppearanceSection } from "./sections/tool-calls/appearance-section";

export function SettingsAppearanceRouteScreen() {
  const gt = useGT();
  const insets = useSafeAreaInsets();
  const showUsed = useAtomValue(usageLimitsShowUsedAtom);
  const botMessagePreviews = useAtomValue(botMessagePreviewsAtom);
  const savePreferences = useAtomCommand(saveMobilePreferences);

  return (
    <SettingsScreen title={gt`Appearance`}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        className="flex-1"
        contentContainerClassName="gap-6 px-5 pt-4"
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 18) + 18,
        }}
      >
        <ThemeAppearanceSection />
        {Platform.OS === "android" ? <AndroidNavigationAppearanceSection /> : null}
        <TextAppearanceSection />
        <TerminalAppearanceSection />
        <CodeAppearanceSection />
        <ToolCallsAppearanceSection />
        <SettingsSection>
          <SettingsSwitchRow
            label={gt`Show usage consumed`}
            subtitle={gt`Fill usage limit bars from 0% to 100% used instead of draining the remaining allowance.`}
            disabled={showUsed === null}
            value={showUsed === true}
            onValueChange={(value) => void savePreferences({ usageLimitsShowUsed: value })}
          />
          <SettingsRow icon="text.alignleft" label={gt`Thread rows`} target="SettingsThreadRows" />
          <SettingsSwitchRow
            label={gt`Bot message previews`}
            subtitle={gt`Give each bot in Chats a second line with its last message and task runs.`}
            disabled={botMessagePreviews === null}
            value={botMessagePreviews === true}
            onValueChange={(value) => void savePreferences({ botMessagePreviews: value })}
          />
        </SettingsSection>
      </ScrollView>
    </SettingsScreen>
  );
}
