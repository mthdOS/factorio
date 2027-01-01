import { getMessages, msg } from "gt-react";

import { appAtomRegistry, subscribeAtomChanges } from "../../rpc/atom-registry";
import { primaryEnvironmentIdAtom } from "../../state/primary-environment";
import { primaryServerConfigAtom, primaryServerConfigEventAtom } from "../../state/server/index";
import { KeybindingsConfigWarning } from "./config-warning";
import { createKeybindingsUpdateToastController } from "./update-toast.logic";
import { stackedThreadToast, toastManager } from "../ui/toast/index";

export function startKeybindingsUpdateToasts(): () => void {
  const controller = createKeybindingsUpdateToastController({});
  return subscribeAtomChanges(primaryServerConfigEventAtom, async (event) => {
    const decision = controller.handle(event);
    if (!decision) return;

    if (decision._tag === "Success") return;

    const serverConfig = appAtomRegistry.get(primaryServerConfigAtom);
    toastManager.add(
      stackedThreadToast({
        type: "warning",
        title: (await getMessages())(msg("Invalid keybindings configuration")),
        description: (
          <KeybindingsConfigWarning
            message={decision.message}
            environmentId={appAtomRegistry.get(primaryEnvironmentIdAtom)}
            configPath={serverConfig?.keybindingsConfigPath ?? null}
            availableEditors={serverConfig?.availableEditors ?? []}
          />
        ),
      }),
    );
  });
}
