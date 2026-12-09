// T-PB-* Persian (Solar Hijri) and Babylonian calendars (doc 23).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { persian, PERSIAN_EPOCH, PERSIAN_MONTHS, PERSIAN_LAW_JDN } from '../src/calendars/persian.js';
import { babylonian, intercalation, NISANU_SE1, computeMonthStarts } from '../src/calendars/babylonian.js';
import { MONTH_LENGTHS } from '../src/calendars/babylonian-table.js';
import { sky } from '../src/calendars/astro.js';
import { jdnFromGregorian, gregorianFromJdn } from '../src/calendars/gregorian.js';
import { jdnFromJulian } from '../src/calendars/julian.js';
import { isUnsupported } from '../src/calendars/adapter.js';

const UNIX_EPOCH_JDN = 2440588n;
const icuPersian = (() => {
  const f = new Intl.DateTimeFormat('en-u-ca-persian', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' });
  const names = new Intl.DateTimeFormat('en-u-ca-persian', { timeZone: 'UTC', month: 'long' });
  return (jdn) => {
    const t = Number(jdn - UNIX_EPOCH_JDN) * 86400000;
    const p = Object.fromEntries(f.formatToParts(t).map(x => [x.type, x.value]));
    return { year: BigInt(p.year), month: Number(p.month), day: Number(p.day), monthName: names.format(t) };
  };
})();

test('T-PB-01 Persian (33-year arithmetic rule) agrees with ICU persian day by day, AP 1 to AD 2100; CLDR month names (ICU corrects the 33-year rule from 2124 on: beyond 2100 the app marks dates conventional)', () => {
  assert.equal(persian.format(persian.fromJdn(PERSIAN_EPOCH)), '1 Farvardin 1 AP');
  assert.equal(PERSIAN_EPOCH, jdnFromJulian(622n, 3, 18));
  for (let j = PERSIAN_EPOCH; j <= jdnFromGregorian(2100n, 12, 31); j++) {
    const a = persian.fromJdn(j), b = icuPersian(j);
    if (a.year !== b.year || a.month !== b.month || a.day !== b.day) assert.fail(`JDN ${j}: ${persian.format(a)} vs ICU ${b.day}/${b.month}/${b.year}`);
  }
  for (let m = 1; m <= 12; m++) assert.equal(PERSIAN_MONTHS[m - 1], icuPersian(persian.toJdn({ year: 1405n, month: m, day: 1 })).monthName);
  assert.equal(persian.toJdn({ year: 1404n, month: 1, day: 1 }), jdnFromGregorian(2025n, 3, 21));
  assert.equal(persian.toJdn({ year: 1403n, month: 1, day: 1 }), jdnFromGregorian(2024n, 3, 20));
});

test('T-PB-02 the arithmetic Nowruz equals the official astronomical rule (equinox before noon, Tehran 52.5°E) for 1925–2100', () => {
  // equinox: the moment the Sun's apparent longitude passes 0°, found by bisection (astro.js, low-accuracy Sun ≈ 0.01°)
  const site = { lat: 35.7, lon: 51.4 };
  const lon = (jd) => { const l = sky(jd, site).sunLon; return l > 180 ? l - 360 : l; };
  let close = 0;
  for (let gy = 1925n; gy <= 2100n; gy++) {
    let a = Number(jdnFromGregorian(gy, 3, 15)), b = a + 12;
    for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (lon(m) < 0) a = m; else b = m; }
    const eqUT = (a + b) / 2;
    const tehran = eqUT + 3.5 / 24;                                    // Iran Standard Time, 52.5°E
    const civilJdn = BigInt(Math.floor(tehran + 0.5));                 // the Tehran civil day containing the equinox
    const fracFromMidnight = tehran + 0.5 - Math.floor(tehran + 0.5);
    const nowruz = fracFromMidnight < 0.5 ? civilJdn : civilJdn + 1n;  // before noon → that day, else the next
    const arith = persian.toJdn({ year: gy - 621n, month: 1, day: 1 });
    if (Math.abs(fracFromMidnight - 0.5) * 1440 < 20) { close++; continue; }   // within 20 minutes of noon: the Sun model cannot decide
    assert.equal(arith, nowruz, `Nowruz ${gy}: arithmetic JDN ${arith} vs astronomical JDN ${nowruz}`);
  }
  assert.ok(close < 6, `${close} equinoxes too close to noon to check`);
  assert.equal(persian.support(PERSIAN_LAW_JDN).certainty, 'EXACT');
  assert.equal(persian.support(PERSIAN_LAW_JDN - 1n).certainty, 'CONVENTIONAL');
});

test('T-PB-03 Babylonian: intercalation is the Parker & Dubberstein 19-year pattern; 1 Nisānu SE 1 = 3 April 311 BC', () => {
  assert.equal(NISANU_SE1, jdnFromJulian(-310n, 4, 3));
  assert.equal(babylonian.format(babylonian.fromJdn(NISANU_SE1)), '1 Nisānu SE 1');
  const leaps = [];
  for (let se = 1n; se <= 19n; se++) if (intercalation(se)) leaps.push(`${se}${intercalation(se) === 'ululu2' ? 'U' : 'A'}`);
  assert.deepEqual(leaps, ['1A', '4A', '7A', '9A', '12A', '15A', '18U']);
  assert.ok(isUnsupported(babylonian.fromJdn(NISANU_SE1 - 1n)));
  const last = babylonian.fromJdn(babylonian.mathRange.maxJdn);
  assert.equal(last.year, 386n);
});

test('T-PB-04 Babylonian month starts against Parker & Dubberstein (146 rows): all within one day, at least 90% exact', () => {
  const { rows } = JSON.parse(readFileSync(new URL('./vectors/babylonian-pd.json', import.meta.url), 'utf8'));
  let exact = 0;
  for (const r of rows) {
    const want = jdnFromJulian(BigInt(r.year), r.jm, r.jd);
    const pos = (() => {   // the P&D month code → position in the year
      const base = r.month.endsWith('b') ? Number(r.month.slice(0, -1)) + 1 : Number(r.month);
      return intercalation(BigInt(r.se)) === 'ululu2' && !r.month.endsWith('b') && Number(r.month) >= 7 ? base + 1 : base;
    })();
    const got = babylonian.toJdn({ year: BigInt(r.se), month: pos, day: 1 });
    const diff = Number(got - want);
    assert.ok(Math.abs(diff) <= 1, `SE ${r.se} month ${r.month}: off by ${diff}`);
    if (diff === 0) exact++;
  }
  assert.equal(rows.length, 146);
  assert.ok(exact / rows.length >= 0.9, `${exact} of ${rows.length} exact`);
  assert.equal(exact, 137);   // recorded in doc 23
});

test('T-PB-05 Babylonian months are 29 or 30 days; years 12 or 13 months; round trips', () => {
  for (let se = 1n; se <= 386n; se += 7n) {
    const n = babylonian.monthsInYear(se);
    assert.equal(n, intercalation(se) ? 13 : 12);
    for (let m = 1; m <= n; m++) assert.ok([29, 30].includes(babylonian.daysInMonth(se, m)), `SE ${se}/${m}`);
    const j = babylonian.toJdn({ year: se, month: n, day: 3 });
    assert.equal(babylonian.toJdn(babylonian.fromJdn(j)), j);
  }
});

test('T-PB-06 the generated month table (babylonian-table.js) equals a fresh computation; every month is 29 or 30 days', () => {
  const starts = computeMonthStarts();
  assert.equal(starts.length - 1, MONTH_LENGTHS.length);
  for (let i = 0; i < MONTH_LENGTHS.length; i++) {
    const len = starts[i + 1] - starts[i];
    assert.equal(len === 30n ? '1' : len === 29n ? '0' : 'x', MONTH_LENGTHS[i], `month ${i}`);
  }
});
