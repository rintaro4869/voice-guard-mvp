const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const appSource = fs.readFileSync(path.join(root, "app.js"), "utf8");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

function fixture(url) {
  const events = [];
  const nodes = new Map();
  let failPlay = false;
  class Node {
    constructor() {
      this.handlers = new Map();
      this.classList = { add() {}, toggle() {} };
      this.dataset = {};
    }
    addEventListener(type, callback) { this.handlers.set(type, callback); }
    setAttribute() {}
    append() {}
    appendChild() {}
    scrollIntoView() {}
    querySelectorAll() { return []; }
  }
  class Audio extends Node {
    async play() { if (failPlay) throw new Error("synthetic failure"); }
    pause() {}
  }
  const storage = new Map([["vg_phrase", "arigatou"], ["vg_voice", "young_blunt"]]);
  const document = {
    body: new Node(),
    getElementById(id) {
      if (!nodes.has(id)) nodes.set(id, new Node());
      return nodes.get(id);
    },
    createElement: () => new Node(),
    addEventListener() {},
    querySelectorAll: () => []
  };
  const preset = new Node();
  preset.dataset = { phrase: "shoushou", voice: "young_polite", scenario: "private-scenario" };
  document.getElementById("scenarioPresets").querySelectorAll = () => [preset];
  const window = {
    gtag: (...args) => events.push(args), navigator: {}, matchMedia: () => ({ matches: false }),
    location: new URL(url), history: { replaceState() {} }, addEventListener() {}
  };
  const context = vm.createContext({
    Audio, document, window, URL, URLSearchParams, navigator: { userAgent: "test" },
    localStorage: { getItem: key => storage.get(key), setItem: (key, val) => storage.set(key, val) },
  });
  vm.runInContext(appSource, context);
  return { events, nodes, preset, run: source => vm.runInContext(source, context), fail: () => { failPlay = true; } };
}

test("GA receives operation counts, never the restored or chosen phrase, voice, or scenario", async () => {
  const f = fixture("https://voiceguard.example/?source=private-source");
  assert.equal(f.nodes.get("selectedPhraseLabel").textContent, "ありがとうございます");
  f.preset.handlers.get("click")();
  assert.equal(f.nodes.get("selectedPhraseLabel").textContent, "少々お待ちください");
  await f.run('handlePlay("hero_play_button")');
  f.run("state.currentAudio.onended()");
  await f.run('handlePlay("main_play_button")');
  f.run("handleStop()");
  f.fail();
  await f.run('handlePlay("phrase_row_play_button")');
  assert.deepEqual(f.events.map(event => event[1]), [
    "launch_app", "select_phrase", "select_voice", "select_scenario_preset", "play_audio",
    "audio_complete", "play_audio", "stop_audio", "play_audio", "audio_play_error"
  ]);
  for (const [, name, params] of f.events) {
    const allowed = name === "launch_app" ? ["display_mode"]
      : name === "play_audio" || name === "audio_play_error" ? ["play_source"] : [];
    assert.deepEqual(Object.keys(params), allowed);
  }
  f.run('trackEvent("play_audio", {play_source:"private-phrase", phrase_id:"private-phrase"})');
  assert.deepEqual(Object.keys(f.events.at(-1)[2]), []);
  const count = f.events.length;
  f.run('trackEvent("private-event-name")');
  assert.equal(f.events.length, count);
});

test("shortcut selection still works and the GA configuration omits query and fragment", () => {
  const href = "https://voiceguard.example/?phrase=okidoki&voice=random&source=shortcut#part";
  const f = fixture(href);
  assert.equal(f.nodes.get("selectedPhraseLabel").textContent, "玄関の前に置いといてください");
  assert.equal(f.events[0][2].launch_source, "shortcut");
  const inlineTag = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g))
    .map(match => match[1]).find(code => code.includes("gtag('config'"));
  const sandbox = { location: new URL(href), URL, document: { referrer: href } };
  sandbox.window = sandbox;
  vm.runInNewContext(inlineTag, sandbox);
  const set = sandbox.dataLayer.find(args => args[0] === "set");
  assert.equal(set[1].page_location, "https://voiceguard.example/");
  assert.equal(set[1].page_referrer, "https://voiceguard.example");
});
