/* ============================================================
   Sabbath Calendar v2 — markers/characters.js
   People of the Bible on the Hebrew band (doc 21): lifespans (or
   reigns) in Anno Mundi years of the Seder Olam reckoning — the
   count the Hebrew calendar's year numbers follow — from the ages
   the Masoretic text gives. Positions are Hebrew-year bands
   (1 Tishri – 29 Elul). Interpretation, not evidence: the ages are
   the text's, the absolute years are the tradition's.
   ============================================================ */

import { toBigInt } from '../core/bigint-math.js';
import { hebrewAmBand, INTERPRETATION } from './systems.js';
import { birthYears, deathYears, PATRIARCHS } from './genesis.js';

const B = birthYears({ abramAtTerah: 70 }), D = deathYears({ abramAtTerah: 70 });
const EXODUS = 2448;                         // Seder Olam
const ENTRY = EXODUS + 40;                   // Num 14:33
const TEMPLE = EXODUS + 480;                 // 1 Kgs 6:1 → AM 2928
const SOLOMON = TEMPLE - 4, DAVID = SOLOMON - 40, SAUL = DAVID - 2;   // Seder Olam: Saul 2 years, David 40 (JE)

const gen = PATRIARCHS.map(p => ({
  id: p.id, name: p.name, kind: 'life',
  from: Math.max(1, B.get(p.id)), to: D.get(p.id),
  basis: `born AM ${B.get(p.id)}, lived ${p.lifespan} years (${p.ref})${p.id === 'enoch' ? '; "God took him"' : ''}`,
}));

/** People in date order of birth (or reign). from/to are Anno Mundi years (Seder Olam). */
export const CHARACTERS = Object.freeze([
  ...gen,
  { id: 'abraham', name: 'Abraham', kind: 'life', from: B.get('abraham'), to: B.get('abraham') + 175, basis: 'born AM 1948 (Terah 70, Gen 11:26), lived 175 years (Gen 25:7)' },
  { id: 'isaac', name: 'Isaac', kind: 'life', from: B.get('abraham') + 100, to: B.get('abraham') + 100 + 180, basis: 'born when Abraham was 100 (Gen 21:5), lived 180 years (Gen 35:28)' },
  { id: 'jacob', name: 'Jacob', kind: 'life', from: B.get('abraham') + 160, to: B.get('abraham') + 160 + 147, basis: 'born when Isaac was 60 (Gen 25:26), lived 147 years (Gen 47:28)' },
  { id: 'joseph', name: 'Joseph', kind: 'life', from: B.get('abraham') + 160 + 91, to: B.get('abraham') + 160 + 91 + 110, basis: 'born when Jacob was 91 (Gen 41:46; 45:6; 47:9), lived 110 years (Gen 50:26)' },
  { id: 'aaron', name: 'Aaron', kind: 'life', from: EXODUS - 83, to: EXODUS - 83 + 123, basis: '83 at the Exodus (Ex 7:7), died at 123 (Num 33:39); Exodus AM 2448' },
  { id: 'moses', name: 'Moses', kind: 'life', from: EXODUS - 80, to: EXODUS + 40, basis: '80 at the Exodus (Ex 7:7), died at 120 (Deut 34:7); Exodus AM 2448' },
  { id: 'joshua', name: 'Joshua', kind: 'life', from: ENTRY + 28 - 110, to: ENTRY + 28, basis: 'led Israel 28 years from the entry into Canaan (Seder Olam), died at 110 (Josh 24:29)' },
  { id: 'saul', name: 'Saul (reign)', kind: 'reign', from: SAUL, to: DAVID, basis: 'reigned 2 years by the Seder Olam reckoning (1 Sam 13:1)' },
  { id: 'david', name: 'David', kind: 'life', from: DAVID - 30, to: DAVID + 40, basis: '30 when he began to reign, reigned 40 years (2 Sam 5:4); reign from AM 2884' },
  { id: 'solomon', name: 'Solomon (reign)', kind: 'reign', from: SOLOMON, to: SOLOMON + 40, basis: 'reigned 40 years (1 Kgs 11:42); the Temple begun in his 4th year, AM 2928 (1 Kgs 6:1)' },
].map(c => Object.freeze({ ...c, source: 'je-seder-olam', certainty: INTERPRETATION })));

const positioned = CHARACTERS.map(c => Object.freeze({ ...c, start: hebrewAmBand(c.from).start, end: hebrewAmBand(c.to).end }));

/** People with their civil-day spans, sorted by start. */
export function charactersWithDates() { return positioned; }

/** People whose span overlaps [start, end]. */
export function charactersBetween(start, end) {
  const s = toBigInt(start), e = toBigInt(end);
  return positioned.filter(c => c.end >= s && c.start <= e);
}

/** People alive (or reigning) on a day. */
export function charactersOn(jdn) { return charactersBetween(jdn, jdn); }
