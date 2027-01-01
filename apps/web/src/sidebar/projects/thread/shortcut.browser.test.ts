import type { AnyRouter } from "@tanstack/react-router";
import { describe, expect, it, vi } from "vite-plus/test";

import { installChatRouteCommands } from "../../../shortcuts/chat-commands";

const spies = vi.hoisted(() => ({
  openCommandPalette: vi.fn(),
  startNewThreadFromContext: vi.fn(async () => true),
  startScratchThread: vi.fn(),
}));
const state = vi.hoisted(() => ({
  surface: "upcomputer" as "upstream" | "upcomputer",
  boringSidebar: false,
}));

vi.mock("../../../command-palette/bus", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../command-palette/bus")>()),
  isCommandPaletteOpen: () => false,
  openCommandPalette: spies.openCommandPalette,
}));
// The pressed key stands for the command its binding resolves to.
vi.mock("../../../keybindings/index", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../keybindings/index")>()),
  resolveShortcutCommand: (event: KeyboardEvent) => event.key,
}));
vi.mock("../../../hooks/settings", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../hooks/settings")>()),
  getClientSettings: () => ({
    boringSidebarEnabled: state.boringSidebar,
  }),
}));
// Several projects, so upstream's chat.new opens the "New thread in..." picker.
vi.mock("../grouping", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../grouping")>()),
  buildSidebarProjectSnapshots: () => [{}, {}],
}));
vi.mock("../../../hooks/project/scratch", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../hooks/project/scratch")>()),
  createScratchProjectActions: () => ({
    scratchEnvironmentId: () => "env-local",
    startScratchThread: spies.startScratchThread,
  }),
}));
vi.mock("../../../lib/thread/chat-actions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../lib/thread/chat-actions")>()),
  startNewThreadFromContext: spies.startNewThreadFromContext,
}));
vi.mock("../../../product/flags", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../product/flags")>()),
  productSurface: () => state.surface,
}));

const chatRouter = {
  state: {
    matches: [
      { routeId: "__root__", pathname: "/", params: {} },
      { routeId: "/_chat", pathname: "/", params: {} },
    ],
  },
} as unknown as AnyRouter;

function press(command: string) {
  window.dispatchEvent(new KeyboardEvent("keydown", { key: command, cancelable: true }));
}

function setup(overrides: Partial<typeof state> = {}): Disposable {
  state.surface = overrides.surface ?? "upcomputer";
  state.boringSidebar = overrides.boringSidebar ?? false;
  for (const spy of Object.values(spies)) spy.mockClear();
  const uninstall = installChatRouteCommands(chatRouter);
  return { [Symbol.dispose]: uninstall };
}

describe("New thread shortcuts", () => {
  it("chat.new starts a thread without a project under the UpComputer surface", () => {
    using _commands = setup();
    press("chat.new");
    expect(spies.startScratchThread).toHaveBeenCalledExactlyOnceWith("env-local");
    expect(spies.openCommandPalette).not.toHaveBeenCalled();
  });

  it("chat.new opens upstream's picker under the upstream surface", () => {
    using _commands = setup({ surface: "upstream" });
    press("chat.new");
    expect(spies.openCommandPalette).toHaveBeenCalledExactlyOnceWith({ open: "new-thread-in" });
    expect(spies.startScratchThread).not.toHaveBeenCalled();
  });

  it("chat.new keeps upstream's behaviour in the boring sidebar", () => {
    using _commands = setup({ boringSidebar: true });
    press("chat.new");
    expect(spies.openCommandPalette).toHaveBeenCalledExactlyOnceWith({ open: "new-thread-in" });
    expect(spies.startScratchThread).not.toHaveBeenCalled();
  });

  it("chat.newLocal still creates in the current project", () => {
    using _commands = setup();
    press("chat.newLocal");
    expect(spies.startNewThreadFromContext).toHaveBeenCalledOnce();
    expect(spies.startScratchThread).not.toHaveBeenCalled();
    expect(spies.openCommandPalette).not.toHaveBeenCalled();
  });
});
