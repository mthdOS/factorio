import { Notice } from "./notice";

export function ErrorBanner(props: { readonly message: string }) {
  return <Notice tone="danger" message={props.message} />;
}
