import type { PullRequestDetail } from "@t3tools/contracts/pull-request";
import { Menu } from "../../../components/ui/menu/index";
import { PullRequestCardRow } from "../controls";
import type { PullRequestAgentTask } from "@t3tools/client/pull-request-agent-tasks";
import { usePullRequestAgentActions } from "../pull-request/agent/use-actions";
import type { PullRequestParams } from "../pull-request/use-diff";

export function PullRequestAgentRow(props: {
  readonly pr: PullRequestDetail;
  readonly params: PullRequestParams;
  readonly task: PullRequestAgentTask;
  readonly title?: string;
}) {
  const agent = usePullRequestAgentActions(props.params, props.pr);
  if (!agent.canAsk) return null;
  const action = agent.menuAction(props.task);
  const row = (
    <PullRequestCardRow
      title={props.title ?? action.title}
      icon="hammer"
      accessibilityLabel={props.title ?? action.title}
      menu={agent.chooseThread && !action.attributes.disabled}
      onPress={
        action.attributes.disabled || agent.chooseThread ? undefined : () => agent.start(props.task)
      }
    />
  );
  if (!agent.chooseThread || action.attributes.disabled) return row;
  return (
    <Menu
      title={props.title ?? action.title}
      actions={agent.threadActions(props.task)}
      onPressAction={({ nativeEvent }) => agent.select(nativeEvent.event)}
    >
      {row}
    </Menu>
  );
}
