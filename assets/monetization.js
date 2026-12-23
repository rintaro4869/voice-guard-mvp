(function () {
  'use strict';

  var ENTRY_PARAM_KEYS = ['mt_from', 'mt_slot', 'mt_kind'];

  function normalizeAnalyticsValue(value, maxLength) {
    return String(value || '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .slice(0, maxLength || 80);
  }

  function fireEvent(name, params) {
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, params);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: name, monetization: params });
    }
  }

  function getPageKey(pathname) {
    if (!pathname || pathname === '/') {
      return 'index';
    }

    return pathname
      .replace(/^\/+|\/+$/g, '')
      .replace(/[^a-z0-9_-]+/gi, '_')
      .toLowerCase();
  }

  function getPageRole() {
    return document.body ? document.body.getAttribute('data-page-role') || '' : '';
  }

  // Only query tuples that our own HTML can emit belong in analytics.
  var ENTRIES = {
    'android-intercom-voice': { 'primary_tool': 'android_breadcrumb_top android_hero_use_now android_setup_use_now', 'internal_guide': 'android_hero_guide android_setup_guide', 'internal_hub': 'android_next_hub', 'internal_compare': 'android_next_intercom' },
    'hikkoshi-bouhan-checklist': { 'internal_hub': 'checklist_to_hub', 'internal_compare': 'checklist_next_buzzer checklist_next_intercom', 'return_to_app': 'checklist_next_app' },
    'index': { 'internal_app': 'home_ios_app_guide' },
    'ios-intercom-voice': { 'internal_app': 'ios_app_preview_use_now' },
    'recommend-buzzer': { 'internal_hub': 'buzzer_bottom_hub' },
    'recommend-intercom': { 'internal_hub': 'intercom_bottom_hub intercom_hero_hub' },
    'safety-plan': { 'internal_compare': 'hub_category_buzzer hub_category_intercom hub_exit_buzzer hub_exit_intercom hub_primary_buzzer hub_primary_intercom', 'return_to_app': 'hub_category_app hub_primary_app', 'internal_resource': 'hub_checklist_primary', 'internal_guide': 'hub_checklist_guide' }
  };

  function permittedEntry(from, slot, kind) {
    var group = Object.prototype.hasOwnProperty.call(ENTRIES, from) && ENTRIES[from];
    var slots = group && Object.prototype.hasOwnProperty.call(group, kind) && group[kind];
    return slots && slots.split(' ').indexOf(slot) !== -1
      ? { from: from, slot: slot, kind: kind }
      : { from: '', slot: '', kind: '' };
  }

  function getEntryParams() {
    if (window.__vgMonetizationEntry) {
      return window.__vgMonetizationEntry;
    }

    try {
      var params = new URLSearchParams(window.location.search);
      var entry = permittedEntry(params.get('mt_from'), params.get('mt_slot'), params.get('mt_kind'));
      window.__vgMonetizationEntry = entry;
      return entry;
    } catch (error) {
      var fallbackEntry = {
        from: '',
        slot: '',
        kind: ''
      };
      window.__vgMonetizationEntry = fallbackEntry;
      return fallbackEntry;
    }
  }

  window.vgReadMonetizationEntry = getEntryParams;

  function clearEntryParams() {
    if (!window.history.replaceState) {
      return;
    }

    var url = new URL(window.location.href);
    var changed = false;

    ENTRY_PARAM_KEYS.forEach(function (key) {
      if (url.searchParams.has(key)) {
        url.searchParams.delete(key);
        changed = true;
      }
    });

    if (!changed) {
      return;
    }

    var nextUrl = url.pathname;
    if (url.searchParams.toString()) {
      nextUrl += '?' + url.searchParams.toString();
    }
    nextUrl += url.hash;
    window.history.replaceState({}, document.title, nextUrl);
  }

  function trimLabel(text) {
    return (text || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  }

  function decorateInternalLinks() {
    var anchors = document.querySelectorAll('a[data-cta-kind]');
    var pageKey = getPageKey(window.location.pathname);

    anchors.forEach(function (anchor) {
      var href = anchor.getAttribute('href');
      if (!href || anchor.getAttribute('target') === '_blank') {
        return;
      }

      var url;
      try {
        url = new URL(href, window.location.href);
      } catch (error) {
        return;
      }

      if (url.origin !== window.location.origin) {
        return;
      }

      url.searchParams.set('mt_from', pageKey);

      var slot = anchor.getAttribute('data-slot');
      var kind = anchor.getAttribute('data-cta-kind');

      if (slot) {
        url.searchParams.set('mt_slot', slot);
      }
      if (kind) {
        url.searchParams.set('mt_kind', kind);
      }

      anchor.setAttribute('href', url.pathname + url.search + url.hash);
    });
  }

  function trackEntryLanding() {
    var entry = getEntryParams();
    if (!entry.from && !entry.slot && !entry.kind) {
      return;
    }

    fireEvent('monetization_landing', {
      page: normalizeAnalyticsValue(window.location.pathname, 160),
      page_key: normalizeAnalyticsValue(getPageKey(window.location.pathname), 80),
      page_role: normalizeAnalyticsValue(getPageRole(), 80),
      entry_from: entry.from,
      entry_slot: entry.slot,
      entry_kind: entry.kind
    });

    clearEntryParams();
  }

  function trackClick(event) {
    var anchor = event.target.closest('a[data-cta-kind], a[data-aff-key]');
    if (!anchor) {
      return;
    }

    var url;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch (error) {
      return;
    }

    var entry = getEntryParams();
    var isAffiliate = anchor.hasAttribute('data-aff-key');
    // Paid placements have one dedicated aff_click signal; never duplicate or export the URL.
    if (isAffiliate) return;

    fireEvent('monetization_cta_click', {
      page: normalizeAnalyticsValue(window.location.pathname, 160),
      page_key: normalizeAnalyticsValue(getPageKey(window.location.pathname), 80),
      page_role: normalizeAnalyticsValue(getPageRole(), 80),
      cta_kind: normalizeAnalyticsValue(anchor.getAttribute('data-cta-kind'), 80),
      slot: normalizeAnalyticsValue(anchor.getAttribute('data-slot'), 80),
      cta_label: trimLabel(anchor.textContent),
      target_host: normalizeAnalyticsValue(url.host, 255),
      target_path: url.origin === window.location.origin ? normalizeAnalyticsValue(url.pathname, 160) : '',
      target_type: url.origin === window.location.origin ? 'internal' : 'external',
      entry_from: entry.from,
      entry_slot: entry.slot,
      entry_kind: entry.kind
    });
  }

  function init() {
    decorateInternalLinks();
    trackEntryLanding();
    document.addEventListener('click', trackClick, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
