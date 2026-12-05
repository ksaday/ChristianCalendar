// Hebrew appointed times of Leviticus 23 (doc 20 §3)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayOfWeek, isSabbath, sabbathIndexOf } from '../src/core/chronology.js';
import { jdnFromGregorian, gregorianFromJdn } from '../src/calendars/gregorian.js';
import { hebrew } from '../src/calendars/hebrew.js';
import { APPOINTED_TIMES, appointedTimes, ritualSabbaths, appointedOn, ritualSabbathsBetween } from '../src/markers/hebrew-feasts.js';

const vec = JSON.parse(readFileSync(new URL('./vectors/hebrew-feasts-hebcal.json', import.meta.url), 'utf8'));
const iso = (j) => { const g = gregorianFromJdn(j); return `${String(g.year).padStart(4, '0')}-${String(g.month).padStart(2, '0')}-${String(g.day).padStart(2, '0')}`; };

test('T-FEAST-01 every Leviticus 23 rest day matches Hebcal (Israel) for 14 sample years 1844–2100', () => {
  assert.ok(vec.vectors.length >= 90);
  for (const v of vec.vectors) {
    const [y, m, d] = v.gregorian.split('-').map(Number);
    const j = jdnFromGregorian(BigInt(y), m, d);
    const am = hebrew.fromJdn(j).year;
    const ours = ritualSabbaths(am).find(t => t.id === v.id);
    assert.ok(ours, `${v.id} ${v.gregorian}`);
    assert.equal(iso(ours.start), v.gregorian, `${v.id} (${v.title})`);
  }
});

test('T-FEAST-02 seven rest days a year, in Lev 23 order; Shavuot is the 50th day from 16 Nisan', () => {
  for (const am of [3761n, 4000n, 5605n, 5787n, 6000n]) {
    const rs = ritualSabbaths(am);
    assert.deepEqual(rs.map(t => t.id), ['trumpets', 'atonement', 'tabernacles-1', 'eighth-day', 'unleavened-1', 'unleavened-7', 'weeks']);
    const firstfruits = appointedTimes(am).find(t => t.id === 'firstfruits');
    assert.equal(rs.find(t => t.id === 'weeks').start - firstfruits.start, 49n);
    const omer = appointedTimes(am).find(t => t.id === 'omer');
    assert.equal(omer.end - omer.start + 1n, 49n);
  }
  assert.equal(APPOINTED_TIMES.filter(t => t.kind === 'rest').length, 7);
  assert.equal(APPOINTED_TIMES.filter(t => t.kind === 'period').length, 3);
});

test('T-FEAST-03 AM 5787 dates and weekly-Sabbath coincidences', () => {
  const by = Object.fromEntries(appointedTimes(5787n).map(t => [t.id, t]));
  assert.equal(iso(by.trumpets.start), '2026-09-12'); assert.equal(by.trumpets.weeklySabbath, sabbathIndexOf(by.trumpets.start));
  assert.equal(iso(by.atonement.start), '2026-09-21'); assert.equal(by.atonement.weeklySabbath, null);
  assert.equal(iso(by.tabernacles.start), '2026-09-26'); assert.equal(iso(by.tabernacles.end), '2026-10-02');
  assert.equal(iso(by['eighth-day'].start), '2026-10-03');
  assert.equal(iso(by.passover.start), '2027-04-21');
  assert.equal(iso(by.weeks.start), '2027-06-11');
  // the Day of Atonement of 1844 (rabbinic) is the one the 1844 row uses
  assert.equal(iso(ritualSabbaths(5605n).find(t => t.id === 'atonement').start), '1844-09-23');
});

test('T-FEAST-04 appointedOn and ritualSabbathsBetween', () => {
  const sukkot3 = jdnFromGregorian(2026n, 9, 28);
  assert.deepEqual(appointedOn(sukkot3).map(t => [t.id, t.dayOfPeriod]), [['tabernacles', 3]]);
  assert.deepEqual(appointedOn(jdnFromGregorian(2026n, 12, 5)), []);
  const inYear = ritualSabbathsBetween(jdnFromGregorian(2026n, 1, 1), jdnFromGregorian(2026n, 12, 31));
  assert.equal(inYear.length, 7);
  assert.ok(inYear.every(t => isSabbath(t.start) === (t.weeklySabbath !== null)));
  assert.equal(ritualSabbathsBetween(0n, 10n ** 9n), null);           // too wide to list: the row collapses
  assert.ok(dayOfWeek(jdnFromGregorian(2026n, 9, 12)) === 5);
});
