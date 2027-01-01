import { Toolbar } from "../toolbar/index";

export const ScreenHeaderButton: (
  props: Parameters<typeof Toolbar.Button>[0] & { readonly selected?: boolean },
) => ReturnType<typeof Toolbar.Button> = Toolbar.Button;
