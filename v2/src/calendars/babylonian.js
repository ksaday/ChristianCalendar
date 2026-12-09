/* ============================================================
   Sabbath Calendar v2 — calendars/babylonian.js
   Babylonian lunisolar calendar, Seleucid Era 1–386
   (311 BC – AD 75/76), as a RECONSTRUCTION (doc 23).
   Months began at sunset on the evening the new crescent was
   first seen at Babylon; day 1 is the following day (the Julian
   date of its daylight), as in Parker & Dubberstein's tables.
   Here first visibility is computed (astro.js, Yallop's q above
   +0.216, "easily visible"). Intercalation: the regular 19-year
   cycle, read from the Parker & Dubberstein data (van Gent):
   SE year mod 19 = 1, 4, 7, 9, 12, 15 → Addaru II; = 18 → Ulūlu II.
   Year 1 begins 1 Nisānu SE 1 = 3 April 311 BC (Julian).
   Every label is APPROXIMATE: checked against 146 month starts
   of Parker & Dubberstein, 137 exact and the rest one day off.
   ============================================================ */

import { Certainty } from './adapter.js';
import { jdnFromJulian } from './julian.js';
import { crescentQ, meanNewMoon } from './astro.js';
import { MONTH_LENGTHS } from './babylonian-table.js';
import { makeWorldAdapter } from './world-common.js';

export const BABYLON = Object.freeze({ lat: 32.5425, lon: 44.4211 });
export const VISIBILITY_Q = 0.216;
export const SE_FIRST = 1n, SE_LAST = 386n;
export const NISANU_SE1 = jdnFromJulian(-310n, 4, 3);    // 1,608,... 3 April 311 BC

export const BABYLONIAN_MONTHS = Object.freeze(['Nisānu', 'Āru', 'Simanu', 'Dumuzu', 'Abu', 'Ulūlu', 'Tišritum', 'Samnu', 'Kislimu', 'Ṭebētum', 'Šabaṭu', 'Addaru']);

/** 'addaru2' | 'ululu2' | null for a Seleucid year. */
export function intercalation(se) {
  const r = Number(((se % 19n) + 19n) % 19n);
  return r === 18 ? 'ululu2' : [1, 4, 7, 9, 12, 15].includes(r) ? 'addaru2' : null;
}
const monthCount = (se) => (intercalation(se) ? 13 : 12);

/** Month names in order for a year. */
export function monthNames(se) {
  const k = intercalation(se);
  if (k === 'ululu2') return [...BABYLONIAN_MONTHS.slice(0, 6), 'Ulūlu II', ...BABYLONIAN_MONTHS.slice(6)];
  if (k === 'addaru2') return [...BABYLONIAN_MONTHS, 'Addaru II'];
  return [...BABYLONIAN_MONTHS];
}

/** Day 1 of the month whose new moon is near lunation k: the day after the first evening the crescent is visible. */
function monthStart(k) {
  const conj = meanNewMoon(k);
  for (let n = Math.floor(conj) - 1; n <= Math.floor(conj) + 5; n++) {
    const r = crescentQ(n - 0.123, BABYLON);   // local noon at Babylon ≈ 09:03 UT
    if (r && r.q > VISIBILITY_Q) return n + 1;
  }
  throw new Error(`no crescent found near lunation ${k}`);
}

const yearBases = () => {
  const yearBase = [0];
  for (let se = SE_FIRST; se <= SE_LAST; se++) yearBase.push(yearBase[yearBase.length - 1] + monthCount(se));
  return yearBase;
};

/**
 * Compute every month's day 1 from the crescent model (about a second). Used by
 * scripts/build-babylonian.mjs to write babylonian-table.js, and by the tests to check it.
 * @returns {bigint[]} JDN of day 1 of each month, SE 1 Nisānu … one past the last month
 */
export function computeMonthStarts() {
  const total = yearBases()[Number(SE_LAST - SE_FIRST + 1n)];
  const k0 = Math.round((Number(NISANU_SE1) - 1.5 - 2451550.09766) / 29.530588861);
  const starts = [];
  for (let m = 0; m <= total; m++) {
    let j = BigInt(monthStart(k0 + m));
    // a lunar month has 29 or 30 days: when the model sees no crescent on the 30th evening, the month still ends on day 30
    if (m > 0 && j - starts[m - 1] > 30n) j = starts[m - 1] + 30n;
    starts.push(j);
  }
  if (starts[0] !== NISANU_SE1) throw new Error(`Babylonian anchor: computed ${starts[0]}, expected ${NISANU_SE1}`);
  return starts;
}

// the table: yearBase[i] = month index of 1 Nisānu of SE (i + 1); starts[m] = JDN of month m's day 1,
// rebuilt from the precomputed month lengths ('0' = 29 days, '1' = 30 days)
let table = null;
function build() {
  if (table) return table;
  const starts = [NISANU_SE1];
  for (const c of MONTH_LENGTHS) starts.push(starts[starts.length - 1] + (c === '1' ? 30n : 29n));
  table = { yearBase: yearBases(), starts };
  return table;
}

const indexOf = (se, m) => build().yearBase[Number(se - SE_FIRST)] + (m - 1);
const babJdn = (se, m, d) => build().starts[indexOf(se, m)] + BigInt(d - 1);

export const babylonian = makeWorldAdapter({
  id: 'babylonian', name: 'Babylonian', variant: 'lunisolar, Seleucid Era, months from computed first crescent at Babylon',
  sourceId: 'parker-dubberstein-1971 (van Gent);yallop-1997;meeus-1998;wikipedia-babylonian-calendar',
  minYear: SE_FIRST, maxYear: SE_LAST, months: monthCount,
  daysInMonth: (se, m) => { const { starts } = build(); const i = indexOf(se, m); return Number(starts[i + 1] - starts[i]); },
  jdnOf: babJdn,
  dateOf(j) {
    const { yearBase, starts } = build();
    let lo = 0, hi = starts.length - 2;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= j) lo = mid; else hi = mid - 1; }
    let y = 0;
    while (yearBase[y + 1] <= lo) y++;
    const year = SE_FIRST + BigInt(y), month = lo - yearBase[y] + 1;
    return { year, month, day: Number(j - starts[lo]) + 1, extras: { monthName: monthNames(year)[month - 1], intercalation: intercalation(year) } };
  },
  supportOf: () => ({ certainty: Certainty.APPROXIMATE, reason: 'reconstruction: each month starts the day after the evening the new crescent is computed to be first visible at Babylon. It matches Parker & Dubberstein\'s tables on most months and is otherwise one day off; the real start depended on an actual sighting' }),
  format: (d) => `${d.day} ${d.extras.monthName} SE ${d.year}`,
  monthShort: (d) => d.extras.monthName,
  yearShort: (d) => `SE ${d.year}`,
  fields: [
    { key: 'year', label: 'Year (Seleucid Era, 1–386)', min: 1, max: 386 },
    { key: 'month', label: 'Month (position in the year, 1–13)', min: 1, max: 13 },
    { key: 'day', label: 'Day', min: 1, max: 30 },
  ],
  extra: { monthNames, intercalation },
});
