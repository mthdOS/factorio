// oxlint-disable effecttsgo/node-builtin-import -- This is a build-time filesystem script.

import * as NodePath from "node:path";

import { syncThirdPartyLicenseNotices } from "../lib/licenses.ts";

const configFile = NodePath.resolve("licenses.config.json");

await syncThirdPartyLicenseNotices(configFile);
