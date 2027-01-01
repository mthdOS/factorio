import { ThreadId } from "@t3tools/contracts/base-schemas";
import { describe, expect, it } from "vite-plus/test";
import { resolveMobileMarkdownMediaSource } from "./source";

describe("mobile Markdown draft media", () => {
  it("keeps thread authorization when a thread exists", () => {
    const threadId = ThreadId.make("markdown-thread");
    expect(
      resolveMobileMarkdownMediaSource("image.png", { threadId, workspaceRoot: "/project" }),
    ).toMatchObject({ resource: { _tag: "media-file", threadId, path: "/project/image.png" } });
  });
});
