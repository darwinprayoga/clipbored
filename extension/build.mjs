// Builds the store packages from extension/src:
//   node extension/build.mjs
// Output: extension/dist/chrome (Chrome + Edge), extension/dist/firefox, and a zip of each.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(here, "src");
const DIST = path.join(here, "dist");
const VERSION = "1.0.0";

const base = {
  manifest_version: 3,
  name: "__MSG_extName__",
  short_name: "__MSG_extShortName__",
  description: "__MSG_extDescription__",
  version: VERSION,
  default_locale: "en",
  homepage_url: "https://clip.prionation.io/about",
  icons: { 16: "icons/icon-16.png", 32: "icons/icon-32.png", 48: "icons/icon-48.png", 128: "icons/icon-128.png" },
  action: {
    default_popup: "popup.html",
    default_title: "__MSG_actionTitle__",
    default_icon: { 16: "icons/icon-16.png", 32: "icons/icon-32.png", 48: "icons/icon-48.png" },
  },
  // No host permissions and no content scripts: the extension never reads pages.
  permissions: ["storage", "contextMenus", "clipboardRead", "clipboardWrite"],
  commands: {
    _execute_action: {
      suggested_key: { default: "Alt+Shift+V", mac: "Alt+Shift+V" },
      description: "__MSG_actionTitle__",
    },
  },
};

const targets = {
  // Chrome and Edge take the same package
  chrome: {
    ...base,
    minimum_chrome_version: "110",
    background: { service_worker: "background.js" },
  },
  firefox: {
    ...base,
    background: { scripts: ["lib.js", "background.js"] },
    browser_specific_settings: {
      gecko: {
        id: "clipbored@prionation.io",
        strict_min_version: "140.0",
        // Nothing leaves the browser: no data is collected or transmitted
        data_collection_permissions: { required: ["none"] },
      },
    },
  },
};

fs.rmSync(DIST, { recursive: true, force: true });
for (const [name, manifest] of Object.entries(targets)) {
  const out = path.join(DIST, name);
  fs.cpSync(SRC, out, { recursive: true });
  fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  const zip = path.join(DIST, `clipbored-${name}-${VERSION}.zip`);
  execFileSync("zip", ["-qr", zip, ".", "-x", "*.DS_Store"], { cwd: out });
  console.log(`built ${path.relative(process.cwd(), zip)}`);
}
