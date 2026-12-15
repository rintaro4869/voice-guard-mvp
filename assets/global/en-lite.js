(() => {
  const lang=document.documentElement.lang;
  const board = document.querySelector('#voiceguard-tabs');
  if (board && !document.documentElement.classList.contains('vg-ready')) {
    const fallback = document.createElement('script');
    fallback.src = '/assets/global/voiceguard-20261214a.js';
    document.head.appendChild(fallback);
    return;
  }
  const dialog = document.querySelector('#vg-picker');
  const links = document.querySelectorAll('footer a[hreflang]');
  const locales = new Set(Array.from(links, a => a.hreflang));
  function remember(k,v) {
    document.cookie = 'vg_'+k+'='+v+'; Path=/start; Max-Age='+(v?7776000:0)+'; SameSite=Lax; Secure';
  }
  function automatic(device) {
    remember('ui',''); remember('first',device?'device':'');
    if (!device) remember('voice','');
    location.assign('/start');
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest?.('a[hreflang]');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
        a.origin!==location.origin || !locales.has(a.hreflang) || a.hreflang===lang) return;
    const q=new URLSearchParams(location.hash.slice(1));
    const v=q.get('voice');
    remember('first',''); remember('ui',a.hreflang);
    if (!q.has('auto') && !q.has('fixed') && !locales.has(v)) remember('voice','');
    if (locales.has(v) || q.has('auto') || q.has('line')) {
      if (q.has('auto') && !locales.has(v)) q.set('voice',lang);
      for (const key of [...q.keys()]) if (!['voice','line','auto','fixed'].includes(key)) q.delete(key);
      e.preventDefault();
      location.assign(a.pathname+'#'+q.toString());
    }
  });
  if (!board && dialog) {
    const menu = dialog.querySelector('#vg-menu');
    dialog.querySelector('h2').textContent=dialog.dataset.display||'Display language';
    const help=document.createElement('p');
    help.textContent=dialog.dataset.help||'Your language choice is saved on this device for up to 90 days.';
    menu.append(help);
    for (const label of [dialog.dataset.reset||'Reset to automatic',dialog.dataset.browser||'Use browser language']) {
      const button=document.createElement('button');
      button.textContent=label;
      button.onclick=()=>automatic(label===(dialog.dataset.browser||'Use browser language'));
      menu.append(button);
    }
    for (const link of links) {
      const item = link.cloneNode(true);
      item.style.cssText = 'display:block;padding:12px 18px;color:#12504a';
      menu.append(item);
    }
  }
  document.querySelectorAll('[data-phrase-link]').forEach(a => {a.hash = 'line=' + a.dataset.phraseLink;});
  document.querySelectorAll('[data-voice-link]').forEach(a => {a.hash = 'voice=' + a.dataset.voiceLink;});
  document.addEventListener('click', e => {
    const btn = e.target.closest?.('button[data-vg]');
    if (!btn) return;
    if (btn.dataset.vg === 'start') automatic(false);
    if (btn.dataset.vg === 'ui' && dialog) dialog.showModal();
    if (btn.dataset.vg === 'cancel' && dialog) dialog.close();
    if (btn.dataset.vg === 'choose' && board) {
      const target = [...board.shadowRoot.querySelectorAll('button[data-line]')]
        .find(b => b.dataset.line === btn.dataset.id && b.getClientRects().length);
      if (!target) return;
      board.shadowRoot.querySelectorAll('[data-focus]').forEach(b => delete b.dataset.focus);
      target.dataset.focus = 'yes';
      target.scrollIntoView({block:'center'});
      target.focus({preventScroll:true});
    }
  });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}),{once:true});
  }
})();