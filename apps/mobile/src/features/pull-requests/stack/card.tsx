import { StackActions, useNavigation } from "@react-navigation/native";
import { T, useGT, useMessages, Var } from "gt-react-native";
import { useState } from "react";
import { View } from "react-native";
import { AppText as Text } from "../../../components/ui/app/text";
import { PullRequestCardGroup, PullRequestCardRow } from "../controls";
import { pullRequestLayerParams } from "@t3tools/client/pull-request-stack";
import { pullRequestStatus } from "../status/index";
import type { PullRequestParams } from "../pull-request/use-diff";
import type { PullRequestStackState } from "../pull-request/use-stack";
import { PullRequestGlyph } from "../glyphs";
import { withKnownPullRequestSummary } from "../../../state/thread/use-pr";

export function PullRequestStackCard(props: {
  readonly params: PullRequestParams;
  readonly state: PullRequestStackState;
}) {
  const navigation = useNavigation();
  const gt = useGT();
  const m = useMessages();
  const [expanded, setExpanded] = useState(false);
  const stack = props.state.stack;
  if (!stack) {
    const summary =
      props.params.initialSummary?.number === props.params.number
        ? props.params.initialSummary.stack
        : undefined;
    if (!summary) return null;
    return (
      <PullRequestCardGroup>
        <PullRequestCardRow
          title={gt({ context: "stacked pull requests" })`Stack`}
          icon={PullRequestGlyph.stack}
          value={gt`${{ position: summary.position }} of ${{ total: summary.size }}`}
          last
        />
      </PullRequestCardGroup>
    );
  }
  const position = stack.layers.findIndex((layer) => layer.number === props.params.number) + 1;
  return (
    <PullRequestCardGroup>
      <PullRequestCardRow
        title={gt({ context: "stacked pull requests" })`Stack`}
        icon={PullRequestGlyph.stack}
        value={gt`${{ position }} of ${{ total: stack.layers.length }}`}
        accessibilityLabel={
          props.state.isFresh
            ? gt`Stack, ${{ position }} of ${{ total: stack.layers.length }}`
            : gt`Stack, ${{ position }} of ${{ total: stack.layers.length }}, showing saved stack`
        }
        expanded={expanded}
        onPress={() => setExpanded(!expanded)}
        last={!expanded}
      />
      {expanded ? (
        <View>
          {stack.layers.map((layer, index) => {
            const selected = layer.number === props.params.number;
            const status = pullRequestStatus(
              { state: layer.state, isDraft: layer.isDraft === true },
              m,
            );
            return (
              <View key={layer.number} className={selected ? "bg-thread-selected" : undefined}>
                <PullRequestCardRow
                  title={layer.title ?? layer.headBranch}
                  icon={status.icon}
                  tint={status.tint}
                  value={selected ? gt({ context: "current stack layer" })`Current` : status.label}
                  detail={`#${layer.number} · ${gt`${{ position: index + 1 }} of ${{ total: stack.layers.length }}`}`}
                  onPress={
                    selected
                      ? undefined
                      : () =>
                          navigation.dispatch(
                            StackActions.push(
                              "PullRequest",
                              withKnownPullRequestSummary(
                                pullRequestLayerParams(props.params, layer.number),
                              ),
                            ),
                          )
                  }
                  last={index === stack.layers.length - 1}
                />
              </View>
            );
          })}
          <Text className="px-4 py-3 text-xs text-foreground-muted">
            <T>
              Base: <Var>{stack.base}</Var>. Open a layer to review it or merge the stack through
              that layer.
            </T>
          </Text>
        </View>
      ) : null}
    </PullRequestCardGroup>
  );
}
