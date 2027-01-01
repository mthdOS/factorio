import { act, createElement, Fragment, useEffect, useMemo, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vite-plus/test";

import { inlineFilePreviewKind, isPdfFile } from "./index";
import { ThreadInlineFilePreview } from "../../features/threads/inline/file-preview";
import {
  ThreadMediaRetainContext,
  ThreadMediaVisibleContext,
} from "../../features/threads/markdown/video";
import { AudioFilePreview } from "../../features/files/audio/file-preview";
import { MediaVideoPlayer } from "../../components/media/video-player";
import { EnvironmentId, MessageId, ThreadId } from "@t3tools/contracts/base-schemas";
import { acquireAudioSession, activateAudioSession, releaseAudioSession } from "../audio-session";
import { ThreadFeed } from "../../features/threads/feed/index";
import type { ThreadFeedEntry } from "@t3tools/client/work-log/thread-feed";
import type { MarkdownImageRenderer } from "../../native/selectable/markdown-text";
import type {
  FilePreviewItem,
  FilePreviewSource,
} from "../../components/ui/file-preview/modal.types";

const audio = vi.hoisted(() => ({
  status: {
    playing: false,
    isLoaded: false,
    error: null,
    didJustFinish: false,
    currentTime: 0,
    duration: 10,
    isBuffering: false,
  },
  player: {
    play: vi.fn(),
    pause: vi.fn((_deactivateSession?: boolean) => {}),
    release: vi.fn(),
    replace: vi.fn(),
    seekTo: vi.fn(async () => {}),
  },
  refresh: vi.fn<() => Promise<string | null>>(),
  setAudioMode: vi.fn(async (_mode: unknown) => {}),
  setActive: vi.fn(async (_active: boolean) => {}),
  setSessionOwner: vi.fn((_owned: boolean) => {}),
  sessionOwned: false,
  enabled: true,
  played: vi.fn(),
  video: {
    playing: false,
    playbackRequested: false,
    status: "readyToPlay",
    play: vi.fn(),
    pause: vi.fn(),
    replaceAsync: vi.fn(async (_source: unknown) => {}),
    addListener: vi.fn(),
  },
  videoListeners: new Set<(event: { isPlaying: boolean }) => void>(),
  videoStatusListeners: new Set<(event: { status: string }) => void>(),
  videoEndListeners: new Set<() => void>(),
  videoRequestListeners: new Set<(event: { isPlaybackRequested: boolean }) => void>(),
  navigate: vi.fn(),
  query: vi.fn(),
}));
vi.mock("../../features/read-aloud/button", () => ({
  ReadAloudButton: () => null,
  useReadAloudHighlight: () => null,
}));
vi.mock("../../features/read-aloud/read-aloud/use-settings", () => ({
  useReadAloudSettings: () => ({ provider: "off" }),
}));
vi.mock("../../features/read-aloud/playback", () => ({
  readAloudController: {
    getSnapshot: () => ({ id: null }),
    subscribe: () => () => {},
    isReading: () => false,
    stop: vi.fn(),
  },
}));
vi.mock("expo-audio", () => ({
  AudioModule: { setAudioSessionOwner: audio.setSessionOwner },
  useAudioPlayer: () => audio.player,
  createAudioPlayer: () => audio.player,
  useAudioPlayerStatus: () => audio.status,
  setAudioModeAsync: audio.setAudioMode,
  setIsAudioActiveAsync: audio.setActive,
}));
vi.mock("@react-navigation/native", () => ({
  createNavigationContainerRef: () => ({ isReady: () => false }),
  useIsFocused: () => true,
  useNavigation: () => ({ navigate: audio.navigate }),
  useRoute: () => ({ name: "Thread", params: {} }),
  useFocusEffect: (callback: () => (() => void) | undefined) => useEffect(callback, [callback]),
}));
vi.mock("react-native", () => ({
  Platform: { OS: "android", select: (values: { android?: unknown }) => values.android },
  StyleSheet: { create: (styles: unknown) => styles },
  useWindowDimensions: () => ({ width: 390, height: 844, fontScale: 1 }),
  Text: ({ children }: { children?: ReactNode }) => createElement("span", null, children),
  AppState: { currentState: "active", addEventListener: () => ({ remove() {} }) },
  AccessibilityInfo: {
    isReduceMotionEnabled: async () => true,
    addEventListener: () => ({ remove() {} }),
  },
  View: ({ children }: { children?: ReactNode }) => createElement("div", null, children),
  ScrollView: ({ children }: { children?: ReactNode }) => createElement("div", null, children),
  Pressable: (props: {
    children?: ReactNode;
    onPress: () => void;
    disabled?: boolean;
    accessibilityLabel?: string;
    accessibilityState?: { busy: boolean };
  }) =>
    createElement(
      "button",
      {
        onClick: props.onPress,
        disabled: props.disabled,
        "aria-label": props.accessibilityLabel,
        "aria-busy": props.accessibilityState?.busy,
      },
      props.children,
    ),
}));
vi.mock("../../components/pierre/entry-icon", () => ({ PierreEntryIcon: () => null }));
vi.mock("../../components/ui/app/text", () => ({
  AppText: ({ children }: { children?: ReactNode }) => createElement("span", null, children),
}));
vi.mock("../../components/ui/app/symbol", () => ({ SymbolView: () => null }));
vi.mock("../../components/ui/button", () => ({
  Button: (props: { label: string; onPress(): void; disabled?: boolean }) =>
    createElement("button", { onClick: props.onPress, disabled: props.disabled }, props.label),
}));
vi.mock("expo", () => ({
  requireNativeModule: () => ({ is24HourFormat: () => true }),
  useEvent: (_player: unknown, _event: unknown, initial: unknown) => initial,
  useReleasingSharedObjectWithLifecycle: (
    lifecycle: {
      factory: () => typeof audio.player;
      release: (player: typeof audio.player) => void;
    },
    dependencies: ReadonlyArray<unknown>,
  ) => {
    const player = useMemo(lifecycle.factory, dependencies);
    useEffect(() => () => lifecycle.release(player), [player]);
    return player;
  },
}));
vi.mock("expo-video", () => ({
  useVideoPlayer: () => audio.video,
  VideoView: () => null,
}));
vi.mock("../../components/video/thumbnail-image", () => ({ VideoThumbnailImage: () => null }));
vi.mock("../../components/ui/app/activity-indicator", () => ({ AppActivityIndicator: () => null }));
vi.mock("../../components/media/actions-menu", () => ({
  MediaActionsMenu: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock("../../state/media-actions", () => ({
  useMediaActions: () => ({ sharing: false, actions: [] }),
}));
vi.mock("../video/audio-session", () => ({
  useMediaAudioSessionHold() {},
  useFullscreenVideoOpen: () => false,
}));
vi.mock("../../state/assets", () => ({
  useNewSession() {},
  useRefreshAssetUrl: () => audio.refresh,
  useRefreshAssetUrlSuccess: () => async () => {
    const url = await audio.refresh();
    return url === null ? null : { url };
  },
  useAssetUrlState: () => ({ _tag: "Success", url: "https://example.com/clip.mp4" }),
  useImageAssetUrlState: () => ({ _tag: "Success", url: "https://example.com/clip.mp4" }),
  assetEnvironment: {},
}));
vi.mock("../../features/threads/markdown/video", async (importOriginal) => {
  const { createContext } = await import("react");
  const actual = await importOriginal<typeof import("../../features/threads/markdown/video")>();
  return {
    ...actual,
    ThreadMediaVisibleContext: createContext(true),
    ThreadMarkdownVideo: (props: Parameters<typeof actual.ThreadMarkdownVideo>[0]) =>
      createElement(actual.ThreadMarkdownVideo, { ...props, thumbnailVisible: true }),
  };
});

vi.mock("@t3tools/client/state/runtime", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@t3tools/client/state/runtime")>()),
  executeAtomQuery: (...args: unknown[]) => audio.query(...args),
}));
vi.mock("../../state/projects", () => ({
  projectEnvironment: {
    searchEntries: (input: unknown) => input,
    fileMetadata: (input: unknown) => input,
  },
}));
vi.mock("../../state/server", async () => {
  const { Atom } = await import("effect/reactivity");
  const noConfig = Atom.make(null);
  return { serverEnvironment: { configValueAtom: () => noConfig } };
});
vi.mock("../../state/session", () => ({
  readEnvironmentScope: () => true,
  usePreparedConnection: () => ({ _tag: "Some", value: { httpBaseUrl: "https://example.com" } }),
}));
vi.mock("../../state/atom-registry", () => ({ appAtomRegistry: {} }));
vi.mock("../../state/threads", () => ({ environmentThreadShells: {}, threadEnvironment: {} }));
vi.mock("../../features/threads/thread-chip/use-icons", () => ({
  useThreadChipIcons: () => new Map(),
}));
vi.mock("../../state/entities", () => ({
  useLiveThreadLinkLabels: (text: string) => text,
  useEnvironmentPreviewTunnelOff: () => false,
}));
vi.mock("../../state/peer/links", () => ({ useLinkedEnvironments: () => new Map() }));
vi.mock("../../features/threads/open-thread/use-link", () => ({
  useOpenThreadLink: () => vi.fn(),
}));
vi.mock("../../features/artifacts/open-artifact", () => ({
  useOpenArtifactLink: () => () => false,
}));
vi.mock("../../features/threads/handoff/request-card", () => ({ HandoffRequestCard: () => null }));
vi.mock("../../features/bots/data", () => ({ useThreadBot: () => null }));
vi.mock("../../state/thread/use-selection", () => ({
  useThreadSelection: () => ({ selectedThread: null }),
}));
vi.mock("../../state/presentation", () => ({
  useEnvironmentPresentation: () => ({ isReady: true, presentation: null }),
  useEnvironmentConnection: () => ({ isReady: true, connection: null }),
}));
vi.mock("../../state/atom-query/use-runner", () => ({ useAtomQueryRunner: () => vi.fn() }));
vi.mock("../../state/atom/use-command", () => ({}));
vi.mock("../../state/v2/item-support", () => ({}));
vi.mock("../../native/selectable/markdown-text", () => ({
  SelectableMarkdownText: (props: {
    markdown: string;
    onLinkPress(href: string): void;
    renderImage?: MarkdownImageRenderer;
  }) => {
    const embeds = [...props.markdown.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)];
    return createElement(
      "div",
      null,
      createElement("button", { onClick: () => props.onLinkPress("target.ts") }, props.markdown),
      embeds.map(([, alt, href], index) =>
        createElement(
          Fragment,
          { key: index },
          props.renderImage?.({ href: href!, alt: alt!, title: null }),
        ),
      ),
    );
  },
}));
vi.mock("@legendapp/list/keyboard", () => ({
  KeyboardAwareLegendList: (props: {
    data: ThreadFeedEntry[];
    renderItem(info: { item: ThreadFeedEntry; index: number }): ReactNode;
  }) =>
    props.data.map((item, index) =>
      createElement("div", { key: item.id }, props.renderItem({ item, index })),
    ),
}));
vi.mock("react-native-keyboard-controller", () => ({
  KeyboardController: { dismiss: vi.fn() },
}));
vi.mock("react-native-nitro-modules", () => ({
  NitroModules: { hasHybridObject: () => false },
}));
vi.mock("@legendapp/list/react-native", () => ({
  useViewabilityAmount: (callback: (token: { sizeVisible: number }) => void) =>
    useEffect(() => callback({ sizeVisible: 1 }), [callback]),
}));
vi.mock("react-native-reanimated", () => {
  const transition = { delay: () => transition, duration: () => transition };
  return {
    default: { View: ({ children }: { children?: ReactNode }) => children },
    FadeIn: transition,
    FadeInDown: transition,
    FadeInUp: transition,
  };
});
vi.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0 }),
}));
vi.mock("expo-haptics", () => ({ selectionAsync: async () => {} }));
vi.mock("expo-image", () => ({ Image: () => null }));
vi.mock("expo/fetch", () => ({}));
vi.mock("react-native-svg", () => ({}));
vi.mock("uniwind", () => ({}));
vi.mock("../../components/ui/dialog", () => ({}));
vi.mock("../../components/ui/sheet/index", () => ({
  Sheet: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock("../../components/ui/list/action-row", () => ({
  ListActionRow: ({ label, onPress }: { label: string; onPress(): void }) =>
    createElement("button", { onClick: onPress }, label),
}));
vi.mock("../../components/ui/native/presentation", () => ({
  PresentationSource: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock("../../components/ui/menu/index", () => ({
  Menu: ({ children }: { children?: ReactNode }) => children,
}));
function previewPath(item: FilePreviewItem) {
  return "resource" in item && "path" in item.resource ? item.resource.path : null;
}

vi.mock("../../components/ui/file-preview/modal", () => ({
  FilePreviewModal: ({ source }: { source: FilePreviewSource | null }) =>
    source
      ? createElement("div", {
          "data-file-preview": source.name,
          "data-selected-path": previewPath(source),
          "data-gallery": JSON.stringify(source.gallery?.map(previewPath)),
        })
      : null,
}));
vi.mock("../../components/ui/toast", () => ({ Toast: () => null }));
vi.mock("../../components/ui/video/preview-modal", () => ({ VideoPreviewModal: () => null }));
vi.mock("../../components/composer/context/sheet", () => ({}));
vi.mock("../../native/open-pull/use-request", () => ({ useOpenPullRequest: () => vi.fn() }));
vi.mock("../../native/markdown-image/use-source", () => ({
  useMarkdownImageSource: () => vi.fn(),
}));
vi.mock("../../native/enriched-link/use-variants", () => ({
  enrichedThreadLinkCustomization: () => undefined,
  enrichedContextLinkCustomization: () => undefined,
  withChipIcon: (value: unknown) => value,
}));
vi.mock("../../native/scroll/view-marker", () => ({
  NativeScrollViewMarker: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock("../../native/workspace/columns", () => ({
  useNativeWorkspaceColumnsSupported: () => false,
}));
vi.mock("../../native/layout/metrics", () => ({
  useDeviceType: () => "phone",
  useNativeColumnLayoutMetrics: () => null,
}));
vi.mock("../../features/layout/workspace/content-width", () => ({
  useWorkspaceSettledContentWidth: () => null,
}));
vi.mock("../../features/settings/appearance/preferences-provider", () => ({
  useAppearancePreferences: () => ({
    appearance: { baseFontSize: 14 },
    themeAppearance: "dark",
    fontFamilies: { regular: "System", medium: "System", bold: "System" },
    monoFontFamily: "ui-monospace",
  }),
}));
vi.mock("../uniwind/use-theme", () => ({
  useUniwindTheme: () => new Proxy({}, { get: () => "#000000" }),
}));
vi.mock("../composer/context/clipboard", () => ({}));
vi.mock("../copy/text/with-haptic", () => ({}));
vi.mock("../open/external-url", () => ({}));
vi.mock("../attachment/download", () => ({}));
vi.mock("../uuid", () => ({}));
vi.mock("../../features/threads/context-divider", () => ({}));
vi.mock("../../features/threads/handoff/row", () => ({ ThreadModelSwitchNote: () => null }));
vi.mock("../../features/threads/guest/share/bar", () => ({ useThreadGuestShare: () => null }));
vi.mock("../../features/threads/secret/request-card", () => ({}));
vi.mock("../../features/threads/link/request-card", () => ({ LinkRequestCard: () => null }));
vi.mock("../../features/threads/worktree-setup/card", () => ({}));
vi.mock("../../features/threads/copy/text-button", () => ({ CopyTextButton: () => null }));
vi.mock("../../features/threads/work/log/index", () => ({ THREAD_DISCLOSURE_TRANSITION_MS: 100 }));
vi.mock("../../features/threads/subagent/group", () => ({ ThreadSubagentGroup: () => null }));
vi.mock("../../features/threads/collapsible-user/message-body", () => ({
  CollapsibleUserMessageBody: (props: { children: ReactNode }) => props.children,
}));
vi.mock("../../features/threads/html-render/web-view", () => ({}));
vi.mock("../../features/threads/mcp/app/web-view", () => ({}));
vi.mock("../../features/layout/adaptive-workspace/layout", () => ({
  useWorkspacePaneState: () => ({ fileInspector: { supported: false } }),
}));
vi.mock("../../features/threads/workflow/opening", () => ({ useWorkflowOpening: () => null }));
vi.mock("../../features/threads/file-chip/use-share", () => ({ useFileChipShare: () => vi.fn() }));
vi.mock("../../features/threads/zoomable/image-pressable", async () => {
  const { Pressable } = await import("react-native");
  return { ZoomableImagePressable: Pressable };
});
vi.mock("../../features/review/comment/card", () => ({ useReviewCommentColors: () => ({}) }));
vi.mock("../../features/prompt-links/actions", () => ({}));
vi.mock("@react-navigation/elements", async () => {
  const { createContext } = await import("react");
  return { HeaderHeightContext: createContext(0) };
});

describe("ThreadInlineFilePreview playback", () => {
  let root: ReturnType<typeof createRoot> | undefined;
  beforeEach(() => {
    audio.sessionOwned = false;
    audio.setSessionOwner.mockImplementation((owned) => {
      audio.sessionOwned = owned;
    });
    audio.player.pause.mockReset();
    audio.enabled = true;
    audio.setActive.mockImplementation(async (enabled) => {
      audio.enabled = enabled;
    });
    // Expo's play() silently does nothing while its global gate is disabled.
    audio.player.play.mockImplementation(() => {
      if (audio.enabled) audio.played();
    });
    audio.video.addListener.mockImplementation(
      (event: string, listener: (event: { isPlaying: boolean }) => void) => {
        if (event === "playbackRequestedChange") {
          const requestListener = listener as unknown as (event: {
            isPlaybackRequested: boolean;
          }) => void;
          audio.videoRequestListeners.add(requestListener);
          return { remove: () => audio.videoRequestListeners.delete(requestListener) };
        }
        if (event === "statusChange") {
          const statusListener = listener as unknown as (event: { status: string }) => void;
          audio.videoStatusListeners.add(statusListener);
          return { remove: () => audio.videoStatusListeners.delete(statusListener) };
        }
        if (event === "playToEnd") {
          const endListener = listener as unknown as () => void;
          audio.videoEndListeners.add(endListener);
          return { remove: () => audio.videoEndListeners.delete(endListener) };
        }
        audio.videoListeners.add(listener);
        return { remove: () => audio.videoListeners.delete(listener) };
      },
    );
    audio.video.play.mockImplementation(() => {
      audio.video.playing = true;
      audio.video.playbackRequested = true;
      for (const listener of audio.videoRequestListeners) listener({ isPlaybackRequested: true });
      for (const listener of audio.videoListeners) listener({ isPlaying: audio.video.playing });
    });
    audio.video.pause.mockImplementation(() => {
      const wasRequested = audio.video.playbackRequested;
      const wasPlaying = audio.video.playing;
      audio.video.playbackRequested = false;
      audio.video.playing = false;
      if (wasRequested) {
        for (const listener of audio.videoRequestListeners)
          listener({ isPlaybackRequested: false });
      }
      if (wasPlaying) {
        for (const listener of audio.videoListeners) listener({ isPlaying: false });
      }
    });
  });
  afterEach(async () => {
    await act(async () => root?.unmount());
    root = undefined;
    vi.clearAllMocks();
    audio.refresh.mockReset();
    audio.setAudioMode.mockReset();
    audio.setActive.mockReset();
    audio.video.status = "readyToPlay";
    audio.status = {
      playing: false,
      isLoaded: false,
      error: null,
      didJustFinish: false,
      currentTime: 0,
      duration: 10,
      isBuffering: false,
    };
  });

  it("plays inline, opens the file viewer, and yields viewer playback to recording", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    audio.status = { ...audio.status, isLoaded: true };
    const container = document.createElement("div");
    root = createRoot(container);
    const openViewer = () =>
      root!.render(
        createElement(AudioFilePreview, {
          uri: "https://example.com/sound.mp3",
          environmentId: null,
          onRetry() {},
        }),
      );
    await act(async () =>
      root!.render(
        createElement(ThreadInlineFilePreview, {
          source: { kind: "document", name: "sound.mp3", uri: "https://example.com/sound.mp3" },
          onOpen: openViewer,
        }),
      ),
    );
    await act(async () =>
      container.querySelector<HTMLButtonElement>('button[aria-label="Play audio"]')!.click(),
    );
    expect(audio.played).toHaveBeenCalledOnce();
    await act(async () =>
      container.querySelector<HTMLButtonElement>('button[aria-label="Open sound.mp3"]')!.click(),
    );
    expect(audio.enabled).toBe(true);
    const play = [...container.querySelectorAll("button")].find(
      (button) => button.textContent === "Play",
    )!;
    await act(async () => play.click());
    expect(audio.played).toHaveBeenCalledTimes(2);
    audio.player.pause.mockClear();
    let recording!: ReturnType<typeof acquireAudioSession>;
    await act(async () => {
      recording = acquireAudioSession("recording");
    });
    expect(audio.player.pause).toHaveBeenCalledOnce();
    await activateAudioSession(recording);
    await act(async () => play.click());
    expect(audio.played).toHaveBeenCalledTimes(2);
    await releaseAudioSession(recording);
    await act(async () => play.click());
    expect(audio.played).toHaveBeenCalledTimes(3);
    expect(audio.enabled).toBe(true);
  });

  it("keeps thread video playback and native controls working after audio releases", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const recording = acquireAudioSession("recording");
    await activateAudioSession(recording);
    await releaseAudioSession(recording);
    const modes = audio.setAudioMode.mock.calls.length;
    const activations = audio.setActive.mock.calls.length;
    const container = document.createElement("div");
    root = createRoot(container);
    await act(async () =>
      root!.render(
        createElement(MediaVideoPlayer, {
          uri: "https://example.com/clip.mp4",
          name: "clip.mp4",
          thumbnailKey: "clip",
          expanded: true,
          autoPlay: true,
        }),
      ),
    );
    expect(audio.video.playing).toBe(true);
    expect(audio.setAudioMode).toHaveBeenCalledTimes(modes);
    expect(audio.setActive).toHaveBeenCalledTimes(activations);
    audio.video.pause();
    audio.video.play();
    expect(audio.video.playing).toBe(true);
    const takeover = acquireAudioSession("recording");
    expect(audio.video.playing).toBe(false);
    await activateAudioSession(takeover);
    audio.video.play();
    expect(audio.video.playing).toBe(false);
    await releaseAudioSession(takeover);
    audio.video.play();
    expect(audio.video.playing).toBe(true);
    await act(async () => root!.unmount());
    root = undefined;
    expect(audio.video.playing).toBe(false);
  });

  it("keeps a started inline audio player mounted when its row scrolls out of view", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    audio.status = { ...audio.status, isLoaded: true };
    const container = document.createElement("div");
    root = createRoot(container);
    const retainRow = vi.fn();
    const render = (visible: boolean) =>
      root!.render(
        createElement(
          ThreadMediaRetainContext,
          { value: retainRow },
          createElement(
            ThreadMediaVisibleContext,
            { value: visible },
            createElement(ThreadInlineFilePreview, {
              source: { kind: "document", name: "sound.mp3", uri: "https://example.com/sound.mp3" },
              onOpen() {},
            }),
          ),
        ),
      );
    await act(async () => render(true));
    const playButton = () =>
      container.querySelector<HTMLButtonElement>('button[aria-label="Play audio"]');
    const pauseButton = () =>
      container.querySelector<HTMLButtonElement>('button[aria-label="Pause audio"]');
    expect(playButton()).not.toBeNull();
    // An idle preview still unmounts off-screen, so off-screen rows stay cheap.
    await act(async () => render(false));
    expect(playButton()).toBeNull();
    await act(async () => render(true));
    await act(async () => playButton()!.click());
    expect(audio.player.play).toHaveBeenCalledOnce();
    expect(pauseButton()).not.toBeNull();
    // The feed list recycles rows beyond its draw distance, so the row itself is pinned too.
    expect(retainRow).toHaveBeenLastCalledWith(true);
    audio.player.release.mockClear();
    audio.player.pause.mockClear();
    // Scrolling the playing chip out of view (or a new reply pushing it out)
    // must not unmount it: unmounting disposes the native player mid-playback.
    await act(async () => render(false));
    expect(pauseButton()).not.toBeNull();
    expect(audio.player.release).not.toHaveBeenCalled();
    expect(audio.player.pause).not.toHaveBeenCalled();
    // Once playback finishes, the off-screen preview can unmount again.
    audio.status = { ...audio.status, didJustFinish: true, currentTime: 10 };
    await act(async () => render(false));
    expect(pauseButton()).toBeNull();
    expect(playButton()).toBeNull();
    expect(audio.player.release).toHaveBeenCalledOnce();
    expect(retainRow).toHaveBeenLastCalledWith(false);
  });
});

describe("PDF preview detection", () => {
  it.each([
    [{ name: "download", mimeType: "APPLICATION/PDF; charset=binary" }, true],
    [{ name: "https://example.com/report.pdf?signature=abc#page=2" }, true],
  ])("classifies %j as %s", (file, expected) => {
    expect(isPdfFile(file)).toBe(expected);
  });
});

describe("inline file previews", () => {
  it.each([
    [{ name: "sound.MP3" }, "audio"],
    [{ name: "sound", mimeType: "audio/wav" }, "audio"],
    [{ name: "file.zip" }, null],
  ])("classifies %j as %s", (file, expected) => {
    expect(inlineFilePreviewKind(file)).toBe(expected);
  });
});

describe("ThreadFeed previews", () => {
  it("opens a tapped workspace image on its own gallery page, in message order", async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const threadId = ThreadId.make("thread-1");
    const messageId = MessageId.make("message-1");
    const timestamp = "2026-10-20T00:00:00.000Z";
    const container = document.createElement("div");
    const root = createRoot(container);
    try {
      await act(async () =>
        root.render(
          createElement(ThreadFeed, {
            environmentId: EnvironmentId.make("environment-1"),
            threadId,
            detailRef: null,
            threadTitle: "preview",
            workspaceRoot: "/repo",
            feed: [
              {
                type: "message",
                id: messageId,
                createdAt: timestamp,
                message: {
                  id: messageId,
                  role: "assistant",
                  text: "![Red](./red.png)\n\n![Blue](./blue.png)",
                  attachments: [],
                  createdAt: timestamp,
                  updatedAt: timestamp,
                  runId: null,
                  streaming: false,
                  visibility: "local",
                  sourceThreadId: threadId,
                },
              },
            ],
            queuedMessages: [],
            dispatchingMessageId: null,
            onEditPendingMessage: null,
            contentPresentation: { kind: "ready" },
            latestRun: null,
            activeWorkStartedAt: null,
            listRef: { current: null },
            freeze: { value: false } as Parameters<typeof ThreadFeed>[0]["freeze"],
            contentInsetEndAdjustment: { value: 0 } as Parameters<
              typeof ThreadFeed
            >[0]["contentInsetEndAdjustment"],
            anchorMessageId: null,
            keyboardOffset: 0,
          }),
        ),
      );
      await act(async () =>
        container.querySelector<HTMLButtonElement>(`[aria-label="Red"]`)!.click(),
      );
      const preview = container.querySelector("[data-file-preview]");
      expect(preview?.getAttribute("data-selected-path")).toBe("/repo/./red.png");
      expect(preview?.getAttribute("data-gallery")).toBe(
        JSON.stringify(["/repo/./red.png", "/repo/./blue.png"]),
      );
    } finally {
      await act(async () => root.unmount());
    }
  });
});
