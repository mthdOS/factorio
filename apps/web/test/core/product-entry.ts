import { composeExperimentalWebFeatures } from "../../src/product/index";

/**
 * Stands in for `src/product/entry.ts` in unit tests (see
 * vite.config.ts): core alone with upstream's flags, so upstream's tests see
 * upstream behaviour. Tests for hidden features mock `product/productFlags`.
 */
export const WEB_PRODUCT = composeExperimentalWebFeatures([]);
