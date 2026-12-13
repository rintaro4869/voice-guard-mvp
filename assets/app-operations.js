(() => {
  const release = "2026.12.13";
  const policyPath = "/assets/app-policy.json";
  const reportedErrors = new Set();

  function reportError(kind) {
    if (reportedErrors.has(kind) || typeof window.gtag !== "function") return;
    reportedErrors.add(kind);
    try {
      window.gtag("event", "web_runtime_error", {
        error_kind: kind,
        web_release: release,
        page_location: window.location.origin + window.location.pathname,
        page_referrer: ""
      });
    } catch {
      // Never let reporting an error interrupt another user action.
    }
  }

  window.addEventListener("error", (event) => {
    if (!(event instanceof ErrorEvent) || !event.filename) return;
    try {
      if (new URL(event.filename).origin === window.location.origin) reportError("script_error");
    } catch {
      // An invalid or unavailable source URL cannot identify a first-party error.
    }
  });
  window.addEventListener("unhandledrejection", () => reportError("unhandled_promise"));

  function browserDetails() {
    const agent = navigator.userAgent || "";
    const browser = [
      [/\b(?:Edg|EdgA|EdgiOS)\/(\d+)/, "Edge"],
      [/\b(?:Firefox|FxiOS)\/(\d+)/, "Firefox"],
      [/\b(?:Chrome|CriOS)\/(\d+)/, "Chrome"],
      [/\bVersion\/(\d+).*\bSafari\//, "Safari"]
    ].map(([pattern, label]) => {
      const match = pattern.exec(agent);
      return match ? `${label} ${match[1]}` : null;
    }).find(Boolean) ?? "不明";
    const os = [
      [/\b(?:CPU (?:iPhone )?OS|iPhone OS) (\d+)/, "iOS"],
      [/\bAndroid (\d+)/, "Android"],
      [/\bWindows NT \d+/, "Windows"],
      [/\bMac OS X/, "macOS"],
      [/\bLinux\b/, "Linux"]
    ].map(([pattern, label]) => {
      const match = pattern.exec(agent);
      return match ? [label, match[1]].filter(Boolean).join(" ") : null;
    }).find(Boolean) ?? "不明";
    return { browser, os };
  }

  const includeEnvironment = document.getElementById("support-environment");
  const contact = document.getElementById("support-email");
  if (includeEnvironment && contact) {
    const address = contact.getAttribute("href");
    const { browser, os } = browserDetails();
    const diagnostic = `\n\n--- 動作環境 ---\nサービス: ひとり防犯ボイス Web\nリリース: ${release}\nOS: ${os}\nブラウザ: ${browser}`;
    const prefill = () => {
      const body = "お問い合わせ内容を入力してください。" + (includeEnvironment.checked ? diagnostic : "");
      contact.href = `${address}?subject=${encodeURIComponent("ひとり防犯ボイス Webへのお問い合わせ")}&body=${encodeURIComponent(body)}`;
    };
    includeEnvironment.addEventListener("change", prefill);
    prefill();
  }

  const notice = document.getElementById("service-announcements");
  if (!notice) return;

  async function showAnnouncements() {
    try {
      const response = await fetch(policyPath, {
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout?.(4000)
      });
      if (!response.ok) return;
      const policy = await response.json();
      if (policy?.schemaVersion !== 1 || policy.app !== "voiceguard" || !Array.isArray(policy.announcements)) return;

      const now = Date.now();
      const list = notice.querySelector("ul");
      for (const announcement of policy.announcements.slice(0, 20)) {
        if (!announcement || !["all", "web"].includes(announcement.audience)) continue;
        const starts = Date.parse(announcement.startsAt);
        const ends = Date.parse(announcement.endsAt);
        if (!(starts <= now && now < ends)) continue;
        const { title, message } = announcement;
        if (typeof title !== "string" || !title.trim() || title.length > 100
          || typeof message !== "string" || !message.trim() || message.length > 600) continue;

        const item = document.createElement("li");
        const heading = document.createElement("strong");
        heading.textContent = title;
        const description = document.createElement("p");
        description.textContent = message;
        item.append(heading, description);
        list.append(item);
      }
      notice.hidden = list.children.length === 0;
    } catch {
      // Announcements should never interrupt playback.
    }
  }

  void showAnnouncements();
})();
