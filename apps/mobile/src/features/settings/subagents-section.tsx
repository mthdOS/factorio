import { useGT } from "gt-react-native";

import {
  isSubagentsSettingShown,
  setSubagentsShown,
  useSubagentsShown,
} from "../threads/subagents/shown";
import { SettingsSection } from "./components/section";
import { SettingsSwitchRow } from "./components/switch-row";

/** The phone's own switch for upstream's Agents sheet, rows and badges. */
export function SubagentsSection() {
  const gt = useGT();
  const shown = useSubagentsShown();
  if (!isSubagentsSettingShown()) return null;
  return (
    <SettingsSection title={gt`Subagents`}>
      <SettingsSwitchRow
        label={gt`Show subagents`}
        subtitle={gt`See the subagents a chat starts on this device. Subagents work the same when this is off.`}
        value={shown}
        onValueChange={setSubagentsShown}
      />
    </SettingsSection>
  );
}
