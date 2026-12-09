/* ============================================================
   Sabbath Calendar v2 — ui/app.js
   Wiring: one state object; every render derives from it.
   ============================================================ */

import { ANCHOR_JDN, verifyInvariants } from '../core/index.js';
import { jdnFromGregorian } from '../calendars/gregorian.js';
import { viewport, level, zoomIn, zoomOut, panDays, isLevel } from '../timeline/zoom.js';
import { serialize, parse } from '../timeline/url-state.js';
import { describeCursor } from '../timeline/cursor.js';
import { renderRows } from './render-rows.js';
import { renderCursorCard } from './cursor-card.js';
import { renderCycleView } from './cycle-view.js';
import { setupLookup } from './lookup.js';
import { fmtInt } from './format.js';
import { civilAdapter, REGIONS, RECONSTRUCTIONS, DEFAULT_REGION, DEFAULT_RECONSTRUCTION, romanLabels } from '../calendars/civil.js';
import { RECKONINGS, DEFAULT_RECKONING, getReckoning, since1844, milestonesBetween, OCT_22_1844 } from '../markers/prophecy-1844.js';
import { renderBandPanel, getBand } from './band-panels.js';
import { worldAdapters } from '../calendars/world.js';
import { DEFAULT_SYSTEM, SYSTEMS, getSystem, eventsAround, resolveDating, parseCanon, eclipsesOn, describeEclipse, recordedWithCanon, RECORDED, CANON_CREDIT } from '../markers/index.js';

const $ = (id) => document.getElementById(id);

function todayJdn() {
  const now = new Date();
  return jdnFromGregorian(BigInt(now.getFullYear()), now.getMonth() + 1, now.getDate());
}

const narrow = window.matchMedia('(max-width: 600px)').matches;
const state = {
  cursorJdn: todayJdn(),
  level: 'week',
  era: 'BC/AD',
  rows: { p1844: true, gregorian: true, hebrew: !narrow, chinese: !narrow, civil: true, events: true, eclipses: !narrow, recorded: true, markers: true },
  reckoning: DEFAULT_RECKONING,
  region: DEFAULT_REGION,
  recon: DEFAULT_RECONSTRUCTION,
  civil: null,                                                       // civil-date adapter for (region, recon), doc 18
  eventSystem: DEFAULT_SYSTEM,
  canon: { status: 'idle', solar: null, lunar: null, error: null },   // NASA canon, fetched lazily (doc 17 §4.1)
  recorded: RECORDED,
  todayJdn: todayJdn(),
  describe: null,
};

/* Band mode (doc 20): timeline.html?band=<id> is the exploded detail page of one band from the overview. */
const BAND = getBand(new URLSearchParams(location.search).get('band') || '');
const BAND_ROWS = { sabbath: [], hebrew: ['hebrew'], julian: ['julian'], gregorian: ['gregorian'], chinese: ['chinese'], civil: ['civil'], p1844: ['p1844'], events: ['events'], eclipses: ['eclipses', 'recorded'], islamic: ['islamic'], persian: ['persian'], babylonian: ['babylonian'], egyptian: ['egyptian', 'coptic'], coptic: ['coptic', 'egyptian'], indian: ['indian'], maya: ['maya'] };

const fromHash = parse(location.hash);
if (fromHash) { state.cursorJdn = fromHash.cursorJdn; state.level = fromHash.level; }
try {
  const saved = JSON.parse(localStorage.getItem('sabbath-v2-prefs') || 'null');
  if (saved) {
    Object.assign(state.rows, saved.rows || {});
    if (saved.era) state.era = saved.era;
    if (saved.eventSystem && SYSTEMS.some(s => s.id === saved.eventSystem)) state.eventSystem = saved.eventSystem;
    if (saved.region && REGIONS.some(r => r.id === saved.region)) state.region = saved.region;
    if (saved.reckoning && RECKONINGS.some(r => r.id === saved.reckoning)) state.reckoning = saved.reckoning;
    if (saved.recon && RECONSTRUCTIONS.some(r => r.id === saved.recon)) state.recon = saved.recon;
  }
} catch { /* ignore */ }
state.civil = civilAdapter(state.region, state.recon);
if (BAND) {
  // only the Sabbath row, this band's row(s) and the markers; the Julian row is drawn only here
  state.rows = { markers: true };
  for (const r of BAND_ROWS[BAND.id]) state.rows[r] = true;
  state.showJulian = BAND.id === 'julian';
  if (BAND.id === 'eclipses') state.level = state.level === 'week' && !fromHash ? 'year' : state.level;
}

/* ---------- eclipse canon: loaded once, only when a row needs it ---------- */
function ensureCanon() {
  if (state.canon.status !== 'idle' || !(state.rows.eclipses || state.rows.recorded)) return;
  state.canon.status = 'loading';
  const url = (k) => new URL(`../../data/eclipses/${k}.json?v=0.11.0`, import.meta.url);
  Promise.all(['solar', 'lunar'].map(k => fetch(url(k)).then(r => { if (!r.ok) throw new Error(`${k}.json: HTTP ${r.status}`); return r.json(); }).then(parseCanon)))
    .then(([solar, lunar]) => {
      state.canon = { status: 'ready', solar, lunar, error: null };
      const { entries, missing } = recordedWithCanon({ solar, lunar });
      state.recorded = entries;
      console.assert(missing.length === 0, 'recorded eclipses without a canon match', missing);
    })
    .catch((e) => { state.canon = { status: 'error', solar: null, lunar: null, error: e.message }; })
    .finally(scheduleRender);
}

/** Phase 5 data for the cursor card: eclipses of the day and Bible events around the cursor. */
function phase5Extra() {
  const sys = getSystem(state.eventSystem);
  const c = state.canon;
  const eclipses = c.status === 'ready'
    ? [...eclipsesOn(c.solar, state.cursorJdn), ...eclipsesOn(c.lunar, state.cursorJdn)].map(e => ({ e, d: describeEclipse(e), recorded: state.recorded.find(r => r.canon && r.canon.jdn === e.jdn) || null }))
    : [];
  return {
    systemShort: sys.short,
    events: eventsAround(sys.id, state.cursorJdn, state.era),
    allSystems: (event) => SYSTEMS.map(s => ({ short: s.short, position: resolveDating(s.id, event.datings[s.id], state.era), reason: event.datings[s.id].reason })),
    eclipses, canonStatus: c.status, canonError: c.error, credit: CANON_CREDIT,
    roman: romanLabels(state.cursorJdn, state.era), reconId: state.recon,
    p1844: state.rows.p1844 ? { since: since1844(state.cursorJdn), reckoning: getReckoning(state.reckoning), here: milestonesBetween(state.reckoning, state.cursorJdn, state.cursorJdn) } : null,
  };
}

const timelineEl = $('timeline'), svg = $('rows');
let raf = 0;
let lastHash = null;   // the hash this app last wrote (see render)

function render() {
  raf = 0;
  const t0 = performance.now();
  ensureCanon();
  state.describe = describeCursor(state.cursorJdn, { era: state.era, extraAdapters: [state.civil, ...worldAdapters.filter(a => state.rows[a.id])] });
  const width = Math.max(320, timelineEl.clientWidth || 1000);
  const vp = viewport(state.cursorJdn, state.level, width);
  renderRows(svg, state, vp);
  renderCursorCard($('cursorCard'), state.describe, phase5Extra());
  renderCycleView($('cycleView'), state.describe, { era: state.era });
  renderSince1844();
  if (BAND) renderBandPanel($('bandPanel'), BAND.id, { ...state, eventSystem: state.eventSystem });
  $('zoomLabel').textContent = level(state.level).label;
  const hash = serialize({ cursorJdn: state.cursorJdn, level: state.level });
  // Write the hash only if nobody else changed it since we last wrote it: a hash typed, pasted or set by a
  // link while this render was pending belongs to the pending hashchange, which renders it next.
  if (location.hash !== hash && (lastHash === null || location.hash === lastHash || location.hash === '')) { history.replaceState(null, '', hash); lastHash = hash; }
  else if (location.hash === hash) lastHash = hash;
  svg.dataset.renderMs = (performance.now() - t0).toFixed(1);   // read by the smoke harness (T-UI-03)
  document.title = `${state.describe.day.isSabbath ? 'Sabbath #' + fmtInt(state.describe.day.sabbathIndex) : 'Cycle #' + fmtInt(state.describe.day.cycle)} — ${BAND ? BAND.name + ' · ' : ''}The Sabbath Calendar`;
  const back = $('overviewLink'); if (back) back.href = `${BAND && BAND.world || ['julian', 'chinese', 'civil'].includes(BAND && BAND.id) ? 'world.html' : 'index.html'}${hash}`;
}
/** The counter strip under the toolbar: days and Sabbaths from 22 October 1844 to today (this device's date). */
function renderSince1844() {
  const el = $('since1844');
  if (!el) return;
  const t = since1844(state.todayJdn);
  $('since1844Days').textContent = fmtInt(t.days);
  $('since1844Detail').textContent = `${fmtInt(t.weeks)} weeks and ${t.remainder} day${t.remainder === 1n ? '' : 's'} · ${fmtInt(t.sabbaths)} Sabbaths since then`;
}
function scheduleRender() {
  if (raf) return;
  // A hidden document never fires requestAnimationFrame; fall back to a timer so the URL, title and
  // DOM still follow the cursor when the tab is in the background (also keeps automated checks honest).
  raf = (document.hidden || navigator.webdriver) ? setTimeout(render, 0) : requestAnimationFrame(render);
}

function setCursor(jdn) { state.cursorJdn = jdn; scheduleRender(); }
function setLevel(l) { if (isLevel(l) && l !== state.level) { state.level = l; scheduleRender(); } }
function savePrefs() { try { const prev = JSON.parse(localStorage.getItem('sabbath-v2-prefs') || 'null') || {}; localStorage.setItem('sabbath-v2-prefs', JSON.stringify({ rows: BAND ? prev.rows : state.rows, era: state.era, eventSystem: state.eventSystem, region: state.region, recon: state.recon, reckoning: state.reckoning })); } catch { /* ignore */ } }

/* ---------- band mode: page heading and the Rows menu reduced to this band's own choices ---------- */
if (BAND) {
  document.body.classList.add('band-mode', 'band-' + BAND.id);
  $('bandTitle').textContent = BAND.name;
  $('bandBlurb').textContent = BAND.blurb;
  $('bandHead').hidden = false;
  $('bandPanel').hidden = false;
  const keep = { p1844: ['reckoning'], civil: ['civilRegion', 'civilRecon'], julian: ['civilRecon'], events: ['eventSystem'] }[BAND.id] || [];
  for (const label of document.querySelectorAll('.rows-list label')) {
    const sel = label.querySelector('select');
    if (!(sel && keep.includes(sel.id))) label.hidden = true;
    else label.classList.remove('sub-option');
  }
  if (!keep.length) document.querySelector('.rows-menu').hidden = true;
  $('since1844').hidden = BAND.id !== 'p1844';
}

/* ---------- controls ---------- */
$('todayBtn').addEventListener('click', () => setCursor(todayJdn()));
$('anchorBtn').addEventListener('click', () => setCursor(ANCHOR_JDN));
$('zoomInBtn').addEventListener('click', () => setLevel(zoomIn(state.level)));
$('zoomOutBtn').addEventListener('click', () => setLevel(zoomOut(state.level)));
$('eraSel').value = state.era;
$('eraSel').addEventListener('change', (e) => { state.era = e.target.value; savePrefs(); scheduleRender(); });
for (const cb of document.querySelectorAll('.rows-list input[type=checkbox]')) {
  cb.checked = state.rows[cb.dataset.row];
  cb.addEventListener('change', () => { state.rows[cb.dataset.row] = cb.checked; savePrefs(); scheduleRender(); });
}
const sysSel = $('eventSystem');
sysSel.innerHTML = SYSTEMS.map(s => `<option value="${s.id}">${s.short}</option>`).join('');
sysSel.value = state.eventSystem;
sysSel.title = getSystem(state.eventSystem).name;
sysSel.addEventListener('change', (e) => { state.eventSystem = e.target.value; sysSel.title = getSystem(state.eventSystem).name; savePrefs(); scheduleRender(); });
const reckSel = $('reckoning');
reckSel.innerHTML = RECKONINGS.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
reckSel.value = state.reckoning;
reckSel.addEventListener('change', (e) => { state.reckoning = e.target.value; savePrefs(); scheduleRender(); });
$('goto1844').addEventListener('click', () => { if (state.level === 'week' || state.level === 'day') setCursor(OCT_22_1844); else { state.level = 'month'; setCursor(OCT_22_1844); } });
const regionSel = $('civilRegion'), reconSel = $('civilRecon');
regionSel.innerHTML = REGIONS.map(r => `<option value="${r.id}">${r.short}</option>`).join('');
reconSel.innerHTML = RECONSTRUCTIONS.map(r => `<option value="${r.id}">${r.name}</option>`).join('');
regionSel.value = state.region; reconSel.value = state.recon;
const setCivil = () => { state.civil = civilAdapter(state.region, state.recon); regionSel.title = state.civil.region.name; savePrefs(); scheduleRender(); };
regionSel.addEventListener('change', (e) => { state.region = e.target.value; setCivil(); });
reconSel.addEventListener('change', (e) => { state.recon = e.target.value; setCivil(); });
regionSel.title = state.civil.region.name;
const lookup = setupLookup($('gotoDialog'), { getEra: () => state.era, getCivil: () => state.civil, onGo: (jdn) => setCursor(jdn) });
$('gotoBtn').addEventListener('click', () => lookup.open());

/* click a tick / jump button anywhere */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-jdn]');
  if (t && !dragMoved) { e.preventDefault(); setCursor(BigInt(t.dataset.jdn)); }
  if (e.target.id === 'copyLink') {
    const url = location.href;
    navigator.clipboard?.writeText(url).then(() => { e.target.textContent = 'Link copied'; setTimeout(() => { e.target.textContent = 'Copy link'; }, 1500); });
  }
});
svg.addEventListener('keydown', (e) => {
  const t = e.target.closest('[data-jdn]');
  if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setCursor(BigInt(t.dataset.jdn)); }
});

/* ---------- keyboard (doc 11 §6) ---------- */
document.addEventListener('keydown', (e) => {
  if ((e.target instanceof Element && e.target.matches('input, select, textarea')) || $('gotoDialog').open) return;
  const vpFraction = 0.1;
  const key = e.code === 'NumpadAdd' ? '+' : e.code === 'NumpadSubtract' ? '-' : e.key;
  switch (key) {
    case 'ArrowLeft': case 'ArrowRight': {
      const dir = e.key === 'ArrowLeft' ? -1n : 1n;
      const step = e.altKey ? 1n : e.shiftKey ? 7n : panDays(state.level, vpFraction);
      setCursor(state.cursorJdn + dir * (step < 0n ? -step : step)); e.preventDefault(); break;
    }
    case '+': case '=': setLevel(zoomIn(state.level)); e.preventDefault(); break;
    case '-': case '_': setLevel(zoomOut(state.level)); e.preventDefault(); break;
    case 'Home': setCursor(ANCHOR_JDN); e.preventDefault(); break;
    case 't': case 'T': setCursor(todayJdn()); break;
    case 'g': case 'G': lookup.open(); e.preventDefault(); break;
    case 'c': case 'C': $('cycleView').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); break;
    case 'S': if (e.shiftKey) { navigator.clipboard?.writeText(location.href); } break;
    default: return;
  }
});

/* ---------- pointer: drag to pan, wheel to pan/zoom, pinch to zoom ---------- */
let dragging = false, dragMoved = false, dragStartX = 0, dragStartJdn = 0n, pointers = new Map(), pinchDist = 0;
timelineEl.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) { dragging = true; dragMoved = false; dragStartX = e.clientX; dragStartJdn = state.cursorJdn; timelineEl.classList.add('dragging'); timelineEl.setPointerCapture(e.pointerId); }
  else if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchDist = Math.hypot(a.x - b.x, a.y - b.y); }
});
timelineEl.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchDist && Math.abs(d - pinchDist) > 60) { setLevel(d > pinchDist ? zoomIn(state.level) : zoomOut(state.level)); pinchDist = d; }
    return;
  }
  if (!dragging) return;
  const dx = e.clientX - dragStartX;
  if (Math.abs(dx) > 3) dragMoved = true;
  const vp = viewport(dragStartJdn, state.level, Math.max(320, timelineEl.clientWidth));
  const days = BigInt(Math.round(-dx / vp.pxPerDay));
  if (dragStartJdn + days !== state.cursorJdn) setCursor(dragStartJdn + days);
});
const endPointer = (e) => { pointers.delete(e.pointerId); if (pointers.size === 0) { dragging = false; timelineEl.classList.remove('dragging'); setTimeout(() => { dragMoved = false; }, 0); } };
timelineEl.addEventListener('pointerup', endPointer); timelineEl.addEventListener('pointercancel', endPointer);
timelineEl.addEventListener('wheel', (e) => {
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) { setLevel(e.deltaY < 0 ? zoomIn(state.level) : zoomOut(state.level)); return; }
  const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : e.deltaY);
  const vp = viewport(state.cursorJdn, state.level, Math.max(320, timelineEl.clientWidth));
  const days = BigInt(Math.round(delta / vp.pxPerDay));
  if (days !== 0n) setCursor(state.cursorJdn + days);
}, { passive: false });

window.addEventListener('hashchange', () => { const h = parse(location.hash); lastHash = location.hash; if (h) { state.cursorJdn = h.cursorJdn; state.level = h.level; scheduleRender(); } });
window.addEventListener('resize', scheduleRender);

/* ---------- integrity panel (COMPAT-15, T-VER-01) ---------- */
(function integrity() {
  const r = verifyInvariants({ seed: 1, samples: 300 });
  const el = $('integrity'), foot = $('selfCheck');
  const ok = r.allPassed;
  el.textContent = ok ? 'Integrity ✓ I1–I7' : 'INTEGRITY FAILED';
  el.className = ok ? 'integrity' : 'integrity fail';
  el.title = `verifyInvariants(seed 1, 300 samples): ${r.digest}`;
  foot.textContent = ok
    ? `Self-check passed: invariants I1–I7 (${r.checks.reduce((s, c) => s + c.cases, 0)} cases) ✓ · 11 Apr 2026 → JDN 2,461,142 → Sabbath #103,992 ✓ · anchor JDN 1,733,205 → Sabbath #1 ✓`
    : 'SELF-CHECK FAILED — do not trust displayed numbers.';
  foot.className = ok ? 'selfcheck' : 'selfcheck fail';
  console.assert(ok, r);
})();

render();
export { state, setCursor, setLevel };
