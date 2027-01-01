import { enableCliCompileCache } from "./cli/compile-cache.ts";

// Packaged builds load this graph with require(esm): top-level await anywhere in it breaks them.
// ACP agents spawn `acp-mcp-bridge` per session and `acp-mcp-call` per tool call, so those fast
// paths dispatch before the full CLI module graph (seconds of evaluation) loads.
export async function runCliCommand() {
  const command = process.argv[2];
  if (process.argv.length === 3 && (command === "--version" || command === "-v")) {
    // SSH setup probes the installed version; it needs neither the socket guards nor Effect.
    const { printCliVersion } = await import("./cli/version.ts");
    printCliVersion();
    return;
  }
  // Install the socket guards before importing code that can open outbound connections.
  // Fast paths such as the Cursor SDK worker never reach runCli, so they need these here too.
  const { extendConnectionAttemptTimeout, ignoreMacosTypeOfServiceEinval } =
    await import("./outbound-http.ts");
  ignoreMacosTypeOfServiceEinval();
  extendConnectionAttemptTimeout();
  if (command === "__remove-worktree-contents") {
    const { removeWorktreeContents } = await import("./vcs/worktree/contents-worker.ts");
    removeWorktreeContents(process.argv[3]!);
  } else if (command === "__document-text") {
    const { extractOfficeText } = await import("./provider/office-text.ts");
    try {
      process.stdout.write(await extractOfficeText(process.argv[3]!, process.argv[4]!));
    } catch (error) {
      if (error instanceof Error && "code" in error && /^E[A-Z0-9]+$/.test(String(error.code))) {
        throw error;
      }
      // Exit 2 identifies document rejections; OS and process failures remain retryable.
      process.exitCode = 2;
    }
  } else if (command === "__service-preflight") {
    // The launcher checks the staged runtime again on the user's restart path.
    enableCliCompileCache();
    const { runServicePreflightCli } = await import("./cli/service/preflight.ts");
    runServicePreflightCli(process.argv.slice(3));
  } else if (command === "__managed-chatgpt-token") {
    const { runManagedChatGptTokenCli } = await import("./cli/managed/chatgpt-token.ts");
    await runManagedChatGptTokenCli(process.argv.slice(3));
  } else if (command === "acp-mcp-bridge" || command === "acp-mcp-call") {
    // Spawned per ACP session and per fallback tool call, so reuse the compiled Effect chunks.
    enableCliCompileCache();
    const { runAcpMcpCliFastPath } = await import("./mcp/acp-mcp/stdio-bridge.ts");
    await runAcpMcpCliFastPath(command, process.argv.slice(3));
  } else if (command === "__shell-open") {
    const { runWindowsShellOpenWorker } = await import("./process/windows/shell-open/worker.ts");
    runWindowsShellOpenWorker();
  } else if (command === "__peer-name-lookup") {
    const { runPeerNameLookupWorker } = await import("./peer/name-lookup/worker.ts");
    runPeerNameLookupWorker();
  } else if (command === "__speech-worker") {
    const mode = process.argv[3];
    if (mode === "synthesis") {
      const { runLocalSynthesisWorker } = await import("./speech/local/synthesis/worker.ts");
      await runLocalSynthesisWorker();
      return;
    }
    if (mode !== "discover" && mode !== "model") throw new Error("Unknown speech worker mode.");
    const { runNativeSpeechWorker } = await import("./speech/native/index.ts");
    await runNativeSpeechWorker(mode, process.argv[4]);
  } else if (command === "__cursor-sdk-worker") {
    const [NodeServices, { runCursorSdkWorker }] = await Promise.all([
      import("@effect/platform-node/NodeServices"),
      import("@t3tools/provider-cursor/server/worker"),
    ]);
    await runCursorSdkWorker(NodeServices.layer);
  } else {
    enableCliCompileCache();
    // Windows desktop launches without stdin; attach before reading, except on fast paths using pipes.
    const { attachConsoleStdin } = await import("./cli/console-stdin.ts");
    attachConsoleStdin();
    const importStart = performance.now();
    const { runCli } = await import("./bin-cli.ts");
    if (process.env.T3CODE_STARTUP_PROFILE_DIR) {
      performance.measure("server.import.binCli", { start: importStart });
    }
    const { PUBLIC_SERVER_PRODUCT } = await import("./product/public-product.ts");
    runCli(PUBLIC_SERVER_PRODUCT);
  }
}
