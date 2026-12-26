(()=>{const box=document.getElementById('voiceguard-tabs').attachShadow({mode:'open'});box.innerHTML="<style>*{box-sizing:border-box}\n.root{color-scheme:light;--screen:100vh;--chrome:49px;--top:env(safe-area-inset-top,0px);--end:env(safe-area-inset-bottom,0px);--stage:calc(var(--screen) - var(--chrome) - var(--top) - var(--end));--pine:#073c33;--accent:#007a63;--secondary:#164fe8;--ink:#132625;font-family:-apple-system,BlinkMacSystemFont,\"Hiragino Sans\",\"Hiragino Kaku Gothic ProN\",\"Yu Gothic UI\",Meiryo,\"Noto Sans JP\",sans-serif;-webkit-text-size-adjust:100%;text-size-adjust:100%;color:var(--ink);background:#edf3f2}\n@supports(height:100svh){.root{--screen:100svh}}\n.root{margin:0;padding:var(--top) max(env(safe-area-inset-right),0px) var(--end) max(env(safe-area-inset-left),0px);-webkit-font-smoothing:antialiased}\nbutton,select{font:inherit;letter-spacing:inherit;color:inherit;background:transparent;border:0;margin:0;cursor:pointer;touch-action:manipulation;appearance:none;-webkit-appearance:none;-webkit-tap-highlight-color:transparent}\nbutton{padding:0;font-weight:640;display:flex;align-items:center;justify-content:center;min-block-size:44px;line-height:1.35}\nbutton:focus-visible,select:focus-visible{outline:3px solid #c45108;outline-offset:2px;z-index:4}\nbutton:active{filter:brightness(.94)}\nbutton>*{pointer-events:none}\nbutton svg,span[data-mark]{display:block;width:1.2em;height:1.2em;flex:0 0 auto}\n[data-mark] svg{width:100%;height:100%}\n[data-mark=chev]{width:1em;height:1em}\n[hidden],.root[data-view=a] #b,.root[data-view=b] #a,.root:not([data-mode=demo]) .switcher{display:none!important}\n.root:not([data-mode=demo]){--chrome:0px}\n.sr{top:0;left:0;position:absolute;clip-path:inset(50%);overflow:hidden;white-space:nowrap;width:1px;height:1px}\n.switcher{display:grid;place-items:center;min-height:var(--chrome);padding:2px 12px 3px}\n.switcher nav{display:flex;align-items:center;justify-content:center;gap:2px;min-width:0;width:min(100%,340px);padding:0 4px;border-radius:13px;background:#e0e9e7}\n.switcher button{font-size:.86rem;gap:7px;position:relative;isolation:isolate;min-width:0;padding:2px 10px;flex:1 0 auto;color:#536361;font-weight:600}\n.switcher button::before{content:\"\";position:absolute;inset:4px 0;z-index:-1;border-radius:10px}\n.switcher [aria-pressed=true]{color:#173230}\n.switcher [aria-pressed=true]::before{background:#fff;box-shadow:0 1px 3px #17352a1a,0 0 0 1px #17352a06}\n.switcher b{font-family:system-ui,sans-serif;font-size:.94rem}\n.switcher [aria-pressed=true][data-show=a] b{color:var(--accent)}\n.switcher [aria-pressed=true][data-show=b] b{color:var(--secondary)}\n.switcher button svg{fill:none;stroke:currentColor;stroke-width:1.85}\n.stage{display:flex;justify-content:center;align-items:stretch;gap:clamp(20px,3vw,44px);margin-inline:auto}\n.board{container-type:inline-size;isolation:isolate;min-width:0;flex:1 1 auto;width:100%;display:flex;flex-direction:column;min-height:var(--stage);background:white;--page:#fff;--edge:clamp(10px,3cqi,16px);--headpad:clamp(4px,calc(4px + (var(--stage) - 520px)/22),14px);--rowpad:clamp(7px,calc(7px + (var(--stage) - 520px)/25),18px);--gap:clamp(7px,calc(7px + (var(--stage) - 520px)/54),13px);--play:var(--secondary);--rule:#e0e4ea;color:#101727}\n.a{--page:#f2faf8;--play:var(--accent);--rule:#c2dfd9;background:linear-gradient(170deg,#f5fcfa,#eff9f6 49%,#f6fcf9);color:#092e27}\n.brand-row,.tools{display:flex;align-items:center;justify-content:space-between;gap:7px}\n.brand-row{padding:var(--headpad) var(--edge);border-bottom:1px solid var(--rule);flex-wrap:wrap}\n.brand-row h2,h2{margin:0;letter-spacing:-.035em}\n.brand-row h2{display:flex;align-items:center;gap:clamp(6px,1.9cqi,10px);font-size:clamp(1rem,5.45cqi,1.44rem);font-weight:730;line-height:1.24;overflow-wrap:anywhere}\n.brand-row h2 .brand{width:clamp(30px,11.25cqi,48px);height:auto;aspect-ratio:1;border-radius:23%}\n.languages,.voice,.stop{gap:clamp(5px,1.65cqi,9px);font-size:clamp(.9375rem,4.62cqi,1.18rem);font-weight:660;min-width:44px;max-width:100%;overflow-wrap:anywhere}\n.languages{border-radius:10px;padding-inline:2px;font-size:clamp(.875rem,4.25cqi,1.14rem);letter-spacing:-.015em;gap:4px}\n.languages [data-mark=globe]{width:1.26em;height:1.26em}\n.languages [data-mark=chev]{width:.98em;height:.98em}\n.languages bdi{max-width:34cqi;line-height:1.22}\n.controls{padding:var(--rowpad) var(--edge);position:relative}\n.tools{gap:.48rem}\n.tools button{min-height:clamp(44px,calc(var(--stage) * .068),56px);font-size:clamp(1rem,4.85cqi,1.25rem);padding-inline:clamp(10px,4.5cqi,20px)}\n.equalizer{color:#00806a;width:1.32em}\n.a .voice{border:1px solid #9bc6bc;border-radius:40px;background:#fff}\n.a .stop{border:1.6px solid #174d40;color:#0b3b30;background:#fff;border-radius:12px;min-width:31cqi}\n.stop{white-space:normal;flex-shrink:0}\n.stop [data-mark=stop]{width:1.02em;height:1.02em}\n[data-playing=true] .stop{color:#fff;background:#123d36;border-color:transparent;box-shadow:0 2px 4px #00271f1c}\n.b .controls{padding-inline:3.7cqi}\n.b .tools{border:1.3px solid #c8cfd9;border-radius:13px;gap:0;overflow:visible}\n.b .tools button{border-radius:11px;min-height:clamp(44px,calc(var(--stage) * .072),58px);padding-inline:clamp(10px,4cqi,18px)}\n.b .voice{flex:1 1 auto;justify-content:flex-start;gap:8px;min-width:0}\n.b .stop{position:relative;min-width:31cqi;max-width:54%}\n.b .stop::before{position:absolute;content:\"\";inset-inline-start:0;top:18%;height:64%;width:1px;background:#c5c9d2}\n.b[data-playing=true] .stop{background:#153eac}\n.b[data-playing=true] .stop::before{display:none}\n.b .equalizer{color:#008780}\n.pad{display:grid;flex:1 0 auto;align-content:stretch;align-items:stretch;grid-template-columns:minmax(0,1fr)}\n.a .pad{grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--gap);padding:0 var(--edge) clamp(8px,calc(var(--stage)*.023),22px)}\n.line{isolation:isolate;position:relative;min-width:0;text-align:start;font-size:clamp(1rem,5.3cqi,1.375rem);line-height:1.32;font-weight:670;letter-spacing:-.015em;overflow-wrap:anywhere;transition:background-color 110ms,color 100ms,box-shadow 130ms,transform 100ms}\n.line .disc{display:grid;place-items:center;flex:none;color:var(--play)}\n.disc [data-mark]{width:1.06em;height:1.06em}\n.disc [data-mark=stop],.line[aria-pressed=true] .disc [data-mark=play]{display:none}\n.line[aria-pressed=true] .disc [data-mark=stop]{display:block}\n.labels{display:block;min-width:0;position:relative}\n.spoken,.meaning{display:block;word-break:normal;overflow-wrap:anywhere}\n.spoken:lang(ja),.meaning:lang(ja){line-break:strict}\n:lang(ja) .unit{display:inline-block;max-width:100%}\n.meaning{font-size:max(.8125rem,.75em);font-weight:490;margin-top:.22em;opacity:.86;line-height:1.36}\n.progress{position:absolute;z-index:2;inset-inline:0;bottom:0;height:3px;border-radius:3px;background:var(--play);transform:scaleX(0);transform-origin:left center;pointer-events:none}\n[dir=rtl] .progress{transform-origin:right center}\n.a .line{padding:8px clamp(8px,2.95cqi,14px);gap:clamp(6px,2.1cqi,11px);min-height:54px;justify-content:flex-start;border-radius:clamp(12px,4.2cqi,19px);background:white;color:#10241f;border:1px solid #b8d9d0;box-shadow:0 3px 6px rgba(2,83,64,.065),0 1px 1px #15564607;overflow:hidden}\n.a .line .spoken:lang(ja){font-size:clamp(.984375rem,4.85cqi,1.25rem)}\n.a .line:is([data-line=hai],[data-line=haai],[data-line=kekkou],[data-line=daijobu]) .spoken:lang(ja){font-size:clamp(1.1rem,5.65cqi,1.5rem)}\n.a .line .spoken:lang(zh-Hans){font-size:clamp(.97rem,4.7cqi,1.22rem)}\n.a .line .spoken:lang(ko){font-size:clamp(.97rem,4.55cqi,1.16rem);word-break:keep-all}\n.a .line .spoken:not(:lang(ja),:lang(zh-Hans),:lang(ko)){font-size:clamp(1rem,4.4cqi,1.2rem);text-wrap:balance;line-height:1.35}\n.a .line .spoken:is(:lang(bn),:lang(hi),:lang(ar)){line-height:1.48}\n.a .line .spoken .unit{display:inline-block;max-width:100%}\n.a .line .spoken .pair{display:block}\n.a .lead{grid-column:1/-1;gap:clamp(12px,4.2cqi,21px);padding:clamp(10px,3.7cqi,18px) 4.6cqi clamp(16px,5.5cqi,25px);min-height:clamp(84px,calc(var(--stage)*.157),135px);color:#fff;border-color:transparent;border-radius:clamp(17px,5.3cqi,24px);background:linear-gradient(124deg,#007c66 0%,#00725c 58%,#006d5b);box-shadow:0 4px 9px #004f3924}\n.a .lead .disc{color:#00725d;background:white;border-radius:100%;width:clamp(44px,14.8cqi,64px);aspect-ratio:1;font-size:clamp(1.4rem,7.8cqi,2.15rem);box-shadow:0 2px 3px #00513f0e}\n.a .lead .spoken:lang(ja){font-size:clamp(1.17rem,6.65cqi,1.8rem);font-weight:725;letter-spacing:0;line-height:1.37}\n.a .lead .spoken:not(:lang(ja)){font-size:clamp(1.12rem,5.6cqi,1.56rem);line-height:1.29;font-weight:660}\n.a .lead .spoken:is(:lang(hi),:lang(bn),:lang(ar)){line-height:1.48}\n.a .lead .spoken.dense{font-size:clamp(1rem,4.75cqi,1.26rem)}\n.a .lead .progress{background:#74ffcd}\n.ribbon{position:absolute;pointer-events:none;inset:auto -1px -1px;width:calc(100% + 2px);height:29%;z-index:-1}\n.a .line[aria-pressed=true]:not(.lead){background:#d4f6eb;color:#003e33;border-color:#007b63;box-shadow:inset 0 0 0 1px #007b63}\n.a .lead[aria-pressed=true]{background:#005946}\n.a [aria-pressed=true] .tide{animation:flow 1.15s ease-in-out infinite alternate;transform-origin:center}\n@keyframes flow{from{transform:scale(1.06,.85)}to{transform:scale(1.5,1.65)}}\n.b .pad{padding-bottom:clamp(4px,calc((var(--stage) - 520px)*.04),14px)}\n.b .line{border-top:1px solid var(--rule);padding:4px clamp(12px,4.3cqi,21px);gap:10px;flex-direction:row-reverse;justify-content:space-between;letter-spacing:-.018em}\n.b .line:last-child{border-bottom:1px solid var(--rule)}\n.b .line .spoken:lang(ja){font-size:clamp(1rem,5.05cqi,1.35rem)}\n.b .line[data-line=okidoki] .spoken:lang(ja){font-size:clamp(.96875rem,4.85cqi,1.28rem);letter-spacing:-.04em}\n.b .line .spoken:not(:lang(ja)){font-size:clamp(1rem,4.65cqi,1.23rem)}\n.b .line .disc{width:clamp(34px,calc(var(--stage)*.058),46px);aspect-ratio:1;background:#e5ecff;border-radius:100%;color:#174ce0}\n.b .line .disc [data-mark]{width:49%;height:49%}\n.b .line[aria-pressed=true]{background:#e8efff;color:#0c318d}\n.b .line[aria-pressed=true] .disc{background:#154cda;color:#fff}\n.b .line:focus-visible{outline-offset:-3px}\n.a .line:active{transform:scale(.983)}\n.board[data-mixed=true] .line{padding-block:10px}\n.board[data-mixed=true] .voice{font-size:clamp(.94rem,4.1cqi,1.1rem);padding-inline:12px}\n.board[data-mixed=true] .speaker{display:grid;text-align:start}\n.speaker small{display:block;color:#426059;font-size:.8125rem;font-weight:520}\n.a .lead .meaning{font-size:clamp(.91rem,4cqi,1.1rem);margin-bottom:5px}\n@container(max-width:350px){\n .a .line:not(.lead){padding-inline:8px;gap:5px}\n .a .line:not(.lead) .disc{font-size:.9rem}\n .tools button{padding-inline:12px}\n .a .line .spoken:lang(ja){font-size:.965rem}\n .a .lead .spoken:lang(ja){font-size:6.4cqi}\n .b .line{padding-inline:12px;gap:6px}\n .b .line .disc{width:34px}\n .b .controls{padding-inline:10px}\n}\n@container(max-width:295px){\n .a .pad{grid-template-columns:minmax(0,1fr)}\n .tools{flex-wrap:wrap}\n .brand-row{justify-content:center}\n}\ndialog{width:min(398px,calc(100% - 28px));margin:auto;border:none;padding:20px 22px 24px;border-radius:24px;background:#fff;color:#102c28;box-shadow:0 14px 70px #0b312939;max-height:calc(100% - 28px);overflow:auto}\ndialog::backdrop{background:#081e2275;backdrop-filter:blur(4px)}\ndialog header{display:flex;align-items:center;justify-content:space-between;gap:15px;margin-bottom:16px}\nh2{font-size:1.28rem;line-height:1.35;font-weight:680}\n.dismiss{width:44px;height:44px;border-radius:50%;background:#f2f6f5;color:#284e46}\n.option{width:100%;border-radius:14px;justify-content:space-between;min-height:56px;padding:12px 16px;font-size:1.07rem;text-align:start;gap:7px;background:#f4f7f6;margin-top:8px}\n.option[aria-pressed=true]{background:#e0f7ee;color:#005d48;box-shadow:inset 0 0 0 1.5px #00765d}\n.option[aria-pressed=false] [data-mark=check]{visibility:hidden}\ndialog label{font-size:.92rem;font-weight:600;display:block;margin:14px 0 6px}\n.choose{position:relative;display:flex;align-items:center}\n.choose select{font-size:1rem;border-radius:12px;padding-block:10px;padding-inline:14px 40px;width:100%;min-height:50px;border:1px solid #aec9c1;background:#fcfefd}\n.choose [data-mark]{position:absolute;inset-inline-end:14px;pointer-events:none}\n.about{font-size:.86rem;line-height:1.65;color:#4c645f;margin:16px 0 18px}\n#save{border-radius:12px;width:100%;padding:12px;color:white;background:#00705c;font-size:1.04rem;min-height:50px}\n#fault{position:fixed;bottom:max(22px,var(--end));inset-inline:5%;width:fit-content;max-width:90%;margin:auto;padding:12px 18px;background:#792a17;box-shadow:0 6px 9px #25110e19;color:#fff;border-radius:16px;font-size:1rem;font-weight:600;z-index:5;pointer-events:none}\n@media(hover:hover){\n .a .line:not(.lead):hover{border-color:#6ab29c;background:#eefcf7}\n .a .lead:hover{filter:brightness(1.04)}\n .b .line:hover{background:#f3f6ff}\n .b .line:hover .disc{background:#1e51dc;color:#fff}\n .languages:hover,.voice:hover,.dismiss:hover{background:#e7f3ef}\n .stop:hover{color:white;background:#164039}\n .b .stop:hover{background:#152346}\n .option:hover{box-shadow:inset 0 0 0 1px #3c987f}\n}\n@media(max-width:849px){.switcher [data-show=both]{display:none}}\n@media(min-width:561px){\n .root{--chrome:72px;--stage:clamp(520px,calc(var(--screen) - var(--chrome) - var(--top) - var(--end) - 24px),824px)}\n .root{background:radial-gradient(ellipse at 18% 22%,#e7f4ef,transparent 64%),linear-gradient(140deg,#eef3f0,#e9eff4);min-height:var(--screen);padding-bottom:calc(var(--end) + 24px);display:flex;flex-direction:column;justify-content:center}\n .stage{width:100%;max-width:940px;padding-inline:24px}\n .board{max-width:416px;flex:1 1 398px;border-radius:26px;box-shadow:0 12px 36px #183f350c,0 1px 4px #183f350a,0 0 0 1px #133e340b;overflow:clip}\n .switcher nav{width:auto;min-width:258px}\n .switcher button{padding-inline:22px}\n .b .pad{padding-bottom:10px}\n}\n@media(min-width:850px){.switcher{padding-bottom:7px}}\n@media(max-width:560px){\n .root[data-view=b]{background:#fff}\n .root[data-view=a]{background:#f5fcfa}\n .switcher{background:var(--page,#f0f5f4)}\n .switcher nav{width:min(100%,300px)}\n .switcher button{font-size:.83rem}\n}\n@media(max-width:560px) and (max-height:610px){\n .b .tools button{min-height:44px}\n .b .controls{padding-block:6px}\n .b .pad{padding-bottom:2px}\n .b .line{padding-block:3px}\n}\n@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}\n@media(forced-colors:active){.line,.voice,.stop,.option,.switcher button{border:1px solid ButtonText}.line[aria-pressed=true],.switcher button[aria-pressed=true]{outline:3px solid Highlight;outline-offset:-3px}}\n.root{font-size:16px;text-align:start;line-height:1.4;position:relative;letter-spacing:normal}.brand-row h2{font-size:clamp(1rem,5.45cqi,1.44rem)}#auto,#browser{color:#00654e;font-size:.95rem;width:100%}.switcher button{flex:1 1 50%}.line[data-focus]{box-shadow:inset 0 0 0 2px var(--play)}</style><div class=\"root\" data-mode=\"demo\" data-view=\"a\">\n<header class=\"switcher\" dir=\"ltr\">\n <nav aria-label=\"デモの表示\" lang=\"ja\">\n  <button data-show=\"a\" type=\"button\"><b>A</b>ボタン</button>\n  <button data-show=\"b\" type=\"button\"><b>B</b>リスト</button>\n </nav>\n</header>\n<main class=\"stage\" dir=\"ltr\">\n <section class=\"board a\" id=\"a\" aria-label=\"A\"></section>\n <section class=\"board b\" id=\"b\" aria-label=\"B\"></section>\n</main>\n<template id=\"board-content\">\n  <header class=\"brand-row\">\n   <h2><img class=\"brand\" alt=\"\" src=\"/assets/icons/voiceguard-app-icon.png\" width=\"44\" height=\"44\"><span></span></h2>\n   <button class=\"languages\" type=\"button\" aria-haspopup=\"dialog\" aria-controls=\"language-dialog\">\n    <span data-mark=\"globe\"></span><bdi></bdi><span data-mark=\"chev\"></span>\n   </button>\n  </header>\n  <div class=\"controls\">\n    <div class=\"tools\">\n     <button class=\"voice\" type=\"button\" aria-haspopup=\"dialog\" aria-controls=\"voice-dialog\">\n      <svg class=\"equalizer\" viewBox=\"0 0 26 24\" aria-hidden=\"true\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-width=\"2.65\"><path d=\"M2.5 10v4m5.25-8v12M13 2v20m5.25-15v10m5.25-8v6\"/></svg>\n      <span class=\"speaker\"></span><span data-mark=\"chev\"></span>\n     </button>\n     <button class=\"stop\" type=\"button\"><span data-mark=\"stop\"></span><span class=\"stop-text\"></span></button>\n    </div>\n  </div>\n  <div class=\"pad\"></div>\n</template>\n<template id=\"phrase\">\n <button type=\"button\" class=\"line\" aria-pressed=\"false\">\n  <span class=\"disc\" aria-hidden=\"true\"><span data-mark=\"play\"></span><span data-mark=\"stop\"></span></span>\n  <span class=\"labels\"><bdi class=\"spoken\"></bdi><bdi class=\"meaning\" hidden></bdi></span>\n  <span class=\"progress\" aria-hidden=\"true\"></span>\n </button>\n</template>\n<template id=\"ribbon\">\n <svg viewBox=\"0 0 400 45\" preserveAspectRatio=\"none\" class=\"ribbon\" aria-hidden=\"true\">\n  <defs><linearGradient id=\"surf\" x1=\"0\" x2=\"0\" y1=\"0\" y2=\"1\"><stop stop-color=\"#96f4d8\" stop-opacity=\".36\"/><stop offset=\"1\" stop-color=\"#72e1c9\" stop-opacity=\"0\"/></linearGradient></defs>\n  <g class=\"tide\">\n   <path fill=\"url(#surf)\" d=\"M0 27C41 30 61 6 93 15S153 28 190 19S246 2 282 15S338 27 400 23V45H0Z\"/>\n   <path stroke=\"#a9f2d7\" stroke-width=\".8\" stroke-opacity=\".38\" fill=\"none\" d=\"M0 27C41 30 61 6 93 15S153 28 190 19S246 2 282 15S338 27 400 23\"/>\n   <path fill=\"url(#surf)\" d=\"M0 28C43 25 63 23 92 26S141 29 176 14S223 25 255 24S287 13 320 20S360 28 400 23V45H0Z\"/>\n  </g>\n </svg>\n</template>\n<dialog id=\"voice-dialog\" aria-labelledby=\"voice-title\">\n <header><h2 id=\"voice-title\"></h2><button class=\"dismiss\" type=\"button\"><span data-mark=\"close\"></span></button></header>\n <div id=\"speakers\"></div>\n</dialog>\n<dialog id=\"language-dialog\" aria-labelledby=\"language-title\">\n <header><h2 id=\"language-title\"></h2><button class=\"dismiss\" type=\"button\"><span data-mark=\"close\"></span></button></header>\n <label for=\"display\"></label><div class=\"choose\"><select id=\"display\"></select><span data-mark=\"chev\"></span></div>\n <label for=\"language\"></label><div class=\"choose\"><select id=\"language\"></select><span data-mark=\"chev\"></span></div>\n <button id=\"auto\" type=\"button\"></button><button id=\"browser\" type=\"button\"></button><p class=\"about\"></p>\n <button type=\"button\" id=\"save\"></button>\n</dialog>\n<div id=\"live\" class=\"sr\" role=\"status\" aria-live=\"polite\" aria-atomic=\"true\"></div>\n<div id=\"fault\" role=\"alert\" hidden></div>\n</div>";
(()=>{
'use strict';

const marks={
  globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.15" ry="9.5"/><path d="M2.6 12h18.8"/>',
  chev:'<path d="m5 9 7 7 7-7" stroke-width="2.6"/>',
  pin:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 22.7C10 20.1 3.5 13.4 3.5 9.5a8.5 8.5 0 1 1 17 0c0 3.9-6.5 10.6-8.5 13.2ZM12 12.5a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 1 0 0 6.5Z"/>',
  play:'<path stroke="none" fill="currentColor" d="M4.1 3.5c0-1.38 1.45-2.14 2.64-1.45l14.14 8.41a1.8 1.8 0 0 1 0 3.08L6.74 21.95c-1.19.69-2.64-.07-2.64-1.45z"/>',
  stop:'<rect width="20" height="20" x="2" y="2" rx="2.4" fill="currentColor" stroke="none"/>',
  sound:'<path fill="currentColor" stroke="none" d="M2.1 7.5h3.5l5.15-4.35A1 1 0 0 1 12.4 4v16a1 1 0 0 1-1.65.84L5.6 16.5H2.1a1.1 1.1 0 0 1-1.1-1.1V8.6a1.1 1.1 0 0 1 1.1-1.1Z"/><path d="M15.6 7.8a6 6 0 0 1 0 8.4M18.7 4.6a10.6 10.6 0 0 1 0 14.8" stroke-width="2.35"/>',
  close:'<path d="M4.5 4.5 19.5 19.5M19.5 4.5 4.5 19.5" stroke-width="2.45"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.8"/>'
};
const icon=id=>'<svg class="'+id+'Icon '+(id==='chev'?'chev':'')+'" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" focusable="false" aria-hidden="true">'+marks[id]+'</svg>';

const one=(s,e=box)=>e.querySelector(s);
const many=(s,e=box)=>Array.from(e.querySelectorAll(s));
const html=one('.root');
const {pages,strings,audio}={"audio":{"ja/0/hai":"/assets/audio/young_polite/hai.mp3","ja/0/haai":"/assets/audio/young_polite/haai.mp3","ja/0/arigatou":"/assets/audio/young_polite/arigatou.mp3","ja/0/okidoki":"/assets/audio/young_polite/okidoki.mp3","ja/0/shoushou":"/assets/audio/young_polite/shoushou.mp3","ja/0/dotira":"/assets/audio/young_polite/dotira.mp3","ja/0/soudesu":"/assets/audio/young_polite/soudesu.mp3","ja/0/kekkou":"/assets/audio/young_polite/kekkou.mp3","ja/0/daijobu":"/assets/audio/young_polite/daijobu.mp3","ja/1/hai":"/assets/audio/young_blunt/hai.mp3","ja/1/haai":"/assets/audio/young_blunt/haai.mp3","ja/1/arigatou":"/assets/audio/young_blunt/arigatou.mp3","ja/1/okidoki":"/assets/audio/young_blunt/okidoki.mp3","ja/1/shoushou":"/assets/audio/young_blunt/shoushou.mp3","ja/1/dotira":"/assets/audio/young_blunt/dotira.mp3","ja/1/soudesu":"/assets/audio/young_blunt/soudesu.mp3","ja/1/kekkou":"/assets/audio/young_blunt/kekkou.mp3","ja/1/daijobu":"/assets/audio/young_blunt/daijobu.mp3","en/0/hai":"/assets/audio/en/a/hai.mp3","en/0/haai":"/assets/audio/en/a/haai.mp3","en/0/arigatou":"/assets/audio/en/a/arigatou.mp3","en/0/okidoki":"/assets/audio/en/a/okidoki.mp3","en/0/shoushou":"/assets/audio/en/a/shoushou.mp3","en/0/dotira":"/assets/audio/en/a/dotira.mp3","en/0/soudesu":"/assets/audio/en/a/soudesu.mp3","en/0/kekkou":"/assets/audio/en/a/kekkou.mp3","en/0/daijobu":"/assets/audio/en/a/daijobu.mp3","en/1/hai":"/assets/audio/en/b/hai.mp3","en/1/haai":"/assets/audio/en/b/haai.mp3","en/1/arigatou":"/assets/audio/en/b/arigatou.mp3","en/1/okidoki":"/assets/audio/en/b/okidoki.mp3","en/1/shoushou":"/assets/audio/en/b/shoushou.mp3","en/1/dotira":"/assets/audio/en/b/dotira.mp3","en/1/soudesu":"/assets/audio/en/b/soudesu.mp3","en/1/kekkou":"/assets/audio/en/b/kekkou.mp3","en/1/daijobu":"/assets/audio/en/b/daijobu.mp3","en/2/hai":"/assets/audio/en/c/hai.mp3","en/2/haai":"/assets/audio/en/c/haai.mp3","en/2/arigatou":"/assets/audio/en/c/arigatou.mp3","en/2/okidoki":"/assets/audio/en/c/okidoki.mp3","en/2/shoushou":"/assets/audio/en/c/shoushou.mp3","en/2/dotira":"/assets/audio/en/c/dotira.mp3","en/2/soudesu":"/assets/audio/en/c/soudesu.mp3","en/2/kekkou":"/assets/audio/en/c/kekkou.mp3","en/2/daijobu":"/assets/audio/en/c/daijobu.mp3","ko/0/hai":"/assets/audio/ko/a/hai.mp3","ko/0/haai":"/assets/audio/ko/a/haai.mp3","ko/0/arigatou":"/assets/audio/ko/a/arigatou.mp3","ko/0/okidoki":"/assets/audio/ko/a/okidoki.mp3","ko/0/shoushou":"/assets/audio/ko/a/shoushou.mp3","ko/0/dotira":"/assets/audio/ko/a/dotira.mp3","ko/0/soudesu":"/assets/audio/ko/a/soudesu.mp3","ko/0/kekkou":"/assets/audio/ko/a/kekkou.mp3","ko/0/daijobu":"/assets/audio/ko/a/daijobu.mp3","ko/1/hai":"/assets/audio/ko/b/hai.mp3","ko/1/haai":"/assets/audio/ko/b/haai.mp3","ko/1/arigatou":"/assets/audio/ko/b/arigatou.mp3","ko/1/okidoki":"/assets/audio/ko/b/okidoki.mp3","ko/1/shoushou":"/assets/audio/ko/b/shoushou.mp3","ko/1/dotira":"/assets/audio/ko/b/dotira.mp3","ko/1/soudesu":"/assets/audio/ko/b/soudesu.mp3","ko/1/kekkou":"/assets/audio/ko/b/kekkou.mp3","ko/1/daijobu":"/assets/audio/ko/b/daijobu.mp3","ko/2/hai":"/assets/audio/ko/c/hai.mp3","ko/2/haai":"/assets/audio/ko/c/haai.mp3","ko/2/arigatou":"/assets/audio/ko/c/arigatou.mp3","ko/2/okidoki":"/assets/audio/ko/c/okidoki.mp3","ko/2/shoushou":"/assets/audio/ko/c/shoushou.mp3","ko/2/dotira":"/assets/audio/ko/c/dotira.mp3","ko/2/soudesu":"/assets/audio/ko/c/soudesu.mp3","ko/2/kekkou":"/assets/audio/ko/c/kekkou.mp3","ko/2/daijobu":"/assets/audio/ko/c/daijobu.mp3","zh-Hans/0/hai":"/assets/audio/zh-hans/a/hai.mp3","zh-Hans/0/haai":"/assets/audio/zh-hans/a/haai.mp3","zh-Hans/0/arigatou":"/assets/audio/zh-hans/a/arigatou.mp3","zh-Hans/0/okidoki":"/assets/audio/zh-hans/a/okidoki.mp3","zh-Hans/0/shoushou":"/assets/audio/zh-hans/a/shoushou.mp3","zh-Hans/0/dotira":"/assets/audio/zh-hans/a/dotira.mp3","zh-Hans/0/soudesu":"/assets/audio/zh-hans/a/soudesu.mp3","zh-Hans/0/kekkou":"/assets/audio/zh-hans/a/kekkou.mp3","zh-Hans/0/daijobu":"/assets/audio/zh-hans/a/daijobu.mp3","zh-Hans/1/hai":"/assets/audio/zh-hans/b/hai.mp3","zh-Hans/1/haai":"/assets/audio/zh-hans/b/haai.mp3","zh-Hans/1/arigatou":"/assets/audio/zh-hans/b/arigatou.mp3","zh-Hans/1/okidoki":"/assets/audio/zh-hans/b/okidoki.mp3","zh-Hans/1/shoushou":"/assets/audio/zh-hans/b/shoushou.mp3","zh-Hans/1/dotira":"/assets/audio/zh-hans/b/dotira.mp3","zh-Hans/1/soudesu":"/assets/audio/zh-hans/b/soudesu.mp3","zh-Hans/1/kekkou":"/assets/audio/zh-hans/b/kekkou.mp3","zh-Hans/1/daijobu":"/assets/audio/zh-hans/b/daijobu.mp3","zh-Hans/2/hai":"/assets/audio/zh-hans/c/hai.mp3","zh-Hans/2/haai":"/assets/audio/zh-hans/c/haai.mp3","zh-Hans/2/arigatou":"/assets/audio/zh-hans/c/arigatou.mp3","zh-Hans/2/okidoki":"/assets/audio/zh-hans/c/okidoki.mp3","zh-Hans/2/shoushou":"/assets/audio/zh-hans/c/shoushou.mp3","zh-Hans/2/dotira":"/assets/audio/zh-hans/c/dotira.mp3","zh-Hans/2/soudesu":"/assets/audio/zh-hans/c/soudesu.mp3","zh-Hans/2/kekkou":"/assets/audio/zh-hans/c/kekkou.mp3","zh-Hans/2/daijobu":"/assets/audio/zh-hans/c/daijobu.mp3","hi/0/hai":"/assets/audio/hi/a/hai.mp3","hi/0/haai":"/assets/audio/hi/a/haai.mp3","hi/0/arigatou":"/assets/audio/hi/a/arigatou.mp3","hi/0/okidoki":"/assets/audio/hi/a/okidoki.mp3","hi/0/shoushou":"/assets/audio/hi/a/shoushou.mp3","hi/0/dotira":"/assets/audio/hi/a/dotira.mp3","hi/0/soudesu":"/assets/audio/hi/a/soudesu.mp3","hi/0/kekkou":"/assets/audio/hi/a/kekkou.mp3","hi/0/daijobu":"/assets/audio/hi/a/daijobu.mp3","hi/1/hai":"/assets/audio/hi/b/hai.mp3","hi/1/haai":"/assets/audio/hi/b/haai.mp3","hi/1/arigatou":"/assets/audio/hi/b/arigatou.mp3","hi/1/okidoki":"/assets/audio/hi/b/okidoki.mp3","hi/1/shoushou":"/assets/audio/hi/b/shoushou.mp3","hi/1/dotira":"/assets/audio/hi/b/dotira.mp3","hi/1/soudesu":"/assets/audio/hi/b/soudesu.mp3","hi/1/kekkou":"/assets/audio/hi/b/kekkou.mp3","hi/1/daijobu":"/assets/audio/hi/b/daijobu.mp3","hi/2/hai":"/assets/audio/hi/c/hai.mp3","hi/2/haai":"/assets/audio/hi/c/haai.mp3","hi/2/arigatou":"/assets/audio/hi/c/arigatou.mp3","hi/2/okidoki":"/assets/audio/hi/c/okidoki.mp3","hi/2/shoushou":"/assets/audio/hi/c/shoushou.mp3","hi/2/dotira":"/assets/audio/hi/c/dotira.mp3","hi/2/soudesu":"/assets/audio/hi/c/soudesu.mp3","hi/2/kekkou":"/assets/audio/hi/c/kekkou.mp3","hi/2/daijobu":"/assets/audio/hi/c/daijobu.mp3","es/0/hai":"/assets/audio/es/a/hai.mp3","es/0/haai":"/assets/audio/es/a/haai.mp3","es/0/arigatou":"/assets/audio/es/a/arigatou.mp3","es/0/okidoki":"/assets/audio/es/a/okidoki.mp3","es/0/shoushou":"/assets/audio/es/a/shoushou.mp3","es/0/dotira":"/assets/audio/es/a/dotira.mp3","es/0/soudesu":"/assets/audio/es/a/soudesu.mp3","es/0/kekkou":"/assets/audio/es/a/kekkou.mp3","es/0/daijobu":"/assets/audio/es/a/daijobu.mp3","es/1/hai":"/assets/audio/es/b/hai.mp3","es/1/haai":"/assets/audio/es/b/haai.mp3","es/1/arigatou":"/assets/audio/es/b/arigatou.mp3","es/1/okidoki":"/assets/audio/es/b/okidoki.mp3","es/1/shoushou":"/assets/audio/es/b/shoushou.mp3","es/1/dotira":"/assets/audio/es/b/dotira.mp3","es/1/soudesu":"/assets/audio/es/b/soudesu.mp3","es/1/kekkou":"/assets/audio/es/b/kekkou.mp3","es/1/daijobu":"/assets/audio/es/b/daijobu.mp3","es/2/hai":"/assets/audio/es/c/hai.mp3","es/2/haai":"/assets/audio/es/c/haai.mp3","es/2/arigatou":"/assets/audio/es/c/arigatou.mp3","es/2/okidoki":"/assets/audio/es/c/okidoki.mp3","es/2/shoushou":"/assets/audio/es/c/shoushou.mp3","es/2/dotira":"/assets/audio/es/c/dotira.mp3","es/2/soudesu":"/assets/audio/es/c/soudesu.mp3","es/2/kekkou":"/assets/audio/es/c/kekkou.mp3","es/2/daijobu":"/assets/audio/es/c/daijobu.mp3","fr/0/hai":"/assets/audio/fr/a/hai.mp3","fr/0/haai":"/assets/audio/fr/a/haai.mp3","fr/0/arigatou":"/assets/audio/fr/a/arigatou.mp3","fr/0/okidoki":"/assets/audio/fr/a/okidoki.mp3","fr/0/shoushou":"/assets/audio/fr/a/shoushou.mp3","fr/0/dotira":"/assets/audio/fr/a/dotira.mp3","fr/0/soudesu":"/assets/audio/fr/a/soudesu.mp3","fr/0/kekkou":"/assets/audio/fr/a/kekkou.mp3","fr/0/daijobu":"/assets/audio/fr/a/daijobu.mp3","fr/1/hai":"/assets/audio/fr/b/hai.mp3","fr/1/haai":"/assets/audio/fr/b/haai.mp3","fr/1/arigatou":"/assets/audio/fr/b/arigatou.mp3","fr/1/okidoki":"/assets/audio/fr/b/okidoki.mp3","fr/1/shoushou":"/assets/audio/fr/b/shoushou.mp3","fr/1/dotira":"/assets/audio/fr/b/dotira.mp3","fr/1/soudesu":"/assets/audio/fr/b/soudesu.mp3","fr/1/kekkou":"/assets/audio/fr/b/kekkou.mp3","fr/1/daijobu":"/assets/audio/fr/b/daijobu.mp3","fr/2/hai":"/assets/audio/fr/c/hai.mp3","fr/2/haai":"/assets/audio/fr/c/haai.mp3","fr/2/arigatou":"/assets/audio/fr/c/arigatou.mp3","fr/2/okidoki":"/assets/audio/fr/c/okidoki.mp3","fr/2/shoushou":"/assets/audio/fr/c/shoushou.mp3","fr/2/dotira":"/assets/audio/fr/c/dotira.mp3","fr/2/soudesu":"/assets/audio/fr/c/soudesu.mp3","fr/2/kekkou":"/assets/audio/fr/c/kekkou.mp3","fr/2/daijobu":"/assets/audio/fr/c/daijobu.mp3","ar/0/hai":"/assets/audio/ar/a/hai.mp3","ar/0/haai":"/assets/audio/ar/a/haai.mp3","ar/0/arigatou":"/assets/audio/ar/a/arigatou.mp3","ar/0/okidoki":"/assets/audio/ar/a/okidoki.mp3","ar/0/shoushou":"/assets/audio/ar/a/shoushou.mp3","ar/0/dotira":"/assets/audio/ar/a/dotira.mp3","ar/0/soudesu":"/assets/audio/ar/a/soudesu.mp3","ar/0/kekkou":"/assets/audio/ar/a/kekkou.mp3","ar/0/daijobu":"/assets/audio/ar/a/daijobu.mp3","ar/1/hai":"/assets/audio/ar/b/hai.mp3","ar/1/haai":"/assets/audio/ar/b/haai.mp3","ar/1/arigatou":"/assets/audio/ar/b/arigatou.mp3","ar/1/okidoki":"/assets/audio/ar/b/okidoki.mp3","ar/1/shoushou":"/assets/audio/ar/b/shoushou.mp3","ar/1/dotira":"/assets/audio/ar/b/dotira.mp3","ar/1/soudesu":"/assets/audio/ar/b/soudesu.mp3","ar/1/kekkou":"/assets/audio/ar/b/kekkou.mp3","ar/1/daijobu":"/assets/audio/ar/b/daijobu.mp3","ar/2/hai":"/assets/audio/ar/c/hai.mp3","ar/2/haai":"/assets/audio/ar/c/haai.mp3","ar/2/arigatou":"/assets/audio/ar/c/arigatou.mp3","ar/2/okidoki":"/assets/audio/ar/c/okidoki.mp3","ar/2/shoushou":"/assets/audio/ar/c/shoushou.mp3","ar/2/dotira":"/assets/audio/ar/c/dotira.mp3","ar/2/soudesu":"/assets/audio/ar/c/soudesu.mp3","ar/2/kekkou":"/assets/audio/ar/c/kekkou.mp3","ar/2/daijobu":"/assets/audio/ar/c/daijobu.mp3","pt-BR/0/hai":"/assets/audio/pt-br/a/hai.mp3","pt-BR/0/haai":"/assets/audio/pt-br/a/haai.mp3","pt-BR/0/arigatou":"/assets/audio/pt-br/a/arigatou.mp3","pt-BR/0/okidoki":"/assets/audio/pt-br/a/okidoki.mp3","pt-BR/0/shoushou":"/assets/audio/pt-br/a/shoushou.mp3","pt-BR/0/dotira":"/assets/audio/pt-br/a/dotira.mp3","pt-BR/0/soudesu":"/assets/audio/pt-br/a/soudesu.mp3","pt-BR/0/kekkou":"/assets/audio/pt-br/a/kekkou.mp3","pt-BR/0/daijobu":"/assets/audio/pt-br/a/daijobu.mp3","pt-BR/1/hai":"/assets/audio/pt-br/b/hai.mp3","pt-BR/1/haai":"/assets/audio/pt-br/b/haai.mp3","pt-BR/1/arigatou":"/assets/audio/pt-br/b/arigatou.mp3","pt-BR/1/okidoki":"/assets/audio/pt-br/b/okidoki.mp3","pt-BR/1/shoushou":"/assets/audio/pt-br/b/shoushou.mp3","pt-BR/1/dotira":"/assets/audio/pt-br/b/dotira.mp3","pt-BR/1/soudesu":"/assets/audio/pt-br/b/soudesu.mp3","pt-BR/1/kekkou":"/assets/audio/pt-br/b/kekkou.mp3","pt-BR/1/daijobu":"/assets/audio/pt-br/b/daijobu.mp3","pt-BR/2/hai":"/assets/audio/pt-br/c/hai.mp3","pt-BR/2/haai":"/assets/audio/pt-br/c/haai.mp3","pt-BR/2/arigatou":"/assets/audio/pt-br/c/arigatou.mp3","pt-BR/2/okidoki":"/assets/audio/pt-br/c/okidoki.mp3","pt-BR/2/shoushou":"/assets/audio/pt-br/c/shoushou.mp3","pt-BR/2/dotira":"/assets/audio/pt-br/c/dotira.mp3","pt-BR/2/soudesu":"/assets/audio/pt-br/c/soudesu.mp3","pt-BR/2/kekkou":"/assets/audio/pt-br/c/kekkou.mp3","pt-BR/2/daijobu":"/assets/audio/pt-br/c/daijobu.mp3","id/0/hai":"/assets/audio/id/a/hai.mp3","id/0/haai":"/assets/audio/id/a/haai.mp3","id/0/arigatou":"/assets/audio/id/a/arigatou.mp3","id/0/okidoki":"/assets/audio/id/a/okidoki.mp3","id/0/shoushou":"/assets/audio/id/a/shoushou.mp3","id/0/dotira":"/assets/audio/id/a/dotira.mp3","id/0/soudesu":"/assets/audio/id/a/soudesu.mp3","id/0/kekkou":"/assets/audio/id/a/kekkou.mp3","id/0/daijobu":"/assets/audio/id/a/daijobu.mp3","id/1/hai":"/assets/audio/id/b/hai.mp3","id/1/haai":"/assets/audio/id/b/haai.mp3","id/1/arigatou":"/assets/audio/id/b/arigatou.mp3","id/1/okidoki":"/assets/audio/id/b/okidoki.mp3","id/1/shoushou":"/assets/audio/id/b/shoushou.mp3","id/1/dotira":"/assets/audio/id/b/dotira.mp3","id/1/soudesu":"/assets/audio/id/b/soudesu.mp3","id/1/kekkou":"/assets/audio/id/b/kekkou.mp3","id/1/daijobu":"/assets/audio/id/b/daijobu.mp3","id/2/hai":"/assets/audio/id/c/hai.mp3","id/2/haai":"/assets/audio/id/c/haai.mp3","id/2/arigatou":"/assets/audio/id/c/arigatou.mp3","id/2/okidoki":"/assets/audio/id/c/okidoki.mp3","id/2/shoushou":"/assets/audio/id/c/shoushou.mp3","id/2/dotira":"/assets/audio/id/c/dotira.mp3","id/2/soudesu":"/assets/audio/id/c/soudesu.mp3","id/2/kekkou":"/assets/audio/id/c/kekkou.mp3","id/2/daijobu":"/assets/audio/id/c/daijobu.mp3","bn/0/hai":"/assets/audio/bn/a/hai.mp3","bn/0/haai":"/assets/audio/bn/a/haai.mp3","bn/0/arigatou":"/assets/audio/bn/a/arigatou.mp3","bn/0/okidoki":"/assets/audio/bn/a/okidoki.mp3","bn/0/shoushou":"/assets/audio/bn/a/shoushou.mp3","bn/0/dotira":"/assets/audio/bn/a/dotira.mp3","bn/0/soudesu":"/assets/audio/bn/a/soudesu.mp3","bn/0/kekkou":"/assets/audio/bn/a/kekkou.mp3","bn/0/daijobu":"/assets/audio/bn/a/daijobu.mp3","bn/1/hai":"/assets/audio/bn/b/hai.mp3","bn/1/haai":"/assets/audio/bn/b/haai.mp3","bn/1/arigatou":"/assets/audio/bn/b/arigatou.mp3","bn/1/okidoki":"/assets/audio/bn/b/okidoki.mp3","bn/1/shoushou":"/assets/audio/bn/b/shoushou.mp3","bn/1/dotira":"/assets/audio/bn/b/dotira.mp3","bn/1/soudesu":"/assets/audio/bn/b/soudesu.mp3","bn/1/kekkou":"/assets/audio/bn/b/kekkou.mp3","bn/1/daijobu":"/assets/audio/bn/b/daijobu.mp3","bn/2/hai":"/assets/audio/bn/c/hai.mp3","bn/2/haai":"/assets/audio/bn/c/haai.mp3","bn/2/arigatou":"/assets/audio/bn/c/arigatou.mp3","bn/2/okidoki":"/assets/audio/bn/c/okidoki.mp3","bn/2/shoushou":"/assets/audio/bn/c/shoushou.mp3","bn/2/dotira":"/assets/audio/bn/c/dotira.mp3","bn/2/soudesu":"/assets/audio/bn/c/soudesu.mp3","bn/2/kekkou":"/assets/audio/bn/c/kekkou.mp3","bn/2/daijobu":"/assets/audio/bn/c/daijobu.mp3","ru/0/hai":"/assets/audio/ru/a/hai.mp3","ru/0/haai":"/assets/audio/ru/a/haai.mp3","ru/0/arigatou":"/assets/audio/ru/a/arigatou.mp3","ru/0/okidoki":"/assets/audio/ru/a/okidoki.mp3","ru/0/shoushou":"/assets/audio/ru/a/shoushou.mp3","ru/0/dotira":"/assets/audio/ru/a/dotira.mp3","ru/0/soudesu":"/assets/audio/ru/a/soudesu.mp3","ru/0/kekkou":"/assets/audio/ru/a/kekkou.mp3","ru/0/daijobu":"/assets/audio/ru/a/daijobu.mp3","ru/1/hai":"/assets/audio/ru/b/hai.mp3","ru/1/haai":"/assets/audio/ru/b/haai.mp3","ru/1/arigatou":"/assets/audio/ru/b/arigatou.mp3","ru/1/okidoki":"/assets/audio/ru/b/okidoki.mp3","ru/1/shoushou":"/assets/audio/ru/b/shoushou.mp3","ru/1/dotira":"/assets/audio/ru/b/dotira.mp3","ru/1/soudesu":"/assets/audio/ru/b/soudesu.mp3","ru/1/kekkou":"/assets/audio/ru/b/kekkou.mp3","ru/1/daijobu":"/assets/audio/ru/b/daijobu.mp3","ru/2/hai":"/assets/audio/ru/c/hai.mp3","ru/2/haai":"/assets/audio/ru/c/haai.mp3","ru/2/arigatou":"/assets/audio/ru/c/arigatou.mp3","ru/2/okidoki":"/assets/audio/ru/c/okidoki.mp3","ru/2/shoushou":"/assets/audio/ru/c/shoushou.mp3","ru/2/dotira":"/assets/audio/ru/c/dotira.mp3","ru/2/soudesu":"/assets/audio/ru/c/soudesu.mp3","ru/2/kekkou":"/assets/audio/ru/c/kekkou.mp3","ru/2/daijobu":"/assets/audio/ru/c/daijobu.mp3"},"pages":{"ja":{"name":"日本語","lines":{"hai":"はい","haai":"はーい","arigatou":"ありがとうございます","okidoki":"玄関の前に置いといてください","shoushou":"少々お待ちください","dotira":"どちら様ですか","soudesu":"はい、そうです","kekkou":"結構です","daijobu":"大丈夫です"},"display":"表示言語","voice":"再生言語","play":"再生","stop":"停止","playing":"音声を再生中","close":"閉じる","notice":"日本語は開発者の収録音声が2種類、ほかの11言語は男性の合成音声が各3種類です。","menu":"他の言語","tabs":"ボタン|リスト","path":"/","reset":"自動に戻す","browser":"ブラウザの言語に合わせる"},"en":{"name":"English","lines":{"hai":"Hello?","haai":"Yeah?","arigatou":"Thanks!","okidoki":"Could you leave it by the door?","shoushou":"Just a second.","dotira":"Who is it?","soudesu":"Yeah, that's right.","kekkou":"No, thanks.","daijobu":"I'm good, thanks."},"display":"Display language","voice":"Voice language","play":"Play","stop":"Stop","playing":"Playing","close":"Close","notice":"The two Japanese voices are recordings by the developer. Each other language has three AI-generated male voices. The nine replies are fixed.","menu":"Languages","tabs":"Buttons|List","path":"/en","reset":"Reset to automatic","browser":"Use browser language"},"ko":{"name":"한국어","lines":{"hai":"네?","haai":"네에?","arigatou":"감사합니다.","okidoki":"문 앞에 놔 주세요.","shoushou":"잠시만요.","dotira":"누구세요?","soudesu":"네, 맞아요.","kekkou":"아뇨, 됐습니다.","daijobu":"아, 괜찮아요."},"display":"표시 언어","voice":"재생 언어","play":"재생","stop":"정지","playing":"재생 중","close":"닫기","notice":"일본어는 개발자가 직접 녹음한 두 가지 목소리예요. 나머지 11개 언어는 언어마다 AI로 합성한 남자 목소리 세 가지를 제공합니다.","menu":"언어 선택","tabs":"버튼|목록","path":"/ko","reset":"자동 설정으로 돌아가기","browser":"브라우저 언어로 표시"},"zh-Hans":{"name":"简体中文","lines":{"hai":"喂？","haai":"哎，您好。","arigatou":"谢谢。","okidoki":"麻烦放在门口就好。","shoushou":"请稍等一下。","dotira":"请问哪位？","soudesu":"对，没错。","kekkou":"不用了，谢谢。","daijobu":"不用麻烦了，谢谢。"},"display":"显示语言","voice":"播放语言","play":"播放","stop":"停止","playing":"正在播放","close":"关闭","notice":"日语提供开发者本人录制的两种声音。其他 11 种语言各有 3 种 AI 合成男声。每种语言提供 9 句固定回复。","menu":"语言","tabs":"按钮|列表","path":"/zh-hans","reset":"恢复自动选择","browser":"使用浏览器语言"},"hi":{"name":"हिन्दी","lines":{"hai":"हैलो?","haai":"हाँ जी?","arigatou":"शुक्रिया।","okidoki":"दरवाज़े के बाहर रख दीजिए, प्लीज़।","shoushou":"एक सेकंड।","dotira":"कौन है?","soudesu":"जी हाँ, बिल्कुल।","kekkou":"नहीं, शुक्रिया।","daijobu":"जी, ज़रूरत नहीं है।"},"display":"स्क्रीन की भाषा","voice":"ऑडियो की भाषा","play":"चलाएँ","stop":"रोकें","playing":"ऑडियो चल रहा है","close":"बंद करें","notice":"जापानी की दोनों आवाज़ें डेवलपर ने रिकॉर्ड की हैं। बाकी 11 भाषाओं में हर भाषा के लिए एआई से बनी 3 पुरुष आवाज़ें हैं।","menu":"भाषाएँ","tabs":"बटन|सूची","path":"/hi","reset":"फिर से अपने आप चुनें","browser":"ब्राउज़र की भाषा चुनें"},"es":{"name":"Español","lines":{"hai":"¿Sí?","haai":"¿Hola?","arigatou":"Gracias.","okidoki":"¿Lo puede dejar en la puerta, por favor?","shoushou":"Un segundo, por favor.","dotira":"¿Quién es?","soudesu":"Sí, así es.","kekkou":"No, gracias.","daijobu":"Estoy bien, gracias."},"display":"Idioma de pantalla","voice":"Idioma de la voz","play":"Reproducir","stop":"Detener","playing":"Reproduciendo","close":"Cerrar","notice":"El desarrollador grabó las dos voces en japonés. Cada uno de los otros 11 idiomas tiene tres voces masculinas generadas con IA.","menu":"Idiomas","tabs":"Botones|Lista","path":"/es","reset":"Volver al modo automático","browser":"Usar el idioma del navegador"},"fr":{"name":"Français","lines":{"hai":"Oui ?","haai":"Allô ?","arigatou":"Merci beaucoup.","okidoki":"Vous pouvez le laisser devant la porte, s’il vous plaît ?","shoushou":"Un instant, s’il vous plaît.","dotira":"Qui est là ?","soudesu":"Oui, c’est ça.","kekkou":"Non merci.","daijobu":"Ça ira, merci."},"display":"Langue d’affichage","voice":"Langue de la voix","play":"Lire","stop":"Arrêter","playing":"Lecture en cours","close":"Fermer","notice":"Le développeur a enregistré les deux voix japonaises. Chacune des 11 autres langues propose trois voix masculines de synthèse générées par IA.","menu":"Langues","tabs":"Boutons|Liste","path":"/fr","reset":"Rétablir le choix automatique","browser":"Utiliser la langue du navigateur"},"ar":{"name":"العربية","lines":{"hai":"ألو؟","haai":"نعم؟","arigatou":"شكرًا لك.","okidoki":"ممكن تتركه عند الباب، لو سمحت؟","shoushou":"لحظة من فضلك.","dotira":"مين على الباب؟","soudesu":"نعم، صحيح.","kekkou":"لا، شكرًا.","daijobu":"ما في داعي، شكرًا."},"display":"لغة العرض","voice":"لغة الصوت","play":"تشغيل","stop":"إيقاف","playing":"جارٍ التشغيل","close":"إغلاق","notice":"سجّل المطوّر الصوتين اليابانيين بنفسه. ولكل لغة من اللغات الإحدى عشرة الأخرى ثلاثة أصوات رجالية مولّدة بالذكاء الاصطناعي.","menu":"اللغات","tabs":"أزرار|قائمة","path":"/ar","reset":"العودة إلى الاختيار التلقائي","browser":"استخدام لغة المتصفح"},"pt-BR":{"name":"Português (Brasil)","lines":{"hai":"Alô?","haai":"Oi?","arigatou":"Obrigado.","okidoki":"Pode deixar na porta, por favor?","shoushou":"Só um segundo.","dotira":"Quem é?","soudesu":"Isso mesmo.","kekkou":"Não, obrigado.","daijobu":"Tá tudo certo, obrigado."},"display":"Idioma da tela","voice":"Idioma da voz","play":"Reproduzir","stop":"Parar","playing":"Reproduzindo","close":"Fechar","notice":"O desenvolvedor gravou as duas vozes em japonês. Cada um dos outros 11 idiomas tem três vozes masculinas geradas por IA.","menu":"Idiomas","tabs":"Botões|Lista","path":"/pt-br","reset":"Voltar ao modo automático","browser":"Usar o idioma do navegador"},"id":{"name":"Bahasa Indonesia","lines":{"hai":"Halo?","haai":"Iya?","arigatou":"Terima kasih.","okidoki":"Tolong taruh di depan pintu, ya.","shoushou":"Sebentar, ya.","dotira":"Siapa, ya?","soudesu":"Iya, betul.","kekkou":"Tidak, terima kasih.","daijobu":"Nggak usah, makasih."},"display":"Bahasa tampilan","voice":"Bahasa suara","play":"Putar","stop":"Hentikan","playing":"Sedang diputar","close":"Tutup","notice":"Dua suara bahasa Jepang direkam oleh pengembang. Sebelas bahasa lainnya masing-masing memiliki tiga suara pria yang dibuat dengan AI.","menu":"Bahasa","tabs":"Tombol|Daftar","path":"/id","reset":"Kembali ke pilihan otomatis","browser":"Ikuti bahasa peramban"},"bn":{"name":"বাংলা","lines":{"hai":"হ্যালো?","haai":"হ্যাঁ, বলুন।","arigatou":"ধন্যবাদ।","okidoki":"দরজার সামনে রেখে দিন, দয়া করে।","shoushou":"একটু দাঁড়ান।","dotira":"কে ওখানে?","soudesu":"হ্যাঁ, ঠিকই।","kekkou":"না, ধন্যবাদ।","daijobu":"না, লাগবে না।"},"display":"পর্দার ভাষা","voice":"অডিওর ভাষা","play":"চালান","stop":"থামান","playing":"চলছে","close":"বন্ধ করুন","notice":"জাপানি ভাষার দুটি কণ্ঠ ডেভেলপার নিজে রেকর্ড করেছেন। বাকি ১১টি ভাষার প্রতিটিতে এআই দিয়ে তৈরি তিনটি করে পুরুষকণ্ঠ রয়েছে।","menu":"ভাষা","tabs":"বোতাম|তালিকা","path":"/bn","reset":"আবার স্বয়ংক্রিয়ভাবে বাছুন","browser":"ব্রাউজারের ভাষা ব্যবহার করুন"},"ru":{"name":"Русский","lines":{"hai":"Алло?","haai":"Да, слушаю.","arigatou":"Спасибо.","okidoki":"Оставьте у двери, пожалуйста.","shoushou":"Секундочку.","dotira":"Кто там?","soudesu":"Да, всё верно.","kekkou":"Нет, спасибо.","daijobu":"Всё в порядке, спасибо."},"display":"Язык интерфейса","voice":"Язык озвучки","play":"Слушать","stop":"Стоп","playing":"Идёт воспроизведение","close":"Закрыть","notice":"Два японских варианта записал сам разработчик. Для каждого из остальных 11 языков доступны три мужских голоса, созданных с помощью ИИ.","menu":"Языки","tabs":"Кнопки|Список","path":"/ru","reset":"Выбирать автоматически","browser":"Использовать язык браузера"}},"strings":{"ja":["声のタイプ","表示言語と同じ","決定","丁寧な声","淡々とした声","おまかせ","音声","音声を再生できませんでした。もう一度タップしてください。"],"en":["Voice","Same as display","Done","Polite","Direct","Random","Voice","Can’t play this reply. Tap to try again."],"ko":["목소리","표시 언어와 동일","완료","정중한 목소리","담담한 목소리","무작위","목소리","재생할 수 없습니다. 다시 눌러 주세요."],"zh-Hans":["声音","与显示语言相同","完成","礼貌","平淡","随机","声音","无法播放，请再点一次。"],"hi":["आवाज़","स्क्रीन की भाषा जैसी","हो गया","विनम्र","सीधी","कोई भी","आवाज़","ऑडियो नहीं चला। फिर से टैप करें।"],"es":["Voz","Igual que la pantalla","Listo","Cordial","Directa","Al azar","Voz","No se pudo reproducir. Vuelve a pulsar."],"fr":["Voix","Comme l’affichage","Valider","Polie","Directe","Au hasard","Voix","Lecture impossible. Touchez à nouveau la phrase."],"ar":["الصوت","مثل لغة العرض","تم","مهذّب","مباشر","عشوائي","صوت","تعذّر التشغيل. اضغط مرة أخرى."],"pt-BR":["Voz","Mesmo idioma da tela","Concluir","Cordial","Direta","Aleatória","Voz","Não foi possível reproduzir. Toque novamente."],"id":["Suara","Sama dengan bahasa tampilan","Selesai","Sopan","Lugas","Acak","Suara","Audio tidak dapat diputar. Ketuk lagi."],"bn":["কণ্ঠস্বর","পর্দার ভাষার মতো","সম্পন্ন","নম্র","সরাসরি","যেকোনো","কণ্ঠ","অডিও চালানো যায়নি। আবার ট্যাপ করুন।"],"ru":["Голос","Как в интерфейсе","Готово","Вежливо","Сдержанно","Случайно","Голос","Не удалось воспроизвести. Нажмите ещё раз."]}};
const codes=Object.keys(pages);
const mediaQuery=matchMedia('(min-width:850px)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const isDemo=html.dataset.mode==='demo';
const args=new URLSearchParams(location.hash.slice(1));
const known=(key)=>codes.includes(key)?key:'';
const view=known(document.documentElement.lang)||codes.find(k=>pages[k].path===location.pathname)||'ja';
const initial=known(args.get('voice'));
const state={ui:view,fixed:initial,speakers:Object.create(null),random:Math.random()<.5?0:1};
const currentVoice=()=>state.fixed||state.ui;
const currentSpeaker=()=>state.speakers[currentVoice()]||0;
const clipIndex=()=>currentVoice()==='ja'&&currentSpeaker()===2?state.random:currentSpeaker();
const dir=(key)=>key==='ar'?'rtl':'ltr';
const labels=()=>strings[state.ui];
const copy=()=>pages[state.ui];
const speakers=()=>currentVoice()==='ja'?labels().slice(3,6):['A','B','C'].map(c=>labels()[6]+' '+c);
const names={'pt-BR':'Português','id':'Indonesia'};
const compact=(key)=>names[key]||pages[key].name;
const cards=many('.board');
const template=id=>one('#'+id).content.cloneNode(true);
const live=one('#live');
const fault=one('#fault');
const voices=one('#voice-dialog');
const languages=one('#language-dialog');
const controls=many('.switcher button');
const display=one('#display');
const language=one('#language');
const order={
 a:['okidoki','hai','dotira','shoushou','arigatou','haai','soudesu','kekkou','daijobu'],
 b:['hai','dotira','okidoki','shoushou','arigatou','haai','soudesu','kekkou','daijobu']
};
const groups={okidoki:['玄関の前に','置いといてください'],dotira:['どちら様','ですか'],shoushou:['少々お待ち','ください'],arigatou:['ありがとう','ございます'],soudesu:['はい、','そうです']};
let lastSingle='a';
let wideMode='a';
let active=null,frame=0,dismissTimer=0;

function mountIcons(scope){
 for(const slot of many('[data-mark]',scope)){
  if(!slot.firstChild)slot.innerHTML=icon(slot.dataset.mark);
 }
}
function spokenText(node,code,key,grouped){
 const words=pages[code].lines[key];
 node.lang=code;
 node.dir=dir(code);
 node.classList.toggle('dense',words.length>34);
 if(grouped&&code==='ja'&&groups[key]&&groups[key].join('')===words){
  node.replaceChildren(...groups[key].map(value=>{
   const part=document.createElement('span');
   part.className=key==='okidoki'?'unit pair':'unit';
   part.textContent=value;
   return part;
  }));
 }else node.textContent=words;
}
function resetPlayback(){
 const prior=active;
 active=null;
 cancelAnimationFrame(frame);frame=0;
 clearTimeout(dismissTimer);fault.hidden=true;live.textContent='';
 if(!prior)return;
 for(const surface of cards)surface.dataset.playing='false';
 prior.button.setAttribute('aria-pressed','false');
 prior.button.setAttribute('aria-label',prior.original);
 prior.progress.style.transform='scaleX(0)';
 prior.clip.pause();
 prior.clip.removeAttribute('src');
 prior.clip.load();
}
function play(button){
 for(const b of many("[data-focus]"))delete b.dataset.focus;
 const same=active&&active.button===button;
 resetPlayback();
 if(same)return;
 const key=button.dataset.line;
 const folder=currentVoice()+'/'+clipIndex()+'/';
 const sound=audio[folder+key];
 const clip=new Audio();
 const run={clip,button,original:button.getAttribute('aria-label'),progress:one('.progress',button)};
 active=run;
 const error=()=>{
  if(active!==run)return;
  resetPlayback();
  fault.textContent=labels()[7];
  fault.hidden=false;
  dismissTimer=setTimeout(()=>{fault.hidden=true},5000);
 };
 if(!sound){error();return}
 const draw=()=>{
  if(active!==run||reduced.matches)return;
  if(Number.isFinite(clip.duration)&&clip.duration>0){
   const fraction=Math.min(1,Math.max(0,clip.currentTime/clip.duration));
   run.progress.style.transform='scaleX('+fraction+')';
  }
  if(!clip.paused)frame=requestAnimationFrame(draw);
 };
 const finish=()=>{if(active===run)resetPlayback()};
 clip.addEventListener('ended',finish,{once:true});
 clip.addEventListener('error',error,{once:true});
 clip.addEventListener('playing',()=>{
  if(active!==run)return;
  // Buffering can fire "playing" again on the same clip.
  if(!run.started){
   run.started=true;
   if(view!=='ja')document.dispatchEvent(new Event('vg:playing'));
   else if(typeof trackEvent==='function')trackEvent('play_audio',{play_source:'phrase_row_play_button'});
  }
  live.textContent=copy().playing+' · '+pages[currentVoice()].lines[key];
  cancelAnimationFrame(frame);
  draw();
 });
 clip.addEventListener('pause',()=>{if(clip.paused&&!clip.ended)finish()});
 button.setAttribute('aria-pressed','true');
 button.setAttribute('aria-label',copy().stop+' · '+pages[currentVoice()].lines[key]);
 for(const surface of cards)surface.dataset.playing='true';
 try{
  clip.src=sound;
  const promise=clip.play();
  if(promise)promise.catch(error);
 }catch{error()}
}
function openVoiceDialog(){
 resetPlayback();
 const items=one('#speakers');
 items.replaceChildren();
 one('#voice-title').textContent=labels()[0]+' · '+compact(currentVoice());
 speakers().forEach((name,index)=>{
  const option=document.createElement('button');
  option.type='button';option.className='option';option.dataset.speaker=String(index);
  option.setAttribute('aria-pressed',String(index===currentSpeaker()));
  option.textContent=name;
  const check=document.createElement('span');
  check.dataset.mark='check';
  option.append(check);
  if(index===currentSpeaker())option.autofocus=true;
  option.addEventListener('click',()=>{
   state.speakers[currentVoice()]=index;
   voices.close();refresh();
  });
  items.append(option);
 });
 mountIcons(items);
 voices.showModal();
 one('[aria-pressed=true]',items).focus({preventScroll:true});
}
function populate(select,includeDisplay){
 select.replaceChildren();
 if(includeDisplay)select.add(new Option(labels()[1],''));
 for(const key of codes){
  const option=new Option(pages[key].name,key);
  option.lang=key;option.dir=dir(key);select.add(option);
 }
}
function openLanguages(){
 resetPlayback();
 one('#language-title').textContent=copy().menu;
 one('label[for=display]').textContent=copy().display;
 one('label[for=language]').textContent=copy().voice;
 one('.about').textContent=copy().notice;
 one('#save').textContent=labels()[2];
 populate(display,false);populate(language,true);
 display.value=state.ui;language.value=state.fixed;
 languages.showModal();display.focus({preventScroll:true});
}
one('#save').addEventListener('click',()=>{
 if(!known(display.value)||language.value&&!known(language.value))return;
 pref('ui',display.value);pref('voice',language.value);pref('first','');
 const hash=new URLSearchParams();if(language.value){hash.set('voice',language.value);hash.set('fixed','1')}
 const target=pages[display.value].path+(hash.size?'#'+hash:'');
 if(display.value!==view){location.assign(target);return}
 history.replaceState(null,'',target);
 state.ui=display.value;
 state.fixed=language.value;
 one('.suggested-locale')?.remove();
 one('.switcher').classList.remove('has-suggestion');
 languages.close();refresh();
});
for(const modal of [languages,voices]){
 one('.dismiss',modal).addEventListener('click',()=>modal.close());
 modal.addEventListener('click',(event)=>{
  if(event.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)modal.close();
 });
}
function createBoard(container){
 container.append(template('board-content'));
 const key=container.id;
 const pad=one('.pad',container);
 for(const id of order[key]){
  const content=template('phrase');
  const btn=one('button',content);
  btn.dataset.line=id;
  if(key==='a'&&id==='okidoki'){
   btn.classList.add('lead');
   btn.append(template('ribbon'));
  }
  btn.addEventListener('click',()=>play(btn));
  pad.append(content);
 }
 one('.stop',container).addEventListener('click',resetPlayback);
 one('.voice',container).addEventListener('click',openVoiceDialog);
 one('.languages',container).addEventListener('click',openLanguages);
}
function refresh(){
 const ui=state.ui,voice=currentVoice(),p=copy(),mixed=ui!==voice;
 html.lang=ui;html.dir=dir(ui);
 for(const close of many('.dismiss'))close.setAttribute('aria-label',p.close);
 for(const card of cards){
  card.lang=ui;card.dir=dir(ui);
  card.dataset.mixed=String(mixed);
  one('h2 span',card).textContent=ui==='ja'?'ひとり防犯ボイス':'VoiceGuard';
  const globe=one('.languages',card);
  one('bdi',globe).textContent=compact(ui);
  globe.setAttribute('aria-label',p.display+' · '+p.name+' / '+p.voice+' · '+pages[voice].name);
  const name=speakers()[currentSpeaker()];
  const primary=one('.speaker',card);
  primary.textContent=name;
  if(mixed){
   const detail=document.createElement('small');
   detail.lang=voice;detail.dir=dir(voice);detail.textContent=compact(voice);
   primary.prepend(detail);
  }
  one('.voice',card).setAttribute('aria-label',labels()[0]+' · '+pages[voice].name+' · '+name);
  one('.stop-text',card).textContent=p.stop;
  for(const btn of many('.line',card)){
   const id=btn.dataset.line;
   const tr=one('.meaning',btn);
   spokenText(one('.spoken',btn),voice,id,card.id==='a');
   tr.hidden=!mixed;
   if(mixed)spokenText(tr,ui,id,false);else tr.textContent='';
   btn.setAttribute('aria-label',p.play+' · '+pages[voice].lines[id]+(mixed?' · '+p.lines[id]:''));
  }
 }
}
function setView(view){
 if(view==='both'&&!mediaQuery.matches)view=lastSingle;
 if(view!=='both')lastSingle=view;
 if(mediaQuery.matches)wideMode=view;
 if(html.dataset.view!==view)resetPlayback();
 html.dataset.view=view;
 for(const control of controls)control.setAttribute('aria-pressed',String(control.dataset.show===view));
 for(const card of cards)card.hidden=view!=='both'&&card.id!==view;
}
const stringsTab=copy().tabs.split('|');
controls.forEach((c,i)=>c.lastChild.textContent=stringsTab[i]);
one('nav').lang=view;one('nav').setAttribute('aria-label',stringsTab.join(' / '));
one('#auto').textContent=copy().reset;one('#browser').textContent=copy().browser;
function pref(k,v){document.cookie='vg_'+k+'='+v+'; Path=/start; Max-Age='+(v?7776000:0)+'; SameSite=Lax; Secure'}
for(const option of ['auto','browser'])one('#'+option).onclick=()=>{pref('voice','');pref('ui','');pref('first',option==='browser'?'device':'');location.assign('/start')};
for(const card of cards)createBoard(card);
const shortcut=new URLSearchParams(location.search);
const chosen=args.get('line')||shortcut.get('phrase')||(typeof launchParams!=='undefined'?launchParams.phrase:'');
for(const line of many('.line'))if(line.dataset.line===chosen)line.dataset.focus='yes';
const oldVoice=shortcut.get('voice')||(typeof launchParams!=='undefined'?launchParams.voice:'');
const ix=['young_polite','young_blunt','random'].indexOf(oldVoice);
if(ix>=0)state.speakers.ja=ix;
// The original language hint lives inside the header hidden by .vg-ready.
// Reuse its locale policy, without navigating or saving a preference on load.
function offerLanguage(){
 if(view!=='ja'||location.pathname!=='/'||oldVoice||['auto','fixed','voice'].some(k=>args.has(k)))return;
 const source=document.getElementById('vg-suggest');
 if(!source||source.hidden)return;
 const lang=known(source.lang);
 if(!lang||lang==='ja'||source.getAttribute('href')!==pages[lang].path)return;
 const link=document.createElement('a');
 link.className='suggested-locale';
 link.lang=link.hreflang=lang;
 link.href=pages[lang].path;
 if(order.a.includes(chosen))link.hash='line='+chosen;
 link.setAttribute('aria-label',source.textContent);
 const label=document.createElement('bdi');
 label.dir=dir(lang);
 label.textContent=compact(lang);
 const arrow=document.createElement('span');
 arrow.setAttribute('aria-hidden','true');
 arrow.textContent='→';
 link.append(label,arrow);
 const style=document.createElement('style');
 style.textContent=`
  .switcher.has-suggestion{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
  .has-suggestion nav{min-width:0;width:min(62%,258px)}
  .has-suggestion button{padding-inline:4px;gap:4px;overflow-wrap:anywhere}
  .suggested-locale{display:inline-flex;gap:5px;align-items:center;justify-content:center;
   min-height:44px;min-width:44px;max-width:100%;font-size:.9rem;font-weight:700;color:#005b4a;
   padding-inline:8px;text-decoration:none;overflow-wrap:anywhere;line-height:1.25;border-radius:10px}
  .suggested-locale:hover,.suggested-locale:active{background:#d9ece6;text-decoration:underline}
  .suggested-locale:focus-visible{outline:3px solid #164fe8;outline-offset:-3px}
  @media(max-width:359px){.has-suggestion button{font-size:.77rem}.suggested-locale{font-size:.85rem;padding-inline:3px}}
 `;
 const bar=one('.switcher');
 box.append(style);
 bar.classList.add('has-suggestion');
 bar.append(link);
}
mountIcons(box);
if(isDemo){
 offerLanguage();
 for(const control of controls)control.addEventListener('click',()=>{setView(control.dataset.show);try{localStorage.setItem('vg_layout',control.dataset.show)}catch{}});
 mediaQuery.addEventListener('change',()=>setView(mediaQuery.matches?wideMode:lastSingle));
 let start=args.get('view');try{start=start||localStorage.getItem('vg_layout')}catch{}
 setView(['a','b'].includes(start)?start:'a');
}else setView(html.dataset.mode==='b'?'b':'a');
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetPlayback()});
window.addEventListener('pagehide',resetPlayback);
document.addEventListener('keydown',(event)=>{if(event.key==='Escape'&&active)resetPlayback()});
refresh();
document.documentElement.classList.add('vg-ready');
})();
})();
