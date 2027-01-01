import "../i18n/initialize-i18n";
import { epubPreviewRequest } from "@t3tools/shared/file/preview";
import { T } from "gt-react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import "../index.css";
import { OfficeFilePreview } from "../components/files/office/preview/index";
import { SharedTooltipProvider } from "../components/ui/shared-tooltip";
import { I18nProvider } from "../i18n/provider";
import { startI18n, whenLocaleReady } from "../i18n/runtime";
import { refreshTheme } from "../hooks/use-theme";

const request = epubPreviewRequest(new URL(location.href));
const root = document.getElementById("t3-epub-preview");
if (root) {
  refreshTheme();
  startI18n();
  void whenLocaleReady().then(() =>
    createRoot(root).render(
      <I18nProvider>
        <SharedTooltipProvider>
          {request ? (
            <OfficeFilePreview {...request} kind="epub" />
          ) : (
            <p className="p-4 text-sm">
              <T>The file is unavailable.</T>
            </p>
          )}
        </SharedTooltipProvider>
      </I18nProvider>,
    ),
  );
}
