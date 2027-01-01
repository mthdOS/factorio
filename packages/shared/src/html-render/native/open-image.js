import { listenForImages } from "../open-image.js";

// oxlint-disable-next-line unicorn/require-post-message-target-origin -- React Native accepts a single serialized message.
listenForImages((message) => window.ReactNativeWebView.postMessage(JSON.stringify(message)));
