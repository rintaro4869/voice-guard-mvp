// Only /start and /start/ call this handler. Locale URLs stay static.
import { makeLocalePolicy } from './voiceguard-locale.mjs';
function makeEntry(policy){
  return function onRequest({request}){
    const url=new URL(request.url);
    const h={'X-Robots-Tag':'noindex','Cache-Control':'private, no-store, max-age=0','CDN-Cache-Control':'no-store','Vary':'Accept-Language, Cookie','Referrer-Policy':'no-referrer'};
    if(!['/start','/start/'].includes(url.pathname))return new Response(null,{status:404,headers:h});
    if(request.method!=='GET' && request.method!=='HEAD')return new Response(null,{status:405,headers:{...h,Allow:'GET, HEAD'}});
    const prefs={};
    for(const item of (request.headers.get('Cookie')||'').slice(0,4096).split(';')){
      const m=/^\s*(vg_ui|vg_voice|vg_first)=([A-Za-z-]{2,10})\s*$/.exec(item);
      if(m)prefs[m[1]]=m[2];
    }
    const choice=policy.resolve({country:request.cf?.country,header:request.headers.get('Accept-Language'),ui:prefs.vg_ui,voice:prefs.vg_voice,first:prefs.vg_first});
    const region=String(request.cf?.country||'').toUpperCase();
    const suffix=Object.hasOwn(policy.countries,region)?region:'XX';
    const route=choice.path+(choice.path.includes('#')?'&':'#')+'auto='+suffix+(choice.voiceSource==='manual'?'&fixed=1':'');
    return new Response(null,{status:302,headers:{...h,Location:route}});
  }
}
export const onRequest = makeEntry(makeLocalePolicy());
