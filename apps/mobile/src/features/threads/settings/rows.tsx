import { SymbolView } from "../../../components/ui/app/symbol";
import { ModelRowContent, type ModelRowProps } from "./rows.shared";

function SelectedCheckmark(props: { readonly selected: boolean }) {
  return props.selected ? (
    <SymbolView
      name="checkmark"
      size={17}
      tintColorClassName="accent-icon"
      type="monochrome"
      weight="semibold"
    />
  ) : null;
}

export function ModelRow(props: ModelRowProps) {
  return (
    <ModelRowContent
      {...props}
      subtitleNumberOfLines={1}
      trailingSelection={<SelectedCheckmark selected={props.selected} />}
    />
  );
}
