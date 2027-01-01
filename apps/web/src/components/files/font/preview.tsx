import { lazy, Suspense } from "react";

import { FileSurfaceLoading } from "../surface-chrome";

const FontViewer = lazy(() => import("./viewer"));

export function FontFilePreview(props: {
  readonly src: string;
  readonly name: string;
  readonly onLoad?: () => void;
}) {
  return (
    <Suspense fallback={<FileSurfaceLoading />}>
      <FontViewer key={props.src} {...props} />
    </Suspense>
  );
}
