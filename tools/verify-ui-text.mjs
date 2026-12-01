// Checks small user-facing texts in tier2.js.
// Run from the repo root:  node tools/verify-ui-text.mjs
// Exit code 1 if anything fails.

import { reviewStatusText, avgTimeText } from '../tier2.js';

const fails = [];
const eq = (name, got, want) => { if (got !== want) fails.push(`${name}: got "${got}", want "${want}"`); };

// Answer review: the screen-reader text must match the visible mark (✓ / ↻ / ✗).
eq('review: right first time', reviewStatusText({ firstOk: true, ok: true }), 'נָכוֹן');
eq('review: right on 2nd try (↻)', reviewStatusText({ firstOk: false, ok: true }), 'נָכוֹן בַּנִּסָּיוֹן הַשֵּׁנִי');
eq('review: wrong', reviewStatusText({ firstOk: false, ok: false }), 'לֹא נָכוֹן');
eq('review: unanswered test question', reviewStatusText({ firstOk: false, ok: false, given: undefined }), 'לֹא נָכוֹן');

// Parent report: Hebrew singular for one second ("1 שניות" is wrong).
eq('avg time < 1s', avgTimeText(0), 'זמן ממוצע לשאלה: פחות משנייה');
eq('avg time 1s', avgTimeText(1), 'זמן ממוצע לשאלה: שנייה אחת');
eq('avg time 2s', avgTimeText(2), 'זמן ממוצע לשאלה: 2 שניות');
eq('avg time 45s', avgTimeText(45), 'זמן ממוצע לשאלה: 45 שניות');

if (fails.length) { console.log('FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log('ui texts verified ✓ (8 checks)');
