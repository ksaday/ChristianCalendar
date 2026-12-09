/* ============================================================
   Sabbath Calendar v2 — ui/master.js
   The overview (master) page, laid out like the ChristianCalendarCodex
   timeline page the owner chose (doc 20), computed with this
   project's engine: core chronology, calendar adapters, civil date
   by region, the 1844 reckoning and the Leviticus 23 holy days.
   Each band name opens that band's detail page
   (timeline.html?band=<id>), sharing the #j=…&z=… address.
   Two pages share this script (doc 22): the home page (index.html)
   shows Sabbath, Hebrew, Gregorian and 1844; the world page
   (world.html, <body data-page="world">) shows the Sabbath band
   for reference and every other calendar.
   ============================================================ */

import { ANCHOR_JDN, cycleOf, isSabbath, sabbathIndexOf, positionInCycle, dayOfWeek, DAY_NAMES, previousSabbath, nextSabbath, sabbathJdn } from '../core/chronology.js';
import { toBigInt } from '../core/bigint-math.js';
import { isUnsupported } from '../calendars/adapter.js';
import { gregorian, julian, hebrew, chinese } from '../calendars/registry.js';
import { MONTH_NAMES, astronomicalYear, eraOf } from '../calendars/civil-common.js';
import { MONTH_NAMES as HEB_MONTHS, isLeapYear as hebLeap } from '../calendars/hebrew.js';
import { civilAdapter, REGIONS, DEFAULT_REGION, DEFAULT_RECONSTRUCTION } from '../calendars/civil.js';
import { serialize, parse } from '../timeline/url-state.js';
import { since1844, OCT_22_1844 } from '../markers/prophecy-1844.js';
import { appointedOn } from '../markers/hebrew-feasts.js';
import { BANDS } from './band-panels.js';
import { erasBetween, layoutLanes, BAND_ERAS } from '../markers/eras.js';
import { charactersBetween } from '../markers/characters.js';
import { eventsBetween } from '../markers/events.js';
import { fmtInt } from './format.js';
import { worldAdapters } from '../calendars/world.js';

const PAGE = document.body.dataset.page === 'world' ? 'world' : 'home';
const WORLD = Object.fromEntries(worldAdapters.map(a => [a.id, a]));

const $ = (id) => document.getElementById(id);
const node = (tag, text = '', cls = '') => { const n = document.createElement(tag); if (cls) n.className = cls; n.textContent = text; return n; };
const SCALES = ['day', 'week', 'month', 'year', 'century'];

function todayJdn() { const d = new Date(); return gregorian.toJdn({ year: BigInt(d.getFullYear()), month: d.getMonth() + 1, day: d.getDate() }); }

let prefs = {};
try { prefs = JSON.parse(localStorage.getItem('sabbath-v2-prefs') || 'null') || {}; } catch { /* ignore */ }
const region = REGIONS.some(r => r.id === prefs.region) ? prefs.region : DEFAULT_REGION;
const civil = civilAdapter(region, prefs.recon || DEFAULT_RECONSTRUCTION);

let selected = todayJdn();
let radius = 1n;
const scaleControl = $('scale');
const scale = () => scaleControl.value;
const fromHash = parse(location.hash);
if (fromHash) {
  selected = fromHash.cursorJdn;
  scaleControl.value = SCALES.includes(fromHash.level) ? fromHash.level : (fromHash.level === 'decade' ? 'year' : fromHash.level === 'day' ? 'day' : 'century');
}

/* ---------- labels (CE/BCE as on the Codex page) ---------- */
function civilText(d) { const e = eraOf(d.year, 'BCE/CE'); return `${d.day} ${MONTH_NAMES[d.month - 1]} ${e.yearInEra} ${e.name}`; }
const label = {
  sabbath: (j) => '#' + fmtInt(cycleOf(j)),
  hebrew: (j) => { const d = hebrew.fromJdn(j); return isUnsupported(d) ? 'Outside AM 1–10000' : `${d.day} ${d.extras.monthName} ${d.year}`; },
  julian: (j) => { const d = julian.fromJdn(j); return isUnsupported(d) ? '—' : civilText(d); },
  gregorian: (j) => { const d = gregorian.fromJdn(j); return isUnsupported(d) ? '—' : civilText(d); },
  chinese: (j) => { const d = chinese.fromJdn(j); return isUnsupported(d) ? 'Outside 1645–2200' : `${d.leapMonth ? 'Leap month ' : 'Month '}${d.month} · Day ${d.day} · ${d.year}`; },
  civil: (j) => { const d = civil.fromJdn(j); return isUnsupported(d) ? 'No civil date' : civil.format(d).replace(/ \((Julian|Gregorian)(, Old Style)?\)$/, ''); },
  ...Object.fromEntries(worldAdapters.map(a => [a.id, (j) => { const d = a.fromJdn(j); return isUnsupported(d) ? (j < a.mathRange.minJdn ? `Before ${a.yearShort(a.fromJdn(a.mathRange.minJdn))}` : `After ${a.yearShort(a.fromJdn(a.mathRange.maxJdn))}`) : a.id === 'maya' ? `${d.extras.longCount} · ${d.extras.tzolkin}` : a.format(d); }])),
  p1844: (j) => { const s = since1844(j); return s.days === 0n ? '22 October 1844' : s.days > 0n ? `Day ${fmtInt(s.days)}` : `${fmtInt(-s.days)} days before`; },
};
const isRest = (j) => appointedOn(j).some(t => t.kind === 'rest');
const OVERVIEW_BANDS = PAGE === 'world'
  ? ['sabbath', 'julian', 'chinese', 'civil', 'islamic', 'persian', 'babylonian', 'egyptian', 'coptic', 'indian', 'maya']
  : ['sabbath', 'hebrew', 'gregorian', 'p1844'];
const subName = { civil: () => civil.region.short, p1844: () => 'Dan 8:14', islamic: () => 'tabular', persian: () => 'Solar Hijri', babylonian: () => 'reconstructed', egyptian: () => 'Nabonassar era', coptic: () => 'Era of Martyrs', indian: () => 'Saka', maya: () => 'GMT 584,283' };

function notes(j) {
  const day = { pos: positionInCycle(j), dow: DAY_NAMES[dayOfWeek(j)] };
  const feasts = appointedOn(j);
  const s = since1844(j);
  const cert = (a) => a.support(j).certainty.toLowerCase();
  return {
    sabbath: `${day.dow} · Day ${day.pos} of 7`,
    hebrew: feasts.length ? feasts.map(t => t.kind === 'period' ? `${t.name}, day ${t.dayOfPeriod}` : t.name + (t.kind === 'rest' ? ' (rest day)' : '')).join('; ') : `${cert(hebrew)} · day begins at the previous sunset`,
    julian: cert(julian),
    gregorian: cert(gregorian),
    chinese: isUnsupported(chinese.fromJdn(j)) ? 'Modern rules cover 1645–2200' : cert(chinese),
    civil: `${civil.region.short} · ${cert(civil)}`,
    p1844: s.days >= 0n ? `${fmtInt(s.days)} days since 22 October 1844` : 'before 22 October 1844',
    ...Object.fromEntries(worldAdapters.map(a => [a.id, a.id === 'maya' && !isUnsupported(a.fromJdn(j)) ? `${a.fromJdn(j).extras.haab} · ${cert(a)}` : cert(a)])),
  };
}

/* ---------- stepping (Codex semantics: Gregorian months for month/year/century) ---------- */
function step(day, sc, count) {
  if (sc === 'day' || sc === 'week') return day + count * (sc === 'day' ? 1n : 7n);
  const d = gregorian.fromJdn(day);
  const months = sc === 'month' ? 1n : sc === 'year' ? 12n : 1200n;
  const idx = d.year * 12n + BigInt(d.month - 1) + months * count;
  const y = idx >= 0n ? idx / 12n : -((-idx + 11n) / 12n);
  const m = Number(idx - y * 12n) + 1;
  // keep the day of the month; shorten it only when the target month is shorter (31 Jan + 1 month → 28/29 Feb)
  for (let dd = d.day; dd >= 1; dd--) {
    try { const r = gregorian.toJdn({ year: y, month: m, day: dd }); if (!isUnsupported(r)) return r; } catch { /* day beyond the month's end */ }
  }
  throw new RangeError('no such month');
}
function dayAtPixel(center, r, width, px) {
  const w = Math.max(1, Math.round(width)), x = Math.min(w, Math.max(0, Math.round(px)));
  return center - r + (BigInt(x) * 2n * r + BigInt(Math.floor(w / 2))) / BigInt(w);
}

/* ---------- render ---------- */
let lastHash = null;
function render(announce = true) {
  const j = selected;
  const heading = isSabbath(j) ? 'Sabbath #' + fmtInt(sabbathIndexOf(j)) : 'Sabbath #' + fmtInt(cycleOf(j));
  $('headline').textContent = heading;
  const sub = `${DAY_NAMES[dayOfWeek(j)]} · ${label.gregorian(j)}`;
  $('subtitle').textContent = isSabbath(j) ? sub : `${sub} · day ${positionInCycle(j)} of the cycle that ends on this Sabbath`;
  $('jdn').textContent = 'JDN ' + fmtInt(j);
  const t = since1844(todayJdn());
  $('counter').innerHTML = `<b>${fmtInt(t.days)}</b> days since Tuesday, 22 October 1844 — the end of the 2300 days of Daniel 8:14 · <a href="timeline.html?band=p1844#j=${OCT_22_1844}&z=week">see the 1844 band</a>`;

  const ends = [-2n, -1n, 0n, 1n, 2n].map(n => step(j, scale(), n));
  const extent = [j - ends[0], ends[4] - j].reduce((a, b) => (a > b ? a : b));
  radius = extent * 5n / 4n + 1n;
  const percent = (d) => Number((d - j + radius) * 100000n / (2n * radius)) / 1000;
  const hash = serialize({ cursorJdn: j, level: scale() });
  const plot = $('plot');
  plot.replaceChildren(node('div', '', 'cursor'));
  $('list').replaceChildren();
  const nt = notes(j);
  for (const id of OVERVIEW_BANDS) {
    const band = BANDS.find(b => b.id === id);
    const track = node('div', '', id === 'sabbath' ? 'track sabbath-track' : 'track');
    const rail = node('div', '', 'rail');
    rail.setAttribute('aria-hidden', 'true');
    ends.forEach((d, k) => {
      const tick = node('span', label[id](d), 'tick' + (k === 2 ? ' selected' : '') + (k === 0 || k === 4 ? ' outer' : '') + (id === 'hebrew' && isRest(d) ? ' rest' : ''));
      tick.dataset.day = String(d);
      tick.style.left = percent(d) + '%';
      const mark = node('span', '', 'mark'); mark.style.left = tick.style.left;
      rail.append(tick, mark);
    });
    if (ANCHOR_JDN >= j - radius && ANCHOR_JDN <= j + radius) {
      const m = node('div', '', 'anchorline'); if (id === 'sabbath') m.append(node('span', '✝')); m.style.left = percent(ANCHOR_JDN) + '%'; rail.append(m);
    }
    if (id === 'p1844' && OCT_22_1844 >= j - radius && OCT_22_1844 <= j + radius) {
      const m = node('div', '', 'anchorline'); m.style.left = percent(OCT_22_1844) + '%'; rail.append(m);
    }
    const name = node('strong');
    const a = node('a', band.name); a.href = `timeline.html?band=${id}${hash}`; a.title = `${band.name}: open the detail page`;
    name.append(a);
    if (subName[id]) name.append(node('small', subName[id]()));
    track.append(name, rail);
    const lanes = laneBox(id, j, radius, percent);
    if (lanes) track.append(node('span', '', 'lane-gap'), lanes);
    plot.append(track);

    const entry = node('div');
    const dt = node('dt'); const dl = node('a', band.name); dl.href = a.href; dt.append(dl);
    const dd = node('dd', label[id](j));
    const small = node('small', nt[id]); if (id === 'hebrew' && appointedOn(j).length) small.className = 'feast';
    dd.append(small);
    entry.append(dt, dd);
    $('list').append(entry);
  }
  $('basis').textContent = (/month|year|century/.test(scale()) ? 'Gregorian steps' : 'Step by ' + scale()) + (j === ANCHOR_JDN ? ' · ✝ Sabbath #1' : '');
  const other = PAGE === 'world'
    ? `<li><a href="index.html${hash}"><b>Home</b><span>The Sabbath, Hebrew, Gregorian and 1844 bands.</span></a></li>`
    : `<li><a href="world.html${hash}"><b>World calendars</b><span>Julian, Chinese, civil date, Islamic, Persian, Babylonian, Egyptian, Coptic, Indian and Maya bands on one page.</span></a></li>`;
  $('moreList').innerHTML = other + BANDS.filter(b => PAGE === 'world' ? OVERVIEW_BANDS.includes(b.id) && b.id !== 'sabbath' : ['hebrew', 'p1844', 'events', 'eclipses'].includes(b.id)).map(b => `<li><a href="timeline.html?band=${b.id}${hash}"><b>${b.name}</b><span>${b.blurb}</span></a></li>`).join('')
    + `<li><a href="timeline.html${hash}"><b>Full timeline</b><span>Every row together, zoomable from one day to 10^40 years.</span></a></li>`;
  $('fullLink').href = `timeline.html${hash}`;
  const pageLink = $('pageLink'); if (pageLink) pageLink.href = (PAGE === 'world' ? 'index.html' : 'world.html') + hash;
  if (location.hash !== hash && (lastHash === null || location.hash === lastHash || location.hash === '')) { history.replaceState(null, '', hash); }
  lastHash = hash;
  document.title = `${heading} — ${PAGE === 'world' ? 'World calendars · ' : ''}Sabbath Calendar`;
  if (announce) $('announcement').textContent = `${heading}. ${sub}`;
}

/** Era bars (and, on the Hebrew band, Bible people and events) under a band's rail. */
function laneBox(id, j, r, percent) {
  const s = j - r, e = j + r;
  const pct = (d) => Math.min(100, Math.max(0, percent(d)));
  const box = node('div', '', 'lanes');
  let rows = 0;
  if (BAND_ERAS[id]) {
    const L = layoutLanes(erasBetween(id, s, e), 3);
    for (const x of L.placed) {
      const bar = node('a', `${x.name} · ${x.years}`, 'era-bar');
      bar.href = `timeline.html?band=${id}#j=${x.start > s ? x.start : j}&z=century`;
      bar.style.left = pct(x.start) + '%'; bar.style.right = (100 - pct(x.end + 1n)) + '%';
      bar.style.top = (x.lane * 20) + 'px'; bar.style.background = x.color;
      bar.title = `${x.name}${x.en !== x.name ? ` (${x.en})` : ''} — ${x.years}. Source: ${x.source}`;
      if (x.zh) bar.lang = 'zh-Hant';
      box.append(bar);
    }
    rows = L.lanes;
  }
  if (id === 'hebrew') {
    const P = layoutLanes(charactersBetween(s, e), 3);
    for (const c of P.placed) {
      const bar = node('a', `${c.name} · AM ${c.from}–${c.to}`, 'person-bar' + (c.kind === 'reign' ? ' reign' : ''));
      bar.href = `timeline.html?band=hebrew#j=${c.start > s ? c.start : j}&z=century`;
      bar.style.left = pct(c.start) + '%'; bar.style.right = (100 - pct(c.end + 1n)) + '%';
      bar.style.top = ((rows + c.lane) * 20) + 'px';
      bar.title = `${c.name} — AM ${c.from}–${c.to} (Seder Olam). ${c.basis}`;
      box.append(bar);
    }
    rows += P.lanes;
    const ev = eventsBetween('seder-olam', s, e, 'BC/AD');
    if (ev.length) {
      const railPx = Math.max(200, ($('plot').clientWidth || 1000) - 130);
      let lastEndPct = -Infinity;
      for (const r of ev.slice().sort((a, b) => (a.position.start < b.position.start ? -1 : 1))) {
        const p = r.position;
        const at = pct(p.kind === 'band' ? (p.start + p.end) / 2n : p.start);
        const widthPct = ((r.event.label.length + 2) * 6.2 / railPx) * 100;
        const labelled = at >= lastEndPct && at + widthPct <= 100;
        if (labelled) lastEndPct = at + widthPct + 1;
        const m = node('a', labelled ? '◆ ' + r.event.label : '◆', 'bible-ev');
        m.setAttribute('aria-label', `${r.event.label}, ${p.figure} (Seder Olam)`);
        m.href = `timeline.html?band=hebrew#j=${p.jump}&z=year`;
        m.style.left = at + '%';
        m.style.top = (rows * 20) + 'px';
        m.title = `${r.event.label} (${r.event.ref}) — ${p.figure} [Seder Olam]. ${p.basis}`;
        box.append(m);
      }
      rows += 1;
    }
  }
  if (!rows) return null;
  box.style.height = (rows * 20) + 'px';
  return box;
}

function select(d) { selected = toBigInt(d); $('error').textContent = ''; render(); }

/* ---------- search ---------- */
const HEB_ORDER = [7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6];
function field(name, title, options, value) {
  const l = node('label'); const cap = node('span', title); cap.id = 'field-label-' + name; l.append(cap);
  const c = options ? document.createElement('select') : document.createElement('input');
  c.name = name; c.setAttribute('aria-labelledby', cap.id);
  if (options) for (const [v, t] of options) c.add(new Option(t, v));
  else { c.required = true; c.inputMode = name === 'index' || name === 'jdn' ? 'text' : 'numeric'; c.maxLength = 4096; if (name === 'day') c.style.width = '5em'; }
  if (value !== undefined) c.value = String(value);
  l.append(c); $('fields').append(l);
}
const MODES = PAGE === 'world'
  ? [['sabbath', 'Sabbath number'], ['julian', 'Julian date'], ['chinese', 'Chinese date'], ['islamic', 'Islamic date (AH)'], ['persian', 'Persian date (AP)'], ['babylonian', 'Babylonian date (SE)'], ['egyptian', 'Egyptian date (NE)'], ['coptic', 'Coptic date (AM)'], ['indian', 'Indian date (Saka)'], ['maya', 'Maya Long Count'], ['jdn', 'Julian Day Number']]
  : [['sabbath', 'Sabbath number'], ['gregorian', 'Gregorian date'], ['julian', 'Julian date'], ['hebrew', 'Hebrew date'], ['jdn', 'Julian Day Number']];
$('mode').replaceChildren(...MODES.map(([v, t]) => new Option(t, v)));

function setupFields() {
  $('fields').replaceChildren(); $('error').textContent = '';
  const mode = $('mode').value;
  if (mode === 'maya') { const d = WORLD.maya.fromJdn(selected); return field('lc', 'Long Count', null, isUnsupported(d) ? '13.0.0.0.0' : d.extras.longCount); }
  if (WORLD[mode]) {
    const a = WORLD[mode];
    const d0 = a.fromJdn(selected), d = isUnsupported(d0) ? a.fromJdn(a.mathRange.minJdn) : d0;
    field('year', 'Year', null, String(d.year));
    field('month', 'Month', Array.from({ length: a.monthsInYear(d.year) }, (_, i) => [String(i + 1), a.monthNames ? a.monthNames(d.year)[i] : a.monthShort({ ...d, month: i + 1, day: 1 })]), d.month);
    return field('day', 'Day', null, d.day);
  }
  if (mode === 'sabbath') return field('index', 'Number', null, String(cycleOf(selected)));
  if (mode === 'jdn') return field('jdn', 'JDN', null, String(selected));
  if (mode === 'hebrew') {
    const h = hebrew.fromJdn(selected);
    field('year', 'Year (AM)', null, isUnsupported(h) ? '5787' : String(h.year));
    field('month', 'Month', HEB_ORDER.map(m => [String(m), HEB_MONTHS[m] + (m === 12 ? ' (Adar I in leap years)' : '')]), isUnsupported(h) ? 7 : h.month);
    return field('day', 'Day', null, isUnsupported(h) ? 1 : h.day);
  }
  if (mode === 'chinese') {
    const c = chinese.fromJdn(selected);
    field('year', 'Year', null, isUnsupported(c) ? '2026' : String(c.year));
    field('month', 'Month', Array.from({ length: 12 }, (_, i) => [String(i + 1), String(i + 1)]), isUnsupported(c) ? 1 : c.month);
    field('kind', 'Month type', [['regular', 'regular'], ['leap', 'leap']], !isUnsupported(c) && c.leapMonth ? 'leap' : 'regular');
    return field('day', 'Day', null, isUnsupported(c) ? 1 : c.day);
  }
  const a = mode === 'julian' ? julian : gregorian;
  const d = a.fromJdn(selected);
  const e = eraOf(d.year, 'BCE/CE');
  field('year', 'Year', null, String(e.yearInEra));
  field('era', 'Era', [['CE', 'CE'], ['BCE', 'BCE']], e.name);
  field('month', 'Month', MONTH_NAMES.map((n, i) => [String(i + 1), n]), d.month);
  field('day', 'Day', null, d.day);
}
function search(fd) {
  const mode = $('mode').value;
  if (mode === 'sabbath') return sabbathJdn(toBigInt(fd.get('index') || '', 'Sabbath number'));
  if (mode === 'jdn') return toBigInt(fd.get('jdn') || '', 'JDN');
  if (mode === 'maya') {
    const m = /^\s*(\d+)\.(\d+)\.(\d+)\.(\d+)\.(\d+)\s*$/.exec(String(fd.get('lc') || ''));
    if (!m) throw new Error('Enter a Long Count such as 9.12.11.5.18.');
    const [b, k, t, w, d] = m.slice(1).map(BigInt);
    if (k > 19n || t > 19n || w > 17n || d > 19n) throw new Error('Katun and tun run 0–19, winal 0–17, kʼin 0–19.');
    return WORLD.maya.mathRange.minJdn + b * 144000n + k * 7200n + t * 360n + w * 20n + d;   // 13.0.0.0.0 = 21 Dec 2012; the era base day is 0.0.0.0.0 here
  }
  if (WORLD[mode]) {
    const r = WORLD[mode].toJdn({ year: toBigInt(fd.get('year') || '', 'year'), month: Number(fd.get('month')), day: Number(fd.get('day')) });
    if (isUnsupported(r)) throw new Error(r.reason);
    return r;
  }
  const day = Number(fd.get('day')), month = Number(fd.get('month'));
  if (!/^\d{1,2}$/.test(String(fd.get('day') || ''))) throw new Error('Enter a whole day from 1 to 31.');
  let r;
  if (mode === 'hebrew') {
    const year = toBigInt(fd.get('year') || '', 'year');
    if (month === 13 && !hebLeap(year)) throw new Error(`AM ${year} is not a leap year: no Adar II.`);
    r = hebrew.toJdn({ year, month, day });
  } else if (mode === 'chinese') {
    r = chinese.toJdn({ year: toBigInt(fd.get('year') || '', 'year'), month, leapMonth: fd.get('kind') === 'leap', day });
  } else {
    const year = astronomicalYear(fd.get('era'), toBigInt(fd.get('year') || '', 'year'));
    r = (mode === 'julian' ? julian : gregorian).toJdn({ year, month, day });
  }
  if (isUnsupported(r)) throw new Error(r.reason);
  return r;
}
$('search').addEventListener('submit', (e) => {
  e.preventDefault();
  try { select(search(new FormData($('search')))); } catch (err) { $('error').textContent = err && err.message ? err.message : 'Invalid date'; }
});
$('mode').onchange = setupFields;
scaleControl.onchange = () => render(false);
$('today').onclick = () => select(todayJdn());
$('anchor').onclick = () => select(ANCHOR_JDN);
$('prev').onclick = () => select(step(selected, scale(), -1n));
$('next').onclick = () => select(step(selected, scale(), 1n));
$('before').onclick = () => select(isSabbath(selected) ? selected - 7n : previousSabbath(selected));
$('after').onclick = () => select(isSabbath(selected) ? selected + 7n : nextSabbath(selected));
const plot = $('plot');
plot.onkeydown = (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  e.preventDefault();
  select(step(selected, e.shiftKey ? 'week' : 'day', e.key === 'ArrowLeft' ? -1n : 1n));
};
plot.onclick = (e) => {
  if (!(e.target instanceof HTMLElement) || e.target.closest('a')) return;
  const rail = e.target.closest('.rail'); if (!rail) return;
  const t = e.target.closest('[data-day]');
  const b = rail.getBoundingClientRect();
  select(t ? BigInt(t.dataset.day) : dayAtPixel(selected, radius, b.width, e.clientX - b.left));
  plot.focus();
};
$('details').onclick = () => {
  const meta = $('metadata');
  meta.replaceChildren(node('p', 'Julian Day Number ' + fmtInt(selected)));
  const rows = [['Sabbath', 'EXACT', 'Anchor JDN 1,733,205; SabbathJDN(n) = 1,733,205 + 7(n − 1)'], ['Hebrew', ...sup(hebrew)], ['Julian', ...sup(julian)], ['Gregorian', ...sup(gregorian)], ['Chinese', ...sup(chinese)], [civil.name, ...sup(civil)], ...(PAGE === 'world' ? worldAdapters.map(a => [a.name, ...sup(a)]) : [])];
  for (const [n, c, r] of rows) { const p = node('p'); p.append(node('strong', n), node('span', c.toLowerCase(), 'cert'), document.createTextNode(' ' + r)); meta.append(p); }
  $('copied').textContent = '';
  $('dialog').showModal();
};
function sup(a) { const s = a.support(selected); return [s.certainty, s.reason]; }
$('close').onclick = () => $('dialog').close();
$('dialog').onclose = () => $('details').focus();
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(String(selected)); $('copied').textContent = 'JDN copied.'; }
  catch { $('copied').textContent = 'Select the Julian Day Number above to copy it.'; }
};
window.addEventListener('hashchange', () => { const h = parse(location.hash); lastHash = location.hash; if (h) { selected = h.cursorJdn; if (SCALES.includes(h.level)) scaleControl.value = h.level; render(); } });

setupFields();
render(false);
