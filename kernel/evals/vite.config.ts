import { defineConfig } from "vite-plus";

// The checks that judge a harness change. Their own config, which no agent can edit.
// Checks the agent must never see do not go in this repo at all.
export default defineConfig({
  test: { environment: "node" },
});
