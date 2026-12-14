# VoiceGuard international web source

The Japanese homepage stays at `/`. The other eleven language URLs are static. The two delivery guides have independent content and are linked from their language pages. Only `/start` and `/start/` run the Cloudflare Pages Function. Those URLs return a private, uncached redirect. They are excluded from the sitemap.

## Authoring

- Edit the translated copy and article content in `scripts/i18n/voiceguard.json`. The nine line IDs correspond to the recordings, in the same order in every language. The waveform values are computed from the delivered clips.
- Keep the Japanese page, ad consent, installation flow and main player intact. The renderer edits only its own marked sections. The existing Japanese audio folders use `young_polite` and `young_blunt`. International audio uses lowercase language folders and variants `a`, `b`, `c`.
- Update `scripts/i18n/player.js` for interaction changes and the versioned stylesheet in `assets/global` for presentation. If a new public asset name is needed, update the revision in the renderer and the service worker together.
- Run `node scripts/render-languages.mjs` once to write the public pages. Check generated files with `node scripts/render-languages.mjs --check` and `node scripts/check-web-languages.mjs`. The build also runs these checks before copying public files.
- Run `node scripts/check-seo-contract.mjs` and `node --test scripts/test-web-audio-cache.mjs scripts/test-analytics-privacy.cjs`. Build in an isolated checkout with `node scripts/build-site.mjs` since it replaces dist.

## Language selection

When a user follows a shared link, explicit selections win. Otherwise the country estimate selects a supported language. Browser preferences break ties in countries such as Canada and India. An unknown country falls back to the first supported browser language, then English. The browser-language option prioritizes that language for display, preserving the local voice where possible. Choosing a specific locale URL keeps its display language. Display and voice settings are saved in preference cookies for up to 90 days under /start. They can be cleared in the globe menu.

On each release check the direct URLs, deep links, all three variants outside Japanese, the two Japanese voices and Arabic layout. Test the edge redirect and media byte ranges on the actual preview host before promoting it. Only clips requested for playback should be fetched on the international pages.
