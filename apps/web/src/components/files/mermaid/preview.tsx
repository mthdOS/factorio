import { lazy, Suspense } from "react";

import { FileSurfaceLoading } from "../surface-chrome";

const MermaidViewer = lazy(() => import("./viewer"));

export function MermaidFilePreview(props: { readonly text: string }) {
  return (
    <Suspense fallback={<FileSurfaceLoading />}>
      <MermaidViewer key={props.text} {...props} />
    </Suspense>
  );
}
