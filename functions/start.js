// Cloudflare Pages only routes /start and /start/ to this function.
import {onRequest as chooseLanguage} from '../lib/voiceguard-entry.mjs';

export function onRequest(context) {
  return chooseLanguage(context);
}
