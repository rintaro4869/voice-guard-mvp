/* First-party licensed photo; the original separate CTA is the only outbound link.
   No advertiser SDK, pixels, external requests, analytics or hidden consent defaults. */
(() => {
  'use strict';
  const box=document.querySelector('aside#vg-hid-direct-card'), setting=document.getElementById('vg-aff-preference'), toggle=document.getElementById('vg-aff-toggle');
  if(!box||!setting||!toggle)return;
  if (document.documentElement.dataset.vgHidClickGuard !== 'home-v1') return;
  const qa=box.dataset.mode==='qa', loopback=location.hostname==='127.0.0.1'||location.hostname==='localhost';
  if(qa?!loopback:box.dataset.mode!=='verified'||location.origin!=='https://voiceguardhitoribouhan.pages.dev')return;
  const current=box.querySelector('.vg-hid-current'), template=box.querySelector('template');
  if(!current||!template)return;
  const key='vg_hid_affiliate_display_pref_v2';
  // Local display preference only, never authentication, tracking, or analytics consent.
  let canRemember=false,displayEnabled=false;
  try {const saved=localStorage.getItem(key);displayEnabled=saved===null||saved==='on';canRemember=true}catch{}
  function saveDisplay(value){
    if(value&&!displayEnabled)failed=false;
    displayEnabled=value;
    try{localStorage.setItem(key,value?'on':'off');canRemember=true}catch{canRemember=false;displayEnabled=false}
    toggle.checked=displayEnabled;sync();
  }
  const after=Date.parse(box.dataset.start), until=Date.parse(box.dataset.end), photo=box.dataset.image;
  const imageSha=box.dataset.sha, linkSha=box.dataset.linkSha;
  const validTime=()=>Date.now()>=after&&Date.now()<until;
  const allowed=()=>{if(!canRemember||!displayEnabled||!validTime()||!allowedByGate())return false;
    try{return typeof window.vgAffiliateImageConsent!=='function'||window.vgAffiliateImageConsent('ja-home-after-app-bridge')===true}catch{return false}};
  let token=0, objectURL, active=false, failed=false, timer, controller;
  let permitUntil=0,checkedAt=0,gateChecking=false,verifyTimer,epoch=0,gateCheckQueued=false;
  const allowedByGate=()=>Date.now()<permitUntil&&Date.now()>=checkedAt;
  async function verifyPermit(){
    if(gateChecking){gateCheckQueued=true;return}gateChecking=true;const generation=epoch;
    // Renew at most every 5 minutes while visible, plus on return. The static gate carries
    // no API keys or Google account identifiers. No ad if the gate is missing or expired.
    try{
      const r=await fetch('/hid-affiliate-release.json',{cache:'no-store',credentials:'omit',mode:'same-origin',redirect:'error'});
      if(!r.ok||new URL(r.url).origin!==location.origin)throw Error('gate unavailable');
      const g=await r.json(),issued=Date.parse(g.issued_at),expires=Date.parse(g.expires_at);
      if(g.schema!==1||g.mode!==(qa?'qa':'verified')||g.state!=='on'||g.scope!=='hid-gdeta-home-v1'||g.photo_sha256!==imageSha||g.outbound_disabled!==true||!(/^[0-9a-f]{64}$/.test(g.receipt_sha256||''))||(!qa&&/^0{64}$/.test(g.receipt_sha256))||!(issued<=Date.now()&&Date.now()<expires&&expires<=issued+86400000&&expires<=until))throw Error('gate invalid');
      if(generation!==epoch)return;
      checkedAt=issued;permitUntil=expires;setting.hidden=false;sync();
    }catch{if(generation===epoch){permitUntil=0;setting.hidden=true;hide()}}
    finally{gateChecking=false;clearTimeout(verifyTimer);if(gateCheckQueued){gateCheckQueued=false;verifyPermit()}else if(document.visibilityState==='visible'&&validTime())verifyTimer=setTimeout(verifyPermit,5*60000)}
  }
  function hide(){token++;box.hidden=true;current.replaceChildren();active=false;controller?.abort();controller=null;if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}}
  async function digest(buf){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),x=>x.toString(16).padStart(2,'0')).join('')}
  const exactDestination='https://item.rakuten.co.jp/auc-tradingtrade/gdeta/';
  function official(anchor){const u=new URL(anchor.getAttribute('href'));return u.origin==='https://hb.afl.rakuten.co.jp'&&u.pathname.endsWith('/_RTLink171304')&&u.searchParams.get('pc')===exactDestination&&u.searchParams.get('link_type')==='text'&&anchor.target==='_blank'&&anchor.rel==='nofollow sponsored noopener'&&anchor.getAttribute('style')==='word-wrap:break-word;'&&anchor.attributes.length===4&&anchor.textContent==='楽天市場でHID屋 充電式防犯ブザーを見る'}
  async function activate(){
    if(active||failed)return;active=true;const t=++token;
    try {
      if(!/^\/assets\/affiliate\/hid-gdeta-[a-f0-9]{16}\.webp$/.test(photo)||!imageSha.startsWith(photo.split('-').pop().split('.')[0]))throw Error('unpinned image');
      if(!crypto.subtle)throw Error('digest unavailable');
      const clone=document.importNode(template.content,true), img=clone.querySelector('img'), anchor=clone.querySelector('a');
      if(!img||!anchor||img.closest('a')||!official(anchor)||await digest(new TextEncoder().encode(anchor.getAttribute('href')))!==linkSha)throw Error('official CTA mismatch');
      if(t!==token||!allowed())return;
      controller=new AbortController();
      const response=await fetch(photo,{method:'GET',mode:'same-origin',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
      if(!response.ok||new URL(response.url).origin!==location.origin||!response.headers.get('Content-Type')?.toLowerCase().startsWith('image/webp'))throw Error('wrong photo response');
      const data=await response.arrayBuffer();
      if(data.byteLength!==4364||await digest(data)!==imageSha)throw Error('photo bytes changed');
      if(t!==token||!allowed())return;
      objectURL=URL.createObjectURL(new Blob([data],{type:'image/webp'}));
      img.src=objectURL;await img.decode();
      if(t!==token||!allowed())return;
      if(img.naturalWidth!==240||img.naturalHeight!==240)throw Error('photo dimensions');
      const originalHref=anchor.getAttribute('href');
      const dismiss=clone.querySelector('.vg-hid-dismiss');
      if(!dismiss)throw Error('missing visible dismiss');
      dismiss.addEventListener('click',()=>{saveDisplay(false);setting.open=true;toggle.focus()});
      function guard(e){if(box.hidden||!allowed()||!official(anchor)||anchor.getAttribute('href')!==originalHref||!img.complete||img.naturalWidth!==240||img.naturalHeight!==240){e.preventDefault();hide()}}
      for(const ev of ['click','auxclick','contextmenu'])anchor.addEventListener(ev,guard,true);
      img.addEventListener('error',()=>{if(t===token){failed=true;hide()}},{once:true});
      current.append(clone);box.hidden=false;
    }catch{if(t===token){failed=true;hide()}}
  }
  function sync(){clearTimeout(timer);setting.hidden=!validTime()||!allowedByGate();if(!allowed())hide();else activate();const n=[after,until,permitUntil].filter(x=>x>Date.now()).sort((a,b)=>a-b)[0];if(n)timer=setTimeout(sync,Math.min(2147483646,Math.max(50,n-Date.now()+20)))}
  setting.hidden=true;toggle.checked=displayEnabled;
  toggle.addEventListener('change',()=>saveDisplay(toggle.checked));
  window.addEventListener('storage',e=>{if(e.key!==key&&e.key!==null)return;try{const v=localStorage.getItem(key);const newValue=v===null||v==='on';if(newValue&&!displayEnabled)failed=false;displayEnabled=newValue;canRemember=true}catch{canRemember=false;displayEnabled=false}toggle.checked=displayEnabled;sync()});
  function resume(){epoch++;permitUntil=0;setting.hidden=true;hide();if(validTime())verifyPermit()}
  window.addEventListener('pageshow',resume);window.addEventListener('vg:affiliate-image-consent-change',sync);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resume();else sync()});
  if(document.readyState==='complete')resume();
})();
