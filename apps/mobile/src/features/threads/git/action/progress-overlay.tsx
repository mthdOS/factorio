import { useGT } from "gt-react-native";
import { tryOpenExternalUrl } from "../../../../lib/open/external-url";
import Animated, { FadeIn, FadeOut, ReduceMotion } from "react-native-reanimated";
import { Toast } from "../../../../components/ui/toast";
import { useBarInset } from "../../../../components/ui/bar/use-inset";
import { MOBILE_MOTION } from "../../../../lib/design-tokens";
import type { GitActionProgress } from "../../../../state/vcs-action/use-state";

export function GitActionProgressOverlay(props: {
  readonly progress: GitActionProgress;
  readonly onDismiss: () => void;
  readonly onOpenPullRequest?: (url: string) => Promise<boolean>;
}) {
  const gt = useGT();
  const { progress, onDismiss } = props;
  const openPullRequest = props.onOpenPullRequest;
  const top = useBarInset() + 8;
  const handlePress = () => {
    if (progress.prUrl) {
      void (openPullRequest
        ? openPullRequest(progress.prUrl)
        : tryOpenExternalUrl(progress.prUrl, "pull-request"));
      return;
    }
  };

  if (progress.phase === "idle") {
    return null;
  }

  return (
    <Animated.View
      entering={FadeIn.duration(MOBILE_MOTION.enter).reduceMotion(ReduceMotion.System)}
      exiting={FadeOut.duration(MOBILE_MOTION.exit).reduceMotion(ReduceMotion.System)}
      className="absolute inset-x-3 z-[100]"
      style={{ top }}
      pointerEvents="box-none"
      onAccessibilityEscape={onDismiss}
    >
      <Toast
        singleLine
        message={progress.label ?? gt`Source control`}
        description={progress.description ?? undefined}
        tone={
          progress.phase === "error"
            ? "danger"
            : progress.phase === "success"
              ? "success"
              : "default"
        }
        busy={progress.phase === "running"}
        action={
          progress.prUrl
            ? {
                label: gt({ context: "verb, opens the pull request" })`View`,
                onPress: handlePress,
              }
            : undefined
        }
      />
    </Animated.View>
  );
}
