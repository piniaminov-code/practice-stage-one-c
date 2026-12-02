// Checks accessibility minimums in tier2.css: colour contrast (WCAG AA) and 44px touch targets.
// Run from the repo root:  node tools/verify-a11y-css.mjs
// Exit code 1 if anything fails. No dependencies: it reads the CSS text directly.

import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../tier2.css', import.meta.url), 'utf8');
const fails = [];
let checks = 0;

// last declaration of `prop` inside the last rule whose selector list contains `sel` exactly
function decl(sel, prop) {
  let val = null;
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const sels = m[1].split(',').map((s) => s.trim().replace(/^\/\*[\s\S]*?\*\/\s*/, ''));
    if (!sels.includes(sel)) continue;
    for (const d of m[2].split(';')) {
      const i = d.indexOf(':');
      if (i > 0 && d.slice(0, i).trim() === prop) val = d.slice(i + 1).trim();
    }
  }
  if (val === null) fails.push(`missing ${sel} { ${prop} }`);
  return val;
}
const varOf = (sel, name) => { const v = decl(sel, name); return v && v.replace(/^#/, ''); };

const lum = (hex) => {
  const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function contrast(what, fg, bg, min) {
  checks++;
  if (!fg || !bg) return;
  const r = ratio(fg, bg);
  if (r < min) fails.push(`${what}: ${r.toFixed(2)}:1 < ${min}:1 (#${fg} on #${bg})`);
}
function minPx(what, sel, prop, min) {
  checks++;
  const v = decl(sel, prop);
  if (v && !(parseFloat(v) >= min)) fails.push(`${what}: ${sel} ${prop} is ${v}, want >= ${min}px`);
}
const hexIn = (v) => (v && (v.match(/#([0-9a-f]{6})/i) || [])[1]) || null;

// --- contrast
const PAGE = 'fffdf8', WHITE = 'ffffff', RUNBAR = hexIn(decl('.t2-runbar', 'background'));
// review marks: white glyph (small bold text) on coloured circle -> 4.5:1
contrast('review ✓ mark', WHITE, hexIn(decl('.t2-rv-mark', 'background')), 4.5);
contrast('review ✗ mark', WHITE, hexIn(decl('.t2-rv.no .t2-rv-mark', 'background')), 4.5);
contrast('review ↻ mark', WHITE, hexIn(decl('.t2-rv.mid .t2-rv-mark', 'background')), 4.5);
// practice type cards: name text in var(--c), on white and on the selected tint var(--t) -> 4.5:1
for (const t of ['calc', 'word', 'ser', 'read', 'mix']) {
  const c = varOf(`.t2-type.${t}`, '--c'), tint = varOf(`.t2-type.${t}`, '--t');
  contrast(`type card "${t}" name on white`, c, WHITE, 4.5);
  contrast(`type card "${t}" name when selected`, c, tint, 4.5);
}
// focus ring (non-text, 3:1) against the light page / cards, and against the purple question bar
const ring = hexIn(decl('input:focus-visible', 'outline-color'));
contrast('focus ring on page', ring, PAGE, 3);
contrast('focus ring on white card', ring, WHITE, 3);
contrast('focus ring on purple question bar', hexIn(decl('.t2-runbar :focus-visible', 'outline-color')), RUNBAR, 3);

// --- touch targets (44px)
minPx('small buttons', '.t2-btn.sm', 'min-height', 44);
minPx('text-link buttons', '.t2-link', 'min-height', 44);
minPx('child switcher', '.t2-switch select', 'min-height', 44);
minPx('exit ✕ (height)', '.t2-x', 'height', 44);
minPx('exit ✕ (width)', '.t2-x', 'width', 44);
minPx('expandable rows', '.t2 details>summary', 'min-height', 44);
minPx('buttons', '.t2-btn', 'min-height', 44);
// a wrapped "+ יֶלֶד/ה" link is two 20px lines: keep it on one line
checks++; if (decl('.t2-link', 'white-space') !== 'nowrap') fails.push('.t2-link should not wrap (white-space:nowrap)');

// review rows live in an overflow:hidden card: their focus ring must be drawn inside (negative offset)
checks++; { const o = decl('.t2-rv-h:focus-visible', 'outline-offset'); if (!(parseFloat(o) < 0)) fails.push('.t2-rv-h focus ring is clipped by .t2-rv{overflow:hidden}: use a negative outline-offset'); }

// focus must not scroll in under the fixed tab bar (76px, same as body padding) or the sets page's sticky star bar (~114px)
checks++; { const b = decl('html', 'scroll-padding-bottom'); if (!(b && b.includes('76px'))) fails.push(`html scroll-padding-bottom is ${b}, want calc(76px + safe area) to clear the fixed .t2-tabbar`); }
minPx('sets page: room under sticky .hud', 'html:has(.hud)', 'scroll-padding-top', 114);

if (fails.length) { console.log('FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`a11y css verified ✓ (${checks} checks)`);
