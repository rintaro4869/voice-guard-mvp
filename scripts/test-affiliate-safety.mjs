import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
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
test('no live affiliate data; existing placements are now ordinary untagged retail search links',()=>{
  assert.deepEqual(catalog, {});
  for(const [page,count,groups] of [['recommend-buzzer',5,3],['recommend-intercom',2,2]]){
    const html=read(page+'.html');
    const anchors=[...html.matchAll(/<a [^>]*href="(https:\/\/search\.rakuten\.co\.jp\/[^"]+)"[^>]*>[^<]+<\/a>/g)];
    assert.equal(anchors.length,count);
    assert.equal((html.match(/通常の商品検索（報酬なし）/g)||[]).length,groups);
    assert.doesNotMatch(html,/data-aff-key=|a\.r10\.to|hb\.afl\.rakuten\.co\.jp|広告（PR）/);
    for(const [,href] of anchors){
      const u=new URL(href);assert.equal(u.hostname,'search.rakuten.co.jp');
      assert.ok(u.pathname.startsWith('/search/mall/'));assert.equal(u.search,'');assert.equal(u.hash,'');
    }
  }
  assert.doesNotMatch(read('index.html'),/data-aff-key=/);
  const home=read('index.html'), privacy=read('privacy.html'), disclosure=read('disclosure.html');
  if(!home.includes('id="vg-hid-direct-card"')){
    assert.doesNotMatch(home,/hb\.afl\.rakuten\.co\.jp/);
    assert.match(disclosure,/現在、Webの商品アフィリエイトリンクの掲載を停止しています/);
    assert.match(privacy,/現在、Webの商品アフィリエイトリンクの掲載を停止/);
  }else{
    const localFixture=process.env.VG_EXPLICIT_LOCAL_QA==='1'&&!process.env.CI;
    const gate=JSON.parse(read('hid-affiliate-release.json'));
    const urls=[...home.matchAll(/href="(https:\/\/hb\.afl\.rakuten\.co\.jp\/[^"]+)"/g)];
    assert.equal((home.match(/id="vg-hid-direct-card"/g)||[]).length,1); assert.equal(urls.length,1);
    assert.ok(gate.state==='on'||gate.state==='off');
    if(gate.state==='on'){
      assert.ok(gate.mode==='verified'||(localFixture&&gate.mode==='qa'));assert.equal(gate.outbound_disabled,true);
      assert.equal(gate.scope,'hid-gdeta-home-v1');assert.ok(Date.parse(gate.expires_at)>Date.parse(gate.issued_at));
      assert.ok(Date.parse(gate.expires_at)-Date.parse(gate.issued_at)<=86400000);
    }
    const u=new URL(urls[0][1].replaceAll('&amp;','&'));assert.ok(u.pathname.endsWith('/_RTLink171304'));
    assert.equal(u.searchParams.get('pc'),'https://item.rakuten.co.jp/auc-tradingtrade/gdeta/');
    assert.match(home,/src="\/assets\/vg-home-[0-9a-f]{20}\.js" integrity="sha256-/);
    assert.match(home,/src="\/assets\/vg-hid-direct-[0-9a-f]{20}\.js" integrity="sha256-/);
    // The card has no dismiss button; the optional footer preference remains functional.
    const card=home.match(/<aside id="vg-hid-direct-card"[\s\S]*?<\/aside>/)[0];
    assert.doesNotMatch(card,/<button\b|vg-hid-dismiss/);
    assert.match(card,/<span class="vg-hid-pr">広告・PR<\/span>/);
    assert.doesNotMatch(card,/購入で運営者に報酬が入ることがあります/);
    assert.match(home,/<a href="\.\/disclosure">広告掲載方針<\/a>/);
    assert.match(disclosure,/リンク先での購入等により、運営者が成果報酬を受け取る場合があります/);
    assert.match(home,/<details id="vg-aff-preference"[\s\S]*?<input type="checkbox" id="vg-aff-toggle">/);
    const activeScript=home.match(/src="\/(assets\/vg-hid-direct-([0-9a-f]{20})\.js)" integrity="sha256-([^"]+)"/);
    const runtime=read(activeScript[1]); const digest=createHash('sha256').update(runtime).digest();
    assert.equal(digest.toString('hex').slice(0,20),activeScript[2]);
    assert.equal(digest.toString('base64'),activeScript[3]);
    assert.doesNotMatch(runtime,/vg-hid-dismiss/);
    assert.match(runtime,/vg_hid_affiliate_display_pref_v2/);
    assert.match(runtime,/toggle.addEventListener\('change',\(\)=>saveDisplay\(toggle.checked\)\)/);
    assert.match(disclosure,/日本語トップページの「広告・PR」と表示した商品枠に限り/);
    assert.match(disclosure,/商品比較ページの通常の楽天市場検索リンクは対象外です/);
    assert.match(privacy,/表示・クリックを当サイトのアクセス解析には送りません/);
    assert.match(privacy,/通常の商品検索リンクからは成果報酬を受け取りません/);
  }
});
test('no active placements means no affiliate catalog request, events or bindings',()=>{
  let requests=0,events=0;
  const window={gtag:()=>events++};
  const document={readyState:'complete',querySelectorAll:()=>[]};
  vm.runInNewContext(read('assets/affiliate.js'),{window,document,URL,fetch:()=>{requests++;throw Error()}});
  assert.equal(requests,0);assert.equal(events,0);
});
test('the CTA records one first-party aff_click even while catalog fetch is pending; paid URLs are not transmitted',async()=>{
  const events=[], bindings=[], attrs={'data-aff-key':'rakuten_buzzer_primary','data-slot':'compare','data-item':'buzzer','data-network':'rakuten',href:testHref};
  const anchor={getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v,addEventListener:(n,fn)=>bindings.push(fn)};
  let finish;
  const window={location:new URL('https://local.invalid/recommend-buzzer?mt_from=private'),gtag:(...x)=>events.push(x)};
  const document={readyState:'complete',querySelectorAll:()=>[anchor]};
  vm.runInNewContext(read('assets/affiliate.js'),{window,document,URL,fetch:()=>new Promise(done=>finish=done)});
  assert.equal(bindings.length,1);bindings[0](); // Synthetic function, no navigation or network event.
  finish({ok:true,json:async()=>({rakuten_buzzer_primary:sample})});await new Promise(r=>setImmediate(r));
  assert.equal(bindings.length,1);assert.equal(attrs.href,sample.url);
  assert.equal(events.length,1);assert.equal(events[0][1],'aff_click');
  assert.doesNotMatch(JSON.stringify(events),/https?:|private|fixture-base/);
});
