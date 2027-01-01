import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { lazy, Suspense } from "react";

import { preloadChunk, trackRequiredChunkLoad } from "~/lib/chunk-reload";
import type { PreviewMiniPlayerState } from "~/preview/mini-player";

const loadThreadPreviewMiniPlayer = () =>
  import("./index").then((module) => ({
    default: module.ThreadPreviewMiniPlayer,
  }));

const LazyThreadPreviewMiniPlayer = lazy(() => trackRequiredChunkLoad(loadThreadPreviewMiniPlayer));

export function preloadThreadPreviewMiniPlayer(): void {
  preloadChunk(loadThreadPreviewMiniPlayer);
}

interface Props {
  readonly threadRef: ScopedThreadRef;
  readonly miniPlayer: PreviewMiniPlayerState;
}

export function ThreadPreviewMiniPlayerHost({ threadRef, miniPlayer }: Props) {
  return (
    <Suspense fallback={null}>
      <LazyThreadPreviewMiniPlayer threadRef={threadRef} miniPlayer={miniPlayer} />
    </Suspense>
  );
}
