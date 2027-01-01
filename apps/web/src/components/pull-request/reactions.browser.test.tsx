import { EnvironmentId, ProjectId } from "@t3tools/contracts/base-schemas";
import type { PullRequestReaction } from "@t3tools/contracts/pull-request";
import { expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";

import { render } from "../../../test/render";

const state = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("~/state/atom/use-command", () => ({ useAtomCommand: () => state.send }));
vi.mock("~/state/pull-request/index", () => ({ pullRequestEnvironment: { setReaction: {} } }));

import { PullRequestReactionBar } from "./reactions";

it("shows a reaction removed on the host after its toggle synced", async () => {
  state.send.mockReset();
  state.send.mockResolvedValue({ _tag: "Success", value: undefined });
  const others: PullRequestReaction = {
    content: "thumbs-up",
    count: 1,
    viewerHasReacted: false,
    actors: ["other"],
  };
  const ui = (reactions: ReadonlyArray<PullRequestReaction>) => (
    <PullRequestReactionBar
      environmentId={EnvironmentId.make("test")}
      reference={{ projectId: ProjectId.make("project"), repository: "owner/repo", number: 1 }}
      reactions={reactions}
      canReact={true}
      onRefresh={() => {}}
    />
  );
  await using screen = await render(ui([others]));
  await userEvent.click(screen.getByRole("button", { name: "thumbs up, 1", exact: true }));
  await expect
    .element(screen.getByRole("button", { name: "thumbs up, 2", exact: true }))
    .toHaveAttribute("aria-pressed", "true");

  await screen.rerender(ui([{ ...others, count: 2, viewerHasReacted: true }]));
  await screen.rerender(ui([others]));
  expect(screen.getByRole("button", { name: "thumbs up, 2", exact: true }).elements().length).toBe(
    0,
  );
  await expect
    .element(screen.getByRole("button", { name: "thumbs up, 1", exact: true }))
    .toHaveAttribute("aria-pressed", "false");
});
