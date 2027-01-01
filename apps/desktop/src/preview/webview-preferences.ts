/** The picker preload runs in its own JavaScript world; preview/page-world/index.ts holds what must run in the page's. */
export const PREVIEW_WEBVIEW_PREFERENCES =
  "contextIsolation=true,sandbox=true,nodeIntegration=false";
