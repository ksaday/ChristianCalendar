/* ============================================================
   Sabbath Calendar v2 — calendars/persian.js
   Persian (Solar Hijri) calendar, the arithmetic 33-year rule
   (doc 23): leap year when (25·y + 11) mod 33 < 8; months of
   31 × 6, 30 × 5 and Esfand 29/30. 1 Farvardin AP 1 = JDN
   1,948,320 (18 March 622 Julian), the epoch ICU uses.
   The official rule is astronomical (Nowruz is the day of the
   March equinox when it falls before noon, Tehran time); the
   test suite checks this arithmetic rule against that one for
   AP 1304–1479 (1925–2100). Legally adopted 31 March 1925.
   ============================================================ */

import { floorDiv, floorMod } from '../core/bigint-math.js';
import { Certainty } from './adapter.js';
import { jdnFromGregorian } from './gregorian.js';
import { makeWorldAdapter } from './world-common.js';

export const PERSIAN_MONTHS = Object.freeze(['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand']);
export const PERSIAN_EPOCH = 1948320n;
/** 1 Farvardin 1304 = 21 March 1925: first year under the law of 31 March 1925. */
export const PERSIAN_LAW_JDN = jdnFromGregorian(1925n, 3, 21);
/** Last year checked against the astronomical rule (test/world-calendars.test.js). */
export const PERSIAN_CHECKED_TO_JDN = jdnFromGregorian(2101n, 3, 20);

export const persianLeap = (y) => floorMod(25n * y + 11n, 33n) < 8n;
const persianDim = (y, m) => (m <= 6 ? 31 : m <= 11 ? 30 : persianLeap(y) ? 30 : 29);
const persianJdn = (y, m, d) => PERSIAN_EPOCH - 1n + 365n * (y - 1n) + floorDiv(8n * y + 21n, 33n) + BigInt(m <= 7 ? 31 * (m - 1) : 30 * (m - 1) + 6) + BigInt(d);

export const persian = makeWorldAdapter({
  id: 'persian', name: 'Persian', variant: 'Solar Hijri, arithmetic 33-year rule',
  sourceId: 'icu-persian;wikipedia-solar-hijri-calendar;wikipedia-iranian-calendars',
  minYear: 1n, maxYear: 10n ** 6n, months: () => 12, daysInMonth: persianDim, jdnOf: persianJdn,
  dateOf(j) {
    let year = 1n + floorDiv(33n * (j - PERSIAN_EPOCH) + 3n, 12053n);
    if (j < persianJdn(year, 1, 1)) year -= 1n;
    else if (j >= persianJdn(year + 1n, 1, 1)) year += 1n;
    const doy = Number(j - persianJdn(year, 1, 1));
    const month = doy < 186 ? Math.floor(doy / 31) + 1 : Math.floor((doy - 6) / 30) + 1;
    return { year, month, day: Number(j - persianJdn(year, month, 1)) + 1, extras: { monthName: PERSIAN_MONTHS[month - 1], isLeapYear: persianLeap(year) } };
  },
  supportOf: (j) => (j >= PERSIAN_LAW_JDN && j <= PERSIAN_CHECKED_TO_JDN
    ? { certainty: Certainty.EXACT, reason: 'Iran\'s calendar since the law of 31 March 1925; the arithmetic rule used here gives the same New Year (Nowruz) as the official astronomical rule in every year 1925–2100 this app can check; in 1930, 1963, 1992, 2025 and 2091 the equinox falls within 20 minutes of noon, too close for its Sun model to confirm. In 1975–1978 Iran briefly numbered years from Cyrus (the Imperial era; the sources differ on the exact dates); that numbering is not shown' }
    : { certainty: Certainty.CONVENTIONAL, reason: j < PERSIAN_LAW_JDN ? 'proleptic: the Solar Hijri calendar became law in 1925; earlier dates apply the arithmetic rule to the Hijri years' : 'arithmetic 33-year rule beyond the years checked against the astronomical rule (to 2100)' }),
  format: (d) => `${d.day} ${PERSIAN_MONTHS[d.month - 1]} ${d.year} AP`,
  monthShort: (d) => PERSIAN_MONTHS[d.month - 1],
  yearShort: (d) => `${d.year} AP`,
  fields: [
    { key: 'year', label: 'Year (AP)', min: 1 },
    { key: 'month', label: 'Month (1–12)', min: 1, max: 12 },
    { key: 'day', label: 'Day', min: 1, max: 31 },
  ],
  extra: { isLeapYear: persianLeap },
});
