(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const form = el('inquiry'), topic = el('topic'), reply = el('reply'), message = el('message');
  const device = el('device'), manual = el('fallback'), notice = el('notice');
  const address = el('copy-to').value;
  const allowed = new Set([...reply.options].map(o => o.value));
  const clean = s => s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();

  // Coarse categories only. Never include the user agent, location, page URL or playback history.
  function environment(ua, platform, touches) {
    const os = /iPhone|iPad|iPod/.test(ua) || (platform === 'MacIntel' && touches > 1) ? 'iOS / iPadOS'
      : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows'
      : /CrOS/.test(ua) ? 'ChromeOS' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : '';
    const browser = /Edg(?:A|iOS)?\//.test(ua) ? 'Edge' : /SamsungBrowser\//.test(ua) ? 'Samsung Internet'
      : /Firefox\/|FxiOS\//.test(ua) ? 'Firefox' : /OPR\//.test(ua) ? 'Opera'
      : /Chrome\/|CriOS\//.test(ua) ? 'Chrome' : /Version\/.*Safari\//.test(ua) ? 'Safari' : '';
    return [os, browser].filter(Boolean).join(' · ');
  }
  const summary = environment(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
  el('summary').textContent = summary;
  device.closest('label').hidden = !summary;
  device.checked = false;
  const buttons = manual.querySelectorAll('[data-copy]');

  function update() {
    const data = clean(message.value);
    const language = allowed.has(reply.value) ? reply.value : document.documentElement.lang;
    const category = ['question', 'bug', 'privacy'].includes(topic.value) ? topic.value : 'question';
    // Show a wrapping, visible label above the native picker for large type.
    el('topic-value').textContent = topic.selectedOptions[0]?.textContent || '';
    el('reply-value').textContent = reply.selectedOptions[0]?.textContent || '';
    el('reply-value').lang = language;
    const subject = '[VoiceGuard][' + language + '][web][' + category + ']';
    const body = data + (data && device.checked && summary ? '\n\n--- VoiceGuard ---\n' + summary : '');
    const valid = !!data && message.value.length <= 2000;
    el('copy-subject').value = subject;
    el('copy-body').value = body;
    for (const button of buttons) {
      if (button.dataset.copy === 'copy-body') button.disabled = !valid;
    }
    el('count').textContent = message.value.length + ' / 2000';
    el('length').hidden = true;
    el('error').hidden = true;
    message.removeAttribute('aria-invalid');
    notice.textContent = '';
    return {subject, body, valid};
  }

  function showManual() {
    manual.open = true;
    el('length').hidden = false;
    el('length').focus();
  }

  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const draft = update();
    if (!draft.valid) {
      el('error').hidden = false;
      message.setAttribute('aria-invalid','true');
      message.focus();
      return;
    }
    let url;
    try {
      url = 'mailto:' + address + '?subject=' + encodeURIComponent(draft.subject) +
        '&body=' + encodeURIComponent(draft.body.replace(/\n/g, '\r\n'));
    } catch { showManual(); return; }
    if (url.length > 1800) { showManual(); return; }
    // Hand off a draft. Only the user can send it.
    window.location.href = url;
  });
  for (const button of buttons) {
    button.addEventListener('click', async () => {
      const field = el(button.dataset.copy);
      if (button.disabled) return;
      try {
        await navigator.clipboard.writeText(field.value);
        notice.textContent = field.labels[0].textContent + ' · ' + notice.dataset.success;
      } catch {
        field.focus();
        field.select();
        notice.textContent = notice.dataset.select;
      }
    });
  }
  update();
  form.hidden = false;
  manual.hidden = false;
  el('simple').hidden = true;
})();
