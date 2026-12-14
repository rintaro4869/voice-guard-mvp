import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(new URL("../assets/app-operations.js", import.meta.url), "utf8");
const origin = "https://voiceguard.example";

async function loadOperations(policy, { offline = false } = {}) {
  const events = [];
  const listeners = new Map();
  const element = () => ({
    children: [],
    append(...children) { this.children.push(...children); }
  });
  const list = element();
  const notice = { hidden: true, querySelector: () => list };
  const contact = { getAttribute: () => "mailto:support@example.com" };
  const checkbox = {
    checked: true,
    addEventListener: (name, listener) => listeners.set(name, listener)
  };
  class ErrorEvent {
    constructor(filename) { this.filename = filename; }
  }
  const window = {
    location: { origin, pathname: "/", search: "?private=value" },
    gtag: (...event) => events.push(event),
    addEventListener: (name, listener) => listeners.set(name, listener)
  };
  const elements = {
    "support-email": contact,
    "support-environment": checkbox,
    "service-announcements": notice
  };

  runInNewContext(source, {
    window,
    document: { createElement: element, getElementById: (id) => elements[id] },
    navigator: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/18.6 Safari/604.1" },
    async fetch(path, options) {
      assert.equal(path, "/assets/app-policy.json");
      assert.equal(options.cache, "no-store");
      assert.equal(options.credentials, "omit");
      if (offline) throw new TypeError("offline");
      return { ok: true, json: async () => policy };
    },
    URL, ErrorEvent, AbortSignal
  });
  await new Promise((resolve) => setImmediate(resolve));
  return { checkbox, contact, events, notice, list, listeners, ErrorEvent };
}

test("shows only active Web announcements and renders text literally", async () => {
  const startsAt = new Date(Date.now() - 1000).toISOString();
  const endsAt = new Date(Date.now() + 1000).toISOString();
  const active = { audience: "web", startsAt, endsAt, title: "<b>Test</b>", message: "Message" };
  const { notice, list } = await loadOperations({
    schemaVersion: 1,
    app: "voiceguard",
    announcements: [active, { ...active, audience: "ios" }, { ...active, endsAt: startsAt }, null]
  });
  assert.equal(notice.hidden, false);
  assert.equal(list.children.length, 1);
  assert.equal(list.children[0].children[0].textContent, "<b>Test</b>");
});

test("keeps announcements hidden offline and from an unexpected policy", async () => {
  assert.equal((await loadOperations(null, { offline: true })).notice.hidden, true);
  assert.equal((await loadOperations({ schemaVersion: 1, app: "other", announcements: [] })).notice.hidden, true);
});

test("allows optional support diagnostics and only sends coarse runtime events", async () => {
  const { checkbox, contact, events, listeners, ErrorEvent } = await loadOperations(null);
  assert.match(new URL(contact.href).searchParams.get("body"), /OS: iOS 18\nブラウザ: Safari 18/);
  checkbox.checked = false;
  listeners.get("change")();
  assert.doesNotMatch(new URL(contact.href).searchParams.get("body"), /Safari/);

  listeners.get("error")(new ErrorEvent("https://third-party.example/script.js"));
  listeners.get("error")(new ErrorEvent(origin + "/app.js?private=1"));
  listeners.get("error")(new ErrorEvent(origin + "/app.js"));
  listeners.get("unhandledrejection")({ reason: "sensitive" });
  assert.equal(events.length, 2);
  assert.deepEqual(events.map((event) => event[2].error_kind), ["script_error", "unhandled_promise"]);
  assert.doesNotMatch(JSON.stringify(events), /sensitive|private|third-party/);
});
