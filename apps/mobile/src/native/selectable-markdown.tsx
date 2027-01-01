import { Platform } from "react-native";
import { useState } from "react";
import { useGT } from "gt-react-native";
import {
  type AssistantCitation,
  isTaskOutputCitation,
} from "@t3tools/contracts/assistant-citations";
import { parseAssistantCitationHref } from "@t3tools/shared/assistant-citations";
import { AssistantCitationSheet } from "../components/citation-sheet";
import { copyTextWithHaptic } from "../lib/copy/text-haptic";
import type { SelectableMarkdownTextProps } from "./selectable-markdown.types";

import { MobileEnrichedMarkdownText } from "./enriched/markdown-text";
import { themeColorWithAlpha } from "../lib/theme/index";
import { useUniwindTheme } from "../lib/uniwind-theme";

export type {
  MarkdownFileContextMenu,
  MarkdownFileContextMenuAction,
  MarkdownImageRenderer,
  MarkdownImageRequest,
  MarkdownImageSourceResolver,
  MarkdownLinkCustomization,
  NativeMarkdownTextStyle,
  SelectableMarkdownSkill,
} from "./selectable-markdown.types";

export function SelectableMarkdownText(props: SelectableMarkdownTextProps) {
  const [citation, setCitation] = useState<AssistantCitation | null>(null);
  const gt = useGT();
  const hasCitations = props.markdown.includes("t3-citation:");
  const theme = useUniwindTheme();
  const selectionColor = themeColorWithAlpha(theme["--color-focus"], 0.32);
  const selectionHandleColor = theme["--color-focus"];
  const textStyle =
    Platform.OS === "android"
      ? { selectionColor, selectionHandleColor, ...props.textStyle }
      : props.textStyle;
  return (
    <>
      <MobileEnrichedMarkdownText
        {...props}
        textStyle={textStyle}
        onLinkPress={
          hasCitations
            ? (href) => {
                const quote = parseAssistantCitationHref(href);
                if (quote) setCitation(quote);
                else props.onLinkPress?.(href);
              }
            : props.onLinkPress
        }
        fileContextMenu={
          hasCitations
            ? (href) => {
                const quote = parseAssistantCitationHref(href);
                return quote
                  ? {
                      title: isTaskOutputCitation(quote) ? gt`Task quote` : gt`Assistant quote`,
                      actions: [
                        { id: "open-quote", title: gt`Open quote` },
                        { id: "copy-quote", title: gt`Copy quote` },
                      ],
                    }
                  : props.fileContextMenu?.(href);
              }
            : props.fileContextMenu
        }
        onFileContextMenuAction={
          hasCitations
            ? (href, actionId) => {
                const quote = parseAssistantCitationHref(href);
                if (quote) {
                  if (actionId === "open-quote") setCitation(quote);
                  else if (actionId === "copy-quote") copyTextWithHaptic(quote.text);
                } else props.onFileContextMenuAction?.(href, actionId);
              }
            : props.onFileContextMenuAction
        }
      />
      {citation ? (
        <AssistantCitationSheet citation={citation} onClose={() => setCitation(null)} />
      ) : null}
    </>
  );
}
