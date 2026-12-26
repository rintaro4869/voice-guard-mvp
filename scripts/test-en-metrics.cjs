const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/../assets/global/en-metrics.js','utf8');
function boot(path='/en',choice=null,block=false,base="/en",dnt='0'){
 const listeners={},scripts=[],els={};
 function target(){return {addEventListener(k,f){this[k]=f}}}
 const panel={dataset:{base},querySelector:k=>els[k]=target()};
 const window=target(),document=Object.assign(target(),{referrer:'https://example.com/private?secret=test',querySelector:k=>k==='[data-vg-metrics]'?panel:null,createElement:()=>({}),head:{appendChild:s=>scripts.push(s)}});
 vm.runInNewContext(src,{window,document,navigator:{globalPrivacyControl:block,doNotTrack:dnt},URL,URLSearchParams,localStorage:{getItem:()=>choice,setItem:(k,v)=>choice=v},location:{origin:'https://example.com',pathname:path,search:'?utm_source=medium&phrase=secret&voice=private&utm_medium=secret'}});
 return {doc:document,scripts,yes:els['[data-allow]'].click,no:els['[data-deny]'].click,events:()=>Array.from(window.dataLayer||[]).filter(a=>a[0]==='event').map(a=>a[1]),payload:()=>JSON.stringify(window.dataLayer)};
}
test('opt in, sanitized URL, successful play once, withdrawal',()=>{
 const b=boot();b.doc['vg:playing']();assert.equal(b.scripts.length,0);b.yes();b.doc['vg:playing']();b.doc['vg:playing']();
 const click=()=>b.doc.click({target:{closest:()=>({matches:()=>true,href:'https://apps.apple.com/app/id6803588933'})}});
 click();b.no();click();assert.deepEqual(b.events(),['page_view','vg_first_play','app_store_cta_click']);assert.doesNotMatch(b.payload(),/secret|private/);assert.match(b.payload(),/utm_source=medium/);
});
test('guide and global privacy control',()=>{
 const g=boot('/en-apartment-intercom-delivery','yes');g.doc.click({target:{closest:()=>({origin:'https://example.com',pathname:'/en'})}});
 assert.deepEqual(g.events(),['page_view','vg_guide_to_player']);assert.equal(boot('/en','yes',true).scripts.length,0);
});
const markets=JSON.parse(fs.readFileSync(__dirname+'/i18n/markets.json','utf8'));
for(const lang of ['en',...Object.keys(markets)]){
 const base='/'+lang.toLowerCase();
 test(lang+' playback is prospective, optional, private and deduplicated',()=>{
  for(const path of [base,base+'/']){
   const b=boot(path,'no',false,base);
   b.doc['vg:playing']();
   assert.deepEqual(b.events(),[]);
   b.yes();
   assert.deepEqual(b.events(),['page_view']);
   b.doc['vg:playing'](); b.doc['vg:playing']();
   assert.deepEqual(b.events(),['page_view','vg_first_play']);
   assert.doesNotMatch(b.payload(),/secret|private|#|line=|voice=|phrase=/);
   for(const blocked of [boot(path,'yes',true,base),boot(path,'yes',false,base,'1')]){
    blocked.yes();blocked.doc['vg:playing']();
    assert.deepEqual(blocked.events(),[]);assert.equal(blocked.scripts.length,0);
   }
  }
 });
}
for (const [lang,m] of Object.entries(markets)) {
 const base='/'+lang.toLowerCase();
 test(lang+' consent, playback and article links',()=>{
  const b=boot(base,null,false,base);
  assert.equal(b.scripts.length,0);
  b.yes(); b.doc['vg:playing'](); b.doc['vg:playing'](); b.no();
  assert.deepEqual(b.events(),['page_view','vg_first_play']);
  for (const article of m.articles) {
   const path='/'+article.slug;
   const g=boot(path,'yes',false,base);
   g.doc.click({target:{closest:()=>({origin:'https://example.com',pathname:base})}});
   assert.deepEqual(g.events(),['page_view','vg_guide_to_player']);
   assert.equal(boot(path,'yes',true,base).scripts.length,0);
  }
 });
}
