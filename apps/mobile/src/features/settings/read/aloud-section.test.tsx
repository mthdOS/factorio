import { EnvironmentId } from "@t3tools/contracts/base-schemas";
import {
  DEFAULT_READ_ALOUD_SETTINGS,
  EMPTY_SPEECH_SYNTHESIS_CATALOG,
  READ_ALOUD_LABELS,
  type ReadAloudSettings,
} from "@t3tools/contracts/read-aloud";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Option from "effect/Option";
import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vite-plus/test";
import { ReadAloudSection } from "./aloud-section";

const mocks = vi.hoisted(() => ({
  settings: null as ReadAloudSettings | null,
  failures: 0,
  pendingKey: null as Promise<void> | null,
  catalogError: "",
  connection: { environmentId: "voice-host" },
  playback: { id: null, status: "idle" },
}));
vi.mock("../../../components/environment/machine-symbol", () => ({
  EnvironmentMachineSymbol: () => null,
}));
vi.mock("@effect/atom-react", () => ({
  useAtomValue: () => AsyncResult.success({ readAloud: mocks.settings }),
}));
// Its provider logo loads Expo's image module, which this test environment does not run.
vi.mock("../open/router/sign-in", () => ({ OpenRouterSignIn: () => null }));
vi.mock("../../../state/preferences", () => ({
  mobilePreferencesAtom: {},
  saveMobilePreferences: {},
}));
vi.mock("../../../state/atom/use-command", () => ({
  useAtomCommand: () => async (patch: { readAloud: ReadAloudSettings }) => {
    mocks.settings = patch.readAloud;
  },
}));
vi.mock("../../../state/environments", () => ({
  useEnvironments: () => ({ environments: [{ environmentId: "voice-host", label: "Voice host" }] }),
}));
vi.mock("../../../state/session", () => ({
  useEnvironmentScope: () => true,
  usePreparedConnection: () => Option.some(mocks.connection),
}));
vi.mock("react-native", () => ({
  View: (props: { children?: ReactNode }) => <div>{props.children}</div>,
  ScrollView: (props: { children?: ReactNode }) => <div>{props.children}</div>,
  TextInput: ({
    value,
    onChangeText,
    accessibilityLabel,
  }: {
    value: string;
    onChangeText(value: string): void;
    accessibilityLabel: string;
  }) => (
    <input
      aria-label={accessibilityLabel}
      value={value}
      onInput={(event) => onChangeText(event.currentTarget.value)}
    />
  ),
}));
vi.mock("expo-speech", () => ({ getAvailableVoicesAsync: async () => [] }));
vi.mock("../../../components/ui/app/text", () => ({
  AppText: ({
    children,
    accessibilityRole,
  }: {
    children?: ReactNode;
    accessibilityRole?: "alert";
  }) => <p role={accessibilityRole}>{children}</p>,
}));
vi.mock("../../../components/ui/list/section", () => ({
  ListSection: (props: { children?: ReactNode }) => <section>{props.children}</section>,
}));
vi.mock("../../../components/ui/list/action-row", () => ({
  ListActionRow: ({ label, onPress }: { label: string; onPress(): void }) => (
    <button onClick={onPress}>{label}</button>
  ),
}));
vi.mock("../../../components/ui/list/choice-row", () => ({
  ListChoiceRow: ({ label, onPress }: { label: string; onPress(): void }) => (
    <button onClick={onPress}>{label}</button>
  ),
}));
vi.mock("../../../components/ui/list/toggle-row", () => ({ ListToggleRow: () => null }));
vi.mock("../../../components/ui/sheet/index", () => ({
  Sheet: (props: { children?: ReactNode }) => <div>{props.children}</div>,
}));
vi.mock("../../../components/ui/button", () => ({
  Button: ({
    label,
    disabled,
    onPress,
  }: {
    label: string;
    disabled?: boolean;
    onPress(): void;
  }) => (
    <button disabled={disabled} onClick={onPress}>
      {label}
    </button>
  ),
}));
vi.mock("../../read-aloud/playback", () => ({
  readAloudController: { subscribe: () => () => {}, getSnapshot: () => mocks.playback, stop() {} },
}));
vi.mock("@t3tools/client/voice-input", () => ({
  getSpeechSynthesisModels: () => "catalog",
  getCloudSpeechKeys: () => "keys",
  setCloudSpeechKey: () => "key",
}));
// Confirms at once, as if the user accepted every dialog.
vi.mock("../../../components/ui/dialog", () => ({
  confirm: (request: { onConfirm(): void }) => request.onConfirm(),
}));
vi.mock("../../voice-input/voice/destination", () => ({
  runSpeech: async (operation: string) => {
    if (operation === "catalog")
      return {
        ...EMPTY_SPEECH_SYNTHESIS_CATALOG,
        apiKeyProvider: "xai",
        error: mocks.catalogError,
      };
    if (operation === "keys") return { openai: false, xai: true, elevenlabs: true };
    if (mocks.pendingKey) return mocks.pendingKey;
    if (mocks.failures-- > 0) throw new Error("key operation failed");
  },
}));

async function mount() {
  await using cleanup = new AsyncDisposableStack();
  const reactGlobal = globalThis as typeof globalThis & {
    IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
  };
  const previous = reactGlobal.IS_REACT_ACT_ENVIRONMENT;
  reactGlobal.IS_REACT_ACT_ENVIRONMENT = true;
  cleanup.defer(() => {
    reactGlobal.IS_REACT_ACT_ENVIRONMENT = previous;
  });
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  cleanup.defer(async () => {
    try {
      await act(async () => root.unmount());
    } finally {
      host.remove();
    }
  });
  await act(async () => root.render(<ReadAloudSection />));
  const owned = cleanup.move();
  return {
    host,
    async [Symbol.asyncDispose]() {
      await owned.disposeAsync();
    },
  };
}

async function click(host: HTMLElement, label: string) {
  const button = [...host.querySelectorAll("button")].find((entry) => entry.textContent === label);
  expect(button).toBeDefined();
  await act(async () => button!.click());
}

it.each(["retry", "source change"])("clears a failed key operation after %s", async (action) => {
  mocks.settings = {
    ...DEFAULT_READ_ALOUD_SETTINGS,
    provider: "xai",
    environmentId: EnvironmentId.make("voice-host"),
  };
  mocks.failures = 1;
  mocks.pendingKey = null;
  mocks.catalogError = "";
  await using screen = await mount();
  await click(screen.host, "Remove shared API key");
  expect(screen.host.querySelector('[role="alert"]')?.textContent).toContain("Could not remove");
  if (action === "retry") {
    mocks.catalogError = "Later catalog error";
    await click(screen.host, "Remove shared API key");
  } else {
    await click(screen.host, "Speech provider");
    await click(screen.host, "Off");
  }
  if (action === "retry")
    expect(screen.host.querySelector('[role="alert"]')?.textContent).toBe("Later catalog error");
  else expect(screen.host.querySelector('[role="alert"]')).toBeNull();
});

it.each(["save", "remove"])(
  "ignores stale key %s completions after switching providers",
  async (operation) => {
    mocks.settings = {
      ...DEFAULT_READ_ALOUD_SETTINGS,
      provider: "xai",
      environmentId: EnvironmentId.make("voice-host"),
    };
    mocks.failures = 0;
    mocks.catalogError = "";
    const pending = Promise.withResolvers<void>();
    mocks.pendingKey = pending.promise;
    await using screen = await mount();
    const draft = () =>
      screen.host.querySelector<HTMLInputElement>('input[aria-label="Read-aloud API key"]')!;
    const enter = async (value: string) =>
      act(async () => {
        draft().value = value;
        draft().dispatchEvent(new Event("input", { bubbles: true }));
      });
    await enter("original key");
    await click(screen.host, operation === "save" ? "Save key" : "Remove shared API key");
    await click(screen.host, "Speech provider");
    await click(screen.host, READ_ALOUD_LABELS.elevenlabs);
    await enter("new provider draft");
    await act(async () => {
      if (operation === "save") pending.resolve();
      else pending.reject(new Error("old provider failed"));
      await pending.promise.catch(() => {});
    });
    expect(draft().value).toBe("new provider draft");
    expect(screen.host.querySelector('[role="alert"]')).toBeNull();
  },
);
