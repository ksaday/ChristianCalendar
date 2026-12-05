/* ============================================================
   Sabbath Calendar v2 — markers/hebrew-feasts.js
   The appointed times of Leviticus 23 in the fixed (rabbinic)
   Hebrew calendar, as kept in the Land of Israel (one day each,
   no Diaspora second days) — doc 20. Seven annual rest days
   ("ritual" or ceremonial Sabbaths, Lev 23:7, 8, 21, 24–25, 27–32,
   35–36, 39) and the feast periods around them. Each Hebrew day
   begins at sunset on the evening before the civil day shown.
   Pure; reads only the Hebrew adapter.
   ============================================================ */

import { toBigInt } from '../core/bigint-math.js';
import { isSabbath, sabbathIndexOf } from '../core/chronology.js';
import { hebrew, NISAN, TISHRI, MIN_YEAR, MAX_YEAR } from '../calendars/hebrew.js';
import { isUnsupported } from '../calendars/adapter.js';

const SIVAN = 3;

/**
 * kind: 'rest' = a day of holy convocation on which no servile work was done (a ritual Sabbath);
 *       'feast' = an appointed day that is not itself a rest day; 'period' = a span of days.
 * Hebrew month/day; Shavuot is the 50th day from 16 Nisan (Lev 23:15–16), which in the fixed
 * calendar is always 6 Sivan.
 */
export const APPOINTED_TIMES = Object.freeze([
  { id: 'trumpets', name: 'Feast of Trumpets', hebrew: 'Yom Teruah (Rosh Hashanah)', kind: 'rest', month: TISHRI, day: 1, ref: 'Lev 23:24–25', note: 'A memorial of blowing of trumpets, a holy convocation' },
  { id: 'atonement', name: 'Day of Atonement', hebrew: 'Yom Kippur', kind: 'rest', month: TISHRI, day: 10, ref: 'Lev 23:27–32; Lev 16', note: 'A sabbath of rest; a day to afflict your souls (fast)' },
  { id: 'tabernacles', name: 'Feast of Tabernacles', hebrew: 'Sukkot', kind: 'period', month: TISHRI, day: 15, days: 7, ref: 'Lev 23:34, 39–43', note: 'Seven days in booths' },
  { id: 'tabernacles-1', name: 'Tabernacles, first day', hebrew: 'Sukkot I', kind: 'rest', month: TISHRI, day: 15, ref: 'Lev 23:35, 39', note: 'A holy convocation; no servile work' },
  { id: 'eighth-day', name: 'The Eighth Day', hebrew: 'Shemini Atzeret', kind: 'rest', month: TISHRI, day: 22, ref: 'Lev 23:36, 39', note: 'A holy convocation; a solemn assembly' },
  { id: 'passover', name: 'Passover', hebrew: 'Pesach', kind: 'feast', month: NISAN, day: 14, ref: 'Lev 23:5; Ex 12', note: 'The Lord\'s Passover, at evening' },
  { id: 'unleavened', name: 'Feast of Unleavened Bread', hebrew: 'Chag HaMatzot', kind: 'period', month: NISAN, day: 15, days: 7, ref: 'Lev 23:6', note: 'Seven days of unleavened bread' },
  { id: 'unleavened-1', name: 'Unleavened Bread, first day', hebrew: 'Pesach I', kind: 'rest', month: NISAN, day: 15, ref: 'Lev 23:7', note: 'A holy convocation; no servile work' },
  { id: 'firstfruits', name: 'Firstfruits (wave sheaf)', hebrew: 'Omer', kind: 'feast', month: NISAN, day: 16, ref: 'Lev 23:10–11', note: '"On the morrow after the sabbath", read in rabbinic practice as 16 Nisan (Karaites: the Sunday in the feast)' },
  { id: 'omer', name: 'Counting of the omer', hebrew: 'Sefirat HaOmer', kind: 'period', month: NISAN, day: 16, days: 49, ref: 'Lev 23:15–16', note: 'Seven full weeks counted from the wave sheaf' },
  { id: 'unleavened-7', name: 'Unleavened Bread, seventh day', hebrew: 'Pesach VII', kind: 'rest', month: NISAN, day: 21, ref: 'Lev 23:8', note: 'A holy convocation; no servile work' },
  { id: 'weeks', name: 'Feast of Weeks (Pentecost)', hebrew: 'Shavuot', kind: 'rest', month: SIVAN, day: 6, ref: 'Lev 23:15–21', note: 'The fiftieth day; a holy convocation' },
].map(Object.freeze));

const REST_ORDER = ['trumpets', 'atonement', 'tabernacles-1', 'eighth-day', 'unleavened-1', 'unleavened-7', 'weeks'];

/**
 * The appointed times of Hebrew year `am` (Tishri AM to Elul AM), in date order.
 * @returns {{id, name, hebrew, kind, ref, note, start: bigint, end: bigint, hebrewLabel: string, weeklySabbath: bigint|null}[]}
 */
export function appointedTimes(am) {
  const y = toBigInt(am, 'am');
  if (y < MIN_YEAR || y >= MAX_YEAR) return [];
  const out = APPOINTED_TIMES.map(t => {
    const start = hebrew.toJdn({ year: y, month: t.month, day: t.day });
    const end = start + BigInt((t.days || 1) - 1);
    const onSabbath = t.kind !== 'period' && isSabbath(start) ? sabbathIndexOf(start) : null;
    return Object.freeze({ ...t, year: y, start, end, hebrewLabel: `${t.day} ${hebrew.format(hebrew.fromJdn(start)).replace(/^\d+ /, '')}`, weeklySabbath: onSabbath });
  });
  return out.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : (b.end > a.end ? 1 : -1)));
}

/** The seven annual rest days ("ritual Sabbaths") of Hebrew year `am`, in date order. */
export function ritualSabbaths(am) {
  return appointedTimes(am).filter(t => t.kind === 'rest').sort((a, b) => REST_ORDER.indexOf(a.id) - REST_ORDER.indexOf(b.id));
}

/** Appointed times touching a civil day (rest days, feasts, and periods containing it). */
export function appointedOn(jdn) {
  const j = toBigInt(jdn, 'jdn');
  const d = hebrew.fromJdn(j);
  if (isUnsupported(d)) return [];
  // a day belongs to Hebrew year d.year; the Nisan feasts of that year are in the same AM year
  return appointedTimes(d.year).filter(t => t.start <= j && j <= t.end).map(t => ({ ...t, dayOfPeriod: t.kind === 'period' ? Number(j - t.start) + 1 : null }));
}

/** Ritual Sabbaths in [start, end], across Hebrew years. */
export function ritualSabbathsBetween(start, end) {
  const s = toBigInt(start), e = toBigInt(end);
  const { minJdn, maxJdn } = hebrew.mathRange;
  if (e < minJdn || s > maxJdn) return [];                       // entirely outside the Hebrew calendar's range
  const a = hebrew.fromJdn(s > minJdn ? s : minJdn), b = hebrew.fromJdn(e < maxJdn ? e : maxJdn);
  if (isUnsupported(a) || isUnsupported(b)) return [];
  const y0 = a.year, y1 = b.year;
  if (y1 - y0 > 400n) return null;          // too many to list: caller collapses
  const out = [];
  for (let y = y0; y <= y1; y++) for (const t of ritualSabbaths(y)) if (t.start >= s && t.start <= e) out.push(t);
  return out;
}
