import { useGT } from "gt-react-native";
import type { ComponentProps } from "react";
import { FloatingActionButton } from "./ui/action-button.android";
import { ScrollComposeButton } from "./compose-button.android";
import type { NewThreadButton as SharedNewThreadButton } from "./thread-button.shared";

export function NewThreadButton(props: ComponentProps<typeof SharedNewThreadButton>) {
  const gt = useGT();
  if (props.extended && props.expanded !== undefined) {
    return <ScrollComposeButton {...props} expanded={props.expanded} />;
  }
  return (
    <FloatingActionButton
      {...props}
      icon="square.and.pencil"
      label={gt`New thread`}
      tone="primary"
      variant={props.extended ? "extended" : "large"}
    />
  );
}
