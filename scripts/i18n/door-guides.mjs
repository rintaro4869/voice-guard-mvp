// These guides are independent pages, not translations of the player.
export const revision = '2026-12-26';
const letters = 'ABC';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const json = obj => JSON.stringify(obj).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
const paths = {
  play: '<path d="M6 4.8Q6 3 7.65 4L20 11Q21.6 12 20 13L7.65 20Q6 21 6 19Z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="5" y="5" width="14" height="14" rx="2.5" fill="currentColor" stroke="none"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 4V3H6Q3 3 3 6v9h1"/>',
  share: '<path d="M12 15V3m-5 5 5-5 5 5M5 11H4v10h16V11h-1"/>',
  printer: '<path d="M6 8V3h12v5M6 17H2V9h20v8h-4M6 14h12v7H6zm12-2h.1"/>',
  audio: '<path d="M3 10v4m4-8v12m5-16v20m5-15v10m4-7v4"/>'
};
function icon(type) {
  return `<svg class="glyph ${type}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${paths[type]}</svg>`;
}

export function entryLinks(guides, lang) {
  return guides.filter(g => g.lang === lang).map(g => {
    const link = `<a href="/${g.slug}">${esc(g.h1)}</a>`;
    return lang === 'ja' ? `<li>${link}</li>` : `<p class="vg-guide">${link}</p>`;
  }).join('');
}

export function renderDoorGuide(g, {pages, levels, publicOrigin, enMetrics, doorGuides}) {
  const ja = g.lang === 'ja';
  const tr = (j, e) => ja ? j : e;
  const base = tr('/', '/en');
  const brand = tr('ひとり防犯ボイス', 'VoiceGuard');
  const canonical = publicOrigin + '/' + g.slug;
  const img = publicOrigin + '/assets/door/' + g.slug + '.png';
  const app = '/assets/icons/voiceguard-app-icon.png';
  const clip = (id, v=0, variant='line', showText=true) => {
    const phrase = pages[g.lang].lines[id];
    const source = ja ? ['young_polite','young_blunt'][v] : 'en/' + 'abc'[v];
    const waveform = levels[g.lang+'/'+v+'/'+id];
    if (!phrase || !source || waveform?.length !== 31) throw Error('Missing voice in '+g.slug);
    const file = `/assets/audio/${source}/${id}.mp3`;
    const letter = letters[v];
    const who = tr('声'+letter,'Voice '+letter);
    const label = tr('再生','Play');
    const wave = waveform.map((n,i)=>`<rect x="${i*6+1}" y="${(100-n)/2}" width="3.8" height="${n}" rx="1.9"/>`).join('');
    return `<div class="clip ${variant}">
  <button type="button" data-audio="${file}" data-label="${esc(who+' · '+phrase)}" aria-label="${esc(label+' '+who+' · '+phrase)}" aria-pressed="false" disabled>
    <span class="sound">${icon('play')}${icon('stop')}</span>
    <span class="clip-text">${showText ? esc(phrase):'<b>'+esc(who)+'</b>'}</span>
    <svg viewBox="0 0 186 100" preserveAspectRatio="none" class="wave" aria-hidden="true">${wave}</svg>
  </button>
  <noscript><p>${esc(who+' · '+phrase)}</p><audio controls preload="none" src="${file}"></audio></noscript>
</div>`;
  };

  const choiceGroup = ([legend, options], index) =>
    `<fieldset><legend>${esc(legend)}</legend><div class="choices">${options.map((s,i)=>
      `<label><input type="radio" name="option${index}" value="${i}"${i===0?' checked':''}><span>${esc(s)}</span></label>`
    ).join('')}</div></fieldset>`;
  const feature = () => {
    if (g.mode === 'listen' || g.mode === 'call') {
      const phrase = pages[g.lang].lines.okidoki;
      const controls = ja ?
        `<button type="button" class="reveal" data-reveal aria-expanded="false" aria-controls="answer" disabled>声のタイプを見る ${icon('arrow')}</button>
        <div id="answer" hidden tabindex="-1"><span><b>A</b>丁寧な声</span><span><b>B</b>淡々とした声</span></div>` :
        '<small>Three AI voices. No mic access needed.</small>';
      return `<p class="phrase">${esc(phrase)}</p>
        <div class="samples">${(ja?[0,1]:[0,1,2]).map(v => clip('okidoki',v,'sample',false)).join('')}</div>${controls}`;
    }
    if (g.mode === 'note') {
      return `<form id="note-form" data-notes="${esc(json(g.notes))}">${g.choices.map(choiceGroup).join('')}</form>
        <p class="note" aria-live="polite" id="delivery-note">${esc(g.notes[0][0])}</p>
        <div class="actions"><button type="button" class="light" data-copy="delivery-note">${icon('copy')}${tr('文をコピー','Copy note')}</button>
        <button type="button" class="ghost" data-print>${icon('printer')}${tr('貼り紙を印刷','Print sign')}</button></div>
        <noscript>${g.notes.flat().slice(1).map(n=>'<p>'+esc(n)+'</p>').join('')}</noscript>`;
    }
    if (g.mode === 'choose') {
      return `<div class="decision">${g.options.map(([q,t,a,id],i)=>`<details name="task"${i===0?' open':''}><summary>${esc(q)}</summary>
        <h3>${esc(t)}</h3><p>${esc(a)}</p>${id?clip(id):'<a href="/okihai-message">配達メモを作る →</a>'}</details>`).join('')}</div>`;
    }
    throw Error('Unknown guide type');
  };
  const examples = {
    listen:[0, ['hai','haai','dotira']], call:[1,['shoushou','dotira','arigatou']], note:[2,['okidoki']]
  }[g.mode];
  const sections = g.sections.map(([title,...lines],i) =>
    `<section><h2>${esc(title)}</h2>${lines.map(p=>'<p>'+esc(p)+'</p>').join('')}
      ${examples?.[0]===i ? '<div class="playlist">'+examples[1].map(id=>clip(id)).join('')+'</div>':''}</section>`
  ).join('\n');
  // Only the printable delivery notes have a matching alternative in both languages.
  const alternate = g.mode === 'note' ? doorGuides.filter(t=>t.mode==='note').map(t=>
    '<link rel="alternate" hreflang="'+t.lang+'" href="'+publicOrigin+'/'+t.slug+'">').join('\n') : '';
  const heading = ja ? esc(g.h1).replace(/^(置き配の返事、|ボイスチェンジャーと|「チャイム不要」)/,'$1<wbr>') : esc(g.h1);
  const structure = {'@context':'https://schema.org','@graph':[
    {'@type':'Article',headline:g.h1,description:g.desc,inLanguage:g.lang,mainEntityOfPage:canonical,image:[img],
      author:{'@type':'Organization',name:brand,url:publicOrigin+base},dateModified:revision},
    {'@type':'BreadcrumbList',itemListElement:[brand,g.h1].map((name,i)=>({
      '@type':'ListItem',position:i+1,name,item:i?canonical:publicOrigin+base
    }))}
  ]};
  const title = esc(g.title), desc = esc(g.desc);
  const ui = { play:tr('再生','Play'), stop:tr('停止','Stop'), retry:tr('再生できませんでした。音声を再度お試しください。','Couldn’t play this clip. Tap to try again.'),
    copied:tr('コピーしました。','Copied.'), select:tr('選択した文を長押ししてコピーしてください。','Press and hold the selected text to copy it.'),
    share:tr('この2つの声、どっちが自然に聞こえる？','Try this on your next delivery.') };
  return `<!doctype html>
<html lang="${g.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${canonical}">
${alternate}
<link rel="icon" href="${app}">
<meta name="theme-color" content="#f8f7f2">
<meta property="og:type" content="article">
<meta property="og:locale" content="${tr('ja_JP','en_US')}">
<meta property="og:title" content="${esc(g.h1)}">
<meta property="og:description" content="${desc}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(g.h1)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/assets/door/guide-1226.css">
<script defer src="/assets/door/guide-1226.js"></script>
<script type="application/ld+json">${json(structure)}</script>
</head>
<body class="${g.mode}" data-ui="${esc(json(ui))}">
<header><a class="brand" href="${base}"><img width="36" height="36" src="${app}" alt="">${brand}</a>
<a href="${base}" class="header-link">${tr('再生画面','Open player')} ${icon('arrow')}</a></header>
<main>
<article>
  <div class="hero">
    <div class="lead"><div class="eyebrow">${icon('audio')}${esc(g.topic)}</div>
      <h1>${heading}</h1><p>${esc(g.intro)}</p></div>
    <div class="panel" aria-labelledby="panel-title" role="region">
      <h2 id="panel-title">${esc(g.feature)}</h2>${feature()}
    </div>
  </div>
  <div class="body">
    <div class="tools">
      <a href="${base}">${tr('9つの返事を聴く','All 9 replies')}</a>
      <a href="https://apps.apple.com/app/id6803588933" rel="noopener noreferrer">${tr('iPhone版','iPhone app')}</a>
      <button type="button" data-share>${icon('share')}${tr('共有','Share')}</button>
      <p id="page-address" hidden>${canonical}</p>
    </div>
    ${sections}
    <p class="byline">${brand} · <time datetime="${revision}">${tr('2026年12月26日','Dec 26, 2026')}</time></p>
    <div class="more"><h2>${tr('ほかの返事も聴いてみる','Need another reply?')}</h2>
    <p>${tr('9つのセリフから選んで、その場で再生できます。','Choose from nine fixed replies and play them through your phone’s speaker.')}</p>
    <a class="primary" href="${base}">${tr('無料で再生画面を開く','Open the free player')} ${icon('arrow')}</a>
    <a class="app" href="https://apps.apple.com/app/id6803588933" rel="noopener noreferrer">${tr('iPhone版をApp Storeで見る','View the iPhone app on the App Store')}</a></div>
    <nav aria-label="${tr('関連記事','Related guides')}"><h2>${tr('あわせて読む','Related guides')}</h2>
      ${g.related.map(([slug,text])=>`<a href="/${slug}">${esc(text)} ${icon('arrow')}</a>`).join('')}
    </nav>
  </div>
</article>
</main>
<footer>${ja?'':enMetrics}
<p><a href="${base}">${brand}</a><a href="/privacy${ja?'':'#web-languages'}">${tr('プライバシー','Privacy')}</a></p>
</footer>
<div class="toast" role="status" aria-live="polite"></div>
</body></html>
`;
}
