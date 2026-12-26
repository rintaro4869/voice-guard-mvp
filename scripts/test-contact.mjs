import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {makeLocalePolicy} from '../lib/voiceguard-locale.mjs';

// Run after the site build. All actions use in-memory mail and clipboard doubles.
const read = p => readFileSync(new URL('../'+p,import.meta.url),'utf8');
const live = p => read('dist/'+p);
const ui = JSON.parse(read('scripts/i18n/contact.json'));
const paths = makeLocalePolicy().paths;
const route = lang => lang === 'ja' ? '/contact' : '/contact-' + lang.toLowerCase();
const supported = Object.keys(paths);
const email = read('about.html').match(/href="mailto:([^"]+)"/)[1];
const sample = 'Test こんにちは & مرحباً 😊\nBcc: other@example.invalid?x=a&bcc=e%40example.invalid #';
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

function screen(lang,clipboard=true,agent) {
  const events = new Map(), ids = {}, address = 'support@example.invalid';
  const copies = [], flags = {hidden:true}, sent = [];
  const get = key => ids[key] ||= {
    checked:false,hidden:true,dataset:{},value:'',labels:[{textContent:key}],textContent:'',
    focus(){this.focused=true;},select(){this.selected=true;},
    setAttribute(name,val){this[name]=val;},removeAttribute(name){delete this[name];},
    closest(){return flags;},addEventListener(name,fn){events.set(key+':'+name,fn);}
  };
  const buttons = ['to','subject','body'].map(k=>{
    const button=get('button-'+k);
    button.dataset.copy='copy-'+k;
    return button;
  });
  get('fallback').querySelectorAll=()=>buttons;
  get('notice').dataset={success:'ok',select:'select'};
  get('copy-to').value=address;
  get('topic').value='question';
  get('topic').selectedOptions=[{textContent:ui[lang].question}];
  get('reply').value=lang;
  get('reply').selectedOptions=[{textContent:ui[lang].language}];
  get('reply').options=supported.map(value=>({value}));
  const navigator=agent??{userAgent:'Mozilla/5.0 (iPhone; PRIVATE) Version/18.0 Mobile/15E148 Safari/604.1',
    platform:'iPhone',maxTouchPoints:5};
  if(clipboard)navigator.clipboard={writeText(value){copies.push(value)}};
  const env={navigator,document:{getElementById:get,documentElement:{lang}},
    window:{location:{set href(value){sent.push(value)}}}};
  runInNewContext(live('assets/contact/form.js'),env);
  function trigger(type){return events.get(type)({preventDefault(){}});}
  return {address,copies,sent,trigger,get,flags,submit:()=>trigger('inquiry:submit')};
}

test('every indexed footer and operator contact section use visible localized links',()=>{
  const urls=[...live('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]));
  assert.ok(urls.length>=62);
  assert.equal(read('sitemap.xml'),live('sitemap.xml'));
  for(const {pathname} of urls){
    const name=pathname==='/'?'index.html':pathname.slice(1)+'.html';
    const h=live(name),lang=h.match(/<html\b[^>]*lang="([^"]+)"/)[1];
    assert.ok(!pathname.startsWith('/contact'));
    assert.match(h,/<footer[\s\S]*data-contact[\s\S]*<\/footer>/,name);
    assert.equal(h.split('data-contact href=').length,2,name);
    assert.doesNotMatch(h,/<aside\b[^>]*data-vg-metrics\b[^>]*>(?:(?!<\/aside>)[\s\S])*?data-contact/,name);
    assert.ok(h.includes('data-contact href="'+route(lang)+'">'+escape(ui[lang].link)+'</a>'),name);
  }
  assert.match(live('about.html'),/<section[^>]*id="contact"[^>]*>\s*<h2>[^<]*<\/h2>\s*<p><a href="\/contact">/);
  for (const text of [read('privacy.html'),live('privacy.html')]) {
    assert.ok(text.includes('Googleの翻訳機能') && text.includes('to Google for translation'));
    assert.ok(text.includes('音声リクエストには個別に返信していません'));
    assert.ok(!text.includes('第三者に提供することはありません'));
  }
  assert.deepEqual(Object.keys(ui).sort(),[...supported].sort());
});

for(const lang of supported){
  test(lang+' localized, accessible and free of tracking on the form',()=>{
    const html=live(route(lang).slice(1)+'.html');
    assert.ok(html.includes('<html lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'">'));
    assert.equal((html.match(/<option[^>]* selected/g)||[]).length,1);
    assert.ok(html.includes('value="'+lang+'" selected'));
    assert.ok(html.includes('href="'+paths[lang]+'"'));
    assert.ok(html.includes('href="mailto:'+email+'?subject='+encodeURIComponent('[VoiceGuard]['+lang+'][web][question]')+'"'));
    assert.ok(html.includes('name="robots" content="noindex,follow"'));
    assert.match(html,/connect-src 'none'/);
    assert.doesNotMatch(html,/https?:\/\/|gtag|analytics\.js|dataLayer|affiliate|<iframe|<form[^>]+ action=/i);
    assert.doesNotMatch(live('assets/contact/form.js'),/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|innerHTML|document\.cookie/);
    for(const name of ['include','topic','reply','message','manual','compose','hint','title','copy','invalid','policy'])assert.ok(html.includes(escape(ui[lang][name])),name);
  });
  test(lang+' drafts to a fixed recipient with optional coarse details',()=>{
    const t=screen(lang);
    assert.equal(t.get('inquiry').hidden,false);
    assert.equal(t.get('device').checked,false);
    assert.equal(t.get('topic-value').textContent,ui[lang].question);
    assert.equal(t.get('reply-value').textContent,ui[lang].language);
    assert.equal(t.get('simple').hidden,true);
    assert.equal(t.sent.length,0);
    for(const topic of ['bug','question','privacy']){
      for(const opt of [true,false]){
        t.get('device').checked=opt;
        t.get('topic').value=topic;
        t.get('message').value=sample;
        t.trigger('inquiry:input');
        assert.equal(t.sent.length,0);
        t.submit();
        assert.equal(t.sent.length,1);
        const url=new URL(t.sent.pop());
        assert.equal(url.protocol,'mailto:');assert.equal(url.pathname,t.address);
        assert.equal(url.hash,'');
        assert.deepEqual([...url.searchParams.keys()],['subject','body']);
        const body=url.searchParams.get('body');
        assert.equal(url.searchParams.get('subject'),'[VoiceGuard]['+lang+'][web]['+topic+']');
        assert.equal(body.replaceAll('\r\n','\n'),t.get('copy-body').value);
        assert.ok(body.startsWith(sample.replaceAll('\n','\r\n')));
        assert.equal(body.includes('iOS / iPadOS · Safari'),opt);
        assert.equal(body.includes('PRIVATE'),false);
        if(!opt)assert.equal(body,sample.replaceAll('\n','\r\n'));
      }
    }
    for(const other of supported){
      t.get('reply').value=other;
      t.get('reply').selectedOptions=[{textContent:ui[other].language}];
      t.submit();
      assert.equal(t.get('reply-value').textContent,ui[other].language);
      assert.equal(t.get('reply-value').lang,other);
      assert.equal(new URL(t.sent.pop()).searchParams.get('subject'),'[VoiceGuard]['+other+'][web][privacy]');
    }
  });
}
test('whitespace, tampered tokens, long UTF-8, manual copy and clipboard denial',async()=>{
  const t=screen('en');
  assert.equal(t.get('button-body').disabled,true);
  t.get('message').value='\r\n\u0000  ';t.submit();
  assert.equal(t.sent.length,0);assert.equal(t.get('message')['aria-invalid'],'true');
  t.get('message').value='हिन्दी'.repeat(110);t.submit();
  assert.equal(t.sent.length,0);assert.equal(t.get('fallback').open,true);assert.equal(t.get('length').hidden,false);
  assert.equal(t.get('copy-body').value,t.get('message').value);
  await t.trigger('button-body:click');assert.deepEqual(t.copies,[t.get('message').value]);
  assert.equal(t.get('button-body').disabled,false);
  assert.equal(t.get('notice').textContent,'copy-body · ok');
  t.get('message').value='x';t.get('topic').value='\r\ncc:';t.get('reply').value='&bcc=';t.submit();
  assert.equal(new URL(t.sent.pop()).searchParams.get('subject'),'[VoiceGuard][en][web][question]');
  const n=screen('ja',false);n.get('message').value='Test';n.trigger('inquiry:input');
  await n.trigger('button-subject:click');assert.equal(n.get('copy-subject').selected,true);
  n.get('message').value='x'.repeat(2001);n.submit();assert.equal(n.sent.length,0);
});
test('only recognized OS and browser families are included',()=>{
  for(const [ua,platform,touch,display] of [
    ['Mac OS Version/18.0 Safari/604','MacIntel',5,'iOS / iPadOS · Safari'],
    ['Android SamsungBrowser/1 Chrome/1','Linux',2,'Android · Samsung Internet'],
    ['Windows Chrome/105 Edg/105','Win32',1,'Windows · Edge'],
    ['Unknown PRIVATE','other',0,'']
  ]){
    const t=screen('ja',false,{userAgent:ua,platform,maxTouchPoints:touch});
    assert.equal(t.get('summary').textContent,display);
    assert.equal(t.flags.hidden,!display);
  }
});
