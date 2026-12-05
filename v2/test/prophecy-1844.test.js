// Phase 5 — the 1844 row: the 2300 days of Daniel 8:14 (doc 19 §5)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dayOfWeek, DAY_NAMES, sabbathIndexOf, cycleOf, ANCHOR_JDN } from '../src/core/chronology.js';
import { jdnFromGregorian, gregorianFromJdn } from '../src/calendars/gregorian.js';
import { jdnFromJulian, julianFromJdn } from '../src/calendars/julian.js';
import { hebrew } from '../src/calendars/hebrew.js';
import { OCT_22_1844, RABBINIC_ATONEMENT_1844, RECKONINGS, SOURCES_1844, since1844, milestonesBetween, ARITHMETIC, getReckoning } from '../src/markers/prophecy-1844.js';

test('T-1844-01 22 October 1844 is a Tuesday, JDN 2,394,862, in cycle #94,524; its week closes on Sabbath #94,524', () => {
  assert.equal(OCT_22_1844, 2394862n);
  assert.equal(DAY_NAMES[dayOfWeek(OCT_22_1844)], 'Tuesday');
  assert.equal(cycleOf(OCT_22_1844), 94524n);
  assert.equal(sabbathIndexOf(OCT_22_1844 + 4n), 94524n);
  assert.deepEqual(gregorianFromJdn(OCT_22_1844 + 4n), { year: 1844n, month: 10, day: 26 });
  assert.equal(hebrew.format(hebrew.fromJdn(OCT_22_1844)), '9 Marheshvan AM 5605');
});

test('T-1844-02 the rabbinic Day of Atonement of 1844 is Monday 23 September, 29 days (one lunation) before 22 October', () => {
  assert.deepEqual(gregorianFromJdn(RABBINIC_ATONEMENT_1844), { year: 1844n, month: 9, day: 23 });
  assert.equal(DAY_NAMES[dayOfWeek(RABBINIC_ATONEMENT_1844)], 'Monday');
  assert.equal(OCT_22_1844 - RABBINIC_ATONEMENT_1844, 29n);
});

test('T-1844-03 the 2300-year arithmetic: Miller 2300 − 457 = 1843; full years with no year 0 reach 1844; 490 and 1810', () => {
  assert.equal(ARITHMETIC.millerEnd, 1843);
  assert.equal(ARITHMETIC.fullYearsEnd, 1844);
  assert.equal(ARITHMETIC.seventyWeeks, 490);
  assert.equal(ARITHMETIC.remainderAfter70, 1810);
  // astronomical years: 457 BC = −456; autumn 457 BC + 2300 years = autumn of astronomical year 1844
  assert.equal(-456 + 2300, 1844);
  // Miller: 70 weeks end at the cross when Christ was 33 — the year of Sabbath #1
  const cross = getReckoning('miller').milestones.find(m => m.label.startsWith('Cross'));
  assert.ok(cross.start <= ANCHOR_JDN && ANCHOR_JDN <= cross.end);
  // Adventist: 457 BC + 483 = AD 27 and + 490 = AD 34 (no year 0)
  const adv = getReckoning('adventist').milestones;
  for (const [label, y] of [['Baptism', 27], ['Crucifixion', 31], ['70 weeks end', 34], ['2300 days end', 1844]]) {
    const m = adv.find(x => x.label.startsWith(label));
    assert.equal(gregorianFromJdn(m.start).year === BigInt(y) || m.start === jdnFromJulian(BigInt(y), 1, 1), true, label);
  }
  assert.equal(-456 + 483, 27); assert.equal(-456 + 490, 34);
});

test('T-1844-04 every milestone has a label, a detail, a reference and a known source; both reckonings end on 22 October 1844', () => {
  assert.deepEqual(RECKONINGS.map(r => r.id), ['miller', 'adventist']);
  for (const r of RECKONINGS) {
    for (const m of r.milestones) {
      assert.ok(m.label && m.detail.length > 30 && m.ref && SOURCES_1844[m.source], `${r.id}: ${m.label}`);
      assert.ok(m.start <= m.end);
    }
    assert.equal(r.milestones.filter(m => m.key).length, 1);
    assert.equal(r.milestones.find(m => m.key).start, OCT_22_1844);
    assert.equal(r.spans[0].end, OCT_22_1844);
    assert.equal(julianFromJdn(r.spans[0].start).year, -456n);
  }
  assert.deepEqual(milestonesBetween('miller', OCT_22_1844, OCT_22_1844).map(m => m.label), ['22 October 1844']);
  assert.ok(getReckoning('adventist').summary.includes('Most Holy Place'));
});

test('T-1844-05 days and Sabbaths since 22 October 1844', () => {
  assert.equal(since1844(OCT_22_1844).days, 0n);
  assert.equal(since1844(OCT_22_1844 + 1n).days, 1n);
  assert.equal(since1844(OCT_22_1844 + 3n).sabbaths, 0n);
  assert.equal(since1844(OCT_22_1844 + 4n).sabbaths, 1n);        // Sabbath #94,524, 26 October 1844
  assert.equal(since1844(OCT_22_1844 - 10n).days, -10n);
  const d = jdnFromGregorian(2026n, 12, 5);                        // a Saturday
  const s = since1844(d);
  assert.equal(s.days, 66518n); assert.equal(s.weeks, 9502n); assert.equal(s.remainder, 4n);
  assert.equal(s.sabbaths, sabbathIndexOf(d) - 94524n + 1n);
  assert.equal(s.sabbaths, 9503n);
});

test('T-1844-06 the Julian row is drawn only on its detail page; the guide has the tracing section and its links', () => {
  const rr = readFileSync(new URL('../src/ui/render-rows.js', import.meta.url), 'utf8');
  assert.match(rr, /if \(a\.id === 'julian' && !state\.showJulian\) continue;/);
  const guide = readFileSync(new URL('../guide.html', import.meta.url), 'utf8');
  assert.match(guide, /id="tracing-1844"/);
  assert.match(guide, /id="counting"/);
  for (const j of ['1554686', '1733205', '2394464', '2394833', '2394862']) assert.match(guide, new RegExp(`timeline\\.html\\?band=p1844#j=${j}&amp;z=`));
  assert.equal(jdnFromJulian(-456n, 7, 1), 1554686n);
  assert.equal(RABBINIC_ATONEMENT_1844, 2394833n);
});
