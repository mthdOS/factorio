import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { AgentActivityProps } from "../../../widgets/agent-activity/index";
import {
  getAgentLiveActivities,
  startAgentLiveActivity,
} from "../../agent-awareness/agent/live-activity";
import { showAndroidShowcaseAgentActivity } from "../../agent-awareness/android-notifications";
import { showcaseAndroidActivityData } from "../agent-activity";

export async function stageShowcaseAgentActivity(
  activity: AgentActivityProps,
  now: number,
): Promise<true | string> {
  const permission = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
  if (!permission.granted) return `notification permission ${permission.status}`;
  await Notifications.dismissAllNotificationsAsync();

  if (Platform.OS === "android") {
    return (
      showAndroidShowcaseAgentActivity(showcaseAndroidActivityData(activity, now)) ||
      "native showShowcaseActivity missing"
    );
  }
  if (Platform.OS !== "ios") return `unsupported platform ${Platform.OS}`;

  await Promise.all(getAgentLiveActivities().map((existing) => existing.end("immediate")));
  // ActivityKit needs foreground startup; the runner locks only after this scene is ready.
  // oxlint-disable-next-line t3code/no-untranslated-copy -- showcase runner failure, read by the screenshot runner
  return startAgentLiveActivity(activity) !== null || "Live Activity did not start";
}
