import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {makeLocalePolicy} from '../lib/voiceguard-locale.mjs';
import {onRequest} from '../lib/voiceguard-entry.mjs';
const read=rel=>readFile(new URL('../'+rel,import.meta.url),'utf8');
const policy=makeLocalePolicy(), all=policy.list();
const examples=[
  [{country:'JP',languages:['ja-JP']}, 'ja','ja'],
  [{country:'KR',languages:['ja-JP']},'ko','ko'],
  [{country:'US',languages:['ko-KR']},'en','en'],
  [{country:'JP',languages:['en-US'],first:'device'},'en','ja'],
  [{country:'KR',languages:['ja'],first:'device'},'ja','ko'],
  [{country:'US',ui:'ja',voice:'ko'},'ja','ko'],
  [{country:'CA',header:'en;q=0.6, fr-CA;q=0.9'},'fr','fr'],
  [{country:'IN',header:'bn-IN,en;q=0.9'},'bn','bn'],
  [{country:'SG',languages:['zh-SG']},'zh-Hans','zh-Hans'],
  [{country:'ZZ',header:'de-DE,fr-FR;q=0.8'},'fr','fr'],
  [{country:'',languages:['zh-TW','ja']},'ja','ja'],
  [{country:'BR',languages:['es']},'pt-BR','pt-BR'],
  [{country:'ES',ui:'en',voice:'ar'},'en','ar'],
  [{country:'XX',header:'ru;q=0,ja;q=bogus,*;q=0.5'},'en','en'],
  [{country:'T1',languages:[]},'en','en'],
  [{country:'__proto__',ui:'https://example.net',voice:'../../ja'},'en','en'],
  [{country:'',languages:['zh-Hans']},'zh-Hans','zh-Hans'],
  [{country:'id',languages:['id-ID']},'id','id'],
  [{country:'EG',languages:['en-US'],first:'device'},'en','ar']
];
for(const [init,ui,voice] of examples){
  const actual=policy.resolve(init);
  assert.deepEqual([actual.ui,actual.voice],[ui,voice]);
  assert.equal(actual.path,policy.paths[ui]+(voice===ui?'':'#voice='+voice));
}

let count=0;
const options=[...all,undefined];
for(const cc of [...Object.keys(policy.countries),'XX',undefined]){
 for(const first of ['region','device'])for(const lng of [...all,'de-DE','']){
  for(const ui of options)for(const voice of options){
   const result=policy.resolve({country:cc,first,languages:[lng],ui,voice});
   assert(all.includes(result.ui)&&all.includes(result.voice));
   const local=policy.countries[cc]||[],preferred=all.includes(lng)?lng:'';
   const match=local.includes(preferred)?preferred:(local[0]||'');
   const expectedUI=ui||(first==='device'&&preferred)||match||preferred||'en';
   const expectedVoice=voice||match||expectedUI;
   assert.equal(result.ui,expectedUI);
   assert.equal(result.voice,expectedVoice);
   assert.equal(result.path,policy.paths[expectedUI]+(expectedUI===expectedVoice?'':'#voice='+expectedVoice));
   assert(result.path.startsWith('/')&&!result.path.startsWith('//'));
   count++;
  }
 }
}
const simulate=(country,language='',preferences='',path='/start',method='GET')=>onRequest({request:{
 url:'https://example.org'+path,method,cf:country?{country}:undefined,
 headers:new Headers({'Accept-Language':language,'Cookie':preferences})
}});
const cases=[
 ['KR','ko-KR','','/ko#auto=KR'],['JP','en-US','vg_first=device','/en#voice=ja&auto=JP'],
 ['US','en-US','vg_voice=ko; vg_ui=ja','/#voice=ko&auto=US&fixed=1'],['JP','en-Gb','','/#auto=JP'],
 ['US','ja','vg_voice=%2F%2Finvalid; vg_ui=etc','/en#auto=US'],['CA','fr-CA','','/fr#auto=CA'],
 [null,'ko-KR','','/ko#auto=XX'],[null,'','','/en#auto=XX'],['SA','ar-SA','','/ar#auto=SA'],
 ['CN','zh-CN','','/zh-hans#auto=CN'],['BR','pt-BR','','/pt-br#auto=BR'],
 ['US','en','vg_ui=pt-BR','/pt-br#voice=en&auto=US'],['KR','ja','vg_ui=ja; vg_voice=ja','/#auto=KR&fixed=1'],
 ['IN','bn-IN,hi;q=0.9','','/bn#auto=IN'],['XX','zh-Hant-TW,fr;q=0.8','','/fr#auto=XX'],
 ['MX','zh-CN','vg_first=device','/zh-hans#voice=es&auto=MX'],['ZZ','ru-RU','vg_voice=pt-BR','/ru#voice=pt-BR&auto=XX&fixed=1'],
 ['JP','en','vg_ui=en; vg_voice=ja','/en#voice=ja&auto=JP&fixed=1'],
 ['ID','ja','','/id#auto=ID'],['EG','fr','','/ar#auto=EG'],['RU','ja','','/ru#auto=RU'],
 ['IN','','','/hi#auto=IN'],['BD','en','','/bn#auto=BD']
];
let http=0;
for(const [country,header,cookie,location] of cases){
 for(const path of ['/start','/start/','/start?next=https://example.net'])for(const method of ['GET','HEAD']){
  const response=simulate(country,header,cookie,path,method);
  assert.equal(response.status,302);
  assert.equal(response.headers.get('Location'),location);
  assert.match(response.headers.get('Cache-Control'),/no-store/);
  assert.equal(response.headers.get('CDN-Cache-Control'),'no-store');
  assert.equal(response.headers.get('X-Robots-Tag'),'noindex');
  assert.equal(response.headers.get('Set-Cookie'),null);
  http++;
 }
}
assert.equal(simulate('JP','ja','','/start','POST').status,405);
assert.equal(simulate('KR','ko','','/en').status,404);
assert.deepEqual(policy.parseAccept('en;q=0 , ja-JP;q=0.8, ko;q=0.9,fr;q=1.1'),['ko','ja']);

const {pages,guides,levels}=JSON.parse(await read('scripts/i18n/voiceguard.json'));
const sitemap=await read('sitemap.xml'),worker=await read('sw.js');
const routes=JSON.parse(await read('_routes.json'));
assert.deepEqual(routes,{version:1,include:['/start','/start/'],exclude:[]});
const origin='https://voiceguardhitoribouhan.pages.dev';
const indexable=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert(!indexable.includes(origin+'/start'));
assert.equal(new Set(indexable).size,indexable.length);
const metaTexts=new Set();
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let clips=0,references=0;
const assertPage=(html,url,p)=>{
 assert(indexable.includes(url));
 assert(html.includes('<link rel="canonical" href="'+url+'"'));
 assert.equal((html.match(/<h1\b/g)||[]).length,1);
 assert(!/<meta [^>]*name="robots"[^>]*noindex/i.test(html));
 assert(html.includes('<title>'+esc(p.title)+'</title>'));
 assert(html.includes('<meta name="description" content="'+esc(p.description||p.desc)+'"'));
 assert(!metaTexts.has(p.title));metaTexts.add(p.title);
 for(const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(match[1]);
};
assert.equal(all.length,12);
assert.equal(Object.keys(levels).length,315);
assert.equal(Object.keys(guides).length,2);
for(const key of all){
 const page=pages[key],base=policy.paths[key];
 const html=await read(key==='ja'?'index.html':base.slice(1)+'.html');
 assertPage(html,origin+base,page);
 assert(html.includes('<html lang="'+key+'"'));
 if(key==='ar')assert(html.includes('<html lang="ar" dir="rtl">'));
 assert.equal((html.match(/<link rel="alternate" hreflang=/g)||[]).length,13);
 for(const other of [...all,'x-default']){
  const address=policy.paths[other==='x-default'?'en':other];
  assert(html.includes('<link rel="alternate" hreflang="'+other+'" href="'+origin+address+'"'));
  if(other!=='x-default')assert(html.includes('href="'+address+'" lang="'+other+'"'));
  references++;
 }
 assert(!/<(?:audio|source)\b[^>]*autoplay\b/i.test(html));
 assert(html.includes('id="vg-scene"')&&html.includes('id="vg-picker"'));
 assert(html.includes(esc(page.intro))&&html.includes(esc(page.notice)));
 for(const [question,answer] of page.questions)assert(html.includes(esc(question))&&html.includes(esc(answer)));
 assert.equal(Object.keys(page.lines).length,9);
 for(const [id,phrase] of Object.entries(page.lines)){
  if(key!=='ja')assert(html.includes(esc(phrase)));
  for(let i=0;i<(key==='ja'?2:3);i++){
   const folder=key==='ja'?['young_polite','young_blunt'][i]:key.toLowerCase()+'/'+'abc'[i];
   const file='assets/audio/'+folder+'/'+id+'.mp3';
   const statFile=await stat(new URL('../'+file,import.meta.url));
   assert(statFile.isFile()&&statFile.size>200);
   assert.equal(levels[key+'/'+i+'/'+id].length,31);
   assert.equal(simulate('JP','ja','','/'+file).status,404);
   clips++;
  }
 }
 const guide=guides[key];
 if(guide){
  const doc=await read(guide.slug+'.html');
  assertPage(doc,origin+'/'+guide.slug,guide);
  assert(html.includes('href="/'+guide.slug+'"'));
  assert(!doc.includes('rel="alternate" hreflang=')); // Different articles, not literal translations.
  assert(doc.includes('data-voice-link="'+guide.mix+'"'));
  for(const [,id] of guide.choices)assert(doc.includes('data-phrase-link="'+id+'"'));
  assert(doc.includes('"@type":"Article"')&&doc.includes('"@type":"BreadcrumbList"'));
 }
}
const markets=JSON.parse(await read('scripts/i18n/markets.json'));
assert.equal(Object.keys(markets).length,10);
const slugs=new Set();
for(const [key,m] of Object.entries(markets)){
 const base=policy.paths[key];
 const home=await read(base.slice(1)+'.html');
 assert(home.includes('data-base="'+base+'"'));
 assert.equal(m.articles.length,2);
 for(const a of m.articles){
  assert(!slugs.has(a.slug));
  slugs.add(a.slug);
  const doc=await read(a.slug+'.html');
  assertPage(doc,origin+'/'+a.slug,a);
  assert(home.includes('href="/'+a.slug+'"'));
  assert(doc.includes('data-base="'+base+'"') && doc.includes('en-lite.js'));
  assert(doc.includes('<html lang="'+key+'"') && !doc.includes('rel="alternate" hreflang='));
  assert(worker.includes('"/'+a.slug+'"'));
  assert(!doc.includes('undefined') && a.sections.length>=3);
  for(const [id] of a.replies){
   assert(pages[key].lines[id]);
   assert(doc.includes('href="'+base+'#vg-scene" data-phrase-link="'+id+'"'));
  }
 }
}
const extras=JSON.parse(await read('scripts/i18n/en-guides.json'));
for(const article of extras){
 const doc=await read(article.slug+'.html');
 assertPage(doc,origin+'/'+article.slug,article);
 assert((await read('en.html')).includes('href="/'+article.slug+'"'));
 assert(doc.includes('en-lite.js') && doc.includes('data-vg-metrics'));
 for(const [id] of article.replies)assert(doc.includes('data-phrase-link="'+id+'"'));
 assert(worker.includes('/'+article.slug));
}
const faqPage=await read('faq.html');
const faqData=[...faqPage.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .map(m=>JSON.parse(m[1])).find(item=>item['@type']==='FAQPage');
const visible=[...faqPage.matchAll(/<section class="card">\s*<div class="card-head"><h2>([^<]+)<\/h2><\/div>\s*<div class="article">\s*<p>([^<]+)<\/p>/g)];
assert(visible.length>0);
assert.deepEqual(visible.map(m=>[m[1],m[2]]),faqData.mainEntity.map(q=>[esc(q.name),esc(q.acceptedAnswer.text)]));
assert(faqPage.includes(Object.keys(pages.ja.lines).length+'つのセリフ'));
assert.equal(clips,315);
assert.equal(references,156);
for(const url of indexable)assert.equal(simulate('KR','ko','',new URL(url).pathname).status,404);
assert(worker.includes('"/start"'));
assert((await read('privacy.html')).includes('id="web-languages"'));
console.log(JSON.stringify({languages:all.length,articles:Object.keys(guides).length+extras.length+slugs.size,clips,references,permutations:count,simulatedHTTP:http+2,indexable:indexable.length}));
