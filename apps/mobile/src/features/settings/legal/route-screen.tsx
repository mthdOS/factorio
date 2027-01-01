import { useGT } from "gt-react-native";
import { SettingsLegalDocumentRouteScreen } from "../components/legal-document/route-screen";
import { LEGAL_URL } from "../lib/legal/document-url";

export function SettingsLegalRouteScreen() {
  const gt = useGT();
  return (
    <SettingsLegalDocumentRouteScreen documentName={gt`Privacy policy`} documentUrl={LEGAL_URL} />
  );
}
