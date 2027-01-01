import type { EnvironmentId, ThreadId } from "@t3tools/contracts/base-schemas";
import type { ChatAttachment } from "@t3tools/contracts/chat-attachment";
import { imageMimeType } from "@t3tools/shared/image";
import type { FilePreviewItem } from "../../../components/ui/file-preview/modal.types";
import { remoteAttachmentImageSource } from "../../../lib/file-preview/gallery";
import { markdownImageSources } from "../../../lib/markdown/image-sources";
import { resolveMarkdownMediaPreview } from "../../../lib/markdown/media/index";

export function messageImageGallery(
  message: { readonly text: string; readonly attachments?: readonly ChatAttachment[] },
  context: {
    environmentId: EnvironmentId;
    threadId: ThreadId;
    workspaceRoot: string | null | undefined;
  },
): FilePreviewItem[] {
  const images: FilePreviewItem[] = [];
  for (const attachment of message.attachments ?? []) {
    if (attachment.type !== "image" && imageMimeType(attachment) === null) continue;
    images.push(remoteAttachmentImageSource(context.environmentId, attachment.id, attachment));
  }
  for (const href of markdownImageSources(message.text)) {
    const preview = resolveMarkdownMediaPreview(href, { ...context, imageEmbed: true });
    if (preview?.kind === "image") images.push(preview.source);
  }
  return images;
}
