#!/usr/bin/env node

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const linksPath = path.join(repoRoot, 'assets', 'affiliate-links.json');
const reportDir = path.join(repoRoot, 'reports');
const jsonReportPath = path.join(reportDir, 'affiliate-health.json');
const mdReportPath = path.join(reportDir, 'affiliate-health.md');

const args = new Set(process.argv.slice(2));
// --write is accepted for the existing workflow, but health reports never alter serving state.
const DEFAULT_TIMEOUT_MS = 15000;
const DEFAULT_MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_CONFIGURED_BODY_BYTES = 10 * 1024 * 1024;
const ALLOWED_AFFILIATE_HOSTS = new Set([
  'a.r10.to',
  'search.rakuten.co.jp',
  'item.rakuten.co.jp',
  'www.rakuten.co.jp',
  'hb.afl.rakuten.co.jp'
]);
const timeoutMs = parsePositiveInteger(
  process.env.AFFILIATE_CHECK_TIMEOUT_MS,
  DEFAULT_TIMEOUT_MS,
  120000
);
const maxBodyBytes = parsePositiveInteger(
  process.env.AFFILIATE_CHECK_MAX_BODY_BYTES,
  DEFAULT_MAX_BODY_BYTES,
  MAX_CONFIGURED_BODY_BYTES
);
const defaultUnavailablePatterns = [
  '売り切れ',
  '在庫切れ',
  '在庫なし',
  '品切れ',
  '販売終了',
  '現在ご購入できません',
  '商品が見つかりません',
  'ページが見つかりません',
  '入荷待ち'
];

export class BodyTooLargeError extends Error {
  constructor(limit) {
    super('Response body exceeds ' + limit + ' bytes');
    this.name = 'BodyTooLargeError';
  }
}

export function parsePositiveInteger(rawValue, fallback, maximum) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return fallback;
  }

  const parsed = Number(rawValue);
  if (!Number.isSafeInteger(parsed) || parsed <= 0 || parsed > maximum) {
    throw new Error('Expected an integer between 1 and ' + maximum);
  }

  return parsed;
}

export function validateAffiliateUrl(value, fieldName = 'url') {
  if (!value) {
    return '';
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch (error) {
    throw new Error(fieldName + ' must be an absolute URL');
  }

  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port || !ALLOWED_AFFILIATE_HOSTS.has(parsed.hostname)) {
    throw new Error(fieldName + ' is not an approved HTTPS affiliate URL');
  }

  return value;
}

export async function readResponseText(response, limit = maxBodyBytes) {
  const contentLength = Number(response.headers.get('content-length'));
  if (Number.isFinite(contentLength) && contentLength > limit) {
    throw new BodyTooLargeError(limit);
  }

  if (!response.body) {
    return '';
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const chunks = [];
  let received = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      received += value.byteLength;
      if (received > limit) {
        await reader.cancel();
        throw new BodyTooLargeError(limit);
      }
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    return chunks.join('');
  } finally {
    reader.releaseLock();
  }
}

function normalizeEntry(key, value) {
  const rawEntry = typeof value === 'string' ? { url: value, primaryUrl: value } : (value || {});
  const primaryUrl = typeof rawEntry.primaryUrl === 'string' && rawEntry.primaryUrl
    ? rawEntry.primaryUrl
    : (typeof rawEntry.url === 'string' ? rawEntry.url : '');
  const fallbackUrl = validateAffiliateUrl(
    typeof rawEntry.fallbackUrl === 'string' ? rawEntry.fallbackUrl : '',
    key + '.fallbackUrl'
  );
  const url = validateAffiliateUrl(
    typeof rawEntry.url === 'string' && rawEntry.url ? rawEntry.url : primaryUrl,
    key + '.url'
  );
  const status = typeof rawEntry.status === 'string' && rawEntry.status ? rawEntry.status : 'ok';
  const unavailablePatterns = Array.isArray(rawEntry.unavailablePatterns)
    ? rawEntry.unavailablePatterns.filter(function (pattern) {
        return typeof pattern === 'string' && pattern.trim();
      })
    : [];

  return {
    ...rawEntry,
    key,
    label: typeof rawEntry.label === 'string' && rawEntry.label ? rawEntry.label : key,
    network: typeof rawEntry.network === 'string' ? rawEntry.network : '',
    url,
    primaryUrl: validateAffiliateUrl(primaryUrl, key + '.primaryUrl'),
    fallbackUrl,
    status,
    unavailablePatterns
  };
}

function buildSearchText(url, body) {
  return [url, body]
    .filter(Boolean)
    .join('\n')
    .toLowerCase();
}

function findMatchedPattern(text, patterns) {
  return patterns.find(function (pattern) {
    return text.includes(pattern.toLowerCase());
  }) || '';
}

// Accept only a manually matched, untagged item landing page: never resolve a tracking
// shortlink as a health check. Manual redirects protect against counting redirect hops.
export function canonicalHealthUrl(value) {
  if (typeof value !== 'string' || !/^https:\/\/item\.rakuten\.co\.jp\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+\/?$/.test(value)) return '';
  const url = new URL(value);
  return url.href === value && url.pathname.split('/').filter(Boolean).length === 2 ? value : '';
}

async function fetchPage(url, patterns) {
  const controller = new AbortController();
  const timeoutId = setTimeout(function () {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'user-agent': 'VoiceGuardAffiliateChecker/1.0 (+https://voiceguardhitoribouhan.pages.dev)',
        'accept-language': 'ja,en-US;q=0.9,en;q=0.8'
      }
    });

    const body = await readResponseText(response);
    const text = buildSearchText(response.url, body);
    const matchedPattern = findMatchedPattern(text, patterns);

    return {
      ok: response.ok && !matchedPattern,
      httpStatus: response.status,
      finalUrl: response.url,
      matchedPattern,
      reason: !response.ok
        ? 'http_' + response.status
        : (matchedPattern ? 'matched_pattern:' + matchedPattern : 'ok')
    };
  } catch (error) {
    return {
      ok: false,
      httpStatus: null,
      finalUrl: url,
      matchedPattern: '',
      reason: error && error.name === 'AbortError'
        ? 'timeout'
        : (error instanceof BodyTooLargeError ? 'body_too_large' : 'fetch_error')
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function inspectEntry(entry) {
  const healthUrl = canonicalHealthUrl(entry.healthCheckUrl);
  // Never change serving state based on bot detection, a failed health check
  // or a dynamically loaded item page. Do not request a fallback link either.
  const base = {
    key: entry.key, label: entry.label, network: entry.network, status: 'unverified',
    httpStatus: null, matchedPattern: '', reason: 'no_verified_untagged_item_url',
    nextUrl: entry.url, nextStatus: entry.status
  };
  if (!healthUrl) return base;
  const result = await fetchPage(healthUrl, defaultUnavailablePatterns.concat(entry.unavailablePatterns || []));
  return { ...base, status: result.ok ? 'ok' : 'needs_review',
    httpStatus: result.httpStatus, matchedPattern: result.matchedPattern, reason: result.reason };
}

function countStatuses(results) {
  return results.reduce(function (summary, result) {
    summary.total += 1;
    summary[result.status] = (summary[result.status] || 0) + 1;
    return summary;
  }, { total: 0, ok: 0, needs_review: 0, unverified: 0 });
}

function toMarkdown(report) {
  const lines = [
    '# Affiliate Health Report',
    '',
    'Generated at: ' + report.generatedAt,
    '',
    'Summary:',
    '- Total: ' + report.summary.total,
    '- OK: ' + report.summary.ok,
    '- Needs review: ' + report.summary.needs_review,
    '- No verified item URL: ' + report.summary.unverified,
    '',
    '| Key | Product page status | Reason |',
    '| --- | --- | --- |'
  ];

  report.results.forEach(function (result) {
    lines.push(
      '| ' + result.key +
      ' | ' + result.status +
      ' | ' + result.reason +
      ' |'
    );
  });

  return lines.join('\n') + '\n';
}

function printSummary(report) {
  console.log('Affiliate check finished.');
  console.log(
    'total=' + report.summary.total +
    ' ok=' + report.summary.ok +
    ' needs_review=' + report.summary.needs_review +
    ' unverified=' + report.summary.unverified
  );

  report.results.forEach(function (result) {
    console.log(
      '- ' + result.key +
      ': ' + result.status +
      ' (' + result.reason + ')'
    );
  });
}

async function main() {
  const raw = JSON.parse(await readFile(linksPath, 'utf8'));
  const keys = Object.keys(raw);
  const entries = keys.map(function (key) {
    return normalizeEntry(key, raw[key]);
  });

  const results = [];
  for (const entry of entries) results.push(await inspectEntry(entry));

  const report = {
    generatedAt: new Date().toISOString(),
    summary: countStatuses(results),
    results
  };

  await mkdir(reportDir, { recursive: true });
  await writeFile(jsonReportPath, JSON.stringify(report, null, 2) + '\n');
  await writeFile(mdReportPath, toMarkdown(report));

  printSummary(report);
}

const isMainModule = Boolean(
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
);

if (isMainModule) {
  if (args.has('--help')) {
    console.log('Usage: node scripts/check-affiliates.mjs [--write]');
    console.log('');
    console.log('--write  accepted for compatibility; health checks no longer change affiliate links.');
  } else {
    if (typeof fetch !== 'function') {
      throw new Error('Global fetch is not available. Use Node.js 18+.');
    }

    main().catch(function (error) {
      console.error(error);
      process.exit(1);
    });
  }
}
