// Eras of world history on the bands, and Bible people on the Hebrew band (doc 21)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { julianFromJdn, jdnFromJulian } from '../src/calendars/julian.js';
import { gregorianFromJdn, jdnFromGregorian } from '../src/calendars/gregorian.js';
import { ERA_SETS, BAND_ERAS, ERA_COLORS, erasFor, erasBetween, erasOn, layoutLanes } from '../src/markers/eras.js';
import { CHARACTERS, charactersWithDates, charactersOn } from '../src/markers/characters.js';
import { birthYears } from '../src/markers/genesis.js';

const civilYear = (j) => (j < 2299161n ? julianFromJdn(j).year : gregorianFromJdn(j).year);

test('T-ERA-01 every calendar band has eras; every era has a source, a valid span and a colour', () => {
  assert.deepEqual(Object.keys(BAND_ERAS).sort(), ['babylonian', 'chinese', 'civil', 'coptic', 'egyptian', 'gregorian', 'hebrew', 'indian', 'islamic', 'julian', 'maya', 'p1844', 'persian', 'sabbath']);
  for (const [setId, set] of Object.entries(ERA_SETS)) {
    assert.ok(set.name && set.eras.length >= 5, setId);
    for (const e of set.eras) {
      assert.ok(e.id && e.name && /Wikipedia, ".+" \(retrieved 2026-12-0[59]\)/.test(e.source), `${setId}/${e.id}`);
      assert.ok(e.to === null || e.to >= e.from, `${e.id}: ${e.from}–${e.to}`);
    }
  }
  for (const band of Object.keys(BAND_ERAS)) {
    const list = erasFor(band);
    assert.ok(list.length >= 6, band);
    for (const e of list) { assert.ok(e.start <= e.end); assert.ok(ERA_COLORS.includes(e.color)); assert.equal(civilYear(e.start), BigInt(e.from), `${band}/${e.id} start`); }
    for (let i = 1; i < list.length; i++) assert.ok(list[i].start >= list[i - 1].start);
  }
});

test('T-ERA-02 conventional years as sourced; labels say "c." where the source does', () => {
  const by = (band, id) => erasFor(band).find(e => e.id === id);
  assert.equal(by('sabbath', 'achaemenid').years, '550 BCE – 330 BCE');
  assert.equal(by('sabbath', 'neo-babylon').years, '626 BCE – 539 BCE');
  assert.equal(by('sabbath', 'byzantine').years, '330 CE – 1453 CE');
  assert.equal(by('hebrew', 'united-monarchy').years, 'c. 1047 BCE – c. 930 BCE');
  assert.equal(by('hebrew', 'state-of-israel').years, '1948 CE – present');
  assert.equal(by('chinese', 'tang').years, '618 CE – 907 CE');
  assert.equal(by('gregorian', 'ww2').years, '1939 CE – 1945 CE');
  // the decree of 457 BC falls in the Persian Empire; 22 October 1844 in the Ottoman Empire's span; today in the PRC era
  assert.ok(erasOn('p1844', jdnFromJulian(-456n, 7, 1)).some(e => e.id === 'achaemenid'));
  assert.ok(erasOn('sabbath', 2394862n).some(e => e.id === 'ottoman'));
  assert.ok(erasOn('chinese', jdnFromGregorian(2026n, 12, 5)).some(e => e.id === 'prc'));
  assert.equal(erasBetween('hebrew', jdnFromJulian(-2000n, 1, 1), jdnFromJulian(-1500n, 1, 1)).length, 0);
});

test('T-ERA-03 lane layout: no two eras in a lane overlap; extra items are reported, not drawn on top', () => {
  const all = erasFor('sabbath');
  const { placed, hidden, lanes } = layoutLanes(all, 4);
  assert.equal(placed.length + hidden.length, all.length);
  assert.ok(lanes <= 4);
  for (let l = 0; l < lanes; l++) {
    const inLane = placed.filter(p => p.lane === l);
    for (let i = 1; i < inLane.length; i++) assert.ok(inLane[i].start > inLane[i - 1].end, `lane ${l}`);
  }
  assert.equal(layoutLanes(all, 1).hidden.length > 0, true);
});

test('T-ERA-04 white era labels are readable: contrast ≥ 4.5:1 on every era colour', () => {
  const lum = (hex) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  for (const c of ERA_COLORS) assert.ok(1.05 / (lum(c) + 0.05) >= 4.5, `${c}: ${(1.05 / (lum(c) + 0.05)).toFixed(2)}`);
});

test('T-PPL-01 Bible people: ages from the text, Seder Olam years', () => {
  const by = Object.fromEntries(charactersWithDates().map(c => [c.id, c]));
  assert.deepEqual([by.adam.from, by.adam.to], [1, 930]);
  assert.deepEqual([by.methuselah.from, by.methuselah.to], [687, 1656]);           // dies in the Flood year
  assert.deepEqual([by.shem.from, by.shem.to], [1558, 2158]);                      // 100 two years after the Flood (Gen 11:10)
  assert.equal(birthYears().get('shem'), 1558);
  assert.deepEqual([by.abraham.from, by.abraham.to], [1948, 2123]);
  assert.deepEqual([by.moses.from, by.moses.to], [2368, 2488]);
  assert.deepEqual([by.aaron.from, by.aaron.to], [2365, 2488]);
  assert.deepEqual([by.david.from, by.david.to], [2854, 2924]);
  assert.deepEqual([by.solomon.from, by.solomon.to], [2924, 2964]);
  assert.ok(CHARACTERS.every(c => c.basis.length > 20 && c.from <= c.to && c.certainty === 'INTERPRETATION'));
  // on the day of the Exodus in AM 2448 (15 Nisan), Moses and Aaron are alive, Joseph is not
  const exodusDay = charactersWithDates().find(c => c.id === 'moses').start;
  const alive = charactersOn(exodusDay + 80n * 365n).map(c => c.id);
  assert.ok(alive.includes('moses') && alive.includes('aaron') && !alive.includes('joseph'));
  assert.equal(CHARACTERS.length, 29);
});
