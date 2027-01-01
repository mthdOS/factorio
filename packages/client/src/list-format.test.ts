import { describe, expect, it } from "vite-plus/test";

import { formatConjunctionList } from "./list-format.ts";

describe("formatConjunctionList", () => {
  it("follows the locale when it changes between calls", () => {
    expect(formatConjunctionList(["A", "B", "C"], "en")).toBe("A, B, and C");
    expect(formatConjunctionList(["A", "B", "C"], "de")).toBe("A, B und C");
    expect(formatConjunctionList(["A", "B"], "en")).toBe("A and B");
  });
});
