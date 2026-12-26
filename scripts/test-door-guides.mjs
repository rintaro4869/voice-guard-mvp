import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {revision} from './i18n/door-guides.mjs';

const read = f => readFile(new URL('../'+f,import.meta.url),'utf8');
const guides = JSON.parse(await read('scripts/i18n/door-guides.json'));
const {pages,levels} = JSON.parse(await read('scripts/i18n/voiceguard.json'));
const origin = 'https://voiceguardhitoribouhan.pages.dev';
const sitemap = await read('sitemap.xml');
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

test('five distinct guides with direct incoming links and fixed locale',async()=>{
  assert.equal(new Set(guides.map(g=>g.slug)).size,5);
  for (const g of guides) {
    const url = origin + '/' + g.slug;
    const html = await read(g.slug+'.html');
    const player = await read(g.lang==='en'?'en.html':'index.html');
    assert(player.includes('href="/'+g.slug+'"'));
    assert.equal(sitemap.split('<loc>'+url+'</loc>').length,2);
    assert(sitemap.split('<loc>'+url+'</loc>')[1].trim().startsWith('<lastmod>'+revision+'</lastmod>'));
    assert(html.includes('lang="'+g.lang+'"'));
    assert(html.includes('rel="canonical" href="'+url+'"'));
    assert(html.includes('href="'+(g.lang==='en'?'/en':'/')+'" class="header-link"'));
    assert(!html.includes('href="/start'));
    assert(html.includes('href="https://apps.apple.com/app/id6803588933"'));
    assert.equal(html.includes('data-vg-metrics'),g.lang==='en');
    assert(!html.includes('autoplay'));
    if(g.lang==='en') assert.doesNotMatch(html,/[\u3041-\u30fa\u4e00-\u9fa5]/);
    for(const [slug] of g.related) assert(html.includes('href="/'+slug+'"'));
  }
});

test('article schema describes the displayed article and real 1200 × 630 artwork',async()=>{
  for(const g of guides) {
    const html = await read(g.slug+'.html');
    const ld=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    const [article,breadcrumbs]=ld['@graph'];
    assert.equal(article['@type'],'Article');
    assert.equal(article.headline,g.h1);
    assert.equal(article.description,g.desc);
    assert.equal(article.mainEntityOfPage,origin+'/'+g.slug);
    assert.equal(breadcrumbs.itemListElement.at(-1).item,article.mainEntityOfPage);
    const image=article.image[0];
    assert(html.includes('property="og:image" content="'+image+'"'));
    const png=await readFile(new URL('..'+new URL(image).pathname,import.meta.url));
    assert.equal(png.readUInt32BE(16),1200);
    assert.equal(png.readUInt32BE(20),630);
    assert(png.length<250000);
  }
});

test('each player, fallback and 31-bar waveform points at the correct language and recording',async()=>{
  for (const g of guides) {
    const html=await read(g.slug+'.html');
    const audio=[...html.matchAll(/data-audio="([^"]+)"[\s\S]+?<svg [^>]*class="wave"[^>]*>(.+?)<\/svg>/g)];
    assert(audio.length>0);
    for(const [,file,bars] of audio) {
      const [,voice,id] = file.match(/^\/assets\/audio\/(young_polite|young_blunt|en\/[abc])\/([a-z]+)\.mp3$/);
      const jp=g.lang==='ja';
      assert.equal(voice.startsWith('young_'),jp);
      const v=jp?['young_polite','young_blunt'].indexOf(voice):'abc'.indexOf(voice.at(-1));
      const key=[g.lang,v,id].join('/');
      assert(html.includes(esc(pages[g.lang].lines[id])));
      assert(html.includes('<audio controls preload="none" src="'+file+'"'));
      assert.deepEqual([...bars.matchAll(/height="(\d+)"/g)].map(m=>Number(m[1])),levels[key]);
      assert((await readFile(new URL('..'+file,import.meta.url))).length>200);
    }
  }
});

test('blind comparison hides voice types until reveal',async()=>{
  const html=await read('intercom-voice-samples.html');
  const [before,after]=html.split('<div id="answer" hidden');
  assert.doesNotMatch(before,/丁寧な声|淡々とした声/);
  assert.match(before,/声A[\s\S]*声B[\s\S]*data-reveal/);
  assert.match(after,/<b>A<\/b>丁寧な声[\s\S]*<b>B<\/b>淡々とした声/);
});

test('all delivery note combinations are distinct, printable and available without JS',async()=>{
  for (const g of guides.filter(g=>g.mode==='note')) {
    const html=await read(g.slug+'.html');
    const notes=g.notes.flat();
    assert.equal(g.choices[0][1].length*g.choices[1][1].length,notes.length);
    assert.equal(new Set(notes).size,notes.length);
    const noJS=html.match(/<noscript>([\s\S]*?)<\/noscript>/)[1];
    for(const note of notes.slice(1))assert(noJS.includes(esc(note)));
    assert(html.includes('id="delivery-note">'+esc(notes[0])+'</p>'));
    assert(html.includes('data-print'));
    assert(html.includes('data-copy="delivery-note"'));
  }
  const js=await read('assets/door/guide-1226.js');
  assert.doesNotMatch(js,/localStorage|sessionStorage|fetch\(|getUserMedia|sendBeacon|innerHTML|location[.](search|href)/);
  assert((await read('assets/door/guide-1226.css')).includes('@media print'));
});

test('only equivalent delivery guides advertise one another, and each locale links to its own player',async()=>{
  const notes=guides.filter(g=>g.mode==='note');
  for(const g of guides) {
    const html=await read(g.slug+'.html');
    const tags=[...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)];
    assert.deepEqual(tags.map(m=>[m[1],m[2]]),g.mode==='note'?notes.map(n=>[n.lang,origin+'/'+n.slug]):[]);
    const beforeArticle=html.split('<div class="tools">')[1].split('</div>')[0];
    assert(beforeArticle.includes('href="'+(g.lang==='en'?'/en':'/')+'"'));
    assert(beforeArticle.includes('href="https://apps.apple.com/app/id6803588933"'));
    assert.equal(html.match(/<h1>(.+?)<\/h1>/)[1].replaceAll('<wbr>',''),esc(g.h1));
  }
});
