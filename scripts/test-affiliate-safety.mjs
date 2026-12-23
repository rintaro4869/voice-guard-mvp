import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import fs from 'node:fs';
import {inspectEntry, canonicalHealthUrl} from './check-affiliates.mjs';
const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const catalog = JSON.parse(read('assets/affiliate-links.json'));
const src = read('assets/monetization.js');
// Synthetic URLs only. Tests stub fetch and never navigate or send analytics.
const testHref = 'https://a.r10.to/fixture-base';
const sample = {
  key: 'fixture-key', label: 'Fixture', network: 'rakuten',
  primaryUrl: testHref, url: testHref, fallbackUrl: 'https://search.rakuten.co.jp/fixture/',
  status: 'ok'
};
test('no requests to primary, affiliate or fallback, no catalog change when item is unverified',async()=>{
  const prev=global.fetch; let calls=0;global.fetch=()=>{calls++;throw Error()};
  try {for(const item of [sample, {...sample, healthCheckUrl: testHref}, {...sample, status:'using_fallback', url:sample.fallbackUrl}]){
    const result=await inspectEntry(item);assert.equal(result.status,'unverified');
    assert.equal(result.nextUrl,item.url);assert.equal(result.nextStatus,item.status);
  } assert.equal(calls,0);} finally{global.fetch=prev}
});
test('untagged offer allowlist, no redirect follow, no reporting on errors',async()=>{
  for(const input of ['https://a.r10.to/fixture','https://item.rakuten.co.jp/shop/item/?id=X',
    'https://item.rakuten.co.jp/shop/item/#a','https://item.rakuten.co.jp/shop/../x','https://hb.afl.rakuten.co.jp/a/b'])
    assert.equal(canonicalHealthUrl(input),'');
  const valid='https://item.rakuten.co.jp/fixture/item-1/';
  assert.equal(canonicalHealthUrl(valid),valid);
  const before=global.fetch; const requests=[];
  global.fetch=async(u,o)=>{requests.push([u,o.redirect]);return new Response('',{status:302,headers:{Location:testHref}})};
  try{const r=await inspectEntry({...sample,healthCheckUrl:valid});assert.deepEqual(requests,[[valid,'manual']]);assert.equal(r.status,'needs_review')}
  finally{global.fetch=before}
});
test('entry report accepts authored tuple only; no raw affiliate URL, click label or duplicate stream',()=>{
  for(const [q,expected] of [['mt_from=safety-plan&mt_slot=hub_category_buzzer&mt_kind=internal_compare','safety-plan'],
    ['mt_from=secret-value&mt_slot=private-details&mt_kind=internal_compare',''],['mt_from=constructor&mt_slot=toString&mt_kind=constructor','']]){
    const w={location:new URL('https://localhost/recommend-buzzer?'+q)};
    vm.runInNewContext(src,{window:w,document:{readyState:'loading',addEventListener(){}},URL,URLSearchParams});
    assert.equal(w.vgReadMonetizationEntry().from,expected);
  }
  assert.match(src,/if \(isAffiliate\) return;/);
  assert.doesNotMatch(read('assets/affiliate.js'),/\bdestination:|\blink_label:/);
});
test('existing merchant artifact matches its catalog and clear PR appears before each placement',()=>{
  for(const [page,count] of [['recommend-buzzer',5],['recommend-intercom',2]]){
    const html=read(page+'.html');let n=0;
    for(const section of html.split('<section ').slice(1)){
      const anchors=[...section.matchAll(/<a [^>]*href="([^"]*)"[^>]*data-aff-key="([^"]+)"[^>]*>/g)];
      if(!anchors.length)continue;
      assert.ok(section.indexOf('広告（PR）')>=0&&section.indexOf('広告（PR）')<section.indexOf(anchors[0][0]));
      for(const [,href,key] of anchors){assert.equal(href,catalog[key].primaryUrl);n++}
    }
    assert.equal(n,count);
  }
  assert.doesNotMatch(read('index.html'),/data-aff-key=/);
});
test('the CTA records one first-party aff_click even while catalog fetch is pending; paid URLs are not transmitted',async()=>{
  const events=[], bindings=[], attrs={'data-aff-key':'rakuten_buzzer_primary','data-slot':'compare','data-item':'buzzer','data-network':'rakuten',href:testHref};
  const anchor={getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v,addEventListener:(n,fn)=>bindings.push(fn)};
  let finish;
  const window={location:new URL('https://local.invalid/recommend-buzzer?mt_from=private'),gtag:(...x)=>events.push(x)};
  const document={readyState:'complete',querySelectorAll:()=>[anchor]};
  vm.runInNewContext(read('assets/affiliate.js'),{window,document,URL,fetch:()=>new Promise(done=>finish=done)});
  assert.equal(bindings.length,1);bindings[0](); // Synthetic function, no navigation or network event.
  finish({ok:true,json:async()=>catalog});await new Promise(r=>setImmediate(r));
  assert.equal(bindings.length,1);assert.equal(attrs.href,catalog.rakuten_buzzer_primary.url);
  assert.equal(events.length,1);assert.equal(events[0][1],'aff_click');
  assert.doesNotMatch(JSON.stringify(events),/https?:|private|fixture-base/);
});
