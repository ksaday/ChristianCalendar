/* ============================================================
   Sabbath Calendar v2 — calendars/world.js
   World calendars (doc 22): Islamic (tabular Hijri), Egyptian
   civil year (Era of Nabonassar), Coptic, Indian national (Saka)
   and the Maya Long Count. All are arithmetic rules from an
   epoch, so every label is computed, never looked up; each
   carries the certainty its rule deserves.
   Formulas follow Reingold & Dershowitz, Calendrical Calculations;
   the Islamic, Coptic and Indian results are checked day by day
   against ICU (Unicode CLDR) in test/world-calendars.test.js.
   Pure: imports only ../core and sibling files.
   ============================================================ */

import { floorDiv, floorMod } from '../core/bigint-math.js';
import { Certainty } from './adapter.js';
import { jdnFromJulian } from './julian.js';
import { jdnFromGregorian, gregorianFromJdn, isLeapYear as gregorianLeap } from './gregorian.js';
import { makeWorldAdapter } from './world-common.js';
import { persian } from './persian.js';
import { babylonian } from './babylonian.js';

export { persian, babylonian };

const YMD = (yearLabel, months, days) => [
  { key: 'year', label: yearLabel, min: 1 },
  { key: 'month', label: `Month (1–${months})`, min: 1, max: months },
  { key: 'day', label: 'Day', min: 1, max: days },
];

/* ---------- Islamic (Hijri), tabular arithmetic form ---------- */
// Epoch 1 Muharram AH 1 = Friday 16 July 622 (Julian), the "civil" epoch.
// Leap years: 2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29 of each 30-year cycle.
export const ISLAMIC_MONTHS = Object.freeze(['Muharram', 'Safar', 'Rabiʻ I', 'Rabiʻ II', 'Jumada I', 'Jumada II', 'Rajab', 'Shaʻban', 'Ramadan', 'Shawwal', 'Dhuʻl-Qiʻdah', 'Dhuʻl-Hijjah']);
export const ISLAMIC_EPOCH = jdnFromJulian(622n, 7, 16);   // 1,948,440
const islamicLeap = (y) => floorMod(14n + 11n * y, 30n) < 11n;
const islamicDim = (y, m) => (m % 2 === 1 ? 30 : m === 12 && islamicLeap(y) ? 30 : 29);
const islamicJdn = (y, m, d) => ISLAMIC_EPOCH - 1n + (y - 1n) * 354n + floorDiv(3n + 11n * y, 30n) + 29n * BigInt(m - 1) + BigInt(Math.floor(m / 2)) + BigInt(d);

export const islamic = makeWorldAdapter({
  id: 'islamic', name: 'Islamic', variant: 'tabular (arithmetic) Hijri calendar, civil epoch 16 July 622',
  sourceId: 'reingold-dershowitz;wikipedia-tabular-islamic',
  minYear: 1n, maxYear: 10n ** 6n, months: () => 12, daysInMonth: islamicDim, jdnOf: islamicJdn,
  dateOf(j) {
    const year = floorDiv(30n * (j - ISLAMIC_EPOCH) + 10646n, 10631n);
    const month = Number(floorDiv(11n * (j - islamicJdn(year, 1, 1)) + 330n, 325n));
    const day = Number(j - islamicJdn(year, month, 1)) + 1;
    return { year, month, day, extras: { monthName: ISLAMIC_MONTHS[month - 1], isLeapYear: islamicLeap(year) } };
  },
  supportOf: () => ({ certainty: Certainty.APPROXIMATE, reason: 'tabular (arithmetic) Hijri calendar. The months actually kept begin with the sighting of the new crescent, or by a national calculated calendar, and can differ from this rule by a day or more' }),
  format: (d) => `${d.day} ${ISLAMIC_MONTHS[d.month - 1]} ${d.year} AH`,
  monthShort: (d) => ISLAMIC_MONTHS[d.month - 1],
  yearShort: (d) => `${d.year} AH`,
  fields: YMD('Year (AH)', 12, 30),
  extra: { isLeapYear: islamicLeap },
});

/* ---------- Egyptian civil year, Era of Nabonassar ---------- */
// 12 months of 30 days + 5 epagomenal days, no leap day. Epoch: 1 Thoth NE 1 = 26 February 747 BC (Julian).
export const EGYPTIAN_MONTHS = Object.freeze(['Thoth', 'Phaophi', 'Athyr', 'Choiak', 'Tybi', 'Mechir', 'Phamenoth', 'Pharmuthi', 'Pachons', 'Payni', 'Epiphi', 'Mesore', 'Epagomenal days']);
export const EGYPTIAN_EPOCH = jdnFromJulian(-746n, 2, 26);   // 1,448,638
const egyptianJdn = (y, m, d) => EGYPTIAN_EPOCH + 365n * (y - 1n) + 30n * BigInt(m - 1) + BigInt(d - 1);

export const egyptian = makeWorldAdapter({
  id: 'egyptian', name: 'Egyptian', variant: 'civil year of 365 days, Era of Nabonassar (NE)',
  sourceId: 'reingold-dershowitz;wikipedia-egyptian-calendar;wikipedia-nabonassar',
  minYear: 1n, maxYear: 10n ** 6n, months: () => 13, daysInMonth: (y, m) => (m === 13 ? 5 : 30), jdnOf: egyptianJdn,
  dateOf(j) {
    const n = j - EGYPTIAN_EPOCH;
    const year = floorDiv(n, 365n) + 1n;
    const r = Number(n - 365n * (year - 1n));
    const month = Math.floor(r / 30) + 1, day = r - 30 * (month - 1) + 1;
    return { year, month, day, extras: { monthName: EGYPTIAN_MONTHS[month - 1] } };
  },
  supportOf: () => ({ certainty: Certainty.CONVENTIONAL, reason: 'the Egyptian civil year (12 × 30 days + 5, no leap day), numbered from the Era of Nabonassar (26 February 747 BC) as the astronomers did. Egyptians themselves dated by regnal years, and later civil use followed the Alexandrian (Coptic) leap rule' }),
  format: (d) => (d.month === 13 ? `Epagomenal day ${d.day}, ${d.year} NE` : `${d.day} ${EGYPTIAN_MONTHS[d.month - 1]} ${d.year} NE`),
  monthShort: (d) => (d.month === 13 ? 'Epag.' : EGYPTIAN_MONTHS[d.month - 1]),
  yearShort: (d) => `${d.year} NE`,
  fields: YMD('Year (Era of Nabonassar)', 13, 30),
});

/* ---------- Coptic (Alexandrian), Era of the Martyrs ---------- */
// Egyptian months with a leap day every fourth year (year mod 4 = 3). Epoch: 1 Tout 1 = 29 August 284 (Julian).
export const COPTIC_MONTHS = Object.freeze(['Tout', 'Baba', 'Hator', 'Kiahk', 'Toba', 'Amshir', 'Baramhat', 'Baramouda', 'Bashans', 'Paona', 'Epep', 'Mesra', 'Nasie']);
export const COPTIC_EPOCH = jdnFromJulian(284n, 8, 29);   // 1,825,030
const copticLeap = (y) => floorMod(y, 4n) === 3n;
const copticJdn = (y, m, d) => COPTIC_EPOCH - 1n + 365n * (y - 1n) + floorDiv(y, 4n) + 30n * BigInt(m - 1) + BigInt(d);

export const coptic = makeWorldAdapter({
  id: 'coptic', name: 'Coptic', variant: 'Alexandrian calendar, Era of the Martyrs (AM)',
  sourceId: 'reingold-dershowitz;wikipedia-coptic-calendar',
  minYear: 1n, maxYear: 10n ** 6n, months: () => 13, daysInMonth: (y, m) => (m < 13 ? 30 : copticLeap(y) ? 6 : 5), jdnOf: copticJdn,
  dateOf(j) {
    const year = floorDiv(4n * (j - COPTIC_EPOCH) + 1463n, 1461n);
    const month = Number(floorDiv(j - copticJdn(year, 1, 1), 30n)) + 1;
    const day = Number(j - copticJdn(year, month, 1)) + 1;
    return { year, month, day, extras: { monthName: COPTIC_MONTHS[month - 1], isLeapYear: copticLeap(year) } };
  },
  supportOf: () => ({ certainty: Certainty.CONVENTIONAL, reason: 'the Coptic calendar: Egyptian months, a sixth epagomenal day every fourth year, years of the Era of the Martyrs from 29 August 284 (Julian); still the Coptic Church\'s calendar' }),
  format: (d) => `${d.day} ${COPTIC_MONTHS[d.month - 1]} ${d.year} AM`,
  monthShort: (d) => COPTIC_MONTHS[d.month - 1],
  yearShort: (d) => `${d.year} AM`,
  fields: YMD('Year (Era of the Martyrs)', 13, 30),
  extra: { isLeapYear: copticLeap },
});

/* ---------- Indian national calendar (Saka era) ---------- */
// 1 Chaitra = 22 March (21 March in a Gregorian leap year); Saka year = Gregorian year − 78.
// Chaitra 30 days (31 in leap years); Vaisakha–Bhadra 31; Asvina–Phalguna 30. Official from 22 March 1957.
export const INDIAN_MONTHS = Object.freeze(['Chaitra', 'Vaisakha', 'Jyaistha', 'Asadha', 'Sravana', 'Bhadra', 'Asvina', 'Kartika', 'Agrahayana', 'Pausa', 'Magha', 'Phalguna']);
export const INDIAN_ADOPTION_JDN = jdnFromGregorian(1957n, 3, 22);   // 1 Chaitra 1879 Saka
const indianDim = (y, m) => (m === 1 ? (gregorianLeap(y + 78n) ? 31 : 30) : m <= 6 ? 31 : 30);
const indianStart = (y) => jdnFromGregorian(y + 78n, 3, gregorianLeap(y + 78n) ? 21 : 22);
function indianJdn(y, m, d) {
  let j = indianStart(y);
  for (let k = 1; k < m; k++) j += BigInt(indianDim(y, k));
  return j + BigInt(d - 1);
}

export const indian = makeWorldAdapter({
  id: 'indian', name: 'Indian', variant: 'Indian national calendar, Saka era',
  sourceId: 'wikipedia-indian-national-calendar',
  minYear: 1n, maxYear: 10n ** 6n, months: () => 12, daysInMonth: indianDim, jdnOf: indianJdn,
  dateOf(j) {
    let year = gregorianFromJdn(j).year - 78n;
    if (j < indianStart(year)) year -= 1n;
    let r = Number(j - indianStart(year)), month = 1;
    while (r >= indianDim(year, month)) { r -= indianDim(year, month); month++; }
    return { year, month, day: r + 1, extras: { monthName: INDIAN_MONTHS[month - 1] } };
  },
  supportOf: (j) => (j >= INDIAN_ADOPTION_JDN
    ? { certainty: Certainty.EXACT, reason: 'India\'s national calendar, in official use since 1 Chaitra 1879 Saka (22 March 1957)' }
    : { certainty: Certainty.CONVENTIONAL, reason: 'proleptic: the national calendar was adopted on 22 March 1957; earlier dates apply its rule to the Saka year count. India\'s traditional lunisolar calendars are not modelled' }),
  format: (d) => `${d.day} ${INDIAN_MONTHS[d.month - 1]} ${d.year} Saka`,
  monthShort: (d) => INDIAN_MONTHS[d.month - 1],
  yearShort: (d) => `${d.year} Saka`,
  fields: YMD('Year (Saka)', 12, 31),
});

/* ---------- Maya Long Count, Tzolk'in and Haab' ---------- */
// GMT correlation: 13.0.0.0.0 4 Ajaw 8 Kumk'u = JDN 584,283 (11 August 3114 BC, proleptic Gregorian).
// The adapter's year is the tun count since that day (360 days), month = winal + 1, day = k'in + 1.
export const MAYA_EPOCH = 584283n;
export const TZOLKIN_NAMES = Object.freeze(['Imix', 'Ikʼ', 'Akʼbʼal', 'Kʼan', 'Chikchan', 'Kimi', 'Manikʼ', 'Lamat', 'Muluk', 'Ok', 'Chuwen', 'Ebʼ', 'Bʼen', 'Ix', 'Men', 'Kʼibʼ', 'Kabʼan', 'Etzʼnabʼ', 'Kawak', 'Ajaw']);
export const HAAB_MONTHS = Object.freeze(['Pop', 'Woʼ', 'Sip', 'Sotzʼ', 'Sek', 'Xul', 'Yaxkʼin', 'Mol', 'Chʼen', 'Yax', 'Sakʼ', 'Keh', 'Mak', 'Kʼankʼin', 'Muwan', 'Pax', 'Kʼayabʼ', 'Kumkʼu', 'Wayebʼ']);
const amod = (x, n) => floorMod(x - 1n, n) + 1n;

/** Long Count, Tzolk'in and Haab' of a JDN on or after the epoch. */
export function mayaOf(jdn) {
  const n = jdn - MAYA_EPOCH;
  const baktun = floorDiv(n, 144000n), katun = floorDiv(floorMod(n, 144000n), 7200n), tun = floorDiv(floorMod(n, 7200n), 360n);
  const winal = floorDiv(floorMod(n, 360n), 20n), kin = floorMod(n, 20n);
  const haab = floorMod(n + 348n, 365n);
  return {
    longCount: `${baktun}.${katun}.${tun}.${winal}.${kin}`,
    tzolkin: `${amod(n + 4n, 13n)} ${TZOLKIN_NAMES[Number(amod(n + 20n, 20n)) - 1]}`,
    haab: `${floorMod(haab, 20n)} ${HAAB_MONTHS[Number(floorDiv(haab, 20n))]}`,
  };
}
const mayaJdn = (y, m, d) => MAYA_EPOCH + 360n * y + 20n * BigInt(m - 1) + BigInt(d - 1);

export const maya = makeWorldAdapter({
  id: 'maya', name: 'Maya', variant: 'Long Count with Tzolkʼin and Haabʼ, GMT correlation 584,283',
  sourceId: 'reingold-dershowitz;wikipedia-long-count',
  minYear: 0n, maxYear: 20n * 20n * 20n - 1n, months: () => 18, daysInMonth: () => 20, jdnOf: mayaJdn,
  dateOf(j) {
    const n = j - MAYA_EPOCH;
    return { year: floorDiv(n, 360n), month: Number(floorDiv(floorMod(n, 360n), 20n)) + 1, day: Number(floorMod(n, 20n)) + 1, extras: mayaOf(j) };
  },
  supportOf: () => ({ certainty: Certainty.CONVENTIONAL, reason: 'Maya Long Count by the Goodman–Martinez–Thompson (GMT) correlation, 584,283. Other proposed correlations shift every date' }),
  format: (d) => `${d.extras.longCount}${d.year === 0n && d.month === 1 && d.day === 1 ? ' (the era base, written 13.0.0.0.0 in inscriptions)' : ''} · ${d.extras.tzolkin} ${d.extras.haab}`,
  monthShort: (d) => d.extras.longCount,
  yearShort: (d) => d.extras.longCount,
  dayShort: (d) => d.extras.tzolkin,
  fields: [
    { key: 'year', label: 'Tun count since 13.0.0.0.0', min: 0 },
    { key: 'month', label: 'Winal + 1 (1–18)', min: 1, max: 18 },
    { key: 'day', label: 'Kʼin + 1 (1–20)', min: 1, max: 20 },
  ],
  extra: { mayaOf },
});

/** The world calendars, in display order (doc 22). */
export const worldAdapters = Object.freeze([islamic, persian, babylonian, egyptian, coptic, indian, maya]);
