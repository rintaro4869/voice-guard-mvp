import { readFileSync } from "node:fs";
import { compileFunction } from "node:vm";
const app = readFileSync(new URL("../app.js",import.meta.url),"utf8");
const sw = readFileSync(new URL("../sw.js",import.meta.url),"utf8");
export const range = compileFunction(sw+"\nreturn respondToAudioRange;",["self"])({addEventListener(){}});
export function fixture(){
  const listeners=new Map(),nodes=new Map(),events=[],sources=[];
  let layout=0;
  class Element {
    constructor(){
      this.classList={add(){},toggle(){}};
      this.handlers=new Map();
      this.dataset={};
    }
    addEventListener(k,f){this.handlers.set(k,f);}
    setAttribute(){} append(){} appendChild(){} scrollIntoView(){}
    querySelectorAll(){return [];}
  }
  class Audio extends Element {
    set src(value){sources.push(value);}
    async play(){} pause(){}
  }
  const document={
    documentElement:{get scrollHeight(){layout++;return 2000;}},
    createElement:()=>new Element(),body:new Element(),
    getElementById(id){if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id);},
    addEventListener(){},querySelectorAll(){return [];}
  };
  const preset=new Element();
  preset.dataset={phrase:"shoushou",voice:"young_blunt"};
  document.getElementById("scenarioPresets").querySelectorAll=()=>[preset];
  const window={
    innerHeight:1000,scrollY:0,gtag:(...args)=>events.push(args),
    navigator:{},location:new URL("https://example.org/"),history:{replaceState(){}},
    matchMedia:()=>({matches:false}),
    addEventListener(k,fn){listeners.set(k,fn);},
    removeEventListener(k,fn){if(listeners.get(k)===fn)listeners.delete(k);}
  };
  compileFunction(app,["document","window","navigator","Audio","localStorage"])(
    document,window,{userAgent:"test"},Audio,{getItem:()=>null,setItem(){}});
  return {
    events,sources,layout:()=>layout,select:()=>preset.handlers.get("click")(),
    scroll(value){window.scrollY=value;listeners.get("scroll")?.();}
  };
}
