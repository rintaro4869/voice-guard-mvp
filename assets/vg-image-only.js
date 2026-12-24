/* Sole CTA: unaltered official linked image. No tracking, no simulated load or click. */
(() => {
  for(const box of document.querySelectorAll('aside.vg-image-pr')) {
    const into=box.querySelector('.vg-image-creative'), template=box.querySelector('template');
    const start=Date.parse(box.dataset.start), end=Date.parse(box.dataset.end);
    let token=0, mounted=false, timer;
    const allowed=()=>Date.now()>=start && Date.now()<end &&
      (box.dataset.mode==='first-party-licensed'||(box.dataset.mode==='consented-external' &&
       typeof window.vgAffiliateImageConsent==='function' && window.vgAffiliateImageConsent(box.dataset.placement)===true));
    const hide=()=>{token++; box.hidden=true; into.replaceChildren();mounted=false};
    function sync() {
      let ok=false; try {ok=allowed()} catch{} if(!ok){hide();return}
      if(mounted)return;
      mounted=true;const t=++token, fragment=template.content.cloneNode(true);
      const img=fragment.querySelector('a img'), anchor=fragment.querySelector('a');
      if(!img||!anchor){hide();return}
      function ready(){
        if(t!==token)return;let yes=false;try{yes=allowed()}catch{}
        if(yes && img.naturalWidth>=44 && img.naturalHeight>=44)box.hidden=false;else hide();
      }
      img.addEventListener('load',ready,{once:true});img.addEventListener('error',()=>{if(t===token)hide()},{once:true});
      into.append(fragment);if(img.complete)ready();
    }
    function clock(){clearTimeout(timer);sync();const now=Date.now(),next=[start,end].filter(x=>x>now).sort((a,b)=>a-b)[0];if(next)timer=setTimeout(clock,Math.min(2147483646,Math.max(10,next-now+1)))}
    into.addEventListener('click',e=>{let ok=false;try{ok=allowed()}catch{}if(box.hidden||!ok){e.preventDefault();hide()}},true);
    for(const name of ['pageshow','vg:affiliate-image-consent-change'])window.addEventListener(name,clock);
    document.addEventListener('visibilitychange',clock);clock();
  }
})();
