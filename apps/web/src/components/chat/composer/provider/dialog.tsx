import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import { useEnvironmentLabel } from "../../../../state/environment/index";
import { AddProviderInstanceDialog } from "../../../settings/add/provider-instance/dialog";

/** The Add provider wizard opened from the model picker's rail, loaded only when opened. */
export function ComposerAddProviderDialog(props: {
  environmentId: EnvironmentId;
  onClose: () => void;
}) {
  const environmentLabel = useEnvironmentLabel(props.environmentId) ?? "";
  return (
    <AddProviderInstanceDialog
      open
      environmentId={props.environmentId}
      environmentLabel={environmentLabel}
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    />
  );
}
