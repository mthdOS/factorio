/**
 * Build-time web extension API for UpComputer product features. Features
 * define themselves with `defineExperimentalWebFeature`; the build's
 * `product/entry.ts` composes them.
 */
export * from "./product/feature/rpc";
export * from "./product/feature/index";
export * from "./product/index";
export { WorkspacePageHeader } from "./components/workspace/page/header";
export {
  UPCOMPUTER_PRODUCT_FLAGS,
  UPCOMPUTER_PRODUCT_SURFACES,
  UPSTREAM_PRODUCT_FLAGS,
  UPSTREAM_PRODUCT_SURFACES,
  type ProductFlags,
  type ProductSurfaces,
} from "@t3tools/shared/product-flags";
