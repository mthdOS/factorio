import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import type { OrchestrationV2ThreadTranscript } from "@t3tools/contracts/orchestration/v2";
import { splitsSurrogatePair } from "@t3tools/shared/assistant-citations";
import { toKindScopedComposerContextId } from "@t3tools/shared/composer/context/references";
import { threadTranscriptHeader } from "@t3tools/shared/thread/transcript";
import * as DateTime from "effect/DateTime";

export function threadContextAttachment(
  environmentId: EnvironmentId,
  transcript: OrchestrationV2ThreadTranscript,
): File {
  const updatedAt = DateTime.formatIso(transcript.updatedAt);
  const name = toKindScopedComposerContextId(
    "thread",
    `${environmentId}:${transcript.threadId}:${updatedAt}`,
  );
  const sanitized = transcript.title.replace(/[^\p{L}\p{M}\p{N}._ -]/gu, "_");
  const title = sanitized.slice(0, splitsSurrogatePair(sanitized, 64) ? 63 : 64) || "Thread";
  return new File(
    [
      threadTranscriptHeader(environmentId, transcript),
      ...transcript.items.map((row) => `${JSON.stringify(row)}\n`),
    ],
    `${title}-${name.slice(-16)}.jsonl`,
    { type: "application/x-ndjson" },
  );
}
