import { useGT } from "gt-react-native";
import { SettingsLegalDocumentRouteScreen } from "./document";
import { LEGAL_URL } from "./url";

export function SettingsLegalRouteScreen() {
  const gt = useGT();
  return (
    <SettingsLegalDocumentRouteScreen documentName={gt`Privacy policy`} documentUrl={LEGAL_URL} />
  );
}
