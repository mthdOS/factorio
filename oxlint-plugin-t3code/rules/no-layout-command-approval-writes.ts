import { defineRule } from "@oxlint/plugins";

const WRITES_MODULE = /(?:^|\/)layout-approvals\/writes(?:\.ts)?$/u;

const message =
  "Only the client RPC a person's session calls records an approval of a project's worktree layout command (ws.ts). Nothing an agent can reach may import LayoutCommandApprovalWrites: read approvals through LayoutCommandApprovals instead.";

const importsWrites = (filename: string, source: unknown) =>
  typeof source === "object" &&
  source !== null &&
  "value" in source &&
  typeof source.value === "string" &&
  // A file in the same folder imports it as `./writes.ts`.
  WRITES_MODULE.test(
    source.value.startsWith(".")
      ? new URL(source.value, `file://${filename}`).pathname
      : source.value,
  );

export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Keep the module that records worktree layout command approvals out of everything but the client RPC.",
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (importsWrites(context.filename, node.source)) context.report({ node, message });
      },
      ExportNamedDeclaration(node) {
        if (importsWrites(context.filename, node.source)) context.report({ node, message });
      },
      ExportAllDeclaration(node) {
        if (importsWrites(context.filename, node.source)) context.report({ node, message });
      },
      ImportExpression(node) {
        if (importsWrites(context.filename, node.source)) context.report({ node, message });
      },
    };
  },
});
