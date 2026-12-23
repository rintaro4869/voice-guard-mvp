(function () {
  'use strict';

  var LINKS_URL = '/assets/affiliate-links.json';
  var ALLOWED_AFFILIATE_HOSTS = {
    'a.r10.to': true,
    'search.rakuten.co.jp': true,
    'item.rakuten.co.jp': true,
    'www.rakuten.co.jp': true,
    'hb.afl.rakuten.co.jp': true
  };

  function normalizeAnalyticsValue(value, maxLength) {
    return String(value || '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .slice(0, maxLength || 80);
  }

  function resolveTrustedUrl(value) {
    if (!value) {
      return '';
    }

    try {
      var url = new URL(value);
      if (url.protocol !== 'https:' || url.username || url.password || url.port ||
          !Object.prototype.hasOwnProperty.call(ALLOWED_AFFILIATE_HOSTS, url.hostname)) {
        return '';
      }
      return url.href;
    } catch (error) {
      return '';
    }
  }

  function resolveEntry(entry) {
    if (typeof entry === 'string') {
      return { url: resolveTrustedUrl(entry), status: '' };
    }

    if (!entry || typeof entry !== 'object') {
      return { url: '', status: '' };
    }

    return {
      url: resolveTrustedUrl(entry.url || entry.primaryUrl || ''),
      status: normalizeAnalyticsValue(entry.status || '', 40)
    };
  }

  /**
   * Fire aff_click tracking event via gtag or dataLayer.
   * Silently skips if neither is available.
   */
  function fireEvent(params) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'aff_click', params);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: 'aff_click', aff: params });
    }
    // no-op if neither exists
  }

  /**
   * Attach click handler to a single affiliate element.
   * Reads resolved URL from element's href at click time.
   */
  function attachClickHandler(el) {
    el.addEventListener('click', function () {
      var entry = typeof window.vgReadMonetizationEntry === 'function'
        ? window.vgReadMonetizationEntry() : { from: '', slot: '', kind: '' };
      var params = {
        page: normalizeAnalyticsValue(window.location.pathname, 160),
        slot: normalizeAnalyticsValue(el.getAttribute('data-slot'), 80),
        item: normalizeAnalyticsValue(el.getAttribute('data-item'), 80),
        network: normalizeAnalyticsValue(el.getAttribute('data-network'), 40),
        aff_key: normalizeAnalyticsValue(el.getAttribute('data-aff-key'), 80),
        aff_status: normalizeAnalyticsValue(el.getAttribute('data-aff-status'), 40),
        entry_from: entry.from,
        entry_slot: entry.slot,
        entry_kind: entry.kind
      };
      fireEvent(params);
    });
  }

  /**
   * Inject resolved href from linksMap into all elements
   * that have a matching data-aff-key attribute.
   */
  function injectLinks(linksMap) {
    var elements = document.querySelectorAll('[data-aff-key]');
    elements.forEach(function (el) {
      var key = el.getAttribute('data-aff-key');
      if (key && linksMap[key]) {
        var resolved = resolveEntry(linksMap[key]);
        if (resolved.url) {
          el.setAttribute('href', resolved.url);
        }
        if (resolved.status) {
          el.setAttribute('data-aff-status', resolved.status);
        }
        if (resolved.status === 'using_fallback') {
          var fallbackLabel = el.getAttribute('data-aff-fallback-label');
          if (fallbackLabel) {
            el.textContent = fallbackLabel;
          }
        }
      }
    });
  }

  /**
   * Register once before fetching; a slow/failed catalog must not lose the first click.
   */
  function bindClicks() {
    var elements = document.querySelectorAll('[data-aff-key]');
    elements.forEach(function (el) {
      attachClickHandler(el);
    });
    return elements.length;
  }

  /**
   * Main init: only request the catalog on pages with an active affiliate placement.
   */
  function init() {
    if (!bindClicks()) return;
    fetch(LINKS_URL)
      .then(function (res) {
        if (!res.ok) {
          throw new Error('affiliate-links.json fetch failed: ' + res.status);
        }
        return res.json();
      })
      .then(function (linksMap) {
        injectLinks(linksMap);
      })
      .catch(function () {
        // Static links and the already-registered handlers remain usable.
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
