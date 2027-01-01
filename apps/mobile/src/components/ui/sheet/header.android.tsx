import { useGT } from "gt-react-native";
import { View } from "react-native";

import { AppBar } from "../app/bar/index";
import { NativeStackScreenOptions } from "../../../native/stack-header";
import { Button } from "../button";
import { IconButton } from "../icon/button";
import type { SheetCloseButtonProps, SheetHeaderProps } from "./header.types";

export function SheetCloseButton(props: SheetCloseButtonProps) {
  const gt = useGT();
  return (
    <IconButton
      icon="xmark"
      accessibilityLabel={props.accessibilityLabel ?? (props.onCancel ? gt`Cancel` : gt`Close`)}
      disabled={props.disabled}
      tintColorClassName="accent-header-foreground"
      onPress={props.onCancel ?? props.onClose}
    />
  );
}

export function SheetHeader(props: SheetHeaderProps) {
  const confirmation = props.confirm;
  const trailing =
    props.trailing || confirmation ? (
      // The iPhone's order: its confirm button sits inward of the other trailing items.
      <View className="flex-row items-center gap-2">
        {confirmation ? (
          <Button
            label={confirmation.label}
            tone="text"
            loading={confirmation.loading}
            disabled={confirmation.disabled}
            onPress={confirmation.onPress}
          />
        ) : null}
        {props.trailing}
      </View>
    ) : undefined;

  return (
    <>
      {props.dismissDisabled === undefined ? null : (
        // A sheet that can't be closed with its button can't be swiped away either.
        <NativeStackScreenOptions options={{ gestureEnabled: !props.dismissDisabled }} />
      )}
      <AppBar
        embedded
        sheet={props.presentation === "inline"}
        title={props.title}
        subtitle={props.subtitle}
        actions={props.actions}
        menus={props.menus}
        leading={
          <SheetCloseButton
            {...(props.onCancel ? { onCancel: props.onCancel } : { onClose: props.onClose })}
            accessibilityLabel={props.accessibilityLabel}
            disabled={props.dismissDisabled}
          />
        }
        trailing={trailing}
        hideBottomBorder
      />
    </>
  );
}
