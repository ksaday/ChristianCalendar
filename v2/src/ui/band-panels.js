/* ============================================================
   Sabbath Calendar v2 — ui/band-panels.js
   The "exploded" detail panel of each band (doc 20): month grids
   with Sabbath numbers, the Hebrew year's appointed times
   (Leviticus 23), region tables, the 1844 reckonings, event and
   eclipse lists. Returns HTML; every clickable item carries
   data-jdn, which the page turns into a cursor move.
   ============================================================ */

import { sabbathIndexOf, isSabbath, positionInCycle, dayOfWeek, DAY_NAMES } from '../core/chronology.js';
import { isUnsupported } from '../calendars/adapter.js';
import { gregorian, julian, hebrew, chinese } from '../calendars/registry.js';
import { REGIONS, RECONSTRUCTIONS, romanLabels } from '../calendars/civil.js';
import { MONTH_NAMES as CIVIL_MONTHS } from '../calendars/civil-common.js';
import { appointedTimes, appointedOn } from '../markers/hebrew-feasts.js';
import { RECKONINGS, since1844, SOURCES_1844, OCT_22_1844 } from '../markers/prophecy-1844.js';
import { resolvedEvents, getSystem, GROUPS, civilDayLabel, eclipsesBetween, nextEclipse, previousEclipse, describeEclipse, CANON_CREDIT } from '../markers/index.js';
import { fmtInt, ordinal } from './format.js';
import { erasFor, ERA_SETS, BAND_ERAS } from '../markers/eras.js';
import { worldAdapters } from '../calendars/world.js';
import { charactersWithDates } from '../markers/characters.js';

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const jump = (jdn, text, cls = 'btn jump') => `<button type="button" class="${cls}" data-jdn="${jdn}">${esc(text)}</button>`;
const greg = (j) => { const d = gregorian.fromJdn(j); return isUnsupported(d) ? '—' : gregorian.format(d); };
const civil = (j) => civilDayLabel(j);

export const BANDS = Object.freeze([
  { id: 'sabbath', name: 'Sabbath', blurb: 'The unbroken seven-day cycle, numbered from Sabbath #1 (Saturday 4 April AD 33).' },
  { id: 'hebrew', name: 'Hebrew', blurb: 'The fixed Hebrew calendar with the appointed times of Leviticus 23 (the seven annual rest days, or "ritual Sabbaths", and the feast periods, as kept in the Land of Israel), the people and events of the Bible in Seder Olam years, and the eras of Israel and Judah.' },
  { id: 'julian', name: 'Julian', blurb: 'The Julian calendar, extended backwards with its regular leap rule; the Roman calendar of 45 BC – AD 8 by nine scholarly reconstructions.' },
  { id: 'gregorian', name: 'Gregorian', blurb: 'The Gregorian calendar, in force from 15 October 1582 and extended backwards before that.' },
  { id: 'chinese', name: 'Chinese', blurb: 'The Chinese lunisolar calendar by modern astronomical rules, 1645–2200.' },
  { id: 'civil', name: 'Civil date', blurb: 'The date as written at the time in a chosen region: Julian until that region changed to the Gregorian calendar.' },
  { id: 'p1844', name: '1844', blurb: 'The 2300 days of Daniel 8:14 from 457 BC to 22 October 1844, and the days since.' },
  { id: 'events', name: 'Bible events', blurb: '52 events from Adam to AD 70 under four chronologies, each dating with its source.' },
  { id: 'islamic', name: 'Islamic', world: true, blurb: 'The Hijri calendar of twelve lunar months from 16 July 622, in its tabular (arithmetic) form, with the caliphates and empires of the Islamic world.' },
  { id: 'persian', name: 'Persian', world: true, blurb: 'The Solar Hijri calendar of Iran: the year begins at the March equinox (Nowruz), counted from the Hijra of 622; law since 1925. With the empires of Persia and Iran.' },
  { id: 'babylonian', name: 'Babylonian', world: true, blurb: 'The Babylonian lunisolar calendar in the Seleucid Era, 311 BC – AD 75: months from the first crescent seen at Babylon, reconstructed by computation and checked against Parker & Dubberstein. With the empires of Mesopotamia.' },
  { id: 'egyptian', name: 'Egyptian', world: true, blurb: 'The ancient Egyptian civil year of 365 days, counted in the Era of Nabonassar (747 BC) as Ptolemy\'s astronomy did, with the kingdoms of Egypt.' },
  { id: 'coptic', name: 'Coptic', world: true, blurb: 'The Coptic (Alexandrian) calendar: Egyptian months with a leap day every fourth year, years of the Martyrs from AD 284.' },
  { id: 'indian', name: 'Indian', world: true, blurb: 'India\'s national calendar in the Saka era, official since 22 March 1957, with the empires of India.' },
  { id: 'maya', name: 'Maya', world: true, blurb: 'The Maya Long Count with the 260-day Tzolkʼin and 365-day Haabʼ, by the GMT correlation, with the civilisations of Mesoamerica.' },
  { id: 'eclipses', name: 'Eclipses', blurb: 'Solar and lunar eclipses from NASA\'s Five Millennium Canon, and eclipses recorded in history.' },
]);
export function getBand(id) { return BANDS.find(b => b.id === id) || null; }

/* ---------- month grid ---------- */

/** First and last day of the month containing jdn in an adapter (walks day by day; months are short). */
function monthBounds(adapter, jdn) {
  const d = adapter.fromJdn(jdn);
  if (isUnsupported(d)) return null;
  const same = (x) => !isUnsupported(x) && x.month === d.month && x.year === d.year && Boolean(x.leapMonth) === Boolean(d.leapMonth);
  let s = jdn, e = jdn;
  for (let i = 0; i < 40 && same(adapter.fromJdn(s - 1n)); i++) s--;
  for (let i = 0; i < 40 && same(adapter.fromJdn(e + 1n)); i++) e++;
  return { start: s, end: e, date: d };
}

/**
 * A Sunday→Saturday month grid (the cycle order). Saturdays carry their Sabbath number.
 * @param {object} adapter
 * @param {bigint} jdn cursor
 * @param {{title?: string, marks?: (j: bigint) => {cls: string, text: string}[]}} [opts]
 */
export function monthGrid(adapter, jdn, opts = {}) {
  const b = monthBounds(adapter, jdn);
  if (!b) return `<p class="note">No ${esc(adapter.name)} date for this day.</p>`;
  const first = positionInCycle(b.start);            // Sunday = 1 … Saturday = 7
  const title = opts.title || adapter.format(b.date).replace(/^\d+ /, '');
  let cells = '';
  for (let i = 1; i < first; i++) cells += '<td class="pad"></td>';
  for (let j = b.start; j <= b.end; j++) {
    const d = adapter.fromJdn(j);
    const sab = isSabbath(j);
    const marks = opts.marks ? opts.marks(j) : [];
    cells += `<td class="${sab ? 'sab' : ''}${j === jdn ? ' cur' : ''}${marks.length ? ' marked' : ''}"><button type="button" class="cell" data-jdn="${j}" aria-label="${esc(adapter.format(d))}${sab ? ', Sabbath #' + fmtInt(sabbathIndexOf(j)) : ''}${marks.map(m => ', ' + m.text).join('')}">`
      + `<span class="dn">${adapter.id === 'maya' ? d.day - 1 : d.day}</span>${sab ? `<span class="sn">#${fmtInt(sabbathIndexOf(j))}</span>` : `<span class="gd">${esc(shortGreg(j, adapter))}</span>`}`
      + marks.map(m => `<span class="mk ${m.cls}">${esc(m.text)}</span>`).join('') + '</button></td>';
    if (positionInCycle(j) === 7 && j !== b.end) cells += '</tr><tr>';
  }
  const last = positionInCycle(b.end);
  for (let i = last; i < 7; i++) cells += '<td class="pad"></td>';
  const prev = b.start - 1n, next = b.end + 1n;
  return `<div class="month-grid">
    <div class="mg-head">${jump(prev, '← Previous month', 'btn')}<h3>${esc(title)}</h3>${jump(next, 'Next month →', 'btn')}</div>
    <table><thead><tr>${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((n, i) => `<th scope="col"${i === 6 ? ' class="sab"' : ''}>${n}</th>`).join('')}</tr></thead><tbody><tr>${cells}</tr></tbody></table></div>`;
}
function shortGreg(j, adapter) {
  if (adapter.id === 'gregorian') { const h = hebrew.fromJdn(j); return isUnsupported(h) ? '' : `${h.day} ${h.extras.monthName}`; }
  const g = gregorian.fromJdn(j); return isUnsupported(g) ? '' : `${g.day} ${CIVIL_MONTHS[g.month - 1].slice(0, 3)}`;
}

/* ---------- panels ---------- */

function sabbathPanel(s) {
  const g = gregorian.fromJdn(s.cursorJdn);
  const y = g.year;
  const start = gregorian.toJdn({ year: y, month: 1, day: 1 }), end = gregorian.toJdn({ year: y, month: 12, day: 31 });
  let firstSab = start; while (!isSabbath(firstSab)) firstSab++;
  let rows = '';
  for (let j = firstSab; j <= end; j += 7n) {
    const h = hebrew.fromJdn(j), rit = appointedOn(j).filter(t => t.kind === 'rest');
    rows += `<tr${j === s.cursorJdn ? ' class="cur"' : ''}><td>${jump(j, '#' + fmtInt(sabbathIndexOf(j)), 'linkbtn')}</td><td>${esc(greg(j))}</td><td>${isUnsupported(h) ? '—' : esc(hebrew.format(h))}</td><td>${rit.map(t => esc(t.name)).join(', ')}</td></tr>`;
  }
  return `<h2>Sabbaths of ${esc(String(y))}</h2>
    <p class="note">Every Saturday of the Gregorian year ${esc(String(y))} with its number in the unbroken cycle. A Hebrew rest day of Leviticus 23 that falls on the same Saturday is named in the last column.</p>
    <div class="table-wrap"><table class="list"><thead><tr><th>Sabbath</th><th>Gregorian</th><th>Hebrew</th><th>Also a ritual Sabbath</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p>${jump(gregorian.toJdn({ year: y - 1n, month: 6, day: 1 }), '← ' + (y - 1n), 'btn')} ${jump(gregorian.toJdn({ year: y + 1n, month: 6, day: 1 }), (y + 1n) + ' →', 'btn')}</p>`;
}

function hebrewPanel(s) {
  const d = hebrew.fromJdn(s.cursorJdn);
  if (isUnsupported(d)) return `<p class="note">${esc(d.reason)}</p>`;
  const times = appointedTimes(d.year);
  const marks = (j) => appointedOn(j).map(t => ({ cls: t.kind, text: t.kind === 'period' ? `${t.name.replace(/^Feast of /, '')} ${t.dayOfPeriod}` : t.name }));
  const rows = times.map(t => `<tr class="k-${t.kind}${t.start <= s.cursorJdn && s.cursorJdn <= t.end ? ' cur' : ''}">
      <td><strong>${esc(t.name)}</strong><br><span class="sub">${esc(t.hebrew)}</span></td>
      <td>${t.kind === 'rest' ? '<span class="badge rest">rest day</span>' : t.kind === 'period' ? '<span class="badge period">' + (t.days === 49 ? '49 days' : t.days + ' days') + '</span>' : '<span class="badge feast">feast</span>'}</td>
      <td>${esc(t.hebrewLabel)}${t.end !== t.start ? ' – ' + esc(hebrew.format(hebrew.fromJdn(t.end))) : ''}</td>
      <td>${jump(t.start, `${DAY_NAMES[dayOfWeek(t.start)]} ${greg(t.start)}`, 'linkbtn')}${t.end !== t.start ? ' – ' + esc(greg(t.end)) : ''}</td>
      <td>${t.weeklySabbath !== null ? `also Sabbath #${fmtInt(t.weeklySabbath)}` : ''}</td>
      <td class="sub">${esc(t.ref)}</td></tr>`).join('');
  const nextYear = hebrew.toJdn({ year: d.year + 1n, month: 7, day: 1 }), prevYear = hebrew.toJdn({ year: d.year - 1n, month: 7, day: 1 });
  const cert = hebrew.support(s.cursorJdn);
  return `${monthGrid(hebrew, s.cursorJdn, { marks })}
    <h2>Appointed times of AM ${esc(String(d.year))} <span class="sub">· Leviticus 23</span></h2>
    <p class="note">The seven annual rest days — the ritual (ceremonial) Sabbaths — and the feast periods of the Hebrew year that runs from 1 Tishri to the end of Elul, in the fixed rabbinic calendar as kept in the Land of Israel (one day each). A Hebrew day begins at sunset on the evening before the civil date shown. Firstfruits follows the rabbinic reading of "the morrow after the sabbath" (16 Nisan). Calendar certainty here: <span class="badge ${cert.certainty}">${cert.certainty.toLowerCase()}</span> ${esc(cert.reason)}.</p>
    <div class="table-wrap"><table class="list feasts"><thead><tr><th>Appointed time</th><th>Kind</th><th>Hebrew date</th><th>Civil date</th><th>Weekly Sabbath</th><th>Text</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p>${jump(prevYear, '← AM ' + (d.year - 1n), 'btn')} ${jump(nextYear, 'AM ' + (d.year + 1n) + ' →', 'btn')}</p>`;
}

function julianPanel(s) {
  const roman = romanLabels(s.cursorJdn, s.era);
  return `${monthGrid(julian, s.cursorJdn)}
    ${roman ? `<h2>Roman date, 45 BC – AD 4</h2><div class="table-wrap"><table class="list"><thead><tr><th>Reconstruction</th><th>Roman date</th></tr></thead><tbody>${roman.map(r => `<tr${r.id === s.recon ? ' class="cur"' : ''}><td>${esc(r.name)}</td><td>${r.label ? esc(r.label) : esc(r.reason)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <p class="note">${esc(julian.support(s.cursorJdn).reason)}. Each region's change to the Gregorian calendar is on the Civil date page.</p>`;
}

function gregorianPanel(s) {
  return `${monthGrid(gregorian, s.cursorJdn)}<p class="note">${esc(gregorian.support(s.cursorJdn).reason)}. Small text under each day is its Hebrew date.</p>`;
}

function chinesePanel(s) {
  const d = chinese.fromJdn(s.cursorJdn);
  if (isUnsupported(d)) return `<p class="note">${esc(d.reason)}</p>`;
  return `${monthGrid(chinese, s.cursorJdn, { title: chinese.format(d).replace(/,? ?day \d+$/i, '') })}<p class="note">${esc(chinese.support(s.cursorJdn).reason)}</p>`;
}

function civilPanel(s) {
  const rows = REGIONS.map(r => `<tr${r.id === s.region ? ' class="cur"' : ''}><td>${esc(r.name)}</td><td>${r.prev === 'julian' ? esc(`${r.last[2]} ${CIVIL_MONTHS[r.last[1] - 1]} ${r.last[0]}`) : esc(r.prev)}</td><td>${jump(r.switchJdn, `${r.first[2]} ${CIVIL_MONTHS[r.first[1] - 1]} ${r.first[0]}`, 'linkbtn')}</td><td>${DAY_NAMES[dayOfWeek(r.switchJdn)]}</td></tr>`).join('');
  return `${monthGrid(s.civil, s.cursorJdn)}
    <h2>Change to the Gregorian calendar, by region</h2>
    <p class="note">Choose the region in <strong>Rows</strong>. Only the date labels change at a switch; the weekday and the Sabbath count run straight through.</p>
    <div class="table-wrap"><table class="list"><thead><tr><th>Region</th><th>Last old-calendar day</th><th>First Gregorian day</th><th>Weekday</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function p1844Panel(s) {
  const t = since1844(s.todayJdn), c = since1844(s.cursorJdn);
  const table = (rk) => `<h3>${esc(rk.name)}</h3><p class="note">${esc(rk.summary)}</p>
    <div class="table-wrap"><table class="list"><thead><tr><th>Milestone</th><th>Date</th><th>Text</th><th>Source</th></tr></thead><tbody>${rk.milestones.map(m => `<tr${m.key ? ' class="cur"' : ''}><td><strong>${esc(m.label)}</strong><br><span class="sub">${esc(m.detail)}</span></td><td>${jump(m.start, m.kind === 'day' ? civil(m.start) : greg(m.start).replace(/^\d+ \w+ /, '') + (m.end - m.start > 400n ? '' : ''), 'linkbtn')}</td><td class="sub">${esc(m.ref)}</td><td class="sub">${esc(SOURCES_1844[m.source])}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="since-1844"><p><span class="since-num">${fmtInt(t.days)}</span> days since Tuesday, 22 October 1844 (${fmtInt(t.weeks)} weeks and ${t.remainder} days · ${fmtInt(t.sabbaths)} Sabbaths), counted to today by this device's date.</p>
    <p class="since-sub">The selected day is ${c.days === 0n ? '22 October 1844 itself' : c.days > 0n ? fmtInt(c.days) + ' days after it' : fmtInt(-c.days) + ' days before it'}. ${jump(OCT_22_1844, 'Go to 22 October 1844', 'linkbtn')} · <a href="guide.html#tracing-1844">How to trace this date</a></p></div>
    ${RECKONINGS.map(table).join('')}`;
}

function eventsPanel(s) {
  const sys = getSystem(s.eventSystem);
  const all = resolvedEvents(sys.id, s.era);
  const groups = Object.entries(GROUPS).map(([gid, gname]) => {
    const rows = all.filter(r => r.event.group === gid).map(r => `<tr${r.position && r.position.start <= s.cursorJdn && s.cursorJdn <= r.position.end ? ' class="cur"' : ''}><td><strong>${esc(r.event.label)}</strong><br><span class="sub">${esc(r.event.ref)}</span></td><td>${r.position ? jump(r.position.jump, r.position.figure, 'linkbtn') : `<span class="unsup">${esc(r.dating.reason)}</span>`}</td><td class="sub">${r.position ? esc(r.position.basis) : ''}</td></tr>`).join('');
    return `<h3>${esc(gname)}</h3><div class="table-wrap"><table class="list"><thead><tr><th>Event</th><th>${esc(sys.short)}</th><th>Basis</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }).join('');
  return `<h2>${esc(sys.name)}</h2><p class="note">${esc(sys.description)} Choose another chronology in <strong>Rows</strong>. These are traditions or estimates; none of them changes the Sabbath count.</p>${groups}`;
}

function eclipsesPanel(s) {
  const c = s.canon;
  if (c.status !== 'ready') return `<p class="note">${c.status === 'error' ? 'Eclipse canon not loaded: ' + esc(c.error) : 'Loading the NASA Five Millennium Canon…'}</p>`;
  const around = (set) => {
    const list = [];
    let p = s.cursorJdn + 1n; for (let i = 0; i < 4; i++) { const e = previousEclipse(set, p); if (!e) break; list.unshift(e); p = e.jdn; }
    let n = s.cursorJdn; for (let i = 0; i < 4; i++) { const e = nextEclipse(set, n); if (!e) break; list.push(e); n = e.jdn; }
    return list;
  };
  const rows = (set) => around(set).map(e => { const d = describeEclipse(e); return `<tr${e.jdn === s.cursorJdn ? ' class="cur"' : ''}><td>${jump(e.jdn, civil(e.jdn), 'linkbtn')}</td><td>${esc(d.title)}</td><td class="sub">${esc(d.time)} · ${esc(d.magLabel)} ${e.magnitude.toFixed(3)} · Saros ${e.saros} · ${esc(d.deltaTText)}</td></tr>`; }).join('');
  const rec = s.recorded.map(r => `<tr><td>${jump(r.canon ? r.canon.jdn : r.jdn, civil(r.canon ? r.canon.jdn : r.jdn), 'linkbtn')}</td><td><strong>${esc(r.label)}</strong> <span class="sub">(${esc(r.status)})</span><br><span class="sub">${esc(r.record)}</span></td></tr>`).join('');
  return `<h2>Eclipses around the selected day</h2>
    <div class="table-wrap"><table class="list"><thead><tr><th>Date (UT)</th><th>Solar eclipse</th><th>Details</th></tr></thead><tbody>${rows(c.solar)}</tbody></table></div>
    <div class="table-wrap"><table class="list"><thead><tr><th>Date (UT)</th><th>Lunar eclipse</th><th>Details</th></tr></thead><tbody>${rows(c.lunar)}</tbody></table></div>
    <h2>Eclipses recorded in history</h2>
    <div class="table-wrap"><table class="list"><thead><tr><th>Date</th><th>Record</th></tr></thead><tbody>${rec}</tbody></table></div>
    <p class="note">${esc(CANON_CREDIT)}.</p>`;
}

/** The eras drawn on a band, as a table (doc 21). */
function erasTable(bandId, s) {
  const eras = erasFor(bandId);
  if (!eras.length) return '';
  const sets = (BAND_ERAS[bandId] || []).map(x => ERA_SETS[x].name).join(' · ');
  return `<h2>Eras on this band <span class="sub">· ${esc(sets)}</span></h2>
    <div class="table-wrap"><table class="list eras"><thead><tr><th>Nation or era</th><th>Years</th></tr></thead><tbody>${eras.map(e => `<tr${e.start <= s.cursorJdn && s.cursorJdn <= e.end ? ' class="cur"' : ''}><td><span class="era-swatch" style="background:${e.color}"></span>${e.zh ? `<span lang="zh-Hant">${jump(e.start, e.name, 'linkbtn')}</span> <span class="sub">${esc(e.en)}</span>` : jump(e.start, e.name, 'linkbtn')}</td><td>${esc(e.years)}</td></tr>`).join('')}</tbody></table></div>
    <p class="sub">Era dates from Wikipedia (retrieved 2026-12-05). Hover over an era bar to see its article.</p>`;
}

/** People of the Bible on the Hebrew band. */
function peopleTable(s) {
  const rows = charactersWithDates().map(c => `<tr${c.start <= s.cursorJdn && s.cursorJdn <= c.end ? ' class="cur"' : ''}><td>${jump(c.start, c.name, 'linkbtn')}</td><td>AM ${c.from} – ${c.to}</td><td>${esc(greg(c.start).replace(/^\d+ \w+ /, ''))} – ${esc(greg(c.end).replace(/^\d+ \w+ /, ''))}</td><td class="sub">${esc(c.basis)}</td></tr>`).join('');
  return `<h2>People of the Bible <span class="sub">· Seder Olam years</span></h2>
    <p class="note">Lifespans (and two reigns) from the ages the Masoretic text gives, counted in the Anno Mundi years of the Seder Olam — the count behind the Hebrew calendar's year numbers. The ages are the text's; the absolute years are the tradition's, and other chronologies (Ussher, early-date) place them differently. Shown as gold bars on the Hebrew band; gold diamonds there are the Bible events of the same reckoning.</p>
    <div class="table-wrap"><table class="list"><thead><tr><th>Person</th><th>Hebrew years</th><th>Civil years (Gregorian)</th><th>From the text</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/** Detail panel of a world calendar (doc 22): the month grid and the months of the cursor's year. */
function worldPanel(adapter) {
  return (s) => {
    const d = adapter.fromJdn(s.cursorJdn);
    if (isUnsupported(d)) return `<p class="note">${esc(d.reason)}</p>`;
    const rows = [];
    for (let m = 1; m <= adapter.monthsInYear(d.year); m++) {
      const j = adapter.toJdn({ year: d.year, month: m, day: 1 });
      if (isUnsupported(j)) continue;
      const md = adapter.fromJdn(j);
      rows.push(`<tr${m === d.month ? ' class="cur"' : ''}><td>${esc(adapter.monthShort(md))}</td><td>${jump(j, civil(j), 'linkbtn')}</td><td>${DAY_NAMES[dayOfWeek(j)]}</td><td>${adapter.daysInMonth(d.year, m)}</td></tr>`);
    }
    return `${monthGrid(adapter, s.cursorJdn, { title: adapter.id === 'maya' ? `Winal ${d.extras.longCount.replace(/\.\d+$/, '.x')}` : adapter.format(d).replace(/^\d+ /, '') })}
    <p class="note"><span class="cert">${esc(adapter.support(s.cursorJdn).certainty.toLowerCase())}</span> ${esc(adapter.support(s.cursorJdn).reason)}</p>
    <h2>${adapter.id === 'maya' ? 'Winals of this tun' : 'Months of this year'} <span class="sub">· ${esc(adapter.yearShort(d))}</span></h2>
    <div class="table-wrap"><table class="list"><thead><tr><th>${adapter.id === 'maya' ? 'Winal' : 'Month'}</th><th>First day</th><th>Weekday</th><th>Days</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  };
}

const PANELS = { sabbath: sabbathPanel, hebrew: hebrewPanel, julian: julianPanel, gregorian: gregorianPanel, chinese: chinesePanel, civil: civilPanel, p1844: p1844Panel, events: eventsPanel, eclipses: eclipsesPanel, ...Object.fromEntries(worldAdapters.map(a => [a.id, worldPanel(a)])) };

/** Render the detail panel for a band into root. */
export function renderBandPanel(root, bandId, s) {
  const f = PANELS[bandId];
  root.innerHTML = (f ? f(s) : '') + (bandId === 'hebrew' ? peopleTable(s) : '') + erasTable(bandId, s);
}
export { ordinal };
