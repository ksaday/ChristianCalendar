/* ============================================================
   Sabbath Calendar v2 — markers/prophecy-1844.js
   The 2300-day reckoning of Daniel 8:14 that led to 22 October
   1844 (doc 19), in two forms: William Miller's own (Evidence
   from Scripture and History, 1841) and the later Seventh-day
   Adventist form (E. G. White, The Great Controversy, 1888/1911).
   The dates and the arithmetic are historical and exact where a
   day is known; the meaning given to them is interpretation and
   is labelled so. Nothing here feeds the Sabbath count.
   ============================================================ */

import { toBigInt } from '../core/bigint-math.js';
import { sabbathIndexOf, nextSabbath, previousSabbath, isSabbath } from '../core/chronology.js';
import { jdnFromGregorian } from '../calendars/gregorian.js';
import { hebrew } from '../calendars/hebrew.js';
import { yearBand } from './systems.js';

/** Tuesday 22 October 1844 (Gregorian): the tenth day of the seventh month by Karaite reckoning. */
export const OCT_22_1844 = jdnFromGregorian(1844n, 10, 22);
/** Rabbinic 10 Tishri AM 5605 (Day of Atonement), from the fixed Hebrew calendar: Monday 23 September 1844. */
export const RABBINIC_ATONEMENT_1844 = hebrew.toJdn({ year: 5605n, month: 7, day: 10 });

export const SOURCES_1844 = Object.freeze({
  'miller-1841': 'William Miller, Evidence from Scripture and History of the Second Coming of Christ, about the Year 1843 (Boston: Moses A. Dow, 1841), Lectures III–IV; archive.org item evidencefromscr01millgoog, read 2026-12-05',
  'white-gc': 'Ellen G. White, The Great Controversy (1888; 1911 ed.), ch. 18 "An American Reformer", pp. 326–329; Project Gutenberg eBook 25833, read 2026-12-05',
  'wiki-gd': 'Wikipedia, "Great Disappointment", "Millerism", "William Miller (preacher)" (retrieved 2026-12-05)',
  'wiki-snow': 'Wikipedia, "Samuel S. Snow" (retrieved 2026-12-05): on 12 August 1844 at Exeter, New Hampshire, Snow announced 22 October 1844',
  'wiki-edson': 'Wikipedia, "Hiram Edson" and "Great Disappointment" (retrieved 2026-12-05): Edson\'s insight on 23 October 1844; study with O. R. L. Crosier and F. B. Hahn',
  'wiki-ij': 'Wikipedia, "Investigative judgment" (retrieved 2026-12-05): Seventh-day Adventist Fundamental Belief 24; Lev 16; Lev 23:26–32; Heb 8–9',
  'hebrew-adapter': 'Computed with this calendar\'s fixed Hebrew calendar (Dershowitz & Reingold): 10 Tishri AM 5605',
});

const band = (b, label, detail, ref, source, extra = {}) => Object.freeze({ kind: 'band', start: b.start, end: b.end, label, detail, ref, source, ...extra });
const day = (jdn, label, detail, ref, source, extra = {}) => Object.freeze({ kind: 'day', start: jdn, end: jdn, label, detail, ref, source, ...extra });

const DECREE = yearBand(-456);                                   // 457 BC
const COMMON_1844 = [
  day(jdnFromGregorian(1844n, 4, 18), 'Spring date (Karaite)', 'A later date briefly adopted after 21 March 1844 passed, from the Karaite rather than the rabbinic calendar', 'Dan 8:14', 'wiki-gd'),
  day(jdnFromGregorian(1844n, 8, 12), 'Seventh-month message', 'Samuel S. Snow at the Exeter, New Hampshire camp meeting: the 2300 days end on "the tenth day of the seventh month of the present year, 1844" — 22 October', 'Lev 16; 23:27', 'wiki-snow'),
  day(RABBINIC_ATONEMENT_1844, 'Day of Atonement (rabbinic)', 'Monday 23 September 1844 = 10 Tishri AM 5605 in the rabbinic calendar shown on the Hebrew row; the Millerites used Karaite reckoning instead, which put the tenth day of the seventh month one lunation later', 'Lev 23:27', 'hebrew-adapter'),
  day(OCT_22_1844, '22 October 1844', 'Tuesday. The tenth day of the seventh month by Karaite reckoning — the Day of Atonement — and the end of the 2300 days as the Millerites finally reckoned them. Christ was expected to return; the day "passed without incident" (the Great Disappointment)', 'Dan 8:14; Lev 16', 'wiki-gd', { key: true }),
  day(OCT_22_1844 + 1n, 'Edson\'s insight', '23 October 1844: Hiram Edson concluded that Christ had not come to the earth but had entered the Most Holy Place of the heavenly sanctuary; with O. R. L. Crosier and F. B. Hahn this became the Seventh-day Adventist sanctuary doctrine', 'Heb 8:1–2; 9', 'wiki-edson', { interpretation: true }),
];

/** The two reckonings. Each has its milestones and its spans (drawn as brackets). */
export const RECKONINGS = Object.freeze([
  {
    id: 'miller', name: 'William Miller (1841)', short: 'Miller 1841',
    summary: 'Miller: the 2300 days of Daniel 8:14 are years (Num 14:34; Ezek 4:6) and begin with the decree of Artaxerxes in 457 BC (Ezra 7). The first 490 years, Daniel\'s seventy weeks, end at the crucifixion, when Christ was 33. 2300 − 457 = 1843: "about 1843", the Jewish year 21 March 1843 – 21 March 1844. Others moved the end to 1844; Snow\'s seventh-month message fixed 22 October 1844.',
    milestones: [
      band(DECREE, 'Decree of Artaxerxes', '457 BC, the seventh year of Artaxerxes: "457 years before Christ; take 457 from 2300, and it will leave A.D. 1843" (Miller, Lecture III)', 'Ezra 7:7–26; Dan 9:25', 'miller-1841'),
      band(yearBand(33), 'Cross: 70 weeks end', 'AD 33: "he being 33 when he died, added to 457, will make 490 years"; "the seventy weeks was fulfilled to a day when our Savior suffered on the cross" (Miller, Lecture III). The week of Sabbath #1.', 'Dan 9:24–27', 'miller-1841'),
      band({ start: jdnFromGregorian(1843n, 3, 21), end: jdnFromGregorian(1844n, 3, 21) }, '"About 1843"', '2300 − 457 = 1843: "1843, after Christ, when the vision must be finished" (Miller, Lecture III); as a Jewish year, "sometime between March 21, 1843, and March 21, 1844"', 'Dan 8:14', 'miller-1841'),
      ...COMMON_1844,
    ],
    spans: [
      { start: DECREE.start, end: OCT_22_1844, label: '2300 prophetic days = 2300 years (Dan 8:14)' },
      { start: DECREE.start, end: yearBand(33).end, label: '70 weeks = 490 years (Dan 9:24)' },
    ],
  },
  {
    id: 'adventist', name: 'Seventh-day Adventist (E. G. White, 1888)', short: 'Adventist',
    summary: 'The later Adventist form: the decree took effect in the autumn of 457 BC; 483 years (69 weeks) reach the autumn of AD 27, Christ\'s baptism; He was crucified in AD 31, in the midst of the 70th week; the 70 weeks end in AD 34; the remaining 1810 years end in the autumn of 1844 (no year 0: 457 BC to AD 1844 is 2300 years). 22 October 1844 is understood as Christ\'s entry into the Most Holy Place of the heavenly sanctuary to begin its cleansing.',
    milestones: [
      band(DECREE, 'Decree, autumn 457 BC', '"The decree of Artaxerxes went into effect in the autumn of B.C. 457" (White, p. 327)', 'Ezra 7; Dan 9:25', 'white-gc'),
      band(yearBand(27), 'Baptism, AD 27', '"From this date, 483 years extend to the autumn of A.D. 27" — 69 weeks to "Messiah the Prince" (White, p. 327)', 'Dan 9:25; Luke 3:1, 21–22', 'white-gc'),
      band(yearBand(31), 'Crucifixion, AD 31', '"In A.D. 31, three and a half years after His baptism, our Lord was crucified" — "in the midst of the week" (White, p. 328)', 'Dan 9:27', 'white-gc'),
      band(yearBand(34), '70 weeks end, AD 34', '"The seventy weeks, or 490 years ... ended ... in A.D. 34" (White, p. 328); the gospel goes to the Gentiles', 'Dan 9:24; Acts 7–8', 'white-gc'),
      band(yearBand(1844), '2300 days end, 1844', '"From A.D. 34, 1810 years extend to 1844 ... the 2300 days of Dan. 8:14 terminate in 1844"; "the autumn of that year" (White, pp. 328–329)', 'Dan 8:14', 'white-gc'),
      ...COMMON_1844,
    ],
    spans: [
      { start: DECREE.start, end: OCT_22_1844, label: '2300 prophetic days = 2300 years (Dan 8:14)' },
      { start: DECREE.start, end: yearBand(34).end, label: '70 weeks = 490 years (Dan 9:24)' },
    ],
  },
].map(r => Object.freeze({ ...r, milestones: Object.freeze(r.milestones), spans: Object.freeze(r.spans.map(Object.freeze)) })));
export const DEFAULT_RECKONING = 'miller';

export function getReckoning(id) { const r = RECKONINGS.find(x => x.id === id); if (!r) throw new RangeError(`unknown reckoning ${id}`); return r; }

/** Milestones of a reckoning overlapping [start, end]. */
export function milestonesBetween(id, start, end) {
  const s = toBigInt(start), e = toBigInt(end);
  return getReckoning(id).milestones.filter(m => m.end >= s && m.start <= e);
}

/**
 * Days and Sabbaths from 22 October 1844 to a day (exact integer arithmetic on JDNs).
 * days > 0: that many days after (the next day is 1); days < 0: before.
 * sabbaths: Sabbaths strictly after 22 October 1844 up to and including the day (0 before 26 October 1844).
 */
export function since1844(jdn) {
  const j = toBigInt(jdn, 'jdn');
  const days = j - OCT_22_1844;
  let sabbaths = 0n;
  if (j > OCT_22_1844) {
    const first = sabbathIndexOf(nextSabbath(OCT_22_1844));
    const last = sabbathIndexOf(isSabbath(j) ? j : previousSabbath(j));
    sabbaths = last >= first ? last - first + 1n : 0n;
  }
  const abs = days < 0n ? -days : days;
  return { days, weeks: abs / 7n, remainder: abs % 7n, sabbaths, firstSabbath: nextSabbath(OCT_22_1844) };
}

/** The 2300-year arithmetic both ways, for the guide and the tests. */
export const ARITHMETIC = Object.freeze({
  millerEnd: 2300 - 457,               // 1843: Miller's subtraction, which counts a year 0 that does not exist
  fullYearsEnd: 2300 - 457 + 1,         // 1844: 457 full years BC + 1843 full years AD = 2300 (no year 0)
  seventyWeeks: 70 * 7,                 // 490
  remainderAfter70: 2300 - 490,         // 1810
});
