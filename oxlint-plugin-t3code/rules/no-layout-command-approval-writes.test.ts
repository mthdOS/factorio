import { describe } from "@effect/vitest";

import { createOxlintRuleHarness } from "../test/utils.ts";

const rule = createOxlintRuleHarness("t3code/no-layout-command-approval-writes");
const neighbor = createOxlintRuleHarness("t3code/no-layout-command-approval-writes", {
  filename: "workspace/layout-approvals/index.ts",
});

describe("t3code/no-layout-command-approval-writes", () => {
  rule.valid(
    "allows reading approvals",
    `import * as LayoutCommandApprovals from "../workspace/layout-approvals/index.ts";
     export const approvals = LayoutCommandApprovals.LayoutCommandApprovals;`,
  );

  rule.invalid(
    "reports an MCP toolkit importing the write side",
    `import * as LayoutCommandApprovalWrites from "../../../workspace/layout-approvals/writes.ts";
     export const writes = LayoutCommandApprovalWrites.LayoutCommandApprovalWrites;`,
  );

  rule.invalid(
    "reports a type-only import, which would still name the service to yield",
    `import type { LayoutCommandApprovalWrites } from "./layout-approvals/writes.ts";
     export type Writes = LayoutCommandApprovalWrites;`,
  );

  rule.invalid("reports a re-export", `export * from "./workspace/layout-approvals/writes.ts";`);

  rule.invalid(
    "reports a dynamic import",
    `export const load = () => import("./workspace/layout-approvals/writes.ts");`,
  );

  neighbor.invalid("reports an import from the same folder", `export * from "./writes.ts";`);

  rule.valid("allows another folder's writes module", `export * from "./writes.ts";`);
});
