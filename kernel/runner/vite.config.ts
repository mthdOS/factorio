import { defineConfig } from "vite-plus";

// Its own config, not the repo's: agents can edit that one, and it must not decide what passes here.
export default defineConfig({
  // Parade holds an action that threw for a few seconds before calling it unknown.
  test: { environment: "node", testTimeout: 30_000 },
});
