import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { makeLocalePolicy } from '../lib/voiceguard-locale.mjs';

const { paths } = makeLocalePolicy();
const messages = JSON.parse(await readFile(new URL('i18n/contact.json', import.meta.url),'utf8'));
const escape = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const route = lang => lang === 'ja' ? '/contact' : '/contact-' + lang.toLowerCase();

function page(lang, recipient) {
  const m = Object.fromEntries(Object.entries(messages[lang]).map(([k,v]) => [k,escape(v)]));
  const languages = Object.keys(paths).map(tag =>
    `<option lang="${tag}" dir="auto" value="${tag}"${lang === tag ? ' selected' : ''}>${escape(messages[tag].language)}</option>`
  ).join('');
  const copy = (name,label,value='') => `
    <div class="copy-row">
      <label for="copy-${name}">${label}</label>
      <button type="button" data-copy="copy-${name}" aria-label="${m.copy} · ${label}">${m.copy}</button>
      ${name === 'body' ? '<textarea id="copy-body" rows="5" dir="auto" readonly></textarea>' :
        `<input id="copy-${name}" dir="ltr" readonly value="${value}">`}
    </div>`;
  return `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="robots" content="noindex,follow">
  <meta name="referrer" content="no-referrer">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; connect-src 'none'">
  <title>${m.title} · VoiceGuard</title>
  <link rel="stylesheet" href="/assets/contact/form.css">
  <link rel="icon" href="/assets/icons/voiceguard-app-icon.png">
  <script defer src="/assets/contact/form.js"></script>
</head>
<body>
<main>
  <header>
    <a class="back" href="${paths[lang]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7 7 7"/></svg>${m.back}</a>
    <span class="brand" dir="ltr"><img width="24" height="24" alt="" src="/assets/icons/voiceguard-app-icon.png">VoiceGuard</span>
  </header>
  <section aria-labelledby="title">
    <h1 id="title">${m.title}</h1>
    <form id="inquiry" hidden autocomplete="off" novalidate>
      <div class="choices">
        <label>${m.topic}<span class="picker">
          <bdi aria-hidden="true" id="topic-value">${m.question}</bdi>
          <select id="topic">
            <option value="question">${m.question}</option>
            <option value="bug">${m.bug}</option>
            <option value="privacy">${m.privacy}</option>
          </select>
        </span></label>
        <label>${m.reply}<span class="picker">
          <bdi aria-hidden="true" id="reply-value" lang="${lang}">${m.language}</bdi>
          <select id="reply">${languages}</select>
        </span></label>
      </div>
      <label for="message">${m.message}</label>
      <textarea id="message" dir="auto" rows="5" required maxlength="2000" placeholder="${m.placeholder}" aria-describedby="hint error"></textarea>
      <div class="help"><span id="hint">${m.hint}</span><span id="count" dir="ltr">0 / 2000</span></div>
      <p role="alert" id="error" hidden>${m.invalid}</p>
      <label class="diagnostics" hidden>
        <input type="checkbox" id="device">
        <span>${m.include}<small id="summary" dir="ltr"></small></span>
      </label>
      <p class="policy">${m.policy}</p>
      <button class="primary" type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/></svg>${m.compose}</button>
    </form>
    <details id="fallback" hidden>
      <summary>${m.manual}</summary>
      <p id="length" tabindex="-1" hidden>${m.tooLong}</p>
      <p id="notice" role="status" data-success="${m.copied}" data-select="${m.select}"></p>
      ${copy('to',m.to,recipient)}
      ${copy('subject',m.subject)}
      ${copy('body',m.message)}
    </details>
    <div id="simple">
      <p>${m.hint}</p><p>${m.policy}</p>
      <a dir="ltr" href="mailto:${recipient}?subject=${encodeURIComponent('[VoiceGuard]['+lang+'][web][question]')}">${recipient}</a>
    </div>
  </section>
</main>
</body>
</html>
`;
}

// Transform only the build output. Do not rewrite the source articles, affiliate data or sitemap.
export async function buildContact(out) {
  const about = await readFile(join(out,'about.html'),'utf8');
  const recipient = about.match(/href="mailto:([a-z0-9._+-]+@[a-z0-9.-]+)"/i)?.[1];
  if (!recipient) throw Error('Missing public support mailbox');
  const keys = Object.keys(messages.ja).sort().join();
  const linked = new Set();
  for (const lang of Object.keys(paths)) {
    const values = messages[lang];
    if (!values || Object.keys(values).sort().join() !== keys || Object.values(values).some(s => !s.trim())) {
      throw Error('Incomplete contact copy ' + lang);
    }
  }
  const files = await readdir(out);
  const required = new Set([...((await readFile(join(out,'sitemap.xml'),'utf8')).matchAll(/<loc>([^<]+)<\/loc>/g))]
    .map(m => (new URL(m[1]).pathname.slice(1) || 'index') + '.html'));
  for (const file of files.filter(name => name.endsWith('.html'))) {
    const pathname = join(out,file);
    let html = await readFile(pathname,'utf8');
    if (!/<footer\b/i.test(html)) continue;
    const lang = html.match(/<html\b[^>]*\blang="([^"]+)"/i)?.[1];
    if (!Object.hasOwn(paths,lang)) throw Error('Contact locale missing for ' + file);
    const link = `<a data-contact href="${route(lang)}">${escape(messages[lang].link)}</a>`;
    const old = html;
    html = html.replace(/<footer\b[\s\S]*?<\/footer>/i, footer => {
      if (lang === 'ja' && footer.includes('運営者・お問い合わせ')) {
        return footer.replace(/(<a\b[^>]*href="(?:\.\/|\/)about(?:#contact)?">)運営者・お問い合わせ<\/a>/,'$1運営者情報</a> · '+link);
      }
      // Include short guides and legacy footers. Stay outside the optional analytics panel.
      return footer.replace(/(<a href="\/privacy(?:#web-languages)?">[^<]+<\/a>)(\s*<\/p>\s*<\/footer>)$/,link+'$1$2');
    });
    if (html === old || html.split('data-contact href=').length !== 2) throw Error('Invalid footer in '+file);
    linked.add(lang);
    required.delete(file);
    if (file === 'about.html') {
      html = html.replace('最終更新: 2026-10-14','最終更新: 2026-12-27');
      html = html.replace(/(<section[^>]*id="contact"[^>]*>\s*<h2>[^<]*<\/h2>)/,'$1<p><a href="/contact">お問い合わせ・不具合報告を作成</a></p>');
      if (!html.includes('<a href="/contact">お問い合わせ・不具合報告を作成</a>')) throw Error('Contact details missing');
    }
    await writeFile(pathname,html);
  }
  if (required.size) throw Error('Missing footer on '+[...required].join(', '));
  for (const lang of Object.keys(paths)) {
    const file = route(lang).slice(1)+'.html';
    if (!linked.has(lang) || files.includes(file)) throw Error('Invalid contact route '+file);
    await writeFile(join(out,file),page(lang,recipient));
  }
  return linked.size;
}
