(() => {
  'use strict';
  const panel = document.querySelector('[data-vg-metrics]');
  if (!panel) return;
  const id = 'G-H89773GKW0';
  const base = panel.dataset?.base||'/en';
  const key = 'vg_'+base.slice(1)+'_metrics_v1';
  const block = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  const guide = location.pathname.replace(/\/$/, '') !== base;
  const page = guide ? (location.pathname === '/en-apartment-intercom-delivery' ? 'delivery_guide' : (base==='/en'?'english_guide':'guide')) : 'player';
  const url = new URL(location.origin + location.pathname);
  const query = new URLSearchParams(location.search);
  const tags = {
    utm_source: ['medium','reddit','youtube','instagram','tiktok','pinterest','producthunt','substack'],
    utm_medium: ['organic_social','referral','newsletter','video'],
    utm_campaign: ['us_door_replies']
  };
  for (const [name, allowed] of Object.entries(tags)) {
    const value = query.get(name);
    if (allowed.includes(value)) url.searchParams.set(name, value);
  }
  let ref = '';
  try { ref = new URL(document.referrer).origin + '/'; } catch {}
  let enabled = false;
  let started = false;
  let played = false;
  const status = panel.querySelector('output');
  const allow = panel.querySelector('[data-allow]');
  const deny = panel.querySelector('[data-deny]');
  function getChoice() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function configure(choice) {
    enabled = !block && choice === 'yes';
    window['ga-disable-' + id] = !enabled;
    allow.hidden = enabled || block;
    deny.hidden = block || choice === 'no';
    status.textContent = enabled ? (panel.dataset?.on||'Analytics on.') : (panel.dataset?.off||'Analytics off.');
    if (!enabled || started) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('js', new Date());
    window.gtag('config',id,{
      page_location:url.href, page_referrer:ref, send_page_view:false,
      allow_google_signals:false, allow_ad_personalization_signals:false
    });
    event('page_view');
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(script);
  }
  function event(name) {
    if (enabled) window.gtag('event',name,{send_to:id,page_location:url.href,page_referrer:ref,vg_page:page});
  }
  function save(choice) {
    try { localStorage.setItem(key,choice); } catch {}
    configure(choice);
  }
  allow.addEventListener('click',()=>save('yes'));
  deny.addEventListener('click',()=>save('no'));
  window.addEventListener('storage',e=>{if (e.key === key || e.key === null) configure(getChoice());});
  document.addEventListener('vg:playing',()=>{
    if (!enabled || guide || played) return;
    played = true;
    event('vg_first_play');
  });
  document.addEventListener('click',e=>{
    const link = e.target.closest?.('a[href]');
    if (!link) return;
    if (guide && link.origin === location.origin && link.pathname === base) event('vg_guide_to_player');
    if (!guide && link.matches('.vg-app-promo') && link.href === 'https://apps.apple.com/app/id6803588933') event('app_store_cta_click');
  },{passive:true});
  configure(getChoice());
  // Keep all nine replies and the iPhone link ahead of the optional preference.
  // Reuse the translated notice and both choices without creating another form.
  const heading = !guide && document.querySelector('.vg-notes > h2');
  const title = panel.querySelector('strong');
  if (heading && title && status && !block) {
    const settings = document.createElement('details');
    settings.className = 'vg-metrics-settings';
    const summary = document.createElement('summary');
    summary.append(title, ' · ', status);
    panel.removeAttribute('style');
    panel.classList.remove('vg-info');
    const choices = document.createElement('div');
    choices.append(allow, deny);
    panel.replaceChildren(panel.querySelector('p'), choices);
    settings.append(summary, panel);
    heading.before(settings);
  }
  panel.hidden = false;
})();
