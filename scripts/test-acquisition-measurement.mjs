import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const origin = 'https://voiceguardhitoribouhan.pages.dev';
const appStore = 'https://apps.apple.com/jp/app/id6803588933';

function startPage(query, options = {}) {
  const events = [];
  const documentListeners = new Map();
  class Element {
    classList = { add() {}, remove() {}, toggle() {} };
    addEventListener() {}
    append() {}
    appendChild() {}
    setAttribute() {}
    closest() { return this; }
  }
  const primaryStoreLink = Object.assign(new Element(), { href: appStore });
  const document = {
    addEventListener: (name, listener) => documentListeners.set(name, listener),
    body: new Element(),
    createElement: () => new Element(),
    getElementById: (id) => ['installSection', 'scenarioPresets'].includes(id) ? null : new Element(),
    querySelectorAll: (selector) =>
      selector === `a[data-cta-kind='app_store'][href='${appStore}']` ? [primaryStoreLink] : [],
  };
  const navigator = { userAgent: 'iPhone' };
  const window = {
    location: new URL(`/${query}`, origin),
    navigator,
    addEventListener() {},
    matchMedia: () => ({ matches: false }),
    history: {
      replaceState(_state, _title, url) {
        window.location = new URL(url, origin);
      },
    },
  };
  if (!options.disableAnalytics) {
    window.gtag = (kind, name, params) => {
      assert.equal(kind, 'event');
      events.push({ name, params });
    };
  }
  class Audio extends Element {}
  vm.runInNewContext(app, { window, document, navigator, Element, Audio, URL, URLSearchParams });
  return {
    events,
    location: () => window.location,
    storeURL: () => primaryStoreLink.href,
    click(href) {
      const anchor = Object.assign(new Element(), {
        href,
        dataset: { slot: 'hero_app_store' },
        textContent: 'App Store',
      });
      documentListeners.get('click')({
        target: anchor,
        preventDefault: () => assert.fail('Analytics must not prevent navigation'),
      });
    },
  };
}

for (const [source, route] of [
  ['blog_okihai_security', 'delivery_web'],
  ['vg_visitor_social', 'visitor_social'],
]) {
  test(`attributes ${route} after the entry query is cleared`, () => {
    const page = startPage(`?source=${source}`);
    assert.equal(page.location().searchParams.has('source'), false);
    const destination = new URL(page.storeURL());
    assert.equal(destination.origin, 'https://apps.apple.com');
    assert.equal(destination.pathname.endsWith('/id6803588933'), true);
    assert.equal(destination.searchParams.get('ct'), `vg_${route}_20261208`);
    assert.equal(destination.searchParams.get('pt'), '128690542');
    page.click(page.storeURL());
    assert.deepEqual(page.events.map((event) => event.name), [
      'launch_app',
      `vg_${route}_arrived`,
      'app_store_cta_click',
      `vg_${route}_app_store_click`,
      'outbound_link_click',
    ]);
    const attribution = page.events.find((event) => event.name === `vg_${route}_app_store_click`);
    assert.equal(attribution.params.slot, 'hero_app_store');
    assert.equal(attribution.params.device_type, 'ios');
  });
}

test('keeps untagged and external destinations out of both acquisition routes', () => {
  const untagged = startPage('?source=not_a_campaign');
  assert.equal(untagged.storeURL(), appStore);
  untagged.click(appStore);
  assert.equal(untagged.events.filter((event) => event.name === 'app_store_cta_click').length, 1);
  assert.equal(untagged.events.some((event) => event.name.startsWith('vg_')), false);

  const tagged = startPage('?source=vg_visitor_social');
  tagged.click('https://example.com/jp/app/id6803588933');
  assert.equal(tagged.events.some((event) => event.name.endsWith('_app_store_click')), false);
});

test('still opens the current App Store destination if analytics is unavailable', () => {
  const page = startPage('?source=vg_visitor_social', { disableAnalytics: true });
  assert.equal(new URL(page.storeURL()).searchParams.get('ct'), 'vg_visitor_social_20261208');
  assert.doesNotThrow(() => page.click(page.storeURL()));
  assert.equal(page.events.length, 0);
});
