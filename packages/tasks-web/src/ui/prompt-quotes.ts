import type { AssistantCitation } from "@t3tools/contracts/assistant-citations";
import {
  collectAssistantCitations,
  serializeAssistantCitation,
  withAssistantCitationComment,
} from "@t3tools/shared/assistant-citations";

/** Whether `prompt` already quotes the passage `citation` quotes, whatever its comment says. */
export function promptQuotesPassage(prompt: string, citation: AssistantCitation): boolean {
  const passage = (quoted: AssistantCitation) =>
    serializeAssistantCitation(withAssistantCitationComment(quoted, ""));
  const wanted = passage(citation);
  return collectAssistantCitations(prompt).some((match) => passage(match.citation) === wanted);
}
