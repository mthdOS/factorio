import { View } from "react-native";
import { FormSheet } from "react-native-screens";
import { useResolveClassNames } from "uniwind";

import { BottomSheetContext } from "../bottom/sheet-context";
import { SheetEdge } from "../sheet/edge.android";
import { SheetOverPage } from "../../../features/layout/workspace/sheet/over-page";
import type { PaneSheetProps } from "./sheet.types";
export type { PaneSheetProps } from "./sheet.types";

/** A native sheet holding a pane that draws its own bar, which runs up under the drawn grabber. */
export function PaneSheet({ children, ...props }: PaneSheetProps) {
  const containerStyle = useResolveClassNames("bg-sheet-solid");
  return (
    <FormSheet {...props} preferredCornerRadius={28} nativeContainerStyle={containerStyle}>
      <BottomSheetContext value>
        {/* Android FormSheet does not bound flex children. */}
        <View collapsable={false} className="absolute inset-0 bg-sheet-solid pt-3">
          <SheetOverPage>{children}</SheetOverPage>
          <SheetEdge />
          <View
            pointerEvents="none"
            className="absolute top-1 h-1 w-8 self-center rounded-full bg-header-foreground/40"
          />
        </View>
      </BottomSheetContext>
    </FormSheet>
  );
}
