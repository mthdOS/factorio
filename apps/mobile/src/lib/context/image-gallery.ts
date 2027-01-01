import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import type { ComposerContextRecord } from "@t3tools/contracts/composer-context";
import { imageMimeType } from "@t3tools/shared/image";
import type { FilePreviewItem } from "../../components/ui/file-preview/modal.types";
import { composerImageGallery } from "../composer/image/gallery";
import type { DraftComposerAttachment } from "../composer/image/index";
import { remoteAttachmentImageSource } from "../file-preview/gallery";

export function contextImageGallery(
  records: readonly ComposerContextRecord[],
  attachments: readonly DraftComposerAttachment[],
  environmentId?: EnvironmentId,
): FilePreviewItem[] {
  return records.flatMap((record): FilePreviewItem[] => {
    if (!("attachmentId" in record) || (record.kind !== "image" && imageMimeType(record) === null))
      return [];
    const local = attachments.find((item) => item.id === record.attachmentId);
    if (local) return composerImageGallery([local]);
    return environmentId
      ? [remoteAttachmentImageSource(environmentId, record.attachmentId, record)]
      : [];
  });
}
