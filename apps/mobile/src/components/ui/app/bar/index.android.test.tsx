import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, expect, it, vi } from "vite-plus/test";

vi.mock("react-native", () => ({
  View: (props: { readonly children?: ReactNode }) => <div>{props.children}</div>,
  Keyboard: { dismiss: () => {} },
  BackHandler: { addEventListener: () => ({ remove: () => {} }) },
}));
const useIsFocusedMock = vi.fn<() => boolean>(() => {
  throw new Error("Couldn't find a navigation object.");
});
// React Navigation throws this outside a navigator, as for the Arrange threads sheet.
vi.mock("@react-navigation/native", () => ({
  useIsFocused: () => useIsFocusedMock(),
}));
vi.mock("../../android/screen-header.android", () => ({
  AndroidScreenHeader: (props: { readonly title: string; readonly trailing?: ReactNode }) => (
    <>
      <h1>{props.title}</h1>
      {props.trailing}
    </>
  ),
}));
vi.mock("../../workspace/app-bar.android", () => ({
  useHasWorkspaceAppBar: () => false,
  WorkspaceAppBar: () => null,
}));
vi.mock("../../header/title-pill.android", () => ({ HeaderTitlePill: () => null }));
vi.mock("../../android/anchored-menu.android", () => ({
  AndroidAnchoredMenu: (props: {
    readonly children?: ReactNode | ((open: () => void) => ReactNode);
  }) => (typeof props.children === "function" ? props.children(() => {}) : props.children),
}));
vi.mock("../../screen/header-button.android", () => ({
  ScreenHeaderButton: (props: {
    readonly accessibilityLabel: string;
    readonly disabled?: boolean;
  }) => <button aria-label={props.accessibilityLabel} disabled={props.disabled} />,
}));
vi.mock("../../search-field", () => ({ SearchField: () => null }));
vi.mock("../symbol", () => ({ SymbolView: () => null }));
vi.mock("../../button", () => ({ Button: () => null }));
vi.mock("../../../../features/layout/adaptive-workspace/context", () => ({
  useAdaptiveWorkspaceLayout: () => ({ layout: { usesSplitView: false } }),
}));
vi.mock("../../toolbar/use-layout", () => ({
  useToolbarLayout: () => ({ height: 48, paddingTop: 0, paddingBottom: 0 }),
}));
vi.mock("../../../../native/stack-header", () => ({ NativeStackScreenOptions: () => null }));
vi.mock("../../../../features/layout/sidebar/use-toggle", () => ({ useSidebarToggle: () => null }));
vi.mock("../../../../features/settings/appearance/preferences-provider", () => ({
  useAppearancePreferences: () => ({ themeVariables: {} }),
}));

import { AppBar } from "./index.android";
import { BottomSheetContext } from "../../bottom/sheet-context";

const roots: Root[] = [];

function render(node: ReactNode) {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  roots.push(root);
  act(() => root.render(node));
  return container;
}

afterEach(() => {
  for (const root of roots.splice(0)) act(() => root.unmount());
  document.body.innerHTML = "";
});

it("renders a sheet bar without search outside a navigation container", () => {
  const container = render(<AppBar sheet title="Arrange threads" />);

  expect(container.textContent).toBe("Arrange threads");
});

it("keeps the refresh button while searching in a bottom sheet", () => {
  useIsFocusedMock.mockReturnValueOnce(true);
  const container = render(
    <BottomSheetContext value>
      <AppBar
        sheet
        title="Branches"
        search={{ mode: "inline", placeholder: "Search", value: "", onChangeText: () => {} }}
        refresh={{ accessibilityLabel: "Refresh branches", disabled: true, onPress: () => {} }}
      />
    </BottomSheetContext>,
  );

  const refresh = container.querySelector<HTMLButtonElement>('[aria-label="Refresh branches"]');
  expect(refresh?.disabled).toBe(true);
});

it("lays its menus out like the iPhone, the first in the corner", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  roots.push(root);

  act(() =>
    root.render(
      <AppBar
        title="New thread"
        menus={[
          { title: "Git", icon: "arrow.triangle.branch", items: [] },
          { title: "Terminal", icon: "terminal", items: [] },
        ]}
        trailing={<span>Trailing</span>}
      />,
    ),
  );

  // UpComputer: upstream's ScreenHeaderButton mock renders a labelled button, not a span.
  const trailing = [...container.querySelectorAll("span, button")].map(
    (node) => node.getAttribute("aria-label") ?? node.textContent,
  );
  expect(trailing).toEqual(["Trailing", "Terminal", "Git"]);
});
