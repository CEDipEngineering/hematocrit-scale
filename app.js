'use strict';

/*
 * Hematocrit scale.
 *
 * Positions are stored as fractions (0..1) of the "axis" length: the screen
 * height in vertical mode, the screen width in horizontal mode.
 *   a: the 100 % handle (top of the fluid column)
 *   b: the 0 % handle   (bottom of the red cell column)
 *   c: the reading cursor
 * The scale is linear from b (0 %) to a (100 %), in whatever order they are on
 * screen, so the tube can point either way.
 */

const STORAGE_KEY = 'hct-scale-v1';
const GUTTER = 60;          // CSS px margin on each side that holds the knobs
const BAND_MIN = 170;       // ruler band width: at least this many CSS px,
const BAND_FRAC = 0.8;      // growing to this fraction of the screen
const KNOB_Q = 30;          // knob centre, measured from the screen edge
const KNOB_R = 20;          // knob radius
const HIT_TOUCH = 34;       // grab tolerance for fingers / pens
const HIT_MOUSE = 14;       // grab tolerance for a mouse
const FINE_FACTOR = 0.25;   // drag speed in fine mode
const FONT = '"Source Sans 3", "Source Sans Pro", system-ui, sans-serif';

const DEFAULTS = {
  orient: 'v', a: 0.15, b: 0.85, c: 0.5,
  theme: 'light', cursor: true, fine: false, lock: false, seenHelp: false,
  lang: null,   // null = follow the browser; 'en' or 'pt' once chosen
  side: 'end', // which margin holds the knobs: 'end' = right/bottom, 'start' = left/top
};

const cv = document.getElementById('scale');
const ctx = cv.getContext('2d');
const $ = (id) => document.getElementById(id);

let S = load();
let sel = 'c';
let W = 0, H = 0, dpr = 1;
let colors = {};

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); } catch { /* private mode */ }
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const vertical = () => S.orient === 'v';
const axisLen = () => (vertical() ? H : W);
const crossLen = () => (vertical() ? W : H);
const pos = (k) => S[k] * axisLen();
const axisOf = (e) => (vertical() ? e.clientY : e.clientX);
const crossOf = (e) => (vertical() ? e.clientX : e.clientY);
/** Cross position of the knob column. */
const knobQ = () => (S.side === 'start' ? KNOB_Q : crossLen() - KNOB_Q);
/** True if cross position q is inside the knob margin. */
const inKnobMargin = (q) => (S.side === 'start' ? q < GUTTER : q > crossLen() - GUTTER);

/** Percent at axis position p (px). */
function pctAt(p) {
  const pa = pos('a'), pb = pos('b');
  if (Math.abs(pa - pb) < 1) return NaN;
  return ((pb - p) / (pb - pa)) * 100;
}

// ---------------------------------------------------------------- drawing

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (n) => cs.getPropertyValue(n).trim();
  colors = {
    bg: v('--bg'), fg: v('--fg'), a: v('--a'), b: v('--b'), c: v('--c'),
    knobText: v('--knob-text'), shade: v('--shade'),
  };
}

/** Line perpendicular to the axis at axis position p, from cross q0 to q1. */
function crossLine(p, q0, q1) {
  // Snap to device pixel centres so 1px lines stay crisp.
  const s = (Math.round(p * dpr - 0.5) + 0.5) / dpr;
  if (vertical()) { ctx.moveTo(q0, s); ctx.lineTo(q1, s); }
  else { ctx.moveTo(s, q0); ctx.lineTo(s, q1); }
}
function xy(p, q) { return vertical() ? [q, p] : [p, q]; }

function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, W, H);

  const L = axisLen(), C = crossLen();
  // Centred band: 80 % of the screen, never under BAND_MIN, never into the knob margins.
  const band = Math.min(Math.max(BAND_MIN, C * BAND_FRAC), C - 2 * GUTTER);
  const q0 = (C - band) / 2, q1 = q0 + band;
  const pa = pos('a'), pb = pos('b');
  const lo = Math.min(pa, pb), hi = Math.max(pa, pb);
  const step = (hi - lo) / 100;

  // Shade the area outside the column.
  ctx.fillStyle = colors.shade;
  if (vertical()) { ctx.fillRect(0, 0, W, lo); ctx.fillRect(0, hi, W, L - hi); }
  else { ctx.fillRect(0, 0, lo, H); ctx.fillRect(hi, 0, L - hi, H); }

  // Ticks, densest level first that still has room.
  if (step > 0) {
    const levels = [
      { every: 1, alpha: 0.35, width: 1, min: 2.5 },
      { every: 5, alpha: 0.6, width: 1, min: 1.2 },
      { every: 10, alpha: 1, width: 1.5, min: 0 },
    ];
    for (const lv of levels) {
      if (step < lv.min) continue;
      ctx.strokeStyle = colors.fg;
      ctx.globalAlpha = lv.alpha;
      ctx.lineWidth = lv.width;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        if (i % lv.every) continue;
        if (lv.every === 1 && i % 5 === 0) continue;
        if (lv.every === 5 && i % 10 === 0) continue;
        crossLine(pb + (pa - pb) * (i / 100), q0, q1);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Numbers 0..100 on every tenth line, overlaid at both ends of the band
    // so the middle, where the tube lies, stays clear.
    ctx.font = `700 14px ${FONT}`;
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = colors.bg;
    ctx.fillStyle = colors.fg;
    const label = (t, x, y) => { ctx.strokeText(t, x, y); ctx.fillText(t, x, y); };
    for (let i = 0; i <= 100; i += 10) {
      const p = pb + (pa - pb) * (i / 100);
      const t = String(i);
      if (vertical()) {
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        label(t, q0 + 2, p);
        ctx.textAlign = 'right';
        label(t, q1 - 2, p);
      } else {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        label(t, p, q0 + 2);
        ctx.textBaseline = 'bottom';
        label(t, p, q1 - 2);
      }
    }
  }

  // All knobs share one margin, so one hand does all the dragging.
  const kq = knobQ();
  drawHandle('a', '100', colors.a, kq);
  drawHandle('b', '0', colors.b, kq);

  if (S.cursor) {
    drawHandle('c', '', colors.c, kq);
    const pc = pos('c');
    const v = pctAt(pc);
    const txt = fmtPct(v);
    ctx.font = `700 16px ${FONT}`;
    const tw = ctx.measureText(txt).width + 16, th = 24;
    const gap = KNOB_R + 10;
    let x, y;
    if (vertical()) {
      x = S.side === 'start' ? kq + gap : kq - gap - tw;
      y = pc - th - 6 < 0 ? pc + 6 : pc - th - 6;
    } else {
      x = pc + 6 + tw > W ? pc - 6 - tw : pc + 6;
      y = S.side === 'start' ? kq + gap : kq - gap - th;
    }
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = colors.c;
    roundRect(x, y, tw, th, th / 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = colors.knobText;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, x + tw / 2, y + th / 2 + 1);
  }

  updateReadout();
}

function drawHandle(k, label, color, qKnob) {
  const p = pos(k);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  crossLine(p, 0, crossLen());
  ctx.stroke();

  const [x, y] = xy(p, qKnob);
  const cursor = k === 'c';
  // Ends are round; the cursor is a rounded square so it reads apart at a glance.
  const knobPath = (r) => {
    if (cursor) roundRect(x - r, y - r, 2 * r, 2 * r, r * 0.4);
    else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
  };
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = color;
  knobPath(KNOB_R);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 2;
  ctx.strokeStyle = colors.knobText;
  knobPath(KNOB_R - 3);
  ctx.globalAlpha = 0.5;
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (k === sel) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = color;
    knobPath(KNOB_R + 5);
    ctx.stroke();
  }
  ctx.fillStyle = colors.knobText;
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (label) ctx.fillText(label, x, y + 1);
  else {
    // Grip arrows for the cursor knob.
    ctx.beginPath();
    const d = 7;
    if (vertical()) {
      ctx.moveTo(x - 5, y - 3); ctx.lineTo(x, y - d - 3); ctx.lineTo(x + 5, y - 3);
      ctx.moveTo(x - 5, y + 3); ctx.lineTo(x, y + d + 3); ctx.lineTo(x + 5, y + 3);
    } else {
      ctx.moveTo(x - 3, y - 5); ctx.lineTo(x - d - 3, y); ctx.lineTo(x - 3, y + 5);
      ctx.moveTo(x + 3, y - 5); ctx.lineTo(x + d + 3, y); ctx.lineTo(x + 3, y + 5);
    }
    ctx.fill();
  }
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** "40.0 %" or "40,0 %" depending on language. */
function fmtPct(v) {
  if (!Number.isFinite(v)) return '--';
  return v.toFixed(1).replace('.', t('decimal')) + ' %';
}

function updateReadout() {
  const v = S.cursor ? pctAt(pos('c')) : NaN;
  $('readout').textContent = fmtPct(v);
}

let frame = 0;
function requestDraw() {
  if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
}

function resize() {
  dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  draw();
}

// ---------------------------------------------------------------- dragging

const drags = new Map(); // pointerId -> { k, last }

cv.addEventListener('pointerdown', (e) => {
  const p = axisOf(e), q = crossOf(e);
  const busy = new Set([...drags.values()].map((d) => d.k));
  const keys = [];
  if (!S.lock) keys.push('a', 'b');
  if (S.cursor) keys.push('c');

  let best = null, bestD = Infinity;
  for (const k of keys) {
    if (busy.has(k)) continue;
    const d = Math.abs(pos(k) - p);
    if (d < bestD) { bestD = d; best = k; }
  }
  const tol = e.pointerType === 'mouse' ? HIT_MOUSE : HIT_TOUCH;
  if (!(best && bestD <= tol)) {
    // Tapping the knob margin away from any handle jumps the cursor there.
    if (S.cursor && !busy.has('c') && inKnobMargin(q)) {
      best = 'c';
      S.c = clamp(p / axisLen(), 0, 1);
    } else {
      return;
    }
  }
  e.preventDefault();
  sel = best;
  syncSel();
  cv.setPointerCapture(e.pointerId);
  drags.set(e.pointerId, { k: best, last: p });
  requestWakeLock();
  requestDraw();
});

cv.addEventListener('pointermove', (e) => {
  const d = drags.get(e.pointerId);
  if (!d) {
    cv.style.cursor = hoverKey(e) ? (vertical() ? 'ns-resize' : 'ew-resize') : 'default';
    return;
  }
  const p = axisOf(e);
  let dp = p - d.last;
  d.last = p;
  if (S.fine) dp *= FINE_FACTOR;
  S[d.k] = clamp(S[d.k] + dp / axisLen(), 0, 1);
  requestDraw();
});

function endDrag(e) {
  if (drags.delete(e.pointerId)) save();
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('contextmenu', (e) => e.preventDefault());

function hoverKey(e) {
  const p = axisOf(e);
  for (const k of ['a', 'b', 'c']) {
    if (k === 'c' && !S.cursor) continue;
    if (k !== 'c' && S.lock) continue;
    if (Math.abs(pos(k) - p) <= HIT_MOUSE) return k;
  }
  return null;
}

// ---------------------------------------------------------------- nudging

/** Move the selected handle by n device pixels. */
function nudge(n) {
  if (sel !== 'c' && S.lock) return;
  if (sel === 'c' && !S.cursor) return;
  S[sel] = clamp(S[sel] + n / dpr / axisLen(), 0, 1);
  save();
  requestDraw();
}

function repeatButton(btn, fn) {
  let t1, t2;
  const stop = () => { clearTimeout(t1); clearInterval(t2); };
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    fn();
    t1 = setTimeout(() => { t2 = setInterval(fn, 40); }, 350);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
  btn.addEventListener('click', (e) => { if (e.detail === 0) fn(); }); // keyboard activation
}
repeatButton($('nudgeMinus'), () => nudge(-1));
repeatButton($('nudgePlus'), () => nudge(1));

window.addEventListener('keydown', (e) => {
  if (!$('help').hidden) {
    if (e.key === 'Escape' || e.key === 'Enter') closeHelp();
    return;
  }
  const map = { 1: 'a', 2: 'c', 3: 'b' };
  if (map[e.key]) { sel = map[e.key]; syncSel(); requestDraw(); return; }
  const back = vertical() ? 'ArrowUp' : 'ArrowLeft';
  const fwd = vertical() ? 'ArrowDown' : 'ArrowRight';
  if (e.key === back || e.key === fwd) {
    e.preventDefault();
    const n = (e.shiftKey ? 10 : 1) * (e.key === fwd ? 1 : -1);
    nudge(n);
  }
});

// ---------------------------------------------------------------- panel

function syncSel() {
  document.querySelectorAll('#selSeg button').forEach((b) => {
    b.classList.toggle('on', b.dataset.sel === sel);
    b.setAttribute('aria-checked', String(b.dataset.sel === sel));
  });
}

// ---------------------------------------------------------------- language

/** Current language: the saved choice, else the browser's. */
const lang = () => (S.lang in STRINGS ? S.lang : browserLang());
const t = (key) => STRINGS[lang()][key] ?? STRINGS.en[key];

function applyLang() {
  document.documentElement.lang = lang() === 'pt' ? 'pt-BR' : 'en';
  document.title = t('title');
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key.endsWith('Html')) el.innerHTML = t(key);
    else el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria));
  });
}

document.querySelectorAll('[data-lang-switch]').forEach((b) => b.addEventListener('click', () => {
  S.lang = lang() === 'pt' ? 'en' : 'pt';
  save();
  syncUI();
}));
window.addEventListener('languagechange', () => { if (!S.lang) syncUI(); });

function syncUI() {
  const root = document.documentElement;
  root.dataset.theme = S.theme;
  root.dataset.orient = S.orient;
  root.dataset.side = S.side;
  document.querySelector('meta[name="theme-color"]').content = S.theme === 'dark' ? '#0b1517' : '#09757a';
  readColors();
  applyLang();
  updateReadout();
  $('themeBtn').textContent = t(S.theme === 'dark' ? 'light' : 'dark');
  $('rotateBtn').textContent = t(vertical() ? 'horizontal' : 'vertical');
  $('sideBtn').textContent = t(vertical()
    ? (S.side === 'start' ? 'knobsRight' : 'knobsLeft')
    : (S.side === 'start' ? 'knobsBottom' : 'knobsTop'));
  $('fineBtn').setAttribute('aria-pressed', String(S.fine));
  $('lockBtn').setAttribute('aria-pressed', String(S.lock));
  $('cursorBtn').setAttribute('aria-pressed', String(S.cursor));
  $('nudgeMinus').textContent = vertical() ? '▲' : '◀';
  $('nudgePlus').textContent = vertical() ? '▼' : '▶';
  syncSel();
  requestDraw();
}

function toggle(key) { S[key] = !S[key]; save(); syncUI(); }

$('menuBtn').addEventListener('click', () => {
  const p = $('panel');
  p.classList.toggle('collapsed');
  $('menuBtn').setAttribute('aria-expanded', String(!p.classList.contains('collapsed')));
});
document.querySelectorAll('#selSeg button').forEach((b) =>
  b.addEventListener('click', () => { sel = b.dataset.sel; syncSel(); requestDraw(); }));
$('rotateBtn').addEventListener('click', () => { S.orient = vertical() ? 'h' : 'v'; save(); syncUI(); });
$('themeBtn').addEventListener('click', () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); syncUI(); });
$('sideBtn').addEventListener('click', () => { S.side = S.side === 'start' ? 'end' : 'start'; save(); syncUI(); });
$('fineBtn').addEventListener('click', () => toggle('fine'));
$('lockBtn').addEventListener('click', () => toggle('lock'));
$('cursorBtn').addEventListener('click', () => toggle('cursor'));
$('resetBtn').addEventListener('click', () => {
  S = { ...DEFAULTS, orient: S.orient, theme: S.theme, side: S.side, lang: S.lang, seenHelp: true };
  sel = 'c';
  save();
  syncUI();
});
$('fsBtn').addEventListener('click', () => {
  const d = document;
  if (d.fullscreenElement || d.webkitFullscreenElement) {
    (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  } else {
    const el = d.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req) req.call(el).catch?.(() => {});
  }
});
const fsSupported = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
if (!fsSupported) $('fsBtn').disabled = true;

function openHelp() { $('help').hidden = false; $('helpClose').focus({ preventScroll: true }); }
function closeHelp() {
  $('help').hidden = true;
  S.seenHelp = true;
  save();
  cv.focus();
}
$('helpBtn').addEventListener('click', openHelp);
$('helpClose').addEventListener('click', closeHelp);
$('help').addEventListener('click', (e) => { if (e.target === $('help')) closeHelp(); });

// ---------------------------------------------------------------- wake lock

let wakeLock = null;
async function requestWakeLock() {
  if (wakeLock || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch { /* denied or unsupported */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') requestWakeLock();
});
document.addEventListener('pointerdown', requestWakeLock, { passive: true });

// ---------------------------------------------------------------- start

window.addEventListener('resize', resize);
syncUI();
resize();
// Redraw once the web font has loaded so canvas text uses it.
document.fonts?.ready.then(requestDraw);
if (!S.seenHelp) openHelp();
