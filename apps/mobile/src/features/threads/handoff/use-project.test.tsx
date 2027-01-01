import { EnvironmentId, ThreadId } from "@t3tools/contracts/base-schemas";
import { act, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vite-plus/test";

const dispatch = vi.fn();
vi.mock("@react-navigation/native", () => ({
  StackActions: { push: (name: string, params: unknown) => ({ name, params }) },
  useNavigation: () => ({ dispatch }),
}));
vi.mock("../../../state/entities", () => ({
  useThreadShell: () => ({ projectId: "project-source" }),
  useProject: () => ({
    title: "web",
    workspaceRoot: "/home/me/repo/apps/web",
    repositoryIdentity: {
      canonicalKey: "github.com/acme/repo",
      rootPath: "/home/me/repo",
      locator: { remoteUrl: "https://github.com/acme/repo.git" },
    },
  }),
  useProjects: () => [],
}));
vi.mock("../../../state/session", () => ({ useEnvironmentScope: () => true }));
vi.mock("../../../components/ui/list/choice-row", () => ({ ListChoiceRow: () => null }));
vi.mock("../../settings/components/section", () => ({ SettingsSection: () => null }));

const { useHandoffProject } = await import("./use-project");

it("clones a nested source project with its folder below the repository root", () => {
  let clone: (() => void) | undefined;
  function Probe() {
    const result = useHandoffProject(
      { environmentId: EnvironmentId.make("env-source"), threadId: ThreadId.make("thread-1") },
      EnvironmentId.make("env-target"),
      true,
      false,
    );
    useLayoutEffect(() => {
      clone = result.clone;
    });
    return null;
  }
  const root = createRoot(document.createElement("div"));
  act(() => root.render(<Probe />));
  clone!();
  act(() => root.unmount());

  expect(dispatch).toHaveBeenCalledWith({
    name: "AddProjectDestination",
    params: expect.objectContaining({
      environmentId: EnvironmentId.make("env-target"),
      remoteUrl: "https://github.com/acme/repo.git",
      subdirectory: "apps/web",
    }),
  });
});
