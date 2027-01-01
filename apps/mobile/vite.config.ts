import * as NodeModule from "node:module";
import * as NodeURL from "node:url";
import { defineConfig, normalizePath } from "vite-plus";
import "vite-plus/test/config";

const reactTests = [
  "src/features/browser/local-preview/route-screen.test.tsx",
  "src/features/settings/read/aloud-section.test.tsx",
  "src/features/threads/guest/share/sheet.test.tsx",
  "src/features/threads/delayed-thinking/use-row.test.tsx",
  "src/features/threads/submit-after/native/use-images.test.tsx",
  "src/features/threads/handoff/use-project.test.tsx",
  "src/features/threads/git/branches-sheet.test.tsx",
  "src/features/threads/git/confirm-sheet.test.tsx",
  "src/features/threads/git/commit-sheet.test.tsx",
  "src/features/threads/new-task/flow/provider.test.tsx",
  "src/features/layout/workspace/tabs/state.test.ts",
  "src/state/thread/use-pr.demand.test.tsx",
  "src/features/threads/git/branches-sheet.occupancy.test.tsx",
  "src/features/threads/git/branches-sheet.pagination.test.tsx",
  "src/features/files/file-tree/use-entries.test.tsx",
  "src/features/files/source/document.test.ts",
  "src/features/projects/add-project/screen.test.ts",
  "src/lib/media-video/use-playback.test.tsx",
  "src/features/pull-requests/pull-request/environment/use-fallback.test.tsx",
  "src/lib/file-preview/index.test.ts",
  "src/features/threads/inspector/navigation.test.tsx",
  "src/features/diffs/native-review/diff/surface.test.tsx",
  "src/features/pull-requests/pull-request/use-diff.test.tsx",
  "src/components/ui/dialog.android.test.tsx",
  "src/features/pull-requests/pull-request/use-list.test.tsx",
  "src/features/pull-requests/inline/comment-screen.test.tsx",
  "src/components/ui/app/bar/index.android.test.tsx",
  "src/components/ui/app/bar/index.test.tsx",
  "src/components/ui/search-field.test.tsx",
  "src/features/files/zip/archive-view.test.tsx",
  "src/features/files/workspace-file/web-preview.test.tsx",
  "src/features/pull-requests/guide/review/use-guide.test.tsx",
  "src/features/settings/server-controls/route-screen.test.tsx",
  "src/features/settings/scheduled/tasks/route-screen.test.tsx",
  "src/features/settings/components/branch/naming-settings.test.tsx",
  "src/features/threads/markdown/image/index.test.tsx",
  "src/components/ui/file-preview/session.test.tsx",
  "src/features/threads/usage-limit/recovery-card.test.tsx",
  "src/features/threads/new-task/draft/route-screen.test.tsx",
  "src/native/header/toolbar.test.tsx",
  "src/components/composer/editor.ios.test.tsx",
  "src/native/v5/stack-header.ios.test.tsx",
  "src/native/v5-stack/create-navigator.ios.test.tsx",
  "src/native/retrying-image/use-source.test.tsx",
  "src/state/queries.debounce.test.tsx",
  "src/state/vcs-action/use-state.test.tsx",
  "src/features/terminal/terminal-exit/use-navigation.test.tsx",
  "src/features/threads/composer-command/use-menu.select.test.tsx",
  "src/features/threads/screen-host.test.tsx",
  "src/features/threads/thread/use-list.test.tsx",
  "src/features/home/route/visibility.test.tsx",
  "src/features/home/computer-offline/index.upcomputer.test.tsx",
  "src/features/connection/new/route-screen.test.tsx",
  "src/features/devices/stream/index.browser.test.ts",
  "src/features/keyboard/controller-state.test.tsx",
  "src/widgets/subscription-usage/coordinator.test.tsx",
];

const sourceRoot = `${normalizePath(NodeURL.fileURLToPath(new URL("./src", import.meta.url)))}/`;
const require = NodeModule.createRequire(import.meta.url);
const babel: {
  transformAsync: (
    code: string,
    options: Record<string, unknown>,
  ) => Promise<{ code?: string | null; map?: object | null } | null>;
} = require("@babel/core");
const babelConfig = require("./babel.config.js")({ cache: () => {} });
const testPlatform = process.env.T3_MOBILE_TEST_PLATFORM === "android" ? "android" : "ios";

export default defineConfig({
  run: {
    tasks: {
      test: {
        command: "vp test run --project unit --project react",
        cache: {
          // Vitest reads and rewrites these caches while running otherwise unchanged tests.
          input: [{ auto: true }, "!**/node_modules/.vite/**", "!**/node_modules/.vitest-cache/**"],
          output: [],
          env: ["T3_MOBILE_TEST_PLATFORM"],
          untrackedEnv: ["GITHUB_ACTIONS", "GITHUB_STEP_SUMMARY"],
        },
      },
    },
  },
  resolve: {
    // gt-react-native loads react-native; its testing entry does not, and renders English with no provider.
    alias: [{ find: /^gt-react-native$/, replacement: "gt-react-native/testing" }],
  },
  test: {
    hookTimeout: 60_000,
    testTimeout: 60_000,
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["**/*.test.{ts,tsx,mjs}"],
          exclude: ["**/node_modules/**", ...reactTests],
          setupFiles: [
            "./src/i18n/testing.ts",
            "../../packages/shared/src/testing/long/temp-dir.ts",
            "../../packages/shared/src/testing/provider-env.ts",
            "../../packages/shared/src/testing/git/env.ts",
          ],
        },
      },
      {
        extends: true,
        plugins: [
          {
            name: `mobile-release-react-compiler-${testPlatform}`,
            enforce: "pre",
            async transform(code, id) {
              if (
                !normalizePath(id).startsWith(sourceRoot) ||
                !/\.tsx?$/.test(id) ||
                /\.test\.tsx?$/.test(id)
              ) {
                return;
              }
              const result = await babel.transformAsync(code, {
                ...babelConfig,
                presets: babelConfig.presets.map(([name, options]: [string, object]) => [
                  require.resolve(name),
                  // Vite runs in Node; inline Babel helpers instead of Metro runtime imports.
                  { ...options, enableBabelRuntime: false },
                ]),
                filename: id,
                babelrc: false,
                configFile: false,
                sourceMaps: true,
                caller: {
                  name: "metro",
                  bundler: "metro",
                  platform: testPlatform,
                  isDev: false,
                  isServer: false,
                  isNodeModule: false,
                  supportsStaticESM: true,
                  supportsReactCompiler: true,
                },
              });
              if (result?.code) return { code: result.code, map: result.map };
            },
          },
        ],
        test: {
          name: "react",
          include: reactTests,
          // Native components mock React Native and render through react-dom in these tests.
          environment: "jsdom",
          setupFiles: [
            "./src/i18n/testing.ts",
            "../../packages/shared/src/testing/provider-env.ts",
            "../../packages/shared/src/testing/git/env.ts",
          ],
        },
      },
    ],
  },
});
