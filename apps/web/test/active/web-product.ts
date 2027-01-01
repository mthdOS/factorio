import type { ExperimentalWebProductComposition } from "../../src/product/index";
import { WEB_PRODUCT } from "../../src/product/entry";

/** Stands in for `src/product/active/web-product.ts` in tests (see vite.config.ts). */
export function installWebProduct(_product: ExperimentalWebProductComposition): void {}

export function activeWebProduct(): ExperimentalWebProductComposition {
  return WEB_PRODUCT;
}
