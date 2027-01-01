import { errorDisplayMessage } from "@t3tools/client/errors";
import { useMessages, T, useGT } from "gt-react-native";

import { Button } from "../../ui/button";
import { settlePromise, squashAtomCommandFailure } from "@t3tools/client/state/runtime";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Dialog from "../../ui/dialog";
import type { EnvironmentId } from "@t3tools/contracts/base-schemas";
import type { ComposerContextRecord } from "@t3tools/contracts/composer-context";
import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { use, useEffect, useId, useRef, useState } from "react";
import type { DraftComposerAttachment } from "../../../lib/composer/image/index";
import {
  composerAttachmentInlineUri,
  isFileBackedComposerAttachment,
} from "../../../lib/composer/image/index";
import {
  loadLocalAttachmentPreview,
  useLocalAttachmentPreview,
} from "../../../lib/attachment/local-preview";
import { downloadAndShareAttachment } from "../../../lib/attachment/download";
import { assetImageSource } from "../../../lib/asset-source";
import { useAssetUrlState, useRefreshAssetUrl } from "../../../state/assets/index";
import { AppText as Text } from "../../ui/app/text";
import { FilePreviewModal } from "../../ui/file-preview/modal";
import { PresentationSource } from "../../ui/native/presentation";
import { SheetOpenContext } from "../../ui/sheet/open-context";

export function ComposerContextAttachment(props: {
  record: Extract<ComposerContextRecord, { attachmentId: string }>;
  environmentId?: EnvironmentId;
  attachment?: DraftComposerAttachment;
}) {
  const m = useMessages();
  const gt = useGT();
  const { record, attachment } = props;
  const shareSourceIdentifier = useId();
  const resource = {
    _tag: "attachment" as const,
    attachmentId: record.attachmentId,
    fileName: record.name,
  };
  const local = attachment?.fileUri
    ? (attachment as DraftComposerAttachment & { fileUri: string })
    : undefined;
  const inlineUri = composerAttachmentInlineUri(attachment);
  const remoteEnvironmentId = local || inlineUri ? null : (props.environmentId ?? null);
  const asset = useAssetUrlState(remoteEnvironmentId, resource);
  const refresh = useRefreshAssetUrl(remoteEnvironmentId, resource);
  const localPreview = useLocalAttachmentPreview(local ?? null);
  const error = localPreview.error ? gt`The local file is unavailable. Attach it again.` : null;
  const [sharing, setSharing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const sheetOpen = use(SheetOpenContext);
  const shareRequest = useRef<AbortController | null>(null);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- aborts the in-flight share once its sheet starts closing or unmounts
  useEffect(() => {
    if (!sheetOpen) shareRequest.current?.abort();
    return () => shareRequest.current?.abort();
  }, [sheetOpen]);
  const uri = local
    ? localPreview.uri
    : (inlineUri ?? (asset._tag === "Success" ? asset.url : null));
  const share = async () => {
    if (shareRequest.current) return;
    setSharing(true);
    const controller = new AbortController();
    shareRequest.current = controller;
    const result = await settlePromise(async () => {
      if (local) {
        const preview = await loadLocalAttachmentPreview(local, controller.signal);
        if (!preview) return;
        const shared = await settlePromise(() =>
          preview.share(controller.signal, shareSourceIdentifier),
        );
        preview.dispose();
        if (AsyncResult.isFailure(shared)) throw squashAtomCommandFailure(shared);
        return;
      }
      const url = await refresh();
      if (!url) throw new Error(gt`Reconnect to the environment and try again.`);
      await downloadAndShareAttachment({
        url,
        attachment: record,
        signal: controller.signal,
        sourceIdentifier: shareSourceIdentifier,
      });
    });
    if (controller.signal.aborted) return;
    shareRequest.current = null;
    setSharing(false);
    if (AsyncResult.isFailure(result)) {
      const cause = squashAtomCommandFailure(result);
      Dialog.alert(
        gt`Could not open attachment`,
        cause instanceof Error ? (errorDisplayMessage(cause, m) ?? cause.message) : gt`Try again.`,
      );
    }
  };
  return (
    <View className="gap-3">
      {record.kind === "image" && uri ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={gt`Preview ${{ name: record.name }}`}
          onPress={() => setPreviewOpen(true)}
        >
          <Image
            source={
              remoteEnvironmentId === null
                ? { uri }
                : assetImageSource(remoteEnvironmentId, resource, uri)
            }
            style={{ width: "100%", height: 280 }}
            contentFit="contain"
            accessibilityLabel={record.name}
          />
        </Pressable>
      ) : null}
      {error || (!local && asset._tag === "Failure") ? (
        <Text className="text-foreground-muted">
          {error ?? <T>Attachment unavailable. Reconnect and try again.</T>}
        </Text>
      ) : null}
      <PresentationSource identifier={shareSourceIdentifier}>
        <Button
          label={sharing ? gt`Opening attachment…` : gt`Open or share attachment`}
          tone="secondary"
          disabled={sharing}
          onPress={() => void share()}
          fullWidth
          loading={sharing}
        />
      </PresentationSource>
      {previewOpen && record.kind === "image" && uri ? (
        <FilePreviewModal
          source={{
            kind: "image",
            name: record.name,
            uri,
            actionsSource: {
              name: record.name,
              mimeType: record.mimeType,
              ...(attachment && isFileBackedComposerAttachment(attachment)
                ? { attachment }
                : inlineUri === undefined && props.environmentId
                  ? { environmentId: props.environmentId, resource }
                  : { uri }),
            },
          }}
          onRequestClose={() => setPreviewOpen(false)}
        />
      ) : null}
    </View>
  );
}
