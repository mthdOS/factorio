import { RegistryContext } from "@effect/atom-react";
import { useFocusEffect } from "@react-navigation/native";
import { runAtomCommand } from "@t3tools/client/state/runtime";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import { useCallback, useContext } from "react";

import { vcsEnvironment } from "../../state/vcs/index";

export function useRefreshBranchesOnFocus(
  environmentId: EnvironmentId | undefined,
  cwd: string | null | undefined,
) {
  const registry = useContext(RegistryContext);
  useFocusEffect(
    useCallback(() => {
      if (environmentId === undefined || !cwd) return;
      void runAtomCommand(
        registry,
        vcsEnvironment.refreshLocalStatusForPicker,
        { environmentId, input: { cwd } },
        { reportFailure: false },
      );
    }, [cwd, environmentId, registry]),
  );
}
