import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {makeLocalePolicy} from '../lib/voiceguard-locale.mjs';
import {renderDoorGuide,entryLinks,revision as doorRevision} from './i18n/door-guides.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const read=async name=>readFile(path.join(root,name),'utf8');
const check=process.argv.includes('--check');
const outputs=new Map();
const output=(name,data)=>{if(outputs.has(name))throw new Error('Duplicate output '+name);outputs.set(name,data)};
const {pages,guides,date,levels}=JSON.parse(await read('scripts/i18n/voiceguard.json'));
const {paths}=makeLocalePolicy(),locales=Object.keys(paths);
const ids=Object.keys(pages.en.lines),publicOrigin='https://voiceguardhitoribouhan.pages.dev';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jsString=obj=>JSON.stringify(obj).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026');
const dir=lang=>lang==='ar'?'rtl':'ltr';
const attr=lang=>'lang="'+lang+'" dir="'+dir(lang)+'"';
const alternate=locales.concat('x-default').map(k=>'<link rel="alternate" hreflang="'+k+'" href="'+publicOrigin+paths[k==='x-default'?'en':k]+'" />').join('\n');
const jsonLD=obj=>'<script type="application/ld+json">'+jsString(obj)+'</script>';
const tag=(name,content)=>'<meta name="'+name+'" content="'+esc(content)+'" />';
const og=(name,content)=>'<meta property="og:'+name+'" content="'+esc(content)+'" />';
const assertJSON = (test, message) => { if(!test)throw new Error(message) }
const iconData = {ja:'日本語',en:'English',ko:'한국어','zh-Hans':'简体中文',hi:'हिन्दी',es:'Español',fr:'Français',ar:'العربية','pt-BR':'Português',id:'Indonesia',bn:'বাংলা',ru:'Русский'};
const rev='20261214a';

const marks={
  globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.15" ry="9.5"/><path d="M2.6 12h18.8"/>',
  chev:'<path d="m5 9 7 7 7-7" stroke-width="2.6"/>',
  pin:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 22.7C10 20.1 3.5 13.4 3.5 9.5a8.5 8.5 0 1 1 17 0c0 3.9-6.5 10.6-8.5 13.2ZM12 12.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 1 0 0 6.5Z"/>',
  play:'<path stroke="none" fill="currentColor" d="M4.1 3.5c0-1.38 1.45-2.14 2.64-1.45l14.14 8.41a1.8 1.8 0 0 1 0 3.08L6.74 21.95c-1.19.69-2.64-.07-2.64-1.45z"/>',
  stop:'<rect width="20" height="20" x="2" y="2" rx="2.4" fill="currentColor" stroke="none"/>',
  sound:'<path fill="currentColor" stroke="none" d="M2.1 7.5h3.5l5.15-4.35A1 1 0 0 1 12.4 4v16a1 1 0 0 1-1.65.84L5.6 16.5H2.1a1.1 1.1 0 0 1-1.1-1.1V8.6a1.1 1.1 0 0 1 1.1-1.1Z"/><path d="M15.6 7.8a6 6 0 0 1 0 8.4M18.7 4.6a10.6 10.6 0 0 1 0 14.8" stroke-width="2.35"/>',
  close:'<path d="M4.5 4.5 19.5 19.5M19.5 4.5 4.5 19.5" stroke-width="2.45"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.8"/>'
};
const icon=id=>'<svg class="'+id+'Icon '+(id==='chev'?'chev':'')+'" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" focusable="false" aria-hidden="true">'+marks[id]+'</svg>';


const commonHead='<link rel="stylesheet" href="/assets/global/voiceguard-'+rev+'.css" />\n<script defer src="/assets/global/voiceguard-'+rev+'.js"></script>';
const liteScript='<script defer src="/assets/global/en-lite.js"></script>';
const iconPath='/assets/icons/voiceguard-app-icon.png';
const mediaUrl=publicOrigin+'/assets/icons/icon-512.png';
const resources = JSON.parse(await read('scripts/i18n/en-guides.json'));
const doorGuides = JSON.parse(await read('scripts/i18n/door-guides.json'));
const markets=JSON.parse(await read('scripts/i18n/markets.json'));
const marketGuides=Object.values(markets).flatMap(m=>m.articles);
const marketLinks=(k,skip='')=>[guides[k],...markets[k].articles].filter(g=>g&&g.slug!==skip)
  .map(g=>'<p class="vg-guide"><a href="/'+g.slug+'">'+esc(g.h1)+'</a></p>').join('');
function guideFor(k,g){
  const m=markets[k],p=pages[k],href=paths[k];
  const sections=g.sections.map(([h,...lines])=>'<h2>'+esc(h)+'</h2>'+lines.map(t=>'<p>'+esc(t)+'</p>').join('')).join('');
  const replies=g.replies.map(([id,reason])=>{
    assertJSON(ids.includes(id),'Unknown audio line '+id);
    return '<section class="vg-case"><h3>'+esc(p.lines[id])+'</h3><p>'+esc(reason)+'</p>'+
      '<a class="vg-deep" href="'+href+'#vg-scene" data-phrase-link="'+id+'">'+esc(m.tryLine)+' · '+esc(p.lines[id])+'</a></section>';
  }).join('');
  return head(k,true,{...g,home:m.back,published:'2026-12-15',updated:'2026-12-15'})+
    '<main class="vgui vg-article" id="content"><header class="vg-top"><a href="'+href+'">'+logo+'</a>'+globe(k)+'</header>'+
    '<article class="vg-info"><nav class="vg-trail"><a href="'+href+'">'+esc(m.back)+'</a> / '+esc(g.label)+'</nav>'+
    '<h1>'+esc(g.h1)+'</h1><p class="vg-deck">'+esc(g.deck)+'</p><p class="vg-credit">VoiceGuard · <time datetime="2026-12-15">2026-12-15</time></p>'+
    sections+'<h2>'+esc(p.buttons[5])+'</h2>'+replies+'<p><a class="vg-primary" href="'+href+'">'+esc(m.back)+'</a></p>'+
    '<h2>'+esc(m.related)+'</h2>'+marketLinks(k,g.slug)+disclosure(k)+'</article></main>'+footer(k,true)+picker(k)+'</body></html>\n';
}
function marketMetrics(k){
  const m=markets[k],p=pages[k];
  return '<aside class="vg-info" data-vg-metrics data-base="'+paths[k]+'" data-on="'+esc(m.on)+'" data-off="'+esc(m.off)+'" hidden style="margin:1rem auto;max-width:42rem;padding:0 1rem;font-size:.9rem;overflow-wrap:anywhere">'+
    '<strong>'+esc(m.analytics)+'</strong> · <output aria-live="polite"></output>'+
    '<p>'+esc(m.notice)+' <a href="/privacy#web-languages">'+esc(p.privacy)+'</a></p>'+
    '<button type="button" data-allow style="padding:.7rem 1rem">'+esc(m.allow)+'</button> '+
    '<button type="button" data-deny style="padding:.7rem 1rem">'+esc(m.deny)+'</button>'+
    '</aside><script defer src="/assets/global/en-metrics.js"></script>';
}
const moreLinks = (skip='') => [guides.en,...resources].filter(g=>g.slug!==skip)
  .map(g=>'<p class="vg-guide"><a href="/'+g.slug+'">'+esc(g.h1)+'</a></p>').join('');
function englishArticle(g) {
  const sections=g.sections.map(([heading,...body])=>
    '<h2>'+esc(heading)+'</h2>'+body.map(t=>'<p>'+esc(t)+'</p>').join('')).join('');
  const examples=g.replies.map(([id,reason])=>{
    assertJSON(ids.includes(id),'Unknown audio line');
    return '<section class="vg-case"><h3>'+esc(pages.en.lines[id])+'</h3><p>'+esc(reason)+'</p>'+
      '<a class="vg-deep" href="/en#vg-scene" data-phrase-link="'+id+'">Find “'+esc(pages.en.lines[id])+'” in the player</a></section>';
  }).join('');
  return head('en',true,g)+'<main class="vgui vg-article" id="content"><header class="vg-top"><a href="/en">'+logo+'</a>'+globe('en')+'</header>'+
    '<article class="vg-info"><nav class="vg-trail" aria-label="Breadcrumb"><a href="/en">Voice player</a> / '+esc(g.label)+'</nav>'+
    '<h1>'+esc(g.h1)+'</h1><p class="vg-deck">'+esc(g.intro)+'</p><p class="vg-credit">VoiceGuard · <time datetime="'+g.updated+'">'+g.updated+'</time></p>'+
    sections+'<h2>Hear the replies in three voices</h2><p>Follow a link to find the line, then tap it to play. Opening the player won’t start any sound.</p>'+
    examples+'<p>'+esc(g.end)+'</p><p><a class="vg-primary" href="/en">Try the English voice player</a></p>'+
    '<h2>Related guides</h2>'+moreLinks(g.slug)+disclosure('en')+'</article></main>'+footer('en',true)+picker('en')+'</body></html>\n';
}
function head(lang,guide=false,g=guides[lang]){
 const page=pages[lang];
 const url=publicOrigin+(guide?'/'+g.slug:paths[lang]),title=guide?g.title:page.title,description=guide?g.desc:page.description;
 const site={'@type':'WebSite','@id':publicOrigin+'/#website',url:publicOrigin+'/',name:'VoiceGuard'};
 const publisher={'@type':'Organization',name:'VoiceGuard',url:publicOrigin+'/',logo:{'@type':'ImageObject',url:mediaUrl}};
 const entity=guide?{'@type':'Article',headline:g.h1,description,url,inLanguage:lang,datePublished:g.published||date,dateModified:g.updated||date,
   mainEntityOfPage:{'@type':'WebPage','@id':url},author:publisher,publisher}
 :{'@type':'WebApplication',name:'VoiceGuard',alternateName:title,description,url,inLanguage:lang,applicationCategory:'UtilitiesApplication',operatingSystem:'Web',image:mediaUrl,offers:{'@type':'Offer',price:'0',priceCurrency:'USD'},featureList:page.situations,browserRequirements:'JavaScript, HTML5 audio'};
 const pageData={'@context':'https://schema.org','@graph':[site,{'@type':'WebPage','@id':url,name:title,url,inLanguage:lang,description,isPartOf:{'@id':site['@id']},mainEntity:{'@id':url+'#content'}},{...entity,'@id':url+'#content'}]};
 if(guide)pageData['@graph'].push({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:g.home,item:publicOrigin+paths[lang]},{'@type':'ListItem',position:2,name:g.label,item:url}]});
 return ['<!doctype html>','<html '+attr(lang)+'>','<head>','<meta charset="utf-8" />',tag('viewport','width=device-width, initial-scale=1, viewport-fit=cover'),tag('referrer','strict-origin'),
  '<title>'+esc(title)+'</title>',tag('description',description),'<link rel="canonical" href="'+url+'" />',guide?'':alternate,tag('robots','index,follow,max-image-preview:large'),tag('theme-color','#edf9f1'),
  '<link rel="icon" type="image/png" href="/assets/icons/icon-192.png" />','<link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png" />',
  og('site_name','VoiceGuard'),og('type',guide?'article':'website'),og('locale',page.loc),og('title',title),og('description',description),og('url',url),og('image',mediaUrl),og('image:alt','VoiceGuard'),
  tag('twitter:card','summary'),tag('twitter:title',title),tag('twitter:description',description),tag('twitter:image',mediaUrl),
  jsonLD(pageData),lang!=='ja'?commonHead.split('\n')[0]+(guide?liteScript:''):commonHead,'</head>','<body class="vgbody" data-page="'+(guide?'guide':'player')+'">'].filter(Boolean).join('\n');
}
const logo='<div class="vg-logo" lang="en" dir="ltr"><img src="'+iconPath+'" alt="" width="42" height="42" />VoiceGuard</div>';
function globe(k){return '<button type="button" class="vg-globe vg-white" aria-haspopup="dialog" data-vg="ui" aria-label="'+esc(pages[k].ui[5]+' · '+pages[k].name)+'">'+icon('globe')+'<bdi lang="'+k+'" class="'+(iconData[k].length>8?'vg-longname':'')+'">'+esc(iconData[k])+'</bdi>'+icon('chev')+'</button>'}
function nav(k,article=false){
 const pp=pages[k];
 return '<nav class="vg-languages" aria-label="'+esc(pp.menu)+'"><h2>'+esc(pp.menu)+'</h2><div>'+
 locales.map(c=>'<a href="'+paths[c]+'" '+attr(c)+' hreflang="'+c+'"'+(c===k&&!article?' aria-current="page"':'')+'>'+esc(pages[c].name)+'</a>').join('\n')+'</div></nav>';
}
function phr(k,id){return esc(pages[k].lines[id])}
function button(action,attr,txt,extra=''){return '<button type="button" data-vg="'+action+'" class="vg-'+attr+'" '+extra+'>'+txt+'</button>'}
function surface(k){
 const p=pages[k],t=p.ui,n=k==='ja'?2:3;
 const main='h2';
 const line=id=>'<div class="vg-line">'+button('select','reply',phr(k,id),'data-id="'+id+'"')+button('short','sound',icon('sound'),'data-id="'+id+'" aria-label="'+esc(t[2]+' · '+p.name+' · '+p.lines[id])+'"')+'</div>';
 const initial='<div class="vg-wave" aria-hidden="true">'+levels[k+'/0/okidoki'].map(v=>'<i style="height:'+v+'%"></i>').join('')+'</div>';
 return '<section class="vg-scene" id="vg-scene" aria-label="VoiceGuard">'+
 '<div class="vg-screen"><div class="vg-top">'+logo+globe(k)+'</div>'+
 '<div class="vg-auto" id="vg-located" hidden>'+icon('pin')+'<span></span></div>'+
 '<'+main+' class="vg-title">'+esc(t[0])+'</'+main+'>'+
 '<div class="vg-card vg-player"><div class="vg-type"><strong>'+esc(t[1])+'</strong>'+
 button('voice','pickvoice vg-white','<bdi lang="'+k+'">'+esc(iconData[k])+'</bdi>'+icon('chev'),'aria-haspopup="dialog" aria-label="'+esc(t[1]+' · '+p.name)+'"')+'</div>'+
 '<div class="vg-voices" role="group" aria-label="'+esc(t[1])+'">'+Array.from({length:n},(_,j)=>button('variant','variant','ABC'[j],'data-n="'+j+'" aria-pressed="'+(j===0)+'"')).join('')+'</div>'+
 '<div class="vg-quote">'+button('phrases','words',phr(k,'okidoki'),'aria-haspopup="dialog" title="'+esc(t[7])+'"')+'<p class="vg-translation" hidden></p></div>'+
 initial+'<div class="vg-playbar">'+button('play','play',icon('play')+'<span>'+esc(t[2])+'</span>','aria-pressed="false"')+
 button('stop','stop vg-white',icon('stop')+esc(p.buttons[0]))+'</div><p hidden role="alert" class="vg-fault"></p><p role="status" class="vg-sr"></p></div>'+
 '<div class="vg-card vg-more"><'+(k==='ja'?'h3':'h2')+' class="vg-replies">'+esc(t[3])+'</'+(k==='ja'?'h3':'h2')+'><div id="vg-quick">'+line('dotira')+line('hai')+'</div>'+
 button('phrases','all',esc(p.more)+icon('chev'),'aria-haspopup="dialog"')+'</div></div></section>';
}
function picker(k){
 const p=pages[k];return '<dialog '+(markets[k]?'data-display="'+esc(p.ui[5])+'" data-help="'+esc(p.consent)+'" data-reset="'+esc(p.reset)+'" data-browser="'+esc(p.buttons[1])+'" ':'')+'class="vgui" id="vg-picker" aria-labelledby="vg-picktitle"><div class="vg-sheet"><div class="vg-pickhead"><h2 id="vg-picktitle">'+esc(p.menu)+'</h2>'+button('cancel','cancel',icon('close'),'aria-label="'+esc(p.ui[8])+'"')+'</div><div id="vg-menu"></div></div></dialog>';
}
function qa(t,items){return '<section class="vg-faq"><h2>'+esc(t)+'</h2>'+items.map(([q,a])=>'<details><summary>'+esc(q)+'</summary><p>'+esc(a)+'</p></details>').join('\n')+'</section>'}
function how(p){return '<h2>'+esc(p.how)+'</h2><ol>'+p.steps.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ol>'}
function intro(k){const p=pages[k];return '<h2>'+esc(p.head)+'</h2><p>'+esc(p.intro)+'</p>'}
function disclosure(k){const p=pages[k];return '<p class="vg-note">'+esc(p.notice)+' '+esc(p.consent)+'</p>'}
function entry(k){return '<div class="vg-entry">'+button('start','region',icon('pin')+esc(pages[k].entry))+'</div>'}
const enMetrics = `<aside class="vg-info" data-vg-metrics hidden style="margin:1rem auto;max-width:42rem;padding:0 1rem;font-size:.9rem">
  <strong>Optional analytics</strong> · <output aria-live="polite"></output>
  <p>Allow Google Analytics cookies on these English pages to measure visits, first playback and link clicks? We save your choice on this device. You can change it here at any time. <a href="/privacy#web-languages">Privacy</a></p>
  <button type="button" data-allow style="padding:.7rem 1rem">Allow analytics</button>
  <button type="button" data-deny style="padding:.7rem 1rem">Turn off analytics</button>
</aside><script defer src="/assets/global/en-metrics.js"></script>`;
function footer(k,article=false){const p=pages[k];return (k==='en'?enMetrics:markets[k]?marketMetrics(k):'')+'<footer class="vg-info">'+nav(k,article)+entry(k)+'<p class="vg-foot"><a href="'+paths[k]+'">VoiceGuard</a><a href="/privacy#web-languages">'+esc(p.privacy)+'</a></p></footer>'}
function articleLink(k){if(k==='en')return moreLinks();if(markets[k])return marketLinks(k);const g=guides[k];return g?'<p class="vg-guide"><a href="/'+g.slug+'">'+esc(g.h1)+'</a></p>':''}
function examples(k){const p=pages[k];return '<h2>'+esc(p.buttons[5])+'</h2><dl class="vg-examples">'+['okidoki','dotira','shoushou'].map((id,j)=>'<dt>'+esc(p.situations[j])+'</dt><dd>'+button('choose','ex',phr(k,id),'data-id="'+id+'"')+'</dd>').join('')+'</dl><details class="vg-more-ex"><summary>'+esc(p.ui[7])+'</summary><ul>'+ids.map(id=>'<li>'+button('choose','ex',phr(k,id),'data-id="'+id+'"')+'</li>').join('')+'</ul></details>'}
const appLabels = {
  en: 'View on the App Store',
  ko: 'App Store에서 보기',
  'zh-Hans': '在 App Store 中查看',
  hi: 'App Store पर देखें',
  es: 'Ver en el App Store',
  fr: 'Voir sur l’App Store',
  ar: 'عرض في App Store',
  'pt-BR': 'Ver na App Store',
  id: 'Lihat di App Store',
  bn: 'App Store-এ দেখুন',
  ru: 'Открыть в App Store'
};
function withTabs(k, html) {
  const head = `<style>
.vg-ready .vg-console,.vg-ready .vg-jatop,.vg-ready .hero-actions,.vg-ready .hero .note,.vg-ready .vg-jalaunch,.vg-ready .hero .meta,.vg-ready main.container>section:nth-of-type(-n+5){display:none!important}
.vg-ready .vg-shell{display:block!important;max-width:760px;margin:auto}
#voiceguard-tabs{position:relative;display:block;width:100%;z-index:1}
.vg-ready body{margin:0;padding-top:0}
.vg-info a.vg-app-promo{display:flex;align-items:center;gap:12px;padding:14px 16px;margin:16px 0 24px;border:1px solid #cadbea;border-radius:16px;background:#f2f7fc;color:#124e89;text-align:start;line-height:1.5;overflow-wrap:anywhere}
.vg-app-promo img{border-radius:11px;flex:none}
.vg-app-promo strong{display:inline-block;color:#102f4a}
</style><script defer src="/assets/global/tabs15.js"></script>`;
  assertJSON(appLabels[k], 'Missing App Store label for '+k);
  const promo = `<a class="vg-app-promo" href="https://apps.apple.com/app/id6803588933" target="_blank" rel="noopener noreferrer"><img src="/assets/icons/voiceguard-app-icon.png" width="48" height="48" alt="" loading="lazy"><span><strong dir="ltr">VoiceGuard · iPhone</strong><br>${esc(appLabels[k])}</span></a>`;
  const heading = k==='en' ? '<h1 style="font-size:1.5rem;line-height:1.25">Answer the door with a male voice</h1>' : '<h1 style="font-size:1.5rem;line-height:1.25">'+esc(pages[k].ui[0])+'</h1>';
  return html.replace('</head>',head+liteScript+'</head>')
    .replace(/(<body[^>]*>)/,'$1<div id="voiceguard-tabs"></div>')
    .replace('<div class="vg-info vg-notes">', '$&'+(k==='en'?heading+promo:promo+heading));
}
function localeHTML(k){
 const page=pages[k];return head(k)+'\n<main class="vgui vg-shell" id="content"><div class="vg-console">'+surface(k)+'</div><div class="vg-info vg-notes">'+intro(k)+examples(k)+articleLink(k)+entryLinks(doorGuides,k)+how(page)+qa(page.faq,page.questions)+disclosure(k)+'</div></main>'+
 footer(k)+picker(k)+'</body></html>\n';
}
function articleHTML(k){
 const p=pages[k],g=guides[k],base=paths[k];
 const target=(id,s)=>'<a class="vg-deep" href="'+base+'#vg-scene" data-phrase-link="'+id+'">'+esc(s)+'</a>';
 return head(k,true)+'\n<main class="vgui vg-article" id="content"><header class="vg-top"><a href="'+base+'">'+logo+'</a>'+globe(k)+'</header>'+
 '<article class="vg-info"><nav class="vg-trail" aria-label="'+esc(g.home)+'"><a href="'+base+'">'+esc(g.home)+'</a> / '+esc(g.label)+'</nav>'+
 '<h1>'+esc(g.h1)+'</h1><p class="vg-deck">'+esc(g.deck)+'</p>'+
 '<p class="vg-credit">'+esc(g.by)+' · '+esc(g.date)+' <time datetime="'+(g.updated||date)+'">'+(g.updated||date)+'</time></p>'+
 '<h2>'+esc(g.b1)+'</h2>'+g.choices.map(([h,id,s])=>'<section class="vg-case"><h3>'+esc(h)+'</h3><p>'+esc(s)+'</p>'+target(id,g.jump+' · '+p.lines[id])+'</section>').join('')+
 '<h2>'+esc(g.b2)+'</h2><ol>'+g.steps.map(([h,s])=>'<li><strong>'+esc(h)+'</strong><p>'+esc(s)+'</p></li>').join('')+'</ol>'+
 '<h2>'+esc(g.b3)+'</h2><p>'+esc(g.note)+'</p><h2>'+esc(g.b4)+'</h2><p>'+esc(g.mixed)+'</p><p><a href="'+base+'#vg-scene" data-voice-link="'+g.mix+'">'+esc(g.tryMix)+'</a></p>'+
 qa(g.faq,g.questions)+(k==='en'?moreLinks(g.slug):marketLinks(k,g.slug))+'<p><a class="vg-primary" href="'+base+'">'+esc(g.back)+'</a></p>'+disclosure(k)+'</article></main>'+footer(k,true)+picker(k)+'</body></html>\n';
}

function section(old,key,anchor,fragment,before=false){
  const open='<!-- vg:'+key+' -->',close='<!-- /vg:'+key+' -->';
  const one=old.indexOf(open),two=old.indexOf(close);
  const marked=open+'\n'+fragment+'\n'+close;
  if(one!==-1||two!==-1){
    assertJSON(one!==-1&&one<two&&one===old.lastIndexOf(open)&&two===old.lastIndexOf(close),'Invalid block '+key);
    return old.slice(0,one)+marked+old.slice(two+close.length);
  }
  assertJSON(old.includes(anchor)&&old.indexOf(anchor)===old.lastIndexOf(anchor),'Expected one Japanese anchor for '+key);
  return old.replace(anchor,()=>before?marked+'\n'+anchor:anchor+'\n'+marked);
}

function japanese(source){
  const p=pages.ja;
  source=source.replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*"/g,
    (_,prefix)=>prefix+esc(p.description)+'"');
  const top='<div class="vgui vg-jatop"><a id="vg-suggest" lang="en" href="/en" hidden>Open in English</a>'+globe('ja')+'</div>';
  const open='<div class="vgui vg-jalaunch">'+button('open','open',icon('globe')+esc(p.more),'aria-haspopup="dialog"')+'</div>';
  const overlay='<dialog id="vg-japanese" class="vgui" aria-label="'+esc(p.buttons[3])+'"><div class="vg-jaclose">'+button('dismiss','dismiss',icon('close')+esc(p.ui[8]))+'</div>'+surface('ja')+'</dialog>';
  const links='<section class="vgui vg-info vg-jainfo">'+intro('ja')+entry('ja')+how(p)+qa(p.faq,p.questions)+disclosure('ja')+nav('ja')+'<p><a href="/privacy#web-languages">'+esc(p.privacy)+'</a></p></section>';
  let html=section(source,'langs-head','</head>',alternate+'\n'+commonHead,true);
  html=section(html,'door-guides','<h2>使い方と再生トラブル</h2>\n<ul class="list">',entryLinks(doorGuides,'ja'));
  html=section(html,'langs-switch','<header class="hero">',top);
  html=section(html,'langs-all','<p class="note web-first-note">今すぐ試すなら、このままWeb版をお使いいただけます。</p>',open);
  html=section(html,'langs-info','</main>',links,true);
  html=section(html,'langs-dialog','</body>',overlay+picker('ja'),true);
  return html;
}
function privacyPage(source){
  const text='<div id="web-languages">\n'+
  '  <h3>言語の自動判定と保存</h3>\n'+
  '  <p>共通の入口（/start）では、Cloudflareが接続元のIPアドレスから推定する国・地域とブラウザの言語設定を使い、表示と音声を選びます。GPSやマイクの許可は不要です。通信環境によっては、推定した国が現在地と異なることがあります。各言語のページを直接開いた場合は、そのURLの言語を表示します。</p>\n'+
  '  <p>手動で選んだ表示言語・再生言語・ブラウザ言語を優先する設定は、同じブラウザのCookie（vg_ui、vg_voice、vg_first）を使って最長90日間保存し、次に共通の入口を開いたときに使います。この設定に氏名、音声、正確な位置情報は含まれません。地球儀のメニューから「自動に戻す」を選ぶと、これらの設定を消去できます。</p>\n'+
  '  <div lang="en"><h3>Language selection on the web</h3>\n'+
  '  <p>At /start, VoiceGuard uses Cloudflare’s country estimate from your internet connection and your browser language preferences to choose a page and a voice. This estimate can be inaccurate. No GPS or microphone access is needed. A direct link to a language page keeps that display language.</p>\n'+
  '  <p>When you choose a display language, a voice language or the browser language option, first-party preference cookies (vg_ui, vg_voice and vg_first) can remember those choices for up to 90 days for future visits to /start. They contain no name, voice recording or precise location. Use “Reset to automatic” in the globe menu to clear them.</p></div>\n</div>';
  return section(source,'language-privacy','<h2>Webサイトについて</h2>',text);
}
function sitemap(source){
  const newPaths=doorGuides.map(g=>'/'+g.slug);
  const added=[...locales.filter(k=>k!=='ja').map(k=>paths[k]),...[...Object.values(guides),...resources,...marketGuides].map(g=>'/'+g.slug),...newPaths];
  const update=source.replace(/(<loc>[^<]+<\/loc>\s*<lastmod>)(\d{4}-\d{2}-\d{2})(<\/lastmod>)/g,(all,pre,day,suf)=>
    pre.startsWith('<loc>'+publicOrigin+'/</loc>')?pre+doorRevision+suf:
    ['/guide','/blog-okihai-security'].some(path=>pre.startsWith('<loc>'+publicOrigin+path+'</loc>'))?
      pre+'2026-12-16'+suf:['/faq','/android-intercom-voice','/ios-intercom-voice'].some(path=>pre.startsWith('<loc>'+publicOrigin+path+'</loc>'))?
      pre+'2026-12-15'+suf:pre.startsWith('<loc>'+publicOrigin+'/privacy</loc>')?pre+date+suf:all);
  const lines=added.map(url=>'  <url>\n    <loc>'+publicOrigin+url+'</loc>\n    <lastmod>'+(url==='/en'||newPaths.includes(url)?doorRevision:'2026-12-15')+'</lastmod>\n  </url>').join('\n');
  return section(update,'international','</urlset>',lines,true);
}
assertJSON(locales.length===12&&Object.keys(pages).length===12&&ids.length===9&&Object.keys(levels).length===315&&/^\d{4}-\d\d-\d\d$/.test(date),'Language data incomplete');
const client={};
for(const k of locales){
  const p=pages[k];
  assertJSON(p&&p.entry&&p.ui.length===10&&p.buttons.length===6&&p.steps.length===3&&p.situations.length===3&&p.questions.length>=2&&ids.every(id=>p.lines[id]),'Invalid copy '+k);
  for(let n=0;n<(k==='ja'?2:3);n++)for(const id of ids){
    const row=levels[k+'/'+n+'/'+id];
    assertJSON(row&&row.length===31&&row.every(v=>Number.isFinite(v)&&v>=0&&v<=100),'Waveform '+k+' '+n+' '+id);
  }
  client[k]={name:p.name,short:iconData[k],lines:p.lines,ui:p.ui,buttons:p.buttons,reset:p.reset,retry:p.retry,consent:p.consent};
  if(k!=='ja')output(paths[k].slice(1)+'.html',withTabs(k,localeHTML(k)));
  if(guides[k]){
    const g=guides[k];
    assertJSON(g.choices.every(([,id])=>ids.includes(id))&&locales.includes(g.mix)&&/^[a-z0-9-]+$/.test(g.slug),'Article '+k);
    output(g.slug+'.html',articleHTML(k));
  }
}
const js='(()=>{\n"use strict";\n'+makeLocalePolicy.toString()+'\nconst marks='+jsString(marks)+';\nconst icon='+icon.toString()+';\nconst pages='+jsString(client)+';\nconst levels='+jsString(levels)+';\n'+await read('scripts/i18n/player.js')+'\n})();\n';
output('assets/global/voiceguard-'+rev+'.js',js);
for(const [key,m] of Object.entries(markets)){
  for(const g of m.articles){
    assertJSON(g.slug.startsWith(key.toLowerCase()+'-') && /^[a-z0-9-]+$/.test(g.slug),'Invalid slug');
    output(g.slug+'.html',guideFor(key,g));
  }
}
for(const g of resources)output(g.slug+'.html',englishArticle(g));
for(const g of doorGuides)output(g.slug+'.html',renderDoorGuide(g,{pages,levels,publicOrigin,enMetrics,doorGuides}));
output('index.html',japanese(await read('index.html')).replace('「9つのセリフと外国語の音声」を開き、','地球儀をタップして、'));
output('privacy.html',privacyPage(await read('privacy.html')));
output('sitemap.xml',sitemap(await read('sitemap.xml')));
for(const [name,content] of outputs){
  if(check){
    assertJSON(await read(name)===content,'Run node scripts/render-languages.mjs to refresh '+name);
  }else{
    const dest=path.join(root,name);
    await mkdir(path.dirname(dest),{recursive:true});
    await writeFile(dest,content,'utf8');
  }
}
console.log((check?'Verified ':'Generated ')+outputs.size+' web outputs for '+locales.length+' languages and '+(Object.keys(guides).length+resources.length+marketGuides.length+doorGuides.length)+' articles.');
