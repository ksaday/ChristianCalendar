/* ============================================================
   Sabbath Calendar v2 — ui/render-rows.js
   Paints the synchronized rows as SVG from one viewport. Every
   row is a pure function of (cursorJdn, level, width, options).
   Phase 5 (doc 17): Bible-event, calculated-eclipse and
   recorded-eclipse rows.
   ============================================================ */

import { ANCHOR_JDN, cycleOf, describeDay } from '../core/chronology.js';
import { adapters } from '../calendars/registry.js';
import { worldAdapters } from '../calendars/world.js';
import { sabbathTicks, calendarTicks, markerTicks } from '../timeline/ticks.js';
import { ritualSabbathsBetween } from '../markers/hebrew-feasts.js';
import { erasBetween, layoutLanes, BAND_ERAS } from '../markers/eras.js';
import { charactersBetween } from '../markers/characters.js';
import { milestonesBetween, getReckoning, since1844, OCT_22_1844, SOURCES_1844, eventsBetween, EPOCHS, getSystem, civilDayLabel, eclipsesBetween, countBetween, describeEclipse, CANON_FIRST_YEAR, CANON_LAST_YEAR } from '../markers/index.js';
import { fmtInt } from './format.js';

export const ROW_H = 58, TOP_PAD = 8, LABEL_W = 96;
export const ECLIPSE_TICK_BUDGET = 400;
const NS = 'http://www.w3.org/2000/svg';
const CHAR_PX = 6.4;

function el(name, attrs = {}, text) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, String(v));
  if (text !== undefined) e.textContent = text;
  return e;
}

const clip = (s, maxChars) => (s.length > maxChars ? s.slice(0, Math.max(0, maxChars - 1)) + '…' : s);

function labelFits(lastEnd, x, label) {
  return x >= lastEnd ? x + label.length * CHAR_PX + 6 : null;
}

function collapsedRow(g, width, yLine, reason) {
  g.appendChild(el('line', { class: 'row-line collapsed', x1: 0, x2: width, y1: yLine, y2: yLine }));
  const reasonText = el('text', { class: 'collapsed-reason', x: LABEL_W + 8, y: yLine - 8 }, clip(`— ${reason}`, Math.floor((width - LABEL_W - 110) / 5.6)));
  reasonText.appendChild(el('title', {}, reason));
  g.appendChild(reasonText);
}

function badge(g, width, y0, cert, text, title) {
  const bw = text.length * 6.2 + 12;
  const b = el('g', { class: 'badge-g' });
  b.appendChild(el('rect', { class: `cert-box ${cert}`, x: width - bw - 8, y: y0 + 6, width: bw, height: 16, rx: 4 }));
  b.appendChild(el('text', { class: `cert ${cert}`, x: width - 8 - bw / 2, y: y0 + 18, 'text-anchor': 'middle' }, text));
  b.appendChild(el('title', {}, title));
  g.appendChild(b);
}

const diamond = (x, y, r, cls) => el('path', { class: cls, d: `M${x} ${y - r} L${x + r * 0.85} ${y} L${x} ${y + r} L${x - r * 0.85} ${y} Z` });

const ERA_LANE = 13, PEOPLE_LANE = 11, EVENT_LANE = 15;
const LANE_SPAN_LIMIT = 40_000_000n;     // about 110,000 years: beyond this the lanes are left out

/** Lane content and extra height for a row. */
function laneLayout(rowId, vp) {
  const none = { extra: 0, eras: [], people: [], events: [], hiddenEras: 0, hiddenPeople: 0, eraLanes: 0, peopleLanes: 0 };
  if (vp.spanDays > LANE_SPAN_LIMIT) return none;
  const out = { ...none };
  if (BAND_ERAS[rowId]) {
    const L = layoutLanes(erasBetween(rowId, vp.start, vp.end), 4);
    out.eras = L.placed; out.eraLanes = L.lanes; out.hiddenEras = L.hidden.length;
  }
  if (rowId === 'hebrew') {
    const P = layoutLanes(charactersBetween(vp.start, vp.end), 5);
    out.people = P.placed; out.peopleLanes = P.lanes; out.hiddenPeople = P.hidden.length;
    out.events = eventsBetween('seder-olam', vp.start, vp.end, 'BC/AD');
  }
  out.extra = out.eraLanes * ERA_LANE + out.peopleLanes * PEOPLE_LANE + (out.events.length ? EVENT_LANE : 0) + (out.eraLanes || out.peopleLanes || out.events.length ? 3 : 0);
  return out;
}

/** Approximate label width in px at the lane font: CJK characters are about twice as wide. */
const textWidth = t => [...t].reduce((w, c) => w + (c.codePointAt(0) >= 0x2E80 ? 11.2 : 5.6), 0);

/** Draw the lanes of a row: coloured era bars, then people bars and events (Hebrew row). */
function drawLanes(g, lay, vp, top, width, dayLabel) {
  if (!lay.extra) return;
  const clipX = (j) => Math.min(Math.max(vp.x(j), 0), width);
  for (const e of lay.eras) {
    const x0 = clipX(e.start), x1 = clipX(e.end + 1n), y = top + 2 + e.lane * ERA_LANE;
    const bar = el('g', { class: 'era', role: 'listitem', 'data-jdn': (e.start > vp.start ? e.start : vp.start).toString(), tabindex: 0, 'aria-label': `${e.name}${e.en !== e.name ? ` (${e.en})` : ''}, ${e.years}` });
    bar.appendChild(el('rect', { class: 'era-bar', x: x0, y, width: Math.max(x1 - x0, 2), height: ERA_LANE - 2, rx: 3, fill: e.color }));
    const lx = Math.max(x0, LABEL_W) + 4, text = `${e.name} · ${e.years}`;
    const room = x1 - lx - 4;
    const shown = room > textWidth(text) ? text : room > textWidth(e.name) ? e.name : room > 24 && !e.zh ? clip(e.name, Math.floor(room / 5.6)) : '';
    if (shown) bar.appendChild(el('text', { class: 'era-label', x: lx, y: y + 9, ...(e.zh ? { lang: 'zh-Hant' } : {}) }, shown));
    bar.appendChild(el('title', {}, `${e.name}${e.en !== e.name ? ` (${e.en})` : ''} — ${e.years}\nSource: ${e.source}`));
    g.appendChild(bar);
  }
  const pTop = top + 2 + lay.eraLanes * ERA_LANE;
  for (const p of lay.people) {
    const x0 = clipX(p.start), x1 = clipX(p.end + 1n), y = pTop + p.lane * PEOPLE_LANE;
    const bar = el('g', { class: `person ${p.kind}`, role: 'listitem', 'data-jdn': (p.start > vp.start ? p.start : vp.start).toString(), tabindex: 0, 'aria-label': `${p.name}, AM ${p.from}–${p.to} (Seder Olam)` });
    bar.appendChild(el('rect', { class: 'person-bar', x: x0, y, width: Math.max(x1 - x0, 2), height: PEOPLE_LANE - 2, rx: 4 }));
    const lx = Math.max(x0, LABEL_W) + 3, text = `${p.name} · AM ${p.from}–${p.to}`, room = x1 - lx - 3;
    const shown = room > text.length * 5.2 ? text : room > p.name.length * 5.2 ? p.name : '';
    if (shown) bar.appendChild(el('text', { class: 'person-label', x: lx, y: y + 7.5 }, shown));
    bar.appendChild(el('title', {}, `${p.name} — AM ${p.from}–${p.to} (Seder Olam)\n${p.basis}\nTradition: the ages are the Masoretic text's; the years are the Seder Olam count.`));
    g.appendChild(bar);
  }
  if (lay.events.length) {
    const y = pTop + lay.peopleLanes * PEOPLE_LANE + 7;
    let lastEnd = -Infinity;
    const labelLayer = el('g', { class: 'evt-labels', 'aria-hidden': 'true' });
    for (const r of lay.events) {
      const p = r.position;
      const x = p.kind === 'band' ? (clipX(p.start) + clipX(p.end + 1n)) / 2 : clipX(p.start) + vp.pxPerDay / 2;
      const mk = el('g', { class: 'bible-event', role: 'listitem', 'data-jdn': p.jump.toString(), tabindex: 0, 'aria-label': `${r.event.label}: ${p.figure} (Seder Olam)` });
      mk.appendChild(diamond(x, y, 5, 'bible-event-diamond'));
      const fits = labelFits(lastEnd, x + 7, r.event.label);
      if (fits !== null && x + 7 < width - 20) { lastEnd = fits; labelLayer.appendChild(el('text', { class: 'bible-event-label', x: x + 7, y: y + 3.5, 'data-jdn': p.jump.toString() }, r.event.label)); }
      mk.appendChild(el('title', {}, `${r.event.label} (${r.event.ref}) — ${p.figure} [Seder Olam]\n${p.basis}`));
      g.appendChild(mk);
    }
    g.appendChild(labelLayer);
  }
  const more = [];
  if (lay.hiddenEras) more.push(`+${lay.hiddenEras} more era${lay.hiddenEras > 1 ? 's' : ''}`);
  if (lay.hiddenPeople) more.push(`+${lay.hiddenPeople} more people`);
  if (more.length) g.appendChild(el('text', { class: 'lane-more', x: width - 8, y: top + 10, 'text-anchor': 'end' }, more.join(' · ')));
}

/**
 * @param {SVGSVGElement} svg
 * @param {{cursorJdn: bigint, rows: Record<string, boolean>, era: string, todayJdn: bigint, describe: any, eventSystem: string, canon: {status: string, solar: any, lunar: any, error?: string}, recorded: any[]}} state
 * @param {import('../timeline/zoom.js').Viewport} vp
 */
export function renderRows(svg, state, vp) {
  const rowSpecs = [{ id: 'sabbath', name: 'Sabbath', sub: '7-day cycle' }];
  // The proleptic Julian row is not drawn (owner's request, 2026-12-05; ADR-017): the 1844 row takes its place.
  // Julian dates stay in the cursor card, the civil row (before each region's switch) and Go to….
  if (state.rows.p1844) rowSpecs.push({ id: 'p1844', name: '1844', sub: `Dan 8:14 · ${getReckoning(state.reckoning).short}` });
  for (const a of adapters) {
    if (a.id === 'julian' && !state.showJulian) continue;   // drawn only on the Julian detail page
    if (state.rows[a.id]) rowSpecs.push({ id: a.id, name: a.name, sub: a.variant.split(',')[0], adapter: a });
    if (a.id === 'gregorian' && state.rows.civil && state.civil) rowSpecs.push({ id: 'civil', name: 'Civil date', sub: state.civil.region.short, adapter: state.civil });
  }
  // world calendars (doc 22): drawn on their own detail pages
  for (const a of worldAdapters) if (state.rows[a.id]) rowSpecs.push({ id: a.id, name: a.name, sub: a.variant.split(',')[0], adapter: a });
  const system = getSystem(state.eventSystem);
  if (state.rows.events) rowSpecs.push({ id: 'events', name: 'Bible events', sub: `${system.short} (tradition)` });
  if (state.rows.eclipses) rowSpecs.push({ id: 'eclipses', name: 'Eclipses', sub: 'calculated (NASA canon)' });
  if (state.rows.recorded) rowSpecs.push({ id: 'recorded', name: 'Eclipses', sub: 'recorded in history' });
  if (state.rows.markers) rowSpecs.push({ id: 'markers', name: 'Markers', sub: 'reference points' });

  // lanes above each row: eras of world history (doc 21); on the Hebrew row also Bible people and events
  const layouts = rowSpecs.map(row => laneLayout(row.id, vp));
  const tops = []; let acc = TOP_PAD;
  for (const l of layouts) { tops.push(acc); acc += ROW_H + l.extra; }
  const width = vp.widthPx, height = acc + 4;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', width); svg.setAttribute('height', height);
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  const cursorX = vp.x(state.cursorJdn), dayW = Math.max(vp.pxPerDay, 1);
  const desc = state.describe;
  const dayLabel = (jdn) => civilDayLabel(jdn, state.era);

  rowSpecs.forEach((row, i) => {
    const top = tops[i], lay = layouts[i];
    const y0 = top + lay.extra, yLine = y0 + ROW_H * 0.55;
    const g = el('g', { class: `row row-${row.id}`, role: 'list', 'aria-label': `${row.name} row${row.id === 'eclipses' || row.id === 'recorded' ? ' (' + row.sub + ')' : ''}` });
    g.appendChild(el('rect', { class: `row-band ${row.id}`, x: 0, y: top, width, height: ROW_H + lay.extra }));

    if (row.id === 'sabbath') {
      // shade the cursor's cycle when it is wide enough to see
      if (7 * vp.pxPerDay >= 10) {
        g.appendChild(el('rect', { class: 'cycle-shade', x: vp.x(desc.day.cycleFirst), y: y0 + 4, width: 7 * vp.pxPerDay, height: ROW_H - 8, rx: 4 }));
      }
      g.appendChild(el('line', { class: 'row-line', x1: 0, x2: width, y1: yLine, y2: yLine }));
      let lastEnd = -Infinity;
      for (const t of sabbathTicks(vp, { alwaysLabel: desc.day.cycle })) {
        const x = vp.x(t.jdn) + vp.pxPerDay / 2;
        if (t.weight === 'minor') { g.appendChild(el('line', { class: 'tick minor', x1: x, x2: x, y1: yLine - 5, y2: yLine + 5 })); continue; }
        const w = t.label.length * CHAR_PX + 10;
        const seal = el('g', { class: `seal ${t.kind} ${t.label.includes('−') || t.label === '#0' ? 'pre' : ''}`, role: 'listitem', 'data-jdn': t.jdn.toString(), tabindex: 0, 'aria-label': `${t.label.replace('#', 'Sabbath number ')}${t.title ? ', ' + t.title : ''}` });
        seal.appendChild(el('line', { class: 'tick', x1: x, x2: x, y1: yLine - 10, y2: yLine + 10 }));
        const fits = labelFits(lastEnd, x - w / 2, t.label);
        if (fits !== null) {
          lastEnd = fits;
          seal.appendChild(el('rect', { x: x - w / 2, y: yLine - 24, width: w, height: 16, rx: 4 }));
          seal.appendChild(el('text', { x, y: yLine - 12, 'text-anchor': 'middle' }, t.label));
          if (t.kind === 'anniversary' || t.kind === 'anchor') seal.appendChild(el('text', { x, y: yLine + 22, 'text-anchor': 'middle', class: 'tick-label', fill: '#8A651D' }, t.kind === 'anchor' ? '✦ #1' : '✦'));
        }
        if (t.title) seal.appendChild(el('title', {}, t.title));
        g.appendChild(seal);
      }
    } else if (row.id === 'p1844') {
      const rk = getReckoning(state.reckoning);
      const spanLabels = [];
      // the spans (2300 years, 490 years) as tinted brackets behind the milestones
      rk.spans.forEach((sp, k) => {
        if (sp.end < vp.start || sp.start > vp.end) return;
        const x0 = Math.max(vp.x(sp.start), 0), x1 = Math.min(vp.x(sp.end + 1n), width);
        const y = y0 + 4 + k * 5;
        g.appendChild(el('rect', { class: `p1844-span s${k}`, x: x0, y: y0 + 2, width: Math.max(x1 - x0, 1), height: ROW_H - 4 }));
        g.appendChild(el('line', { class: `p1844-bracket s${k}`, x1: x0, x2: x1, y1: y, y2: y }));
        const lx = Math.max(x0, LABEL_W) + 4;
        if (x1 - lx > sp.label.length * 5.2 + 8) spanLabels.push({ x: lx, text: sp.label, jdn: sp.start });
      });
      g.appendChild(el('line', { class: 'row-line', x1: 0, x2: width, y1: yLine, y2: yLine }));
      const lanes = [{ y: yLine - 12, lastEnd: -Infinity }, { y: yLine + 20, lastEnd: -Infinity }];
      const labels = [];
      const placeLabel = (jdn, x, text, cls, onlyLanes = lanes) => {
        if (x >= width - 20) return;
        for (const lane of onlyLanes) { const fits = labelFits(lane.lastEnd, x, text); if (fits !== null) { lane.lastEnd = fits; labels.push(el('text', { class: cls, x, y: lane.y, 'data-jdn': jdn.toString() }, text)); return; } }
      };
      const ms = milestonesBetween(rk.id, vp.start, vp.end).slice().sort((a, b) => (a.key ? 1 : 0) - (b.key ? 1 : 0));   // the key day last, on top
      const keyFirst = ms.slice().sort((a, b) => (b.key ? 1 : 0) - (a.key ? 1 : 0));                                   // …but its label first
      for (const m of ms) {
        const x0 = vp.x(m.start), x1 = vp.x(m.end + 1n), xc = m.kind === 'day' ? vp.x(m.start) + vp.pxPerDay / 2 : (x0 + x1) / 2;
        const mk = el('g', { class: `p1844 ${m.key ? 'key' : ''} ${m.interpretation ? 'interp' : ''}`, role: 'listitem', 'data-jdn': m.start.toString(), tabindex: 0,
          'aria-label': `${m.label}: ${m.kind === 'day' ? dayLabel(m.start) : m.detail.split(':')[0]} (${rk.short})` });
        if (m.kind === 'band' && x1 - x0 > 2) mk.appendChild(el('rect', { class: 'evt-band', x: x0, y: yLine - 9, width: x1 - x0, height: 18, rx: 2 }));
        mk.appendChild(diamond(xc, yLine, m.key ? 9 : 7, `evt-diamond ${m.key ? 'key-1844' : m.interpretation ? 'epoch' : ''}`));
        const s1844 = since1844(m.start);
        mk.appendChild(el('title', {}, `${m.label} — ${m.kind === 'day' ? dayLabel(m.start) : ''}\n${m.detail}\n${m.ref} · Source: ${SOURCES_1844[m.source]}${m.kind === 'day' && m.start !== OCT_22_1844 ? `\n${s1844.days > 0n ? fmtInt(s1844.days) + ' days after' : fmtInt(-s1844.days) + ' days before'} 22 October 1844` : ''}`));
        g.appendChild(mk);
      }
      for (const m of keyFirst) {
        const xc = m.kind === 'day' ? vp.x(m.start) + vp.pxPerDay / 2 : (vp.x(m.start) + vp.x(m.end + 1n)) / 2;
        placeLabel(m.start, Math.max(xc - 4, LABEL_W + 4), m.label, `evt-label${m.key ? ' key-1844' : ''}`);
      }
      // span captions only where the lower lane is still free
      for (const sl of spanLabels.slice(0, 1)) placeLabel(sl.jdn, sl.x, sl.text, 'p1844-span-label', [lanes[1]]);
      const layer = el('g', { class: 'evt-labels', 'aria-hidden': 'true' });
      for (const n of labels) layer.appendChild(n);
      g.appendChild(layer);
      const today = since1844(state.todayJdn);
      badge(g, width, y0, 'INTERPRETATION', `day ${fmtInt(today.days)}`, `${fmtInt(today.days)} days from Tuesday 22 October 1844 to today (${rk.name}). ${rk.summary}`);
    } else if (row.id === 'markers') {
      g.appendChild(el('line', { class: 'row-line collapsed', x1: 0, x2: width, y1: yLine, y2: yLine }));
      const today = { id: 'today', jdn: state.todayJdn, label: 'Today', detail: 'from this device’s clock', certainty: 'EXACT', today: true };
      let lastEnd = -Infinity;
      const extra = [today];
      if (state.civil && state.civil.region.id !== 'rome') {
        const r = state.civil.region, j = r.switchJdn;
        const before = state.civil.fromJdn(j - 1n);
        extra.push({ id: 'region-switch', jdn: j, label: `${r.short}: Gregorian`, certainty: 'EXACT',
          detail: `${before.unsupported ? `${r.name} used ${r.prev}` : `${describeDay(j - 1n).dayName} ${state.civil.format(before)}`} → ${describeDay(j).dayName} ${state.civil.format(state.civil.fromJdn(j))}` });
      }
      for (const m of markerTicks(vp, extra)) {
        const x = vp.x(m.jdn) + vp.pxPerDay / 2;
        const mk = el('g', { class: `marker ${m.today ? 'today' : ''}`, role: 'listitem', 'data-jdn': m.jdn.toString(), tabindex: 0, 'aria-label': `${m.label}: ${m.detail}` });
        mk.appendChild(el('path', { d: `M${x} ${yLine - 8} L${x + 7} ${yLine} L${x} ${yLine + 8} L${x - 7} ${yLine} Z` }));
        const fits = labelFits(lastEnd, x + 9, m.label);
        if (fits !== null) { lastEnd = fits; mk.appendChild(el('text', { x: x + 9, y: yLine + 4 }, m.label)); }
        mk.appendChild(el('title', {}, `${m.label} — ${m.detail}`));
        g.appendChild(mk);
      }
    } else if (row.id === 'events') {
      g.appendChild(el('line', { class: 'row-line', x1: 0, x2: width, y1: yLine, y2: yLine }));
      // shapes first, labels after (so no diamond covers a label); labels go in two lanes, above then below the line
      const lanes = [{ y: yLine - 12, lastEnd: -Infinity }, { y: yLine + 20, lastEnd: -Infinity }];
      const labels = [];
      const placeLabel = (mk, x, text, cls = 'evt-label') => {
        if (x >= width - 20) return;
        for (const lane of lanes) {
          const fits = labelFits(lane.lastEnd, x, text);
          if (fits !== null) { lane.lastEnd = fits; labels.push({ mk, node: el('text', { class: cls, x, y: lane.y }, text) }); return; }
        }
      };
      for (const r of eventsBetween(system.id, vp.start, vp.end, state.era)) {
        const p = r.position;
        const x0 = vp.x(p.start), x1 = vp.x(p.end + 1n), xc = (x0 + x1) / 2;
        const mk = el('g', { class: `evt evt-${p.kind} ${r.event.group} ${p.certainty}`, role: 'listitem', 'data-jdn': p.jump.toString(), tabindex: 0,
          'aria-label': `${r.event.label}: ${p.figure} (${system.short}; ${p.certainty === 'INTERPRETATION' ? 'tradition or estimate' : p.certainty.toLowerCase() + ' historical date'})` });
        let pts;
        if (p.kind === 'band') {
          mk.appendChild(el('rect', { class: 'evt-band', x: x0, y: yLine - 9, width: Math.max(x1 - x0, 1.5), height: 18, rx: 2 }));
          pts = [xc];
        } else {
          pts = p.points.map(q => vp.x(q.jdn) + vp.pxPerDay / 2);
          if (pts.length === 2) mk.appendChild(el('line', { class: 'evt-alt-link', x1: pts[0], x2: pts[1], y1: yLine, y2: yLine }));
        }
        for (const px of pts) mk.appendChild(diamond(px, yLine, 7, `evt-diamond ${p.certainty}`));
        const covers = p.kind === 'band' && x0 < LABEL_W && x1 > width;
        if (covers) placeLabel(mk, LABEL_W + 8, `${r.event.label} — ${p.figure}`);
        else placeLabel(mk, Math.max(pts[0] - 4, LABEL_W + 4), r.event.label);
        const span = p.start === p.end
          ? `cycle #${fmtInt(cycleOf(p.start))}, ${describeDay(p.start).dayName}`
          : `cycles #${fmtInt(cycleOf(p.start))} – #${fmtInt(cycleOf(p.end))}`;
        mk.appendChild(el('title', {}, `${r.event.label} (${r.event.ref}) — ${p.figure} [${system.short}]\n${p.certainty === 'INTERPRETATION' ? 'Tradition or estimate, not evidence: the position is a projection of the unbroken cycle onto this system\'s date.' : 'Historical date from external records; shown for orientation only.'}\nBasis: ${p.basis}\nSource: ${p.sourceText}\nOn the unbroken cycle: ${span}`));
        g.appendChild(mk);
      }
      for (const ep of EPOCHS) {
        if (ep.jdn < vp.start || ep.jdn > vp.end) continue;
        const x = vp.x(ep.jdn) + vp.pxPerDay / 2;
        const mk = el('g', { class: 'evt epoch', role: 'listitem', 'data-jdn': ep.jdn.toString(), tabindex: 0, 'aria-label': `${ep.label}: ${ep.detail}` });
        mk.appendChild(diamond(x, yLine, 5, 'evt-diamond epoch'));
        placeLabel(mk, Math.max(x - 4, LABEL_W + 4), ep.label, 'evt-label epoch');
        mk.appendChild(el('title', {}, `${ep.label} — ${ep.detail}`));
        g.appendChild(mk);
      }
      const labelLayer = el('g', { class: 'evt-labels', 'aria-hidden': 'true' });
      for (const { mk, node } of labels) { node.setAttribute('data-jdn', mk.getAttribute('data-jdn')); labelLayer.appendChild(node); }
      g.appendChild(labelLayer);
      badge(g, width, y0, 'INTERPRETATION', 'tradition', `${system.name}. ${system.description} Positions are projections onto the unbroken cycle, never inputs to it.`);
    } else if (row.id === 'eclipses') {
      const c = state.canon;
      if (c.status !== 'ready') {
        collapsedRow(g, width, yLine, c.status === 'error' ? `canon not loaded: ${c.error}` : 'loading the NASA Five Millennium Canon…');
      } else {
        const first = BigInt(c.solar.jdns[0]), last = BigInt(c.lunar.jdns[c.lunar.jdns.length - 1]);
        if (vp.end < first || vp.start > last) {
          collapsedRow(g, width, yLine, `outside the canon (${-CANON_FIRST_YEAR + 1} BC – AD ${CANON_LAST_YEAR}); no eclipse is computed here`);
        } else {
          const ns = countBetween(c.solar, vp.start, vp.end), nl = countBetween(c.lunar, vp.start, vp.end);
          if (ns + nl > ECLIPSE_TICK_BUDGET) {
            collapsedRow(g, width, yLine, `${ns.toLocaleString('en-US')} solar and ${nl.toLocaleString('en-US')} lunar eclipses in view — zoom in to show them individually`);
          } else {
            g.appendChild(el('line', { class: 'row-line', x1: 0, x2: width, y1: yLine, y2: yLine }));
            const lastEnds = { solar: -Infinity, lunar: -Infinity };
            const all = [...eclipsesBetween(c.solar, vp.start, vp.end), ...eclipsesBetween(c.lunar, vp.start, vp.end)].sort((a, b) => a.jdnNum - b.jdnNum);
            for (const e of all) {
              const d = describeEclipse(e);
              const x = vp.x(e.jdn) + vp.pxPerDay / 2, y = e.kind === 'solar' ? yLine - 8 : yLine + 8;
              const shape = e.kind === 'solar' ? 'solar' : 'lunar';
              const fill = e.central ? 'central' : (e.type.startsWith('N') ? 'penumbral' : 'partial');
              const mk = el('g', { class: `ecl ${shape} ${fill}${d.uncertain ? ' uncertain' : ''}`, role: 'listitem', 'data-jdn': e.jdn.toString(), tabindex: 0, 'aria-label': `${d.title}, ${dayLabel(e.jdn)}` });
              mk.appendChild(el('circle', { cx: x, cy: y, r: 4.5 }));
              const text = `${d.glyph} ${e.typeName.split(' ')[0]}`;
              const fits = labelFits(lastEnds[shape], x + 7, text);
              if (fits !== null) { lastEnds[shape] = fits; mk.appendChild(el('text', { class: 'ecl-label', x: x + 7, y: y + 4 }, text)); }
              mk.appendChild(el('title', {}, `${dayLabel(e.jdn)}\n${d.detail}\n${c.solar.credit}`));
              g.appendChild(mk);
            }
          }
        }
      }
      badge(g, width, y0, 'CONVENTIONAL', 'calculated', `${state.canon.status === 'ready' ? state.canon.solar.credit : 'NASA Five Millennium Canon'}. Days are UT civil days (TD − ΔT); the tooltip gives ΔT and its uncertainty.`);
    } else if (row.id === 'recorded') {
      g.appendChild(el('line', { class: 'row-line', x1: 0, x2: width, y1: yLine, y2: yLine }));
      const lastEnds = { solar: -Infinity, lunar: -Infinity };
      const inView = state.recorded.map(e => ({ e, jdn: e.canon ? e.canon.jdn : e.jdn })).filter(({ jdn }) => jdn >= vp.start && jdn <= vp.end).sort((a, b) => (a.jdn < b.jdn ? -1 : 1));
      for (const { e, jdn } of inView) {
        const x = vp.x(jdn) + vp.pxPerDay / 2, y = e.kind === 'solar' ? yLine - 8 : yLine + 8;
        const mk = el('g', { class: `ecl rec ${e.kind} ${e.status}`, role: 'listitem', 'data-jdn': jdn.toString(), tabindex: 0, 'aria-label': `${e.label}: ${e.kind} eclipse, ${dayLabel(jdn)} (${e.status})` });
        mk.appendChild(el('circle', { cx: x, cy: y, r: 5 }));
        if (e.status !== 'attested') mk.appendChild(el('text', { class: 'ecl-q', x, y: y + 3.5, 'text-anchor': 'middle' }, '?'));
        const fits = labelFits(lastEnds[e.kind], x + 8, e.label);
        if (fits !== null) { lastEnds[e.kind] = fits; mk.appendChild(el('text', { class: 'ecl-label rec', x: x + 8, y: y + 4 }, e.label)); }
        const canonLine = e.canon ? describeEclipse(e.canon).detail + (e.offsetDays ? ` (canon UT day is ${e.offsetDays > 0 ? 'the day after' : 'the day before'} the recorded local date)` : '') : 'canon not loaded';
        mk.appendChild(el('title', {}, `${e.label} — ${dayLabel(jdn)}\n${e.record}\nStatus: ${e.status}\nSource: ${e.source}\n${canonLine}`));
        g.appendChild(mk);
      }
      badge(g, width, y0, 'EXACT', 'recorded', 'Eclipses with a historical record, each verified against the NASA canon. "?" marks a disputed identification or a modern interpretation.');
    } else {
      const { ticks, collapsed } = calendarTicks(row.adapter, vp, { era: state.era });
      if (collapsed) {
        collapsedRow(g, width, yLine, `unsupported here: ${collapsed.reason}`);
      } else {
        g.appendChild(el('line', { class: 'row-line', x1: 0, x2: width, y1: yLine, y2: yLine }));
        let lastEnd = -Infinity;
        for (const t of ticks) {
          const x = vp.x(t.jdn);
          const major = t.weight === 'major';
          g.appendChild(el('line', { class: `tick ${major ? '' : 'minor'}`, x1: x, x2: x, y1: yLine - (major ? 10 : 5), y2: yLine + (major ? 10 : 5) }));
          const fits = labelFits(lastEnd, x + 3, t.label);
          if (fits !== null && t.label) {
            lastEnd = fits;
            const tx = el('text', { class: `tick-label ${major ? '' : 'minor'}`, x: x + 3, y: yLine + (major ? 22 : 20), 'data-jdn': t.jdn.toString(), role: 'listitem', tabindex: 0, 'aria-label': t.title || t.label }, t.label);
            if (t.title) tx.appendChild(el('title', {}, t.title));
            if (t.certainty !== 'EXACT') tx.setAttribute('font-style', 'italic');
            g.appendChild(tx);
          }
        }
      }
      // Hebrew row: the seven annual rest days of Leviticus 23 (ritual Sabbaths), every year in view
      if (row.id === 'hebrew' && !collapsed) {
        const rs = ritualSabbathsBetween(vp.start, vp.end);
        if (rs && rs.length <= 350) {
          let lastEnd = -Infinity;
          const SHORT = { trumpets: 'Trumpets', atonement: 'Atonement', 'tabernacles-1': 'Tabernacles', 'eighth-day': 'Eighth Day', 'unleavened-1': 'Unleavened Bread', 'unleavened-7': 'Unleavened Bread 7', weeks: 'Weeks' };
          for (const t of rs) {
            const x = vp.x(t.start) + vp.pxPerDay / 2;
            const mk = el('g', { class: 'ritual', role: 'listitem', 'data-jdn': t.start.toString(), tabindex: 0, 'aria-label': `${t.name} (ritual Sabbath): ${t.hebrewLabel}${t.weeklySabbath !== null ? ', also Sabbath #' + fmtInt(t.weeklySabbath) : ''}` });
            mk.appendChild(diamond(x, yLine - 13, 5, 'ritual-diamond'));
            const text = SHORT[t.id] || t.name;
            if (rs.length * 70 < width) { const fits = labelFits(lastEnd, x + 7, text); if (fits !== null) { lastEnd = fits; mk.appendChild(el('text', { class: 'ritual-label', x: x + 7, y: yLine - 10 }, text)); } }
            mk.appendChild(el('title', {}, `${t.name} — ${t.hebrew}\n${t.hebrewLabel} · ${dayLabel(t.start)}\n${t.note} (${t.ref})${t.weeklySabbath !== null ? '\nAlso the weekly Sabbath #' + fmtInt(t.weeklySabbath) : ''}`));
            g.appendChild(mk);
          }
        }
      }
      // certainty badge for the cursor day in this row
      const c = desc.calendars.find(x => x.id === row.id);
      badge(g, width, y0, c.support.certainty, c.support.certainty.toLowerCase(), c.support.reason);
    }

    // an ARIA list must have items: say so when nothing of this row falls in the viewport
    if (!g.querySelector('[role=listitem]')) {
      const empty = el('text', { class: 'sr-only-svg', x: LABEL_W + 8, y: yLine + 4, role: 'listitem', 'aria-label': `No ${row.id === 'events' ? 'dated Bible events' : row.id === 'p1844' ? 'milestones of the 2300-day reckoning' : row.id === 'recorded' ? 'recorded eclipses' : row.id === 'eclipses' ? 'individual eclipses' : 'items'} in view` }, '');
      g.appendChild(empty);
    }

    drawLanes(g, lay, vp, top, width, dayLabel);

    // row label (drawn last so it sits above ticks)
    const lab = el('g', { class: 'row-label-g' });
    lab.appendChild(el('rect', { x: 0, y: y0 + 4, width: LABEL_W, height: 30, fill: row.id === 'sabbath' ? '#F6EDD8' : '#FFFDF7', opacity: 0.92, rx: 4 }));
    lab.appendChild(el('text', { class: 'row-label', x: 8, y: y0 + 18 }, row.name));
    const subText = el('text', { class: 'row-sub', x: 8, y: y0 + 30 }, clip(row.sub, 16));
    subText.appendChild(el('title', {}, row.sub));
    lab.appendChild(subText);
    g.appendChild(lab);
    svg.appendChild(g);
  });

  // cursor: shaded day column and centre line across all rows
  svg.appendChild(el('rect', { class: 'cursor-day', x: cursorX, y: 0, width: dayW, height }));
  const cx = cursorX + vp.pxPerDay / 2;
  svg.appendChild(el('line', { class: 'cursor-line', x1: cx, x2: cx, y1: 0, y2: height }));
  svg.appendChild(el('title', {}, `Cursor: JDN ${fmtInt(state.cursorJdn)}`));
  return { height, rows: rowSpecs.map(r => r.id) };
}
