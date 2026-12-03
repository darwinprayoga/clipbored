/*
 * Pure helpers shared by the popup and the background script. Loaded as a
 * classic script (popup <script>, importScripts in Chrome's service worker,
 * background.scripts in Firefox) and as a CommonJS module in the unit tests.
 * The clip rules mirror utils/clip-utils.ts in the web app.
 */
(function (root) {
  "use strict";

  var APP_URL = "https://clip.prionation.io";
  var MAX_CLIPS = 200;
  var MAX_TASKS = 200;
  var MAX_CLIP_CHARS = 20000;
  /** Longer text does not fit safely in a launch URL. */
  var MAX_SEND_CHARS = 2000;

  var URL_RE = /^(https?:\/\/|www\.)[^\s]+$/i;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var HEX_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
  var FUNC_COLOR_RE = /^(?:rgb|rgba|hsl|hsla|oklch|oklab|lab|lch)\([^()]{3,60}\)$/i;
  var KNOWN_TOKEN_RE =
    /^(?:sk-[A-Za-z0-9_-]{16,}|sk_(?:live|test)_[A-Za-z0-9]{16,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[abprs]-[A-Za-z0-9-]{10,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})$/;

  /** "link" | "color" | "email" | "text" */
  function clipKind(content) {
    var text = String(content || "").trim();
    if (!text || text.length > 2048 || /\s/.test(text.replace(/,\s*/g, ","))) {
      return FUNC_COLOR_RE.test(text) ? "color" : "text";
    }
    if (HEX_RE.test(text) || FUNC_COLOR_RE.test(text)) return "color";
    if (URL_RE.test(text)) return "link";
    if (EMAIL_RE.test(text)) return "email";
    return "text";
  }

  function luhn(digits) {
    var sum = 0;
    var dbl = false;
    for (var i = digits.length - 1; i >= 0; i--) {
      var n = Number(digits[i]);
      if (dbl) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      dbl = !dbl;
    }
    return sum % 10 === 0;
  }

  /** API keys, private keys, card numbers and password-like single words. */
  function looksLikeSecret(content) {
    var text = String(content || "").trim();
    if (!text) return false;
    if (/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(text)) return true;
    if (KNOWN_TOKEN_RE.test(text)) return true;
    var digits = text.replace(/[\s-]/g, "");
    if (/^\d{13,19}$/.test(digits) && /^[\d\s-]+$/.test(text) && luhn(digits)) return true;
    if (/\s/.test(text) || text.length < 12 || text.length > 128) return false;
    if (clipKind(text) !== "text") return false;
    var classes =
      Number(/[a-z]/.test(text)) +
      Number(/[A-Z]/.test(text)) +
      Number(/\d/.test(text)) +
      Number(/[^A-Za-z0-9./\\_-]/.test(text));
    return classes === 4;
  }

  function newId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  /** Pinned clips are never dropped by the cap. */
  function trimClips(clips) {
    if (clips.length <= MAX_CLIPS) return clips;
    var room = MAX_CLIPS;
    var keep = new Set();
    clips.forEach(function (c) {
      if (c.pinned && room > 0) {
        keep.add(c.id);
        room--;
      }
    });
    clips.forEach(function (c) {
      if (!c.pinned && room > 0) {
        keep.add(c.id);
        room--;
      }
    });
    return clips.filter(function (c) {
      return keep.has(c.id);
    });
  }

  /**
   * Add text to the top of the list.
   * Returns { clips, status } where status is "added" | "empty" | "duplicate" | "secret".
   * A clip that already exists moves to the top instead of being stored twice.
   */
  function addClip(clips, content, opts) {
    opts = opts || {};
    var text = String(content == null ? "" : content).trim().slice(0, MAX_CLIP_CHARS);
    if (!text) return { clips: clips, status: "empty" };
    if (clips.length && clips[0].content === text) return { clips: clips, status: "duplicate" };
    if (opts.skipSecrets !== false && looksLikeSecret(text)) return { clips: clips, status: "secret" };
    var existing = clips.find(function (c) {
      return c.content === text;
    });
    var rest = clips.filter(function (c) {
      return c.content !== text;
    });
    var item = {
      id: existing ? existing.id : newId(),
      content: text,
      ts: opts.now || Date.now(),
      pinned: existing ? !!existing.pinned : false,
      source: opts.source || (existing && existing.source) || "",
    };
    return { clips: trimClips([item].concat(rest)), status: "added" };
  }

  function addTask(tasks, text, now) {
    var name = String(text == null ? "" : text).replace(/\s+/g, " ").trim().slice(0, 500);
    if (!name) return tasks;
    var item = { id: newId(), text: name, done: false, ts: now || Date.now() };
    return [item].concat(tasks).slice(0, MAX_TASKS);
  }

  /** Pinned first, then newest; optional case-insensitive search. */
  function visibleClips(clips, query) {
    var q = String(query || "").trim().toLowerCase();
    return clips
      .filter(function (c) {
        return !q || c.content.toLowerCase().indexOf(q) !== -1;
      })
      .slice()
      .sort(function (a, b) {
        return Number(!!b.pinned) - Number(!!a.pinned) || b.ts - a.ts;
      });
  }

  /** Opens the web app with this text in its clipboard (the app's launch URL). */
  function clipUrl(content) {
    var text = String(content || "").slice(0, MAX_SEND_CHARS);
    return APP_URL + "/?utm_source=extension&text=" + encodeURIComponent(text);
  }

  /** Opens the web app with a new task pre-filled. */
  function taskUrl(text) {
    var name = String(text || "").slice(0, 500);
    return APP_URL + "/?utm_source=extension&action=new-task&text=" + encodeURIComponent(name);
  }

  function timeAgo(ts, now) {
    var s = Math.max(0, Math.round(((now || Date.now()) - ts) / 1000));
    if (s < 60) return "now";
    if (s < 3600) return Math.floor(s / 60) + "m";
    if (s < 86400) return Math.floor(s / 3600) + "h";
    return Math.floor(s / 86400) + "d";
  }

  var api = {
    APP_URL: APP_URL,
    MAX_CLIPS: MAX_CLIPS,
    MAX_SEND_CHARS: MAX_SEND_CHARS,
    clipKind: clipKind,
    looksLikeSecret: looksLikeSecret,
    addClip: addClip,
    addTask: addTask,
    trimClips: trimClips,
    visibleClips: visibleClips,
    clipUrl: clipUrl,
    taskUrl: taskUrl,
    timeAgo: timeAgo,
    newId: newId,
  };

  root.ClipLib = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
