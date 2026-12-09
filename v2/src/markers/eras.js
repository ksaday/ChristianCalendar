/* ============================================================
   Sabbath Calendar v2 — markers/eras.js
   Nations, empires and eras of world history drawn as coloured
   spans on each band (doc 21). Years as the English Wikipedia
   article's infobox or lead gives them (retrieved 2026-12-05; the
   Islamic, Egyptian, Indian and Mesoamerican sets 2026-12-09);
   "c." marks an approximate year. Spans run from 1 January of the
   first year to 31 December of the last (Julian before 1582).
   Display only: nothing here touches the Sabbath count.
   ============================================================ */

import { toBigInt } from '../core/bigint-math.js';
import { yearBand } from './systems.js';
const yearCE = (y) => (y <= 0 ? `${1 - y} BCE` : `${y} CE`);

const bc = (n) => 1 - n;          // 457 BC → astronomical −456
const W = (title, date = '2026-12-05') => `Wikipedia, "${title}" (retrieved ${date})`;
const W9 = (title, note = '') => W(title, '2026-12-09') + note;   // world-calendar bands (doc 22)

/** Vivid, distinct colours for era bars (white text passes 4.5:1 on each). */
export const ERA_COLORS = Object.freeze(['#8E2B3A', '#1F5A86', '#6B4B9A', '#2F6B3A', '#A0461E', '#1C6E6E', '#7A3E7A', '#5B5F14', '#B03060', '#3B4FA8', '#8A5A00', '#2E6E8E']);

/**
 * id, name, zh (Chinese dynasties: the name in traditional characters, shown in place of name), from/to (astronomical years; to = null: to the present), approxFrom/approxTo, source.
 * Sets are chosen per band in BAND_ERAS.
 */
export const ERA_SETS = Object.freeze({
  world: { name: 'World empires', eras: [
    { id: 'old-kingdom', name: 'Old Kingdom of Egypt', from: bc(2686), to: bc(2181), approxFrom: true, approxTo: true, source: W('Old Kingdom of Egypt') },
    { id: 'akkad', name: 'Akkadian Empire', from: bc(2334), to: bc(2154), approxFrom: true, approxTo: true, source: W('Akkadian Empire') },
    { id: 'middle-kingdom', name: 'Middle Kingdom of Egypt', from: bc(2055), to: bc(1650), approxFrom: true, approxTo: true, source: W('Middle Kingdom of Egypt') },
    { id: 'old-babylon', name: 'Old Babylonian Empire', from: bc(1894), to: bc(1595), approxFrom: true, approxTo: true, source: W('Old Babylonian Empire') },
    { id: 'hittites', name: 'Hittite Empire', from: bc(1650), to: bc(1190), approxFrom: true, approxTo: true, source: W('Hittites') },
    { id: 'new-kingdom', name: 'New Kingdom of Egypt', from: bc(1570), to: bc(1069), approxFrom: true, approxTo: true, source: W('New Kingdom of Egypt') },
    { id: 'neo-assyria', name: 'Neo-Assyrian Empire', from: bc(911), to: bc(609), source: W('Neo-Assyrian Empire') },
    { id: 'neo-babylon', name: 'Neo-Babylonian Empire', from: bc(626), to: bc(539), source: W('Neo-Babylonian Empire') },
    { id: 'achaemenid', name: 'Persian (Achaemenid) Empire', from: bc(550), to: bc(330), source: W('Achaemenid Empire') },
    { id: 'roman-republic', name: 'Roman Republic', from: bc(509), to: bc(27), approxFrom: true, source: W('Roman Republic') },
    { id: 'parthia', name: 'Parthian Empire', from: bc(247), to: 224, source: W('Parthian Empire') },
    { id: 'seleucid', name: 'Seleucid Empire', from: bc(312), to: bc(63), source: W('Seleucid Empire') },
    { id: 'ptolemaic', name: 'Ptolemaic Kingdom', from: bc(305), to: bc(30), source: W('Ptolemaic Kingdom') },
    { id: 'roman-empire', name: 'Roman Empire', from: bc(27), to: 476, source: W('Roman Empire') + ' — Western Empire to 476' },
    { id: 'sasanian', name: 'Sasanian Empire', from: 224, to: 651, source: W('Sasanian Empire') },
    { id: 'byzantine', name: 'Byzantine Empire', from: 330, to: 1453, source: W('Byzantine Empire') },
    { id: 'rashidun', name: 'Rashidun Caliphate', from: 632, to: 661, source: W('Rashidun Caliphate') },
    { id: 'umayyad', name: 'Umayyad Caliphate', from: 661, to: 750, source: W('Umayyad Caliphate') },
    { id: 'abbasid', name: 'Abbasid Caliphate', from: 750, to: 1258, source: W('Abbasid Caliphate') },
    { id: 'holy-roman', name: 'Holy Roman Empire', from: 800, to: 1806, source: W('Holy Roman Empire') + ' — from 800 (Charlemagne) or 962' },
    { id: 'mongol', name: 'Mongol Empire', from: 1206, to: 1368, source: W('Mongol Empire') },
    { id: 'ottoman', name: 'Ottoman Empire', from: 1299, to: 1922, approxFrom: true, source: W('Ottoman Empire') },
  ] },
  israel: { name: 'Israel and Judah', eras: [
    { id: 'united-monarchy', name: 'United monarchy', from: bc(1047), to: bc(930), approxFrom: true, approxTo: true, source: W('Kingdom of Israel (united monarchy)') + ' — traditional dating' },
    { id: 'israel-samaria', name: 'Kingdom of Israel (Samaria)', from: bc(930), to: bc(720), approxFrom: true, approxTo: true, source: W('Kingdom of Israel (Samaria)') },
    { id: 'judah', name: 'Kingdom of Judah', from: bc(930), to: bc(587), approxFrom: true, approxTo: true, source: W('Kingdom of Judah') },
    { id: 'exile', name: 'Babylonian exile', from: bc(597), to: bc(538), source: W('Babylonian captivity') + ' — first deportation 597 BCE; Edict of Cyrus 538 BCE' },
    { id: 'yehud', name: 'Persian period (Yehud)', from: bc(539), to: bc(332), approxFrom: true, approxTo: true, source: W('Yehud (Persian province)') },
    { id: 'hellenistic', name: 'Hellenistic period', from: bc(332), to: bc(63), source: W('Hellenistic Palestine') + ' — Ptolemaic, then Seleucid rule' },
    { id: 'hasmonean', name: 'Hasmonean kingdom', from: bc(141), to: bc(37), approxFrom: true, source: W('Hasmonean dynasty') },
    { id: 'herodian', name: 'Herodian kingdom', from: bc(37), to: bc(4), source: W('Herodian kingdom') },
    { id: 'roman-judaea', name: 'Roman Judaea', from: 6, to: 135, source: W('Judaea (Roman province)') + ' — to the Bar Kokhba revolt' },
    { id: 'state-of-israel', name: 'State of Israel', from: 1948, to: null, source: W('Israel') + ' — established 14 May 1948' },
  ] },
  rome: { name: 'Rome, Byzantium and the medieval West', eras: [
    { id: 'roman-republic', name: 'Roman Republic', from: bc(509), to: bc(27), approxFrom: true, source: W('Roman Republic') },
    { id: 'roman-empire', name: 'Roman Empire', from: bc(27), to: 476, source: W('Roman Empire') + ' — Western Empire to 476' },
    { id: 'byzantine', name: 'Byzantine Empire', from: 330, to: 1453, source: W('Byzantine Empire') },
    { id: 'carolingian', name: 'Carolingian Empire', from: 800, to: 888, source: W('Carolingian Empire') },
    { id: 'holy-roman', name: 'Holy Roman Empire', from: 800, to: 1806, source: W('Holy Roman Empire') + ' — from 800 (Charlemagne) or 962' },
    { id: 'ottoman', name: 'Ottoman Empire', from: 1299, to: 1922, approxFrom: true, source: W('Ottoman Empire') },
  ] },
  modern: { name: 'The modern world', eras: [
    { id: 'discovery', name: 'Age of Discovery', from: 1418, to: 1620, approxFrom: true, approxTo: true, source: W('Age of Discovery') },
    { id: 'enlightenment', name: 'Age of Enlightenment', from: 1687, to: 1789, source: W('Age of Enlightenment') },
    { id: 'industrial', name: 'Industrial Revolution', from: 1760, to: 1840, approxFrom: true, approxTo: true, source: W('Industrial Revolution') },
    { id: 'usa', name: 'United States', from: 1776, to: null, source: W('United States') + ' — independence 1776' },
    { id: 'french-revolution', name: 'French Revolution', from: 1789, to: 1799, source: W('French Revolution') },
    { id: 'ww1', name: 'World War I', from: 1914, to: 1918, source: W('World War I') },
    { id: 'ww2', name: 'World War II', from: 1939, to: 1945, source: W('World War II') },
    { id: 'cold-war', name: 'Cold War', from: 1947, to: 1991, source: W('Cold War') },
  ] },
  china: { name: 'Chinese dynasties', eras: [
    { id: 'xia', zh: '夏', name: 'Xia (traditional)', from: bc(2070), to: bc(1600), approxFrom: true, approxTo: true, source: W('Dynasties of China') + ' — traditional dates; historicity debated' },
    { id: 'shang', zh: '商', name: 'Shang', from: bc(1600), to: bc(1046), approxFrom: true, approxTo: true, source: W('Dynasties of China') },
    { id: 'western-zhou', zh: '西周', name: 'Western Zhou', from: bc(1046), to: bc(771), approxFrom: true, approxTo: true, source: W('Dynasties of China') },
    { id: 'eastern-zhou', zh: '東周', name: 'Eastern Zhou', from: bc(771), to: bc(256), approxFrom: true, approxTo: true, source: W('Dynasties of China') + ' — Spring and Autumn, Warring States' },
    { id: 'qin', zh: '秦', name: 'Qin', from: bc(221), to: bc(207), source: W('Dynasties of China') },
    { id: 'western-han', zh: '西漢', name: 'Western Han', from: bc(202), to: 9, source: W('Dynasties of China') },
    { id: 'xin', zh: '新', name: 'Xin', from: 9, to: 23, source: W('Dynasties of China') },
    { id: 'eastern-han', zh: '東漢', name: 'Eastern Han', from: 25, to: 220, source: W('Dynasties of China') },
    { id: 'three-kingdoms', zh: '三國', name: 'Three Kingdoms', from: 220, to: 280, source: W('Dynasties of China') },
    { id: 'jin', zh: '晉', name: 'Jin', from: 266, to: 420, source: W('Dynasties of China') },
    { id: 'northern-southern', zh: '南北朝', name: 'Northern and Southern dynasties', from: 420, to: 589, source: W('Dynasties of China') },
    { id: 'sui', zh: '隋', name: 'Sui', from: 581, to: 618, source: W('Dynasties of China') },
    { id: 'tang', zh: '唐', name: 'Tang', from: 618, to: 907, source: W('Dynasties of China') },
    { id: 'five-dynasties', zh: '五代十國', name: 'Five Dynasties and Ten Kingdoms', from: 907, to: 979, source: W('Dynasties of China') },
    { id: 'liao', zh: '遼', name: 'Liao', from: 916, to: 1125, source: W('Dynasties of China') },
    { id: 'northern-song', zh: '北宋', name: 'Northern Song', from: 960, to: 1127, source: W('Dynasties of China') },
    { id: 'jurchen-jin', zh: '金', name: 'Jin (Jurchen)', from: 1115, to: 1234, source: W('Dynasties of China') },
    { id: 'southern-song', zh: '南宋', name: 'Southern Song', from: 1127, to: 1279, source: W('Dynasties of China') },
    { id: 'yuan', zh: '元', name: 'Yuan', from: 1271, to: 1368, source: W('Dynasties of China') },
    { id: 'ming', zh: '明', name: 'Ming', from: 1368, to: 1644, source: W('Dynasties of China') },
    { id: 'qing', zh: '清', name: 'Qing', from: 1644, to: 1912, source: W('Dynasties of China') },
    { id: 'roc', zh: '中華民國', name: 'Republic of China', from: 1912, to: 1949, source: W('Dynasties of China') + ' — on the mainland' },
    { id: 'prc', zh: '中華人民共和國', name: 'People\'s Republic of China', from: 1949, to: null, source: W('Dynasties of China') },
  ] },
  islamic: { name: 'Islamic caliphates and empires', eras: [
    { id: 'rashidun', name: 'Rashidun Caliphate', from: 632, to: 661, source: W9('Rashidun Caliphate') },
    { id: 'umayyad', name: 'Umayyad Caliphate', from: 661, to: 750, source: W9('Umayyad Caliphate') },
    { id: 'abbasid', name: 'Abbasid Caliphate', from: 750, to: 1258, source: W9('Abbasid Caliphate') },
    { id: 'fatimid', name: 'Fatimid Caliphate', from: 909, to: 1171, source: W9('Fatimid Caliphate') },
    { id: 'mamluk', name: 'Mamluk Sultanate', from: 1250, to: 1517, source: W9('Mamluk Sultanate') },
    { id: 'ottoman', name: 'Ottoman Empire', from: 1299, to: 1922, approxFrom: true, source: W9('Ottoman Empire') },
    { id: 'safavid', name: 'Safavid Iran', from: 1501, to: 1736, source: W9('Safavid Iran') },
    { id: 'mughal', name: 'Mughal Empire', from: 1526, to: 1857, source: W9('Mughal Empire') },
  ] },
  persia: { name: 'Persia and Iran', eras: [
    { id: 'median', name: 'Median kingdom', from: bc(678), to: bc(550), approxFrom: true, approxTo: true, source: W9('Median kingdom') },
    { id: 'achaemenid', name: 'Achaemenid Empire', from: bc(550), to: bc(330), source: W9('Achaemenid Empire') },
    { id: 'seleucid', name: 'Seleucid Empire', from: bc(312), to: bc(63), source: W9('Seleucid Empire') },
    { id: 'parthian', name: 'Parthian Empire', from: bc(247), to: 224, source: W9('Parthian Empire') },
    { id: 'sasanian', name: 'Sasanian Empire', from: 224, to: 651, source: W9('Sasanian Empire') },
    { id: 'rashidun', name: 'Rashidun Caliphate', from: 632, to: 661, source: W9('Rashidun Caliphate') },
    { id: 'umayyad', name: 'Umayyad Caliphate', from: 661, to: 750, source: W9('Umayyad Caliphate') },
    { id: 'abbasid', name: 'Abbasid Caliphate', from: 750, to: 1258, source: W9('Abbasid Caliphate') },
    { id: 'safavid', name: 'Safavid Iran', from: 1501, to: 1736, source: W9('Safavid Iran') },
    { id: 'afsharid', name: 'Afsharid Iran', from: 1736, to: 1796, source: W9('Afsharid Iran') },
    { id: 'zand', name: 'Zand dynasty', from: 1751, to: 1794, source: W9('Zand dynasty', ' — founded 1751, deposed 1794') },
    { id: 'qajar', name: 'Qajar Iran', from: 1789, to: 1925, source: W9('Qajar Iran') },
    { id: 'pahlavi', name: 'Pahlavi Iran', from: 1925, to: 1979, source: W9('Pahlavi Iran') },
    { id: 'islamic-republic', name: 'Islamic Republic of Iran', from: 1979, to: null, source: W9('Pahlavi Iran', ' — the Pahlavi state ends in 1979') },
  ] },
  mesopotamia: { name: 'Mesopotamia', eras: [
    { id: 'sumer', name: 'Sumer', from: bc(3300), to: bc(1900), approxFrom: true, approxTo: true, source: W9('Sumer') },
    { id: 'akkad', name: 'Akkadian Empire', from: bc(2330), to: bc(2150), approxFrom: true, approxTo: true, source: W9('Akkadian Empire') },
    { id: 'ur-iii', name: 'Third Dynasty of Ur', from: bc(2112), to: bc(2004), approxFrom: true, approxTo: true, source: W9('Third Dynasty of Ur') },
    { id: 'old-babylon', name: 'Old Babylonian Empire', from: bc(1894), to: bc(1595), approxFrom: true, approxTo: true, source: W9('Old Babylonian Empire') },
    { id: 'kassite', name: 'Kassite Babylonia', from: bc(1531), to: bc(1155), approxFrom: true, approxTo: true, source: W9('Kassites', ' — the lead; the infobox gives no span') },
    { id: 'neo-assyria', name: 'Neo-Assyrian Empire', from: bc(911), to: bc(609), source: W9('Neo-Assyrian Empire') },
    { id: 'neo-babylon', name: 'Neo-Babylonian Empire', from: bc(626), to: bc(539), source: W9('Neo-Babylonian Empire') },
    { id: 'achaemenid', name: 'Achaemenid Empire', from: bc(550), to: bc(330), source: W9('Achaemenid Empire') },
    { id: 'seleucid', name: 'Seleucid Empire', from: bc(312), to: bc(63), source: W9('Seleucid Empire') },
    { id: 'parthian', name: 'Parthian Empire', from: bc(247), to: 224, source: W9('Parthian Empire') },
  ] },
  egypt: { name: 'Egypt', eras: [
    { id: 'early-dynastic', name: 'Early Dynastic Egypt', from: bc(3150), to: bc(2686), approxFrom: true, approxTo: true, source: W9('Early Dynastic Period of Egypt') },
    { id: 'old-kingdom', name: 'Old Kingdom', from: bc(2686), to: bc(2181), approxFrom: true, approxTo: true, source: W9('Old Kingdom of Egypt') },
    { id: 'first-intermediate', name: 'First Intermediate Period', from: bc(2181), to: bc(2055), approxFrom: true, approxTo: true, source: W9('First Intermediate Period of Egypt') },
    { id: 'middle-kingdom', name: 'Middle Kingdom', from: bc(2055), to: bc(1650), approxFrom: true, approxTo: true, source: W9('Middle Kingdom of Egypt') },
    { id: 'second-intermediate', name: 'Second Intermediate Period', from: bc(1700), to: bc(1550), approxFrom: true, source: W9('Second Intermediate Period', ' — infobox; the lead gives 1782') },
    { id: 'new-kingdom', name: 'New Kingdom', from: bc(1570), to: bc(1069), approxFrom: true, approxTo: true, source: W9('New Kingdom of Egypt') },
    { id: 'third-intermediate', name: 'Third Intermediate Period', from: bc(1077), to: bc(664), approxFrom: true, approxTo: true, source: W9('Third Intermediate Period') },
    { id: 'late-period', name: 'Late Period', from: bc(664), to: bc(332), source: W9('Late Period of Egypt') },
    { id: 'ptolemaic', name: 'Ptolemaic Kingdom', from: bc(305), to: bc(30), source: W9('Ptolemaic Kingdom') },
    { id: 'roman-egypt', name: 'Roman Egypt', from: bc(30), to: 646, source: W9('Roman Egypt', ' — infobox; the lead ends it in 642') },
    { id: 'fatimid', name: 'Fatimid Caliphate', from: 909, to: 1171, source: W9('Fatimid Caliphate') },
    { id: 'mamluk', name: 'Mamluk Sultanate', from: 1250, to: 1517, source: W9('Mamluk Sultanate') },
  ] },
  india: { name: 'India', eras: [
    { id: 'indus', name: 'Indus Valley Civilisation', from: bc(3300), to: bc(1300), approxFrom: true, approxTo: true, source: W9('Indus Valley Civilisation', ' — mature phase 2600–1900 BCE') },
    { id: 'vedic', name: 'Vedic period', from: bc(1500), to: bc(500), approxFrom: true, approxTo: true, source: W9('Vedic period') },
    { id: 'maurya', name: 'Maurya Empire', from: bc(321), to: bc(185), approxFrom: true, source: W9('Maurya Empire') },
    { id: 'kushan', name: 'Kushan Empire', from: 30, to: 375, source: W9('Kushan Empire') },
    { id: 'gupta', name: 'Gupta Empire', from: 240, to: 579, approxFrom: true, approxTo: true, source: W9('Gupta Empire') },
    { id: 'delhi-sultanate', name: 'Delhi Sultanate', from: 1206, to: 1526, source: W9('Delhi Sultanate') },
    { id: 'mughal', name: 'Mughal Empire', from: 1526, to: 1857, source: W9('Mughal Empire') },
    { id: 'company-rule', name: 'Company rule in India', from: 1757, to: 1858, source: W9('Company rule in India') },
    { id: 'british-raj', name: 'British Raj', from: 1858, to: 1947, source: W9('British Raj') },
    { id: 'india-republic', name: 'Republic of India', from: 1947, to: null, source: W9('British Raj', ' — independence in 1947 ends the Raj; republic from 1950') },
  ] },
  mesoamerica: { name: 'Mesoamerica', eras: [
    { id: 'maya-preclassic', name: 'Maya Preclassic', from: bc(2000), to: 250, approxFrom: true, source: W9('Maya civilization') },
    { id: 'olmec', name: 'Olmecs', from: bc(1200), to: bc(400), approxFrom: true, approxTo: true, source: W9('Olmecs') },
    { id: 'teotihuacan', name: 'Teotihuacan', from: bc(100), to: 750, approxFrom: true, approxTo: true, source: W9('Teotihuacan', ' — built from c. 100 BCE, abandoned c. 750 CE') },
    { id: 'maya-classic', name: 'Maya Classic', from: 250, to: 900, approxFrom: true, approxTo: true, source: W9('Maya civilization') },
    { id: 'maya-postclassic', name: 'Maya Postclassic', from: 950, to: 1539, approxFrom: true, approxTo: true, source: W9('Maya civilization') },
    { id: 'aztec', name: 'Aztec Empire', from: 1428, to: 1521, source: W9('Aztec Empire') },
  ] },
});

/** Which era sets each band shows. */
export const BAND_ERAS = Object.freeze({ sabbath: ['world'], p1844: ['world'], hebrew: ['israel'], julian: ['rome'], gregorian: ['modern'], civil: ['rome', 'modern'], chinese: ['china'], islamic: ['islamic'], persian: ['persia'], babylonian: ['mesopotamia'], egyptian: ['egypt'], coptic: ['egypt'], indian: ['india'], maya: ['mesoamerica'] });

const FAR_FUTURE = 10n ** 15n;   // "to the present": open-ended, clipped by the viewport
const resolved = new Map();

/** The resolved eras of a band, each with start/end JDN, a label and a colour. */
export function erasFor(band) {
  if (resolved.has(band)) return resolved.get(band);
  const seen = new Set(), out = [];
  for (const setId of BAND_ERAS[band] || []) {
    for (const e of ERA_SETS[setId].eras) {
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      const start = yearBand(e.from).start, end = e.to === null ? FAR_FUTURE : yearBand(e.to).end;
      const years = `${e.approxFrom ? 'c. ' : ''}${yearCE(e.from)} – ${e.to === null ? 'present' : (e.approxTo ? 'c. ' : '') + yearCE(e.to)}`;
      out.push(Object.freeze({ ...e, name: e.zh ?? e.name, en: e.name, start, end, years, set: setId, color: ERA_COLORS[out.length % ERA_COLORS.length] }));
    }
  }
  out.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
  const f = Object.freeze(out);
  resolved.set(band, f);
  return f;
}

/** Eras of a band overlapping [start, end]. */
export function erasBetween(band, start, end) {
  const s = toBigInt(start), e = toBigInt(end);
  return erasFor(band).filter(x => x.end >= s && x.start <= e);
}

/** Eras of a band containing a day. */
export function erasOn(band, jdn) { return erasBetween(band, jdn, jdn); }

/**
 * Greedy lane assignment for overlapping spans (sorted by start). Items beyond maxLanes are
 * returned in `hidden`. Each placed item gets `lane`.
 */
export function layoutLanes(items, maxLanes = 3) {
  const laneEnds = [], placed = [], hidden = [];
  for (const it of items) {
    let lane = laneEnds.findIndex(endJ => endJ < it.start);
    if (lane === -1) { if (laneEnds.length >= maxLanes) { hidden.push(it); continue; } lane = laneEnds.length; laneEnds.push(it.end); }
    else laneEnds[lane] = it.end;
    placed.push({ ...it, lane });
  }
  return { placed, hidden, lanes: laneEnds.length };
}
