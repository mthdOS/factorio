import { RadioIndicator } from "../../../components/ui/radio-indicator";
import { ModelRowContent, type ModelRowProps } from "./rows.shared";

export function ModelRow(props: ModelRowProps) {
  return (
    <ModelRowContent
      {...props}
      subtitleNumberOfLines={2}
      minimumHeight={56}
      leadingSelection={<RadioIndicator selected={props.selected} />}
    />
  );
}
