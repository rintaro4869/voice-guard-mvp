
const $=(sel,el=document)=>el.querySelector(sel);
const $$=(sel,el=document)=>Array.from(el.querySelectorAll(sel));
const {paths,normalized}=makeLocalePolicy();
const locales=Object.keys(paths);
const ui=document.documentElement.lang;
if(!locales.includes(ui))return;
const view=pages[ui],ids=Object.keys(view.lines);
const scene=$('#vg-scene'),picker=$('#vg-picker'),menu=$('#vg-menu'),jaBox=$('#vg-japanese');
if(!picker||!menu)return;
const realLocale=value=>locales.includes(value)?value:'';
const cleanLine=value=>ids.includes(value)?value:'';
const args=new URLSearchParams(location.hash.slice(1));
let voice=realLocale(args.get('voice'))||ui;
let line=cleanLine(args.get('line'))||'okidoki';
let variant=0,active=null,frame=0;
let region=/^[A-Z]{2}$/.test(args.get('auto')||'')?args.get('auto'):'';
let fixed=voice!==ui||args.get('fixed')==='1';
const localeText=(el,key,text)=>{
  el.lang=key;
  el.dir=key==='ar'?'rtl':'ltr';
  el.textContent=text;
};
function action(name){return $('[data-vg="'+name+'"]',scene)}
function remember(key,value){
  const life=value?7776000:0;
  document.cookie='vg_'+key+'='+value+'; Path=/start; Max-Age='+life+'; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
}
function go(key){
  const data=new URLSearchParams();
  const nextVoice=fixed||region?voice:key;
  if(nextVoice!==key)data.set('voice',nextVoice);
  if(line!=='okidoki')data.set('line',line);
  if(region)data.set('auto',region);
  if(fixed)data.set('fixed','1');
  if(key===ui){
    if(jaBox&&!jaBox.open)openPlayer();
    return;
  }
  location.assign(paths[key]+(data.toString()?'#'+data.toString():''));
}
function saveLocation(){
  const share=new URLSearchParams();
  if(voice!==ui)share.set('voice',voice);
  if(line!=='okidoki')share.set('line',line);
  history.replaceState(history.state,'',location.pathname+location.search+(share.toString()?'#'+share.toString():''));
}
function changeDisplay(key){
  stop();
  remember('first','');
  remember('ui',key);
  if(!fixed&&!region)remember('voice','');
  if(region&&fixed)remember('voice',voice);
  go(key);
}
function automatic(device){
  stop();
  remember('ui','');
  remember('first',device?'device':'');
  if(!device)remember('voice','');
  location.assign('/start');
}
function show(el,on){el.hidden=!on}
const wave=scene?$$('.vg-wave i',scene):[];
function progress(ratio){
  const n=Math.round(ratio*wave.length);
  wave.forEach((bar,i)=>bar.classList.toggle('vg-past',i<n));
}
function stop(){
  if(!scene)return;
  const prev=active;
  active=null;
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  if(prev){prev.pause();prev.removeAttribute('src');prev.load()}
  action('play').setAttribute('aria-pressed','false');
  $('.vg-sr',scene).textContent='';
  show($('.vg-fault',scene),false);
  progress(0);
}
function play(){
  stop();
  const folder=voice==='ja'?['young_polite','young_blunt'][variant]:voice.toLowerCase()+'/'+'abc'[variant];
  const media=new Audio();
  let reported=false;
  active=media;
  const fail=()=>{
    if(active!==media)return;
    stop();
    const message=$('.vg-fault',scene);
    message.textContent=view.retry;
    show(message,true);
  };
  const draw=()=>{
    if(active!==media)return;
    if(Number.isFinite(media.duration)&&media.duration>0)progress(media.currentTime/media.duration);
    if(!media.paused)frame=requestAnimationFrame(draw);
  };
  media.addEventListener('playing',()=>{
    if(active!==media)return;
    if(ui!=='ja'&&!reported){
      reported=true;
      document.dispatchEvent(new Event('vg:playing'));
    }
    action('play').setAttribute('aria-pressed','true');
    $('.vg-sr',scene).textContent=view.buttons[2]+' · '+pages[voice].name;
    if(frame)cancelAnimationFrame(frame);
    draw();
  });
  media.addEventListener('ended',()=>{if(active===media)stop()},{once:true});
  media.addEventListener('error',fail,{once:true});
  media.src='/assets/audio/'+folder+'/'+line+'.mp3';
  try{const result=media.play();if(result)result.catch(fail)}catch{fail()}
}
function render(){
  if(!scene)return;
  const p=pages[voice],mixed=voice!==ui;
  const pick=action('voice'),label=$('bdi',pick);
  localeText(label,voice,p.short);
  label.classList.toggle('vg-longname',p.short.length>8);
  pick.classList.toggle('vg-mixed',mixed);
  pick.setAttribute('aria-label',view.ui[1]+' · '+p.name);
  $('.vg-player',scene).classList.toggle('vg-mixed-card',mixed);
  const variants=$('.vg-voices',scene),count=voice==='ja'?2:3;
  if(variant>=count)variant=0;
  if(variants.childElementCount!==count){
    variants.replaceChildren();
    for(let n=0;n<count;n++){
      const b=document.createElement('button');
      b.type='button';b.className='vg-variant';b.dataset.n=String(n);b.dataset.vg='variant';b.textContent='ABC'[n];
      variants.append(b);
    }
  }
  Array.from(variants.children).forEach((b,n)=>b.setAttribute('aria-pressed',String(variant===n)));
  const words=$('.vg-words',scene),tr=$('.vg-translation',scene);
  localeText(words,voice,p.lines[line]);
  words.classList.toggle('vg-dense',p.lines[line].length>34);
  tr.textContent=mixed?view.lines[line]:'';
  show(tr,mixed);
  const bars=levels[voice+'/'+variant+'/'+line];
  wave.forEach((el,i)=>el.style.height=bars[i]+'%');
  for(const row of $$('.vg-line',scene)){
    const b=$('.vg-reply',row),id=b.dataset.id;
    localeText(b,voice,p.lines[id]);
    const sub=document.createElement('small');
    if(mixed){localeText(sub,ui,view.lines[id]);b.append(sub)}
    $('.vg-sound',row).setAttribute('aria-label',view.ui[2]+' · '+p.name+' · '+p.lines[id]);
  }
}
function openPlayer(){
  if(!jaBox||jaBox.open)return;
  if(typeof handleStop==='function')handleStop();
  jaBox.showModal();jaBox.scrollTop=0;
}
function closePicker(){
  if(picker.open)picker.close();
}
function choice(lang,label,selected,fn,extra='',special=false){
  const b=document.createElement('button');
  b.type='button';b.className='vg-choice'+(special?' vg-autochoice':'');
  const box=document.createElement('span'),s=document.createElement('bdi');
  localeText(s,lang,label);box.append(s);b.append(box);
  if(extra){const small=document.createElement('small');localeText(small,ui,extra);box.append(small)}
  if(!special)b.setAttribute('aria-pressed',String(selected));
  if(selected||special)b.insertAdjacentHTML('beforeend',icon(selected?'check':special));
  b.addEventListener('click',()=>{closePicker();fn()});
  menu.append(b);
}
function displayPicker(mode){
  stop();
  const phrases=mode==='phrases',isVoice=mode==='voice';
  $('#vg-picktitle').textContent=view.ui[phrases?7:isVoice?1:5];
  menu.replaceChildren();
  if(phrases){
    for(const id of ids)choice(voice,pages[voice].lines[id],id===line,()=>{line=id;render();saveLocation()},voice===ui?'':view.lines[id]);
  }else{
    const help=document.createElement('p');
    help.className='vg-pref';help.textContent=view.consent;
    menu.append(help);
    if(!isVoice){
      choice(ui,view.reset,false,()=>automatic(false),'','pin');
      choice(ui,view.buttons[1],false,()=>automatic(true),'','globe');
    }
    for(const key of locales)choice(key,pages[key].name,key===(isVoice?voice:ui),()=>{
      if(!isVoice){changeDisplay(key);return}
      voice=key;fixed=true;remember('voice',voice);remember('ui',ui);remember('first','');
      render();saveLocation();
    });
  }
  picker.showModal();picker.scrollTop=0;
}
for(const el of $$('a[data-phrase-link]')){
  const id=cleanLine(el.dataset.phraseLink);
  if(id)el.hash='line='+id;
}
for(const el of $$('a[data-voice-link]')){
  const key=realLocale(el.dataset.voiceLink);
  if(key)el.hash='voice='+key;
}
for(const link of $$('.vg-languages a[hreflang]')){
  const key=realLocale(link.hreflang);
  if(!key)continue;
  link.addEventListener('click',e=>{
    if(e.button||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)return;
    if(key===ui)return;
    e.preventDefault();changeDisplay(key);
  });
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button[data-vg]');
  if(!b)return;
  const cmd=b.dataset.vg;
  switch(cmd){
    case 'ui':case 'voice':case 'phrases':displayPicker(cmd);break;
    case 'cancel':closePicker();break;
    case 'open':openPlayer();break;
    case 'dismiss':if(jaBox)jaBox.close();break;
    case 'start':location.assign('/start');break;
    case 'variant':stop();variant=Number(b.dataset.n);render();break;
    case 'play':play();break;
    case 'stop':stop();break;
    case 'choose':case 'select':case 'short':
      if(!cleanLine(b.dataset.id)||!scene)return;
      stop();line=b.dataset.id;render();saveLocation();
      if(cmd==='short')play();
      if(cmd==='choose'){
        openPlayer();
        $('.vg-words',scene).focus({preventScroll:true});
        $('.vg-player',scene).scrollIntoView({block:'center'});
      }
      break;
  }
});
for(const dialog of [picker,jaBox].filter(Boolean)){
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientY<r.top||event.clientX>r.right||event.clientY>r.bottom)dialog.close();
  });
}
if(jaBox)jaBox.addEventListener('close',()=>{
  stop();
  if(/(?:^#|&)(?:voice|line)=/.test(location.hash))history.replaceState(history.state,'',location.pathname+location.search);
});
if(scene){
  if(region){
    let country=view.ui[9];
    if(region!=='XX'){
      try{country=new Intl.DisplayNames([ui],{type:'region'}).of(region)||region}catch{country=region}
    }
    const badge=$('#vg-located');
    $('span',badge).textContent=view.ui[4]+' · '+country;
    show(badge,true);
  }
  const suggestion=$('#vg-suggest');
  if(suggestion&&!region){
    const k=(navigator.languages||[navigator.language]).map(normalized).find(Boolean);
    if(k&&k!=='ja'){
      localeText(suggestion,k,pages[k].buttons[4]);suggestion.href=paths[k];show(suggestion,true);
    }
  }
  const alt=region||realLocale(args.get('voice'))||cleanLine(args.get('line'))||args.get('fixed')==='1';
  if(alt){
    if(jaBox&&(voice!==ui||cleanLine(args.get('line'))||fixed))openPlayer();
    saveLocation();
  }
  render();
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
}

if(ui!=='ja'&&location.protocol==='https:'&&'serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('/sw.js').catch(()=>{ /* Playback still works online. */ });
  },{once:true});
}
