// T-WC-* World calendars (doc 22): Islamic, Egyptian, Coptic, Indian, Maya.
// The Islamic (islamic-civil), Coptic and Indian results are compared day by day with ICU (Unicode CLDR),
// which ships with Node: an independent implementation, no network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { worldAdapters, islamic, egyptian, coptic, indian, maya, ISLAMIC_EPOCH, EGYPTIAN_EPOCH, COPTIC_EPOCH, INDIAN_ADOPTION_JDN, ISLAMIC_MONTHS, COPTIC_MONTHS, INDIAN_MONTHS } from '../src/calendars/world.js';
import { jdnFromGregorian } from '../src/calendars/gregorian.js';
import { jdnFromJulian } from '../src/calendars/julian.js';
import { isUnsupported, Certainty } from '../src/calendars/adapter.js';

const UNIX_EPOCH_JDN = 2440588n;
const icu = (cal) => {
  const f = new Intl.DateTimeFormat(`en-u-ca-${cal}`, { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
  const names = new Intl.DateTimeFormat(`en-u-ca-${cal}`, { timeZone: 'UTC', month: 'long' });
  return (jdn) => {
    const t = Number(jdn - UNIX_EPOCH_JDN) * 86400000;
    const p = Object.fromEntries(f.formatToParts(t).map(x => [x.type, x.value]));
    return { year: BigInt(p.year ?? p.relatedYear), month: Number(p.month), day: Number(p.day), monthName: names.format(t) };
  };
};

function compare(adapter, cal, from, to, step = 1n) {
  const ref = icu(cal);
  let n = 0;
  for (let j = from; j <= to; j += step) {
    const a = adapter.fromJdn(j), b = ref(j);
    assert.ok(!isUnsupported(a), `${adapter.id} @ ${j}`);
    assert.deepEqual([a.year, a.month, a.day], [b.year, b.month, b.day], `${adapter.id} @ JDN ${j}`);
    n++;
  }
  return n;
}

test('T-WC-01 Islamic (tabular) agrees with ICU islamic-civil day by day, AH 1 to AD 2200', () => {
  assert.equal(ISLAMIC_EPOCH, 1_948_440n);
  assert.equal(ISLAMIC_EPOCH, jdnFromJulian(622n, 7, 16));
  assert.equal(islamic.format(islamic.fromJdn(ISLAMIC_EPOCH)), '1 Muharram 1 AH');
  assert.ok(isUnsupported(islamic.fromJdn(ISLAMIC_EPOCH - 1n)));
  assert.ok(compare(islamic, 'islamic-civil', ISLAMIC_EPOCH, jdnFromGregorian(2200n, 12, 31), 1n) > 500_000);
});

test('T-WC-02 Coptic agrees with ICU day by day, 284 to 2200; month names are CLDR\'s', () => {
  assert.equal(COPTIC_EPOCH, 1_825_030n);
  assert.equal(coptic.format(coptic.fromJdn(COPTIC_EPOCH)), '1 Tout 1 AM');
  compare(coptic, 'coptic', COPTIC_EPOCH, jdnFromGregorian(2200n, 12, 31), 1n);
  const ref = icu('coptic');
  for (let m = 1; m <= 13; m++) assert.equal(COPTIC_MONTHS[m - 1], ref(coptic.toJdn({ year: 1743n, month: m, day: 1 })).monthName);
});

test('T-WC-03 Indian national calendar agrees with ICU day by day, 1957 to 2200; 22 March 1957 = 1 Chaitra 1879', () => {
  assert.deepEqual(['year', 'month', 'day'].map(k => indian.fromJdn(INDIAN_ADOPTION_JDN)[k]), [1879n, 1, 1]);
  assert.deepEqual(['year', 'month', 'day'].map(k => indian.fromJdn(jdnFromGregorian(2024n, 3, 21))[k]), [1946n, 1, 1]);   // leap year: 21 March
  compare(indian, 'indian', INDIAN_ADOPTION_JDN, jdnFromGregorian(2200n, 12, 31), 1n);
  assert.equal(indian.support(INDIAN_ADOPTION_JDN).certainty, Certainty.EXACT);
  assert.equal(indian.support(INDIAN_ADOPTION_JDN - 1n).certainty, Certainty.CONVENTIONAL);
  const ref = icu('indian');
  for (let m = 1; m <= 12; m++) assert.equal(INDIAN_MONTHS[m - 1], ref(indian.toJdn({ year: 1948n, month: m, day: 1 })).monthName);
  for (let m = 1; m <= 12; m++) assert.equal(ISLAMIC_MONTHS[m - 1], icu('islamic-civil')(islamic.toJdn({ year: 1448n, month: m, day: 1 })).monthName);
});

test('T-WC-04 Egyptian: 1 Thoth NE 1 = 26 February 747 BC (Julian); 365-day years with no leap day', () => {
  assert.equal(EGYPTIAN_EPOCH, 1_448_638n);
  assert.equal(egyptian.format(egyptian.fromJdn(EGYPTIAN_EPOCH)), '1 Thoth 1 NE');
  assert.equal(egyptian.format(egyptian.fromJdn(EGYPTIAN_EPOCH + 364n)), 'Epagomenal day 5, 1 NE');
  assert.equal(egyptian.format(egyptian.fromJdn(EGYPTIAN_EPOCH + 365n)), '1 Thoth 2 NE');
  // the year drifts one day every four Julian years: 1 Thoth NE 5 falls on 25 February 743 BC
  assert.equal(egyptian.toJdn({ year: 5n, month: 1, day: 1 }), jdnFromJulian(-742n, 2, 25));
  assert.ok(isUnsupported(egyptian.fromJdn(EGYPTIAN_EPOCH - 1n)));
});

test('T-WC-05 Maya: 13.0.0.0.0 4 Ajaw 8 Kumkʼu = JDN 584,283; 21 December 2012 = 13.0.0.0.0 4 Ajaw 3 Kʼankʼin', () => {
  const e = maya.fromJdn(584283n);
  assert.equal(e.extras.longCount, '0.0.0.0.0');
  assert.equal(`${e.extras.tzolkin} ${e.extras.haab}`, '4 Ajaw 8 Kumkʼu');
  assert.equal(jdnFromGregorian(-3113n, 8, 11), 584283n);   // 11 August 3114 BC, proleptic Gregorian
  const d = maya.fromJdn(jdnFromGregorian(2012n, 12, 21));
  assert.equal(d.extras.longCount, '13.0.0.0.0');
  assert.equal(`${d.extras.tzolkin} ${d.extras.haab}`, '4 Ajaw 3 Kʼankʼin');
  // the 260-day and 365-day counts repeat together after 52 Haab' years (18,980 days)
  assert.equal(maya.fromJdn(584283n + 18980n).extras.tzolkin + maya.fromJdn(584283n + 18980n).extras.haab, e.extras.tzolkin + e.extras.haab);
  assert.ok(isUnsupported(maya.fromJdn(584282n)));
});

test('T-WC-06 every world adapter round-trips and its boundaries move forward', () => {
  for (const a of worldAdapters) {
    const { minJdn, maxJdn } = a.mathRange;
    assert.ok(isUnsupported(a.fromJdn(minJdn - 1n)) && isUnsupported(a.fromJdn(maxJdn + 1n)), a.id);
    assert.equal(a.support(minJdn - 1n).certainty, 'UNSUPPORTED');
    for (const j of [minJdn, minJdn + 1000n, 2_461_384n, 2_461_384n + 77_777n, (minJdn + maxJdn) / 2n, maxJdn].filter(x => x >= minJdn && x <= maxJdn)) {
      const d = a.fromJdn(j);
      assert.equal(a.toJdn(d), j, `${a.id} @ ${j}`);
      assert.ok(typeof a.format(d) === 'string' && a.format(d).length > 0);
      if (j < maxJdn - 400n) {
        const m = a.nextBoundary(j, 'month'), y = a.nextBoundary(j, 'year');
        assert.ok(m > j && y > j && a.fromJdn(m).day === 1 && a.fromJdn(y).month === 1 && a.fromJdn(y).day === 1, `${a.id} boundaries @ ${j}`);
      }
    }
  }
});
