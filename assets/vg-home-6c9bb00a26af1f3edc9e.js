const phrases = [
  { id: "hai", label: "はい" },
  { id: "haai", label: "はーい" },
  { id: "arigatou", label: "ありがとうございます" },
  { id: "okidoki", label: "玄関の前に置いといてください" },
  { id: "shoushou", label: "少々お待ちください" }
];

const voices = [
  { id: "young_polite", label: "若めの声（丁寧）", description: "落ち着いた返答・置き配のお願いに" },
  { id: "young_blunt", label: "若めの声（少し素っ気ない）", description: "短くはっきり返したいときに" },
  { id: "random", label: "おまかせ", description: "2種類の声から自動で選びます" }
];

const STORAGE_KEYS = {
  phrase: "vg_phrase",
  voice: "vg_voice"
};

// Custom analytics accept only the listed event names and bounded values.
const analyticsFields = {
  platform: ["ios", "android"],
  display_mode: ["standalone", "browser"],
  launch_source: ["shortcut", "a2hs", "direct", "blog_okihai_security", "vg_visitor_social"],
  play_source: ["hero_play_button", "main_play_button", "phrase_row_play_button"],
  device_type: ["ios", "android", "desktop"],
  slot: ["hero_app_store", "post_play_app_store", "home_app_store", "footer_app_store"],
  percent_scrolled: [25, 50, 75]
};
const analyticsEvents = new Map([
  ["launch_app", ["launch_source", "display_mode"]],
  ["play_audio", ["play_source"]],
  ["audio_play_error", ["play_source"]],
  ["audio_complete", []],
  ["stop_audio", []],
  ["select_phrase", []],
  ["select_voice", []],
  ["select_scenario_preset", []],
  ["select_install_tab", ["platform"]],
  ["app_store_cta_click", ["slot", "device_type"]],
  ["app_store_cta_view", ["slot", "device_type"]],
  ["app_store_cta_dismiss", ["slot", "device_type"]],
  ["internal_link_click", []],
  ["outbound_link_click", []],
  ["scroll_depth", ["percent_scrolled"]],
  ["service_worker_registered", []],
  ["service_worker_register_error", []],
  ["vg_delivery_web_arrived", ["device_type"]],
  ["vg_delivery_web_app_store_click", ["slot", "device_type"]],
  ["vg_visitor_social_arrived", ["device_type"]],
  ["vg_visitor_social_app_store_click", ["slot", "device_type"]]
]);

const launchParams = getLaunchParams();
const acquisition = new Map([
  ["blog_okihai_security", {
    route: "delivery_web",
    storeURL: "https://apps.apple.com/app/apple-store/id6803588933?pt=128690542&ct=vg_delivery_web_20261208&mt=8"
  }],
  ["vg_visitor_social", {
    route: "visitor_social",
    storeURL: "https://apps.apple.com/app/apple-store/id6803588933?pt=128690542&ct=vg_visitor_social_20261208&mt=8"
  }]
]).get(launchParams.source);

const state = {
  phraseId: getInitialPhraseId(),
  voiceId: getInitialVoiceId(),
  randomVoiceId: null,
  currentAudio: null
};

const phraseOptions = document.getElementById("phraseOptions");
const voiceOptions = document.getElementById("voiceOptions");
const statusEl = document.getElementById("status");
const errorEl = document.getElementById("error");
const randomHint = document.getElementById("randomHint");
const selectedPhraseLabel = document.getElementById("selectedPhraseLabel");
const selectedVoiceLabel = document.getElementById("selectedVoiceLabel");
const installSection = document.getElementById("installSection");
const installTabs = document.querySelectorAll(".install-tab");
const installPanels = document.querySelectorAll(".install-steps");
const scenarioPresets = document.getElementById("scenarioPresets");
const mainPlayCard = document.getElementById("mainPlayCard");
const playBtn = document.getElementById("playBtn");
const stopBtn = document.getElementById("stopBtn");
const playBtnTop = document.getElementById("playBtnTop");
const stopBtnTop = document.getElementById("stopBtnTop");
const postPlayAppPromo = document.getElementById("postPlayAppPromo");
const dismissPostPlayAppPromo = document.getElementById("dismissPostPlayAppPromo");

const phraseButtons = new Map();
const voiceButtons = new Map();
const audioCache = new Map();
const trackedScrollMilestones = new Set();
const trackedAppPromoSlots = new Set();
const deviceType = getDeviceType();
let postPlayPromoShown = false;

renderPhraseOptions();
renderOptions(voiceOptions, voices, state.voiceId, voiceButtons, selectVoice);

if (state.voiceId === "random") {
  state.randomVoiceId = pickRandomVoiceId();
}
updateRandomHint();
updateSelectionSummary();
primeAudio();
setupInstallPrompt();
setupScenarioPresets();
setupAnalytics();
setupAppPromotion();
announceLaunchContext();
registerServiceWorker();

if (playBtn) {
  playBtn.addEventListener("click", () => handlePlay("main_play_button"));
}
playBtnTop.addEventListener("click", () => handlePlay("hero_play_button"));
if (stopBtn) {
  stopBtn.addEventListener("click", handleStop);
}
stopBtnTop.addEventListener("click", handleStop);

function renderOptions(container, items, selectedId, map, onSelect) {
  container.innerHTML = "";
  items.forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-btn";
    const label = document.createElement("span");
    label.className = "option-label";
    label.textContent = item.label;
    btn.appendChild(label);
    if (item.description) {
      const description = document.createElement("span");
      description.className = "option-description";
      description.textContent = item.description;
      btn.appendChild(description);
    }
    if (item.id === selectedId) {
      btn.classList.add("selected");
    }
    btn.setAttribute("aria-pressed", item.id === selectedId ? "true" : "false");
    btn.addEventListener("click", () => onSelect(item.id));
    container.appendChild(btn);
    map.set(item.id, btn);
  });
}

function renderPhraseOptions() {
  phraseOptions.innerHTML = "";
  phrases.forEach((item) => {
    const row = document.createElement("div");
    row.className = "phrase-row";

    const selectBtn = document.createElement("button");
    selectBtn.type = "button";
    selectBtn.className = "option-btn phrase-select";
    selectBtn.textContent = item.label;
    if (item.id === state.phraseId) {
      selectBtn.classList.add("selected");
    }
    selectBtn.addEventListener("click", () => selectPhrase(item.id));

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "btn small";
    playBtn.textContent = "▶";
    playBtn.setAttribute("aria-label", "再生");
    playBtn.addEventListener("click", () => {
      selectPhrase(item.id);
      handlePlay("phrase_row_play_button");
    });

    row.append(selectBtn, playBtn);
    phraseOptions.appendChild(row);
    phraseButtons.set(item.id, selectBtn);
  });
}

function selectPhrase(id) {
  const previousId = state.phraseId;
  state.phraseId = id;
  persist(STORAGE_KEYS.phrase, id);
  updateSelected(phraseButtons, id);
  primeAudio();
  updateSelectionSummary();
  updateStatus("セリフを選択済み");
  if (previousId !== id) {
    trackEvent("select_phrase");
  }
}

function selectVoice(id) {
  const previousId = state.voiceId;
  state.voiceId = id;
  persist(STORAGE_KEYS.voice, id);
  updateSelected(voiceButtons, id);

  if (id === "random") {
    state.randomVoiceId = pickRandomVoiceId();
  } else {
    state.randomVoiceId = null;
  }

  updateRandomHint();
  primeAudio();
  updateSelectionSummary();
  updateStatus("声タイプを選択済み");
  if (previousId !== id) {
    trackEvent("select_voice");
  }
}

function updateSelected(map, selectedId) {
  map.forEach((btn, id) => {
    btn.classList.toggle("selected", id === selectedId);
    btn.setAttribute("aria-pressed", id === selectedId ? "true" : "false");
  });
}

function updateRandomHint() {
  if (state.voiceId !== "random") {
    randomHint.textContent = "";
    return;
  }
  const voice = voices.find((v) => v.id === state.randomVoiceId);
  randomHint.textContent = voice
    ? `今回の声: ${voice.label}`
    : "おまかせ選択中";
}

function updateSelectionSummary() {
  const phrase = phrases.find((item) => item.id === state.phraseId);
  const selectedVoice = voices.find((item) => item.id === state.voiceId);
  const effectiveVoiceId = getEffectiveVoiceId();
  const effectiveVoice = voices.find((item) => item.id === effectiveVoiceId);

  if (selectedPhraseLabel) {
    selectedPhraseLabel.textContent = phrase?.label ?? "はい";
  }

  if (!selectedVoiceLabel) {
    return;
  }

  if (state.voiceId === "random" && effectiveVoice) {
    selectedVoiceLabel.textContent = `${selectedVoice?.label ?? "おまかせ"}（今回: ${effectiveVoice.label}）`;
    return;
  }

  selectedVoiceLabel.textContent = effectiveVoice?.label ?? selectedVoice?.label ?? "若めの声（丁寧）";
}

function getEffectiveVoiceId() {
  if (state.voiceId !== "random") {
    return state.voiceId;
  }
  if (!state.randomVoiceId) {
    state.randomVoiceId = pickRandomVoiceId();
    updateRandomHint();
  }
  return state.randomVoiceId;
}

function pickRandomVoiceId() {
  const pool = voices.filter((v) => v.id !== "random").map((v) => v.id);
  return pool[Math.floor(Math.random() * pool.length)];
}

function primeAudio() {
  const voiceId = getEffectiveVoiceId();
  const phraseId = state.phraseId;
  getAudio(voiceId, phraseId);
}

function getAudio(voiceId, phraseId) {
  const key = `${voiceId}:${phraseId}`;
  if (audioCache.has(key)) {
    return audioCache.get(key);
  }
  const src = `assets/audio/${voiceId}/${phraseId}.mp3`;
  const audio = new Audio();
  audio.crossOrigin = "anonymous";
  audio.preload = "auto";
  audio.addEventListener("error", () => {
    if (state.currentAudio === audio) {
      showError("音声ファイルが見つかりません。assets/audio に音声を追加してください。");
    }
  });
  audio.src = src;
  audioCache.set(key, audio);
  return audio;
}

async function handlePlay(playSource = "unknown") {
  clearError();
  const phrase = phrases.find((p) => p.id === state.phraseId);
  const voiceId = getEffectiveVoiceId();
  const voice = voices.find((v) => v.id === voiceId);
  const label = `${phrase?.label ?? ""} / ${voice?.label ?? ""}`;

  if (state.currentAudio) {
    handleStop();
  }

  const audio = getAudio(voiceId, state.phraseId);
  state.currentAudio = audio;
  updateStatus(`再生中: ${label}`);
  trackEvent("play_audio", { play_source: playSource });

  try {
    await audio.play();
  } catch (error) {
    showError("再生に失敗しました。もう一度タップしてください。");
    trackEvent("audio_play_error", { play_source: playSource });
  }

  audio.onended = () => {
    if (state.currentAudio === audio) {
      state.currentAudio = null;
      updateStatus("再生完了");
      trackEvent("audio_complete");
      showPostPlayAppPromo();
    }
  };
}

function handleStop() {
  if (!state.currentAudio) {
    updateStatus("停止");
    return;
  }
  trackEvent("stop_audio");
  state.currentAudio.pause();
  state.currentAudio.currentTime = 0;
  state.currentAudio = null;
  updateStatus("停止");
}

function updateStatus(message) {
  if (!statusEl) {
    return;
  }
  statusEl.textContent = message;
}

function showError(message) {
  if (!errorEl) {
    return;
  }
  errorEl.textContent = message;
}

function clearError() {
  if (!errorEl) {
    return;
  }
  errorEl.textContent = "";
}

function setupInstallPrompt() {
  if (!installSection) {
    return;
  }

  const isIOS =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /android/i.test(navigator.userAgent);
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  const initialPlatform = isIOS ? "ios" : isAndroid ? "android" : "ios";
  setInstallPlatform(initialPlatform);

  installTabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      setInstallPlatform(btn.dataset.platform);
      trackEvent("select_install_tab", {
        platform: btn.dataset.platform
      });
    });
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
  });
}

function setInstallPlatform(platform) {
  installTabs.forEach((btn) => {
    btn.classList.toggle("selected", btn.dataset.platform === platform);
  });
  installPanels.forEach((panel) => {
    panel.hidden = panel.dataset.platform !== platform;
  });
}

function setupScenarioPresets() {
  if (!scenarioPresets) {
    return;
  }
  const buttons = scenarioPresets.querySelectorAll("[data-scenario]");
  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const { phrase, voice } = button.dataset;
      if (phrase) {
        selectPhrase(phrase);
      }
      if (voice) {
        selectVoice(voice);
      }
      updateStatus("おすすめ設定を適用しました。再生ボタンを押すとすぐ使えます。");
      scrollToPrimaryControls();
      trackEvent("select_scenario_preset");
    });
  });
}

function setupAnalytics() {
  if (acquisition) {
    const storeLinks = document.querySelectorAll(
      "a[data-cta-kind='app_store'][href='https://apps.apple.com/jp/app/id6803588933']"
    );
    storeLinks.forEach((anchor) => { anchor.href = acquisition.storeURL; });
  }
  document.addEventListener("click", trackLinkClick, { passive: true });
  document.documentElement.dataset.vgHidClickGuard = "home-v1";
  window.addEventListener("scroll", trackScrollDepth, { passive: true });
}

function setupAppPromotion() {
  document.body.classList.add(`is-${deviceType}`);

  if (deviceType === "android") {
    return;
  }

  const promoElements = document.querySelectorAll("[data-app-promo-slot]");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || entry.intersectionRatio < 0.35) {
            return;
          }
          trackAppPromoView(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: [0.35] }
    );
    promoElements.forEach((element) => observer.observe(element));
  } else {
    promoElements.forEach(trackAppPromoView);
  }

  if (dismissPostPlayAppPromo) {
    dismissPostPlayAppPromo.addEventListener("click", () => {
      postPlayAppPromo.hidden = true;
      persistSessionValue("vg_post_play_promo_dismissed", "1");
      trackEvent("app_store_cta_dismiss", {
        slot: "post_play_app_store",
        device_type: deviceType
      });
    });
  }
}

function showPostPlayAppPromo() {
  if (
    deviceType !== "ios" ||
    !postPlayAppPromo ||
    postPlayPromoShown ||
    loadSessionValue("vg_post_play_promo_dismissed") === "1"
  ) {
    return;
  }

  postPlayPromoShown = true;
  postPlayAppPromo.hidden = false;
}

function trackAppPromoView(element) {
  if (element.hidden) {
    return;
  }

  const slot = element.dataset.appPromoSlot || "unknown";
  if (trackedAppPromoSlots.has(slot)) {
    return;
  }

  trackedAppPromoSlots.add(slot);
  trackEvent("app_store_cta_view", {
    slot,
    device_type: deviceType
  });
}

function scrollToPrimaryControls() {
  if (!mainPlayCard) {
    return;
  }
  mainPlayCard.scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

function trackLinkClick(event) {
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!anchor) {
    return;
  }

  // Official affiliate CTA is never included in independent GA click analytics.
  if (anchor.closest("aside#vg-hid-direct-card")?.id === "vg-hid-direct-card") return;

  let url;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch (error) {
    return;
  }

  if (url.origin === window.location.origin) {
    trackEvent("internal_link_click");
    return;
  }

  if (url.host === "apps.apple.com" && /\/id6803588933(?:\/|$)/.test(url.pathname)) {
    const storeClick = {
      slot: anchor.dataset.slot || "unknown",
      device_type: deviceType
    };
    trackEvent("app_store_cta_click", storeClick);
    trackAcquisition("app_store_click", storeClick);
  }

  trackEvent("outbound_link_click");
}

function trackScrollDepth() {
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  if (scrollableHeight <= 0) {
    return;
  }

  const progress = (window.scrollY / scrollableHeight) * 100;
  [25, 50, 75].forEach((milestone) => {
    if (progress >= milestone && !trackedScrollMilestones.has(milestone)) {
      trackedScrollMilestones.add(milestone);
      trackEvent("scroll_depth", {
        percent_scrolled: milestone
      });
    }
  });
}

function trackEvent(name, params = {}) {
  const allowedFields = analyticsEvents.get(name);
  if (!allowedFields || typeof window.gtag !== "function") {
    return;
  }
  try {
    const safeParams = {};
    for (const field of allowedFields) {
      if (analyticsFields[field].includes(params[field])) safeParams[field] = params[field];
    }
    window.gtag("event", name, safeParams);
  } catch (error) {
    // analytics unavailable
  }
}

function trackAcquisition(stage, params = {}) {
  if (acquisition) {
    trackEvent(`vg_${acquisition.route}_${stage}`, params);
  }
}

function loadValue(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ?? fallback;
  } catch (error) {
    return fallback;
  }
}

function persist(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    // localStorage unavailable
  }
}

function loadSessionValue(key) {
  try {
    return sessionStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function persistSessionValue(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch (error) {
    // sessionStorage unavailable
  }
}

function getDeviceType() {
  const isIOS =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  if (isIOS) {
    return "ios";
  }
  if (/android/i.test(navigator.userAgent)) {
    return "android";
  }
  return "desktop";
}

function getInitialPhraseId() {
  if (isValidPhraseId(launchParams.phrase)) {
    return launchParams.phrase;
  }
  const storedPhraseId = loadValue(STORAGE_KEYS.phrase, phrases[0].id);
  return isValidPhraseId(storedPhraseId) ? storedPhraseId : phrases[0].id;
}

function getInitialVoiceId() {
  if (isValidVoiceId(launchParams.voice)) {
    return launchParams.voice;
  }
  const storedVoiceId = loadValue(STORAGE_KEYS.voice, voices[0].id);
  return isValidVoiceId(storedVoiceId) ? storedVoiceId : voices[0].id;
}

function normalizeLaunchIdentifier(value) {
  const normalized = String(value || "").trim().slice(0, 64);
  return /^[a-z0-9_-]*$/i.test(normalized) ? normalized : "";
}

function getLaunchParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    return {
      source: normalizeLaunchIdentifier(params.get("source")),
      phrase: normalizeLaunchIdentifier(params.get("phrase")),
      voice: normalizeLaunchIdentifier(params.get("voice"))
    };
  } catch (error) {
    return {
      source: "",
      phrase: "",
      voice: ""
    };
  }
}

function isValidPhraseId(id) {
  return phrases.some((item) => item.id === id);
}

function isValidVoiceId(id) {
  return voices.some((item) => item.id === id);
}

function announceLaunchContext() {
  const launchSource = launchParams.source || "direct";
  const displayMode = window.matchMedia("(display-mode: standalone)").matches ? "standalone" : "browser";

  if (launchSource === "shortcut") {
    updateStatus("ショートカットから起動しました。再生ボタンを押すとすぐ使えます。");
  } else if (launchSource === "a2hs" && displayMode === "standalone") {
    updateStatus("ホーム画面から起動しました。再生ボタンを押すとすぐ使えます。");
  }

  trackEvent("launch_app", {
    launch_source: launchSource,
    display_mode: displayMode
  });
  trackAcquisition("arrived", { device_type: deviceType });

  clearLaunchQuery();
}

function clearLaunchQuery() {
  if (!window.history.replaceState || !window.location.search) {
    return;
  }

  const url = new URL(window.location.href);
  ["source", "phrase", "voice"].forEach((key) => {
    url.searchParams.delete(key);
  });

  let cleanedUrl = url.pathname;
  if (url.searchParams.toString()) {
    cleanedUrl += `?${url.searchParams.toString()}`;
  }
  cleanedUrl += url.hash;
  window.history.replaceState({}, document.title, cleanedUrl);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator) || window.location.protocol !== "https:") {
    return;
  }

  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./sw.js");
      trackEvent("service_worker_registered");
    } catch (error) {
      trackEvent("service_worker_register_error");
    }
  });
}
