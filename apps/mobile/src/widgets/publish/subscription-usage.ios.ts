import { getMessages } from "gt-react-native";
import { requireOptionalNativeModule } from "expo";
import {
  subscriptionUsageTimeline,
  type SubscriptionUsageSnapshot,
} from "../subscription-usage/snapshot";

export async function publishSubscriptionUsage(snapshot: SubscriptionUsageSnapshot) {
  const m = await getMessages();
  if (!requireOptionalNativeModule("ExpoWidgets")) return;
  const { default: widget } = await import("../subscription-usage/index");
  widget.updateTimeline(subscriptionUsageTimeline(snapshot, Date.now(), m));
}
