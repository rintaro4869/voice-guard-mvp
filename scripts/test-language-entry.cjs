const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src = fs.readFileSync(__dirname+'/../assets/global/tabs15.js','utf8');
const fallback = fs.readFileSync(__dirname+'/i18n/player.js','utf8');
const {pages} = require('./i18n/voiceguard.json');
const offerSource = src.slice(src.indexOf('function offerLanguage()'), src.indexOf('mountIcons(box);'));

function offer(policy, lang, overrides={}) {
  const data=Object.fromEntries(Object.keys(pages).map(k=>[k,{path:policy.paths[k]}]));
  const element = () => ({
    children: [], classList:{add(){}}, append(...items){this.children.push(...items)},
    setAttribute(k,v){this[k]=v}
  });
  const bar=element();
  const source = {lang,hidden:false,getAttribute:()=>policy.paths[lang],textContent:pages[lang]?.buttons?.[4]};
  vm.runInNewContext(offerSource+'\nofferLanguage();',{
    view:'ja',location:{pathname:'/'},args:new URLSearchParams(),oldVoice:'',chosen:'',
    known:k=>Object.hasOwn(data,k)?k:'',compact:k=>pages[k].name,dir:k=>k==='ar'?'rtl':'ltr',
    document:{getElementById:id=>id==='vg-suggest'?source:null,createElement:element},
    order:{a:Object.keys(pages.ja.lines)},pages:data,box:element(),one:()=>bar,...overrides
  });
  assert.ok(bar.children.length<=1);
  return bar.children[0];
}

test('offer a local language without changing the current document or saving preferences', async()=>{
  const {makeLocalePolicy}=await import('../lib/voiceguard-locale.mjs');
  const policy=makeLocalePolicy();
  for(const lang of policy.list().filter(k=>k!=='ja')){
    const link=offer(policy,lang,{chosen:'hai'});
    assert.equal(link.href,policy.paths[lang]);
    assert.equal(link.hash,'line=hai');
    assert.equal(link.hreflang,lang);
    assert.equal(link['aria-label'],pages[lang].buttons[4]);
    assert.equal(link.children[0].dir,lang==='ar'?'rtl':'ltr');
    assert.equal(offer(policy,lang,{chosen:'constructor'}).hash,undefined);
  }
});
test('respect Japanese, custom voices, automatic entry, direct locales and missing suggestions',async()=>{
  const {makeLocalePolicy}=await import('../lib/voiceguard-locale.mjs');
  const policy=makeLocalePolicy();
  for(const lang of ['ja','zh-Hant','constructor','de',''])assert.equal(offer(policy,lang),undefined);
  for(const q of ['auto=JP','auto=XX','fixed=1','voice=ko','voice=ja&line=hai'])
    assert.equal(offer(policy,'en',{args:new URLSearchParams(q)}),undefined);
  for(const overrides of [{oldVoice:'young_polite'},{view:'es'},{location:{pathname:'/start'}},
    {document:{getElementById:()=>null}},{document:{getElementById:()=>({hidden:true})}},
    {document:{getElementById:()=>({lang:'en',getAttribute:()=>'https://example.net/'})}}])
    assert.equal(offer(policy,'en',overrides),undefined);
});

function clipTest(source,view,tab){
  const signals=[],clips=[];
  class Audio {
    constructor(){this.handlers={};this.paused=true;clips.push(this)}
    addEventListener(k,fn){this.handlers[k]=fn}
    play(){} pause(){} removeAttribute(){} load(){}
  }
  const button={dataset:{line:'hai'},setAttribute(){},getAttribute(){return 'Hello'}};
  const code=tab?source.slice(source.indexOf('function play(button)'),source.indexOf('function openVoiceDialog()')):
    source.slice(source.indexOf('function play(){'),source.indexOf('function render(){'));
  const sandbox={
    view:tab?view:{buttons:['','','playing']},ui:view,Audio,active:null,live:{},line:'hai',voice:view,variant:0,
    stop(){sandbox.active=null},resetPlayback(){sandbox.active=null},currentVoice:()=>view,clipIndex:()=>0,audio:{[view+'/0/hai']:'/local.mp3'},
    frame:0,action:()=>button,one:()=>button,many:()=>[],cards:[],copy:()=>({stop:'Stop',playing:'Playing'}),
    reduced:{matches:true},$ : ()=>({}),scene:{},pages,button,requestAnimationFrame(){},cancelAnimationFrame(){},
    Event:class{constructor(type){this.type=type}},document:{dispatchEvent:e=>signals.push(e.type)},
    trackEvent:name=>signals.push(name)
  };
  vm.createContext(sandbox);
  vm.runInContext(code,sandbox);
  const start=()=>vm.runInContext('play(button)',sandbox);
  start();assert.deepEqual(signals,[]);
  sandbox.button={...button};
  start();clips[0].handlers.playing();assert.deepEqual(signals,[]);
  clips[1].handlers.playing();clips[1].handlers.playing();
  assert.deepEqual(signals,view==='ja'?(tab?['play_audio']:[]):['vg:playing']);
}
for(const locale of Object.keys(pages)){
  test(locale+' reports only actual playback and ignores stale or repeated playing events',()=>{
    clipTest(src,locale,true);
    clipTest(fallback,locale,false);
  });
}
