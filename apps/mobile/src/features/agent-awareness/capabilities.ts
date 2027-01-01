import Constants from "expo-constants";
import { Platform } from "react-native";
import { supportsAndroidAgentNotifications } from "./android-notifications";

export function supportsAgentAwarenessPush() {
  return Platform.OS === "android"
    ? supportsAndroidAgentNotifications()
    : Platform.OS === "ios" &&
        Constants.expoConfig?.extra?.iosPersonalTeamBuild !== true &&
        Constants.expoConfig?.extra?.agentAwarenessPushEnabled !== false;
}
