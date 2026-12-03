/*
 * Background script: right-click menu and the toolbar badge.
 * Chrome runs this as a service worker (lib.js comes in through importScripts);
 * Firefox runs it as an event page (lib.js is listed first in background.scripts).
 */
if (typeof importScripts === "function") importScripts("lib.js");

const api = globalThis.browser ?? globalThis.chrome;
const Lib = globalThis.ClipLib;
const t = (key) => api.i18n.getMessage(key) || key;

const MENUS = [
  { id: "save-selection", title: "menuSaveSelection", contexts: ["selection"] },
  { id: "task-selection", title: "menuTaskSelection", contexts: ["selection"] },
  { id: "save-link", title: "menuSaveLink", contexts: ["link"] },
  { id: "save-image", title: "menuSaveImage", contexts: ["image"] },
  { id: "save-page", title: "menuSavePage", contexts: ["page"] },
];

function buildMenus() {
  api.contextMenus.removeAll(() => {
    for (const m of MENUS) {
      api.contextMenus.create({ id: m.id, title: t(m.title), contexts: m.contexts });
    }
  });
}

api.runtime.onInstalled.addListener(buildMenus);
api.runtime.onStartup.addListener(buildMenus);

function flashBadge(text, color) {
  api.action.setBadgeBackgroundColor({ color });
  api.action.setBadgeText({ text });
  setTimeout(() => api.action.setBadgeText({ text: "" }), 1800);
}

async function saveClip(content, source) {
  const { clips = [], settings = {} } = await api.storage.local.get(["clips", "settings"]);
  const result = Lib.addClip(clips, content, { source, skipSecrets: settings.skipSecrets !== false });
  if (result.status === "added") await api.storage.local.set({ clips: result.clips });
  return result.status;
}

async function saveTask(text) {
  const { tasks = [] } = await api.storage.local.get("tasks");
  const next = Lib.addTask(tasks, text);
  if (next === tasks) return false;
  await api.storage.local.set({ tasks: next });
  return true;
}

// "duplicate" means the clip is already the newest one: still a success.
const stored = (status) => status === "added" || status === "duplicate";

api.contextMenus.onClicked.addListener(async (info) => {
  const source = info.pageUrl || "";
  let ok = false;
  if (info.menuItemId === "save-selection") {
    ok = stored(await saveClip(info.selectionText, source));
  } else if (info.menuItemId === "task-selection") {
    ok = await saveTask(info.selectionText);
  } else if (info.menuItemId === "save-link") {
    ok = stored(await saveClip(info.linkUrl, source));
  } else if (info.menuItemId === "save-image") {
    ok = stored(await saveClip(info.srcUrl, source));
  } else if (info.menuItemId === "save-page") {
    ok = stored(await saveClip(info.pageUrl, source));
  }
  flashBadge(ok ? "✓" : "!", ok ? "#5865f2" : "#b91c1c");
});
