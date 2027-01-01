import { useClerk } from "@clerk/react";

import { isElectron } from "../../../../env";
import { resolveClerkSignInProps } from "../../auth-redirect";
import { retryClerkLoad } from "../../load-failure";

export function useT3ConnectAuthPrompt() {
  const clerk = useClerk();
  const openAuthPrompt = () => {
    if (clerk.status === "error") {
      retryClerkLoad();
      return;
    }
    clerk.openSignIn(resolveClerkSignInProps(window.location.href, isElectron));
  };
  return { openAuthPrompt };
}
