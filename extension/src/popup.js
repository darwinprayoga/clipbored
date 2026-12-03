/* Popup: clip history and quick tasks, stored in this browser only. */
(function () {
  "use strict";

  const api = globalThis.browser ?? globalThis.chrome;
  const Lib = globalThis.ClipLib;
  const $ = (id) => document.getElementById(id);
  const t = (key, fallback) => api.i18n.getMessage(key) || fallback || key;

  const ICONS = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3z"/></svg>',
    task: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3 8-8"/><path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/></svg>',
    del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 13h10l1-13"/><path d="M9 7V4h6v3"/></svg>',
  };

  const state = { clips: [], tasks: [], settings: {}, query: "" };
  const captureOn = () => state.settings.captureOnOpen !== false;
  const skipSecrets = () => state.settings.skipSecrets !== false;

  // ---- small helpers ---------------------------------------------------------
  let toastTimer;
  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 1800);
  }

  function iconButton(icon, label, onClick, extraClass) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "icon" + (extraClass ? " " + extraClass : "");
    b.title = label;
    b.setAttribute("aria-label", label);
    b.innerHTML = ICONS[icon]; // static markup defined above
    b.addEventListener("click", onClick);
    return b;
  }

  const save = (patch) => api.storage.local.set(patch);

  function openApp(url) {
    api.tabs.create({ url });
  }

  // ---- clips -----------------------------------------------------------------
  async function saveFromClipboard(silent) {
    let text = "";
    try {
      text = await navigator.clipboard.readText();
    } catch {
      if (!silent) toast(t("clipboardBlocked", "The browser did not allow reading the clipboard"));
      return;
    }
    const result = Lib.addClip(state.clips, text, { skipSecrets: skipSecrets() });
    if (result.status === "added") {
      state.clips = result.clips;
      await save({ clips: state.clips });
      renderClips();
      if (!silent) toast(t("saved", "Saved"));
    } else if (!silent) {
      const messages = {
        empty: t("nothingToSave", "The clipboard has no text"),
        duplicate: t("alreadySaved", "Already saved"),
        secret: t("secretSkipped", "Looks like a password or key: not saved"),
      };
      toast(messages[result.status]);
    } else if (result.status === "secret") {
      toast(t("secretSkipped", "Looks like a password or key: not saved"));
    }
  }

  async function copyClip(clip) {
    try {
      await navigator.clipboard.writeText(clip.content);
      toast(t("copied", "Copied"));
    } catch {
      toast(t("copyFailed", "Copy failed"));
    }
  }

  function updateClips(next) {
    state.clips = next;
    renderClips();
    return save({ clips: next });
  }

  function clipRow(clip) {
    const li = document.createElement("li");
    li.className = "item" + (clip.pinned ? " pinned" : "");

    const main = document.createElement("button");
    main.type = "button";
    main.className = "clip-main";
    main.title = t("clickToCopy", "Click to copy");
    main.addEventListener("click", () => copyClip(clip));

    const text = document.createElement("div");
    text.className = "clip-text";
    text.textContent = clip.content.length > 400 ? clip.content.slice(0, 400) + "…" : clip.content;

    const meta = document.createElement("div");
    meta.className = "meta";
    const kind = Lib.clipKind(clip.content);
    if (kind !== "text") {
      const k = document.createElement("span");
      k.className = "kind";
      k.textContent = t("kind_" + kind, kind);
      meta.append(k);
      if (kind === "color") {
        const sw = document.createElement("span");
        sw.className = "swatch";
        sw.style.background = clip.content.trim();
        meta.append(sw);
      }
    }
    const when = document.createElement("span");
    when.textContent = Lib.timeAgo(clip.ts);
    meta.append(when);
    if (clip.source) {
      try {
        const host = document.createElement("span");
        host.textContent = new URL(clip.source).hostname;
        meta.append(host);
      } catch {
        /* not a URL: leave it out */
      }
    }
    main.append(text, meta);

    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(
      iconButton(
        "pin",
        clip.pinned ? t("unpin", "Unpin") : t("pin", "Pin"),
        () => updateClips(state.clips.map((c) => (c.id === clip.id ? { ...c, pinned: !c.pinned } : c))),
        clip.pinned ? "on" : "",
      ),
      iconButton("task", t("makeTask", "Make it a task"), async () => {
        state.tasks = Lib.addTask(state.tasks, clip.content);
        await save({ tasks: state.tasks });
        renderTasks();
        toast(t("taskAdded", "Task added"));
      }),
      iconButton("send", t("sendToApp", "Send to the Clipbored app"), () => {
        if (clip.content.length > Lib.MAX_SEND_CHARS) toast(t("truncated", "Long text is shortened when sent"));
        openApp(Lib.clipUrl(clip.content));
      }),
      iconButton("del", t("delete", "Delete"), () => updateClips(state.clips.filter((c) => c.id !== clip.id)), "del"),
    );

    li.append(main, actions);
    return li;
  }

  function renderClips() {
    const list = $("clip-list");
    const items = Lib.visibleClips(state.clips, state.query);
    list.replaceChildren(...items.map(clipRow));
    const empty = $("clip-empty");
    empty.hidden = items.length > 0;
    list.hidden = items.length === 0;
    empty.textContent = state.query
      ? t("noMatches", "No clips match your search.")
      : t("emptyClips", "Nothing here yet. Copy something, then open this window, or right-click a selection and choose “Save to Clipbored”.");
  }

  // ---- tasks -----------------------------------------------------------------
  function updateTasks(next) {
    state.tasks = next;
    renderTasks();
    return save({ tasks: next });
  }

  function taskRow(task) {
    const li = document.createElement("li");
    li.className = "item task" + (task.done ? " done" : "");
    const label = document.createElement("label");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!task.done;
    box.addEventListener("change", () =>
      updateTasks(state.tasks.map((x) => (x.id === task.id ? { ...x, done: box.checked } : x))),
    );
    const name = document.createElement("span");
    name.textContent = task.text;
    label.append(box, name);

    const actions = document.createElement("div");
    actions.className = "actions";
    actions.append(
      iconButton("send", t("sendTaskToApp", "Open in the Clipbored app to set a deadline"), () => openApp(Lib.taskUrl(task.text))),
      iconButton("del", t("delete", "Delete"), () => updateTasks(state.tasks.filter((x) => x.id !== task.id)), "del"),
    );
    li.append(label, actions);
    return li;
  }

  function renderTasks() {
    const open = state.tasks.filter((x) => !x.done);
    const done = state.tasks.filter((x) => x.done);
    const list = $("task-list");
    list.replaceChildren(...open.concat(done).map(taskRow));
    list.hidden = state.tasks.length === 0;
    $("task-empty").hidden = state.tasks.length > 0;
    const count = $("task-count");
    count.hidden = open.length === 0;
    count.textContent = String(open.length);
  }

  // ---- tabs --------------------------------------------------------------------
  function showTab(name) {
    for (const tab of ["clips", "tasks"]) {
      const on = tab === name;
      $("tab-" + tab).setAttribute("aria-selected", String(on));
      $("tab-" + tab).tabIndex = on ? 0 : -1;
      $("panel-" + tab).hidden = !on;
    }
    save({ lastTab: name });
    if (name === "tasks") $("task-input").focus();
  }

  // ---- start -------------------------------------------------------------------
  function localise() {
    document.documentElement.lang = api.i18n.getUILanguage();
    for (const el of document.querySelectorAll("[data-i18n]")) {
      el.textContent = t(el.dataset.i18n, el.textContent);
    }
    for (const el of document.querySelectorAll("[data-i18n-placeholder]")) {
      el.placeholder = t(el.dataset.i18nPlaceholder, el.placeholder);
    }
    for (const el of document.querySelectorAll("[data-i18n-label]")) {
      el.setAttribute("aria-label", t(el.dataset.i18nLabel, el.getAttribute("aria-label")));
    }
  }

  async function start() {
    localise();
    const stored = await api.storage.local.get(["clips", "tasks", "settings", "lastTab"]);
    state.clips = Array.isArray(stored.clips) ? stored.clips : [];
    state.tasks = Array.isArray(stored.tasks) ? stored.tasks : [];
    state.settings = stored.settings || {};

    $("set-capture").checked = captureOn();
    $("set-secrets").checked = skipSecrets();
    renderClips();
    renderTasks();
    if (stored.lastTab === "tasks") showTab("tasks");

    $("tab-clips").addEventListener("click", () => showTab("clips"));
    $("tab-tasks").addEventListener("click", () => showTab("tasks"));
    document.querySelector(".tabs").addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const next = $("tab-clips").getAttribute("aria-selected") === "true" ? "tasks" : "clips";
      showTab(next);
      $("tab-" + next).focus();
    });

    $("clip-search").addEventListener("input", (e) => {
      state.query = e.target.value;
      renderClips();
    });
    $("save-clipboard").addEventListener("click", () => saveFromClipboard(false));

    $("task-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = $("task-input");
      const next = Lib.addTask(state.tasks, input.value);
      if (next === state.tasks) return;
      input.value = "";
      updateTasks(next);
    });

    const setSetting = (key, value) => {
      state.settings = { ...state.settings, [key]: value };
      save({ settings: state.settings });
    };
    $("set-capture").addEventListener("change", (e) => setSetting("captureOnOpen", e.target.checked));
    $("set-secrets").addEventListener("change", (e) => setSetting("skipSecrets", e.target.checked));

    $("clear-clips").addEventListener("click", () => {
      updateClips(state.clips.filter((c) => c.pinned));
      toast(t("cleared", "Cleared"));
    });
    $("export").addEventListener("click", () => {
      const data = JSON.stringify({ exportedAt: new Date().toISOString(), clips: state.clips, tasks: state.tasks }, null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = "clipbored-extension-backup.json";
      a.click();
      URL.revokeObjectURL(a.href);
    });

    // The right-click menu can add clips while this window is open
    api.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.clips && Array.isArray(changes.clips.newValue)) {
        state.clips = changes.clips.newValue;
        renderClips();
      }
      if (changes.tasks && Array.isArray(changes.tasks.newValue)) {
        state.tasks = changes.tasks.newValue;
        renderTasks();
      }
    });

    if (captureOn()) await saveFromClipboard(true);
  }

  start();
})();
