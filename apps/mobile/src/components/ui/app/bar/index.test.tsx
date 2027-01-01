import { act, createContext, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vite-plus/test";

const header = vi.hoisted(() => ({ options: {} as Record<string, unknown> }));

vi.mock("react-native", () => ({
  View: (props: { readonly children?: ReactNode }) => props.children,
}));
vi.mock("gt-react-native", () => ({
  useGT: () => (text: unknown) => String(text),
  useLocale: () => "en",
  useMessages: () => (message: string) => message,
}));
vi.mock("@react-navigation/native", () => ({
  NavigationContext: createContext(undefined),
  NavigationRouteContext: createContext(undefined),
}));
// Like React Navigation's setOptions, each write merges over the screen's earlier options.
vi.mock("../../../../native/stack-header", () => ({
  NativeStackScreenOptions: (props: { readonly options: Record<string, unknown> }) => {
    header.options = { ...header.options, ...props.options };
    return null;
  },
  useScreenOptionsWriter: () => null,
}));
vi.mock("../../toolbar", () => {
  const Toolbar = () => null;
  return { Toolbar: Object.assign(Toolbar, { Button: () => null, Custom: () => null }) };
});
vi.mock("../activity-indicator", () => ({ AppActivityIndicator: () => null }));
vi.mock("../../native/header-menu.ios", () => ({ createNativeHeaderMenu: () => null }));
vi.mock("../../screen/header-button", () => ({ ScreenHeaderButton: () => null }));
vi.mock("../../control/use-theme", () => ({ useControlTheme: () => ({ colors: {} }) }));
vi.mock("../../../../native/workspace/columns", () => ({
  useNativeWorkspaceColumnsSupported: () => false,
}));
vi.mock("../../../../native/layout/metrics", () => ({ useDeviceType: () => "phone" }));
vi.mock("../../../../native/native-mail/search/use-toolbar", () => ({
  useNativeMailSearchToolbar: () => false,
}));
vi.mock("../../../../features/layout/adaptive-workspace/layout", () => ({
  useAdaptiveWorkspaceLayout: () => ({ layout: { usesSplitView: false } }),
}));
vi.mock("../../../../features/layout/sidebar/use-toggle", () => ({ useSidebarToggle: () => null }));
vi.mock("../../../../features/layout/inspector/bar-store", () => ({
  InspectorCloseContext: createContext(null),
}));
vi.mock("../../../../features/layout/native/mail/search-toolbar", () => ({
  createNativeMailSearchToolbarItem: () => null,
  NATIVE_MAIL_SEARCH_TOOLBAR_SUPPORTED: false,
}));
vi.mock("../../../../features/settings/appearance/preferences-provider", () => ({
  useAppearancePreferences: () => ({ themeVariables: {} }),
}));

import { AppBar } from "./index";

let root: Root | null = null;

afterEach(() => {
  if (root) act(() => root?.unmount());
  root = null;
  header.options = {};
});

it("turns swipe-back on again when a guarded form has nothing left to lose", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const appBarRoot = createRoot(document.createElement("div"));
  root = appBarRoot;
  const render = (guardBack: boolean) =>
    act(() =>
      appBarRoot.render(<AppBar title="Edit task" onBack={() => {}} guardBack={guardBack} />),
    );

  render(true);
  expect(header.options).toMatchObject({ gestureEnabled: false, headerBackVisible: false });

  render(false);
  expect(header.options).toMatchObject({ gestureEnabled: true, headerBackVisible: true });
});
