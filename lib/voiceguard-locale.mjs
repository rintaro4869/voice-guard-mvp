export function makeLocalePolicy(){
  const paths = Object.freeze({ja:'/',en:'/en',ko:'/ko','zh-Hans':'/zh-hans',hi:'/hi',es:'/es',fr:'/fr',ar:'/ar','pt-BR':'/pt-br',id:'/id',bn:'/bn',ru:'/ru'});
  const choices = Object.keys(paths);
  const countries = {
    JP:['ja'], KR:['ko'], US:['en'], GB:['en'], AU:['en'], NZ:['en'], IE:['en'], CA:['en','fr'],
    CN:['zh-Hans'], SG:['en','zh-Hans'], IN:['hi','bn','en'], ES:['es'], MX:['es'], CO:['es'],
    PE:['es'], CL:['es'], AR:['es'], FR:['fr'], EG:['ar'], SA:['ar'], AE:['ar','en'],
    MA:['ar','fr'], BR:['pt-BR'], ID:['id'], BD:['bn'], RU:['ru']
  };
  for(const [k,codes] of Object.entries({
    en:'AG BB BS BZ DM GD GH GY JM KE LC MT NG PH SG TT VC ZA ZM ZW',
    es:'BO CR CU DO EC GQ GT HN NI PA PR PY SV UY VE',
    fr:'BJ BF CD CG CI GA GN HT LU MC ML NE SN TG',
    ar:'BH DZ IQ JO KW LB LY OM PS QA SD SY TN YE',
    'pt-BR':'AO CV GW MZ PT ST TL'
  })) for(const cc of codes.split(' ')) if(!Object.hasOwn(countries,cc)) countries[cc]=[k];
  Object.freeze(countries);
  const list = () => [...choices];
  const normalized = (tag) => {
    const t = String(tag || '').trim().toLowerCase().replace(/_/g,'-');
    if(!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(t))return '';
    const base=t.split('-')[0];
    if(base==='zh'){
      if(t.includes('-hant')||(!t.includes('-hans')&&/^zh-(tw|hk|mo)(-|$)/.test(t))) return '';
      return 'zh-Hans';
    }
    if(base==='pt')return 'pt-BR';
    if(base==='in')return 'id';
    return choices.includes(base)?base:'';
  };
  function parseAccept(value){
    return String(value||'').slice(0,1000).split(',').slice(0,32).map((part,i)=>{
      const [lang,...params]=part.trim().split(';');
      let q=1;
      for(const param of params){
        const m=/^\s*q\s*=\s*(0(?:\.[0-9]{0,3})?|1(?:\.0{0,3})?)\s*$/i.exec(param);
        if(!m) return null;
        q=Number(m[1]);
      }
      const tag=normalized(lang);
      return tag && q>0 ? {tag,q,i} : null;
    }).filter(Boolean).sort((a,b)=>b.q-a.q||a.i-b.i).map(v=>v.tag);
  }
  function resolve(opt={}){
    const allowed=list();
    const code=String(opt.country||'').trim().toUpperCase();
    const region=(Object.hasOwn(countries,code)?countries[code]:[]).filter(k=>allowed.includes(k));
    const prefs=(Array.isArray(opt.languages)?opt.languages:parseAccept(opt.header)).map(normalized).filter(k=>allowed.includes(k));
    const matched=prefs.find(k=>region.includes(k));
    const local=matched||region[0]||'';
    const automatic=(opt.first==='device'?prefs[0]:'')||local||prefs[0]||'en';
    const ui=allowed.includes(opt.ui)?opt.ui:automatic;
    const voice=allowed.includes(opt.voice)?opt.voice:(local||ui);
    const path=paths[ui]+(voice===ui?'':'#voice='+encodeURIComponent(voice));
    return Object.freeze({ui,voice,path,local,automatic,language:prefs[0]||'',source:allowed.includes(opt.ui)?'manual':opt.first==='device'&&prefs[0]?'device':local?'country':prefs.length?'device':'fallback',voiceSource:allowed.includes(opt.voice)?'manual':local?'country':'display'});
  }
  return Object.freeze({resolve,parseAccept,list,normalized,paths,countries});
}
