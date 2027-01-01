import type { EnvironmentId, ThreadId } from "@t3tools/contracts/base-schemas";
import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ScreenContent } from "../../../components/ui/screen/content";
import { useBarInset } from "../../../components/ui/bar/use-inset";
import { NativeScrollEdgeEffectsContext } from "../../../native/scroll/view-marker";
import { BotChatTopFade } from "./edge-fade";
import { BOT_CHAT_TOP_BAR_HEIGHT, useBotChatChrome } from "./chrome/index";
import { BotChatScreenContext } from "./panel/context";
import { ContentUnderBarsContext } from "./content-under/bars/index";

/**
 * The thread screen's body. In a phone's bot chat the messages run full bleed under the floating
 * pill and composer, into a light fade (on the iPhone too, instead of UIKit's soft edge, which
 * hides them). Everywhere else it is the usual ScreenContent.
 */
export function BotChatScreenBody(props: {
  readonly environmentId: EnvironmentId | null;
  readonly threadId: ThreadId | null;
  readonly children: ReactNode;
}) {
  const chrome = useBotChatChrome(props.environmentId, props.threadId);
  const insets = useSafeAreaInsets();
  const barInset = useBarInset();
  const body = <ScreenContent surface="canvas">{props.children}</ScreenContent>;
  if (chrome === null) return body;
  const screen = { panelOpen: chrome.panelOpen };
  if (Platform.OS !== "android") {
    return (
      <BotChatScreenContext value={screen}>
        <View className="flex-1">
          <NativeScrollEdgeEffectsContext value={NO_SCROLL_EDGE_EFFECTS}>
            {body}
          </NativeScrollEdgeEffectsContext>
          {/* A panel tab draws its own top row and fade. */}
          {chrome.panelOpen ? null : <BotChatTopFade cover={barInset} />}
        </View>
      </BotChatScreenContext>
    );
  }
  return (
    <BotChatScreenContext value={screen}>
      <ContentUnderBarsContext value={{ top: insets.top + BOT_CHAT_TOP_BAR_HEIGHT, bottom: 0 }}>
        {body}
      </ContentUnderBarsContext>
    </BotChatScreenContext>
  );
}

const NO_SCROLL_EDGE_EFFECTS = {
  top: "hidden",
  bottom: "hidden",
  left: "hidden",
  right: "hidden",
} as const;
