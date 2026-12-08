# 21 — Eras of world history on every band; Bible people and events on the Hebrew band

Requested by the owner on 2026-12-05: "add Bible events and characters into Hebrew band, and in
each band mark nations or eras in world history, in an eye-catching way".

## 1. Eras (`src/markers/eras.js`)

Coloured bars above each band — on the overview under each band's rail, on the timelines in lanes
above each row — with the era's name and years in bold white. Overlapping eras stack in lanes
(up to 3 on the overview, 4 on the timelines; "+n more eras" when more overlap). Clicking a bar
moves to the era's start (or opens the band's detail page from the overview). Each band's detail
page lists its eras with their years and sources.

| Band | Eras |
|---|---|
| Sabbath, 1844 | World empires: Old/Middle/New Kingdom of Egypt, Akkad, Old Babylon, Hittites, Neo-Assyria, Neo-Babylon, Persia (Achaemenid), Roman Republic, Parthia, Seleucid, Ptolemaic, Roman Empire, Sasanian, Byzantine, Rashidun/Umayyad/Abbasid caliphates, Holy Roman Empire, Mongol, Ottoman (22) |
| Hebrew | Israel and Judah: united monarchy, Kingdom of Israel (Samaria), Kingdom of Judah, Babylonian exile, Persian period (Yehud), Hellenistic period, Hasmonean, Herodian, Roman Judaea, State of Israel (10) |
| Julian | Rome, Byzantium and the medieval West (6) |
| Gregorian | The modern world: Age of Discovery, Enlightenment, Industrial Revolution, United States, French Revolution, World Wars, Cold War (8) |
| Chinese | Dynasties from Xia (traditional) to the People's Republic (23) |
| Civil date | Rome… and the modern world together (14) |

Years are those the English Wikipedia article's infobox or lead gives (retrieved 2026-12-05,
each era cites its article); "c." where the article has it. Where the article gives no single
span (Renaissance, Reformation, British Empire) the era is left out rather than dated by guess.
Where an article gives two figures, the infobox is used and the alternative noted (Holy Roman
Empire 800 or 962; Roman Empire to 476 in the West). Colours: twelve saturated hues, each tested
at ≥ 4.5:1 against the white label text.

## 2. Bible people and events on the Hebrew band (`src/markers/characters.js`)

29 people — Adam to Terah (Genesis 5 and 11), Abraham, Isaac, Jacob, Joseph, Aaron, Moses,
Joshua, Saul (reign), David, Solomon (reign) — as gold bars, and the Bible events of the Seder
Olam reckoning as gold diamonds, on the Hebrew row of every timeline and under the overview's
Hebrew band. Years are Anno Mundi of the Seder Olam (Exodus AM 2448; Temple AM 2928), the count
the Hebrew calendar's year numbers follow; ages are the Masoretic text's, each with its verse
(Moses 80 at the Exodus, Ex 7:7, died at 120, Deut 34:7 → AM 2368–2488). The Hebrew detail page
lists them all. Marked as tradition: other chronologies (Ussher, early-date) place the same people
differently, and the Bible events band still offers all four.

Correction made on the way: Shem's birth is now AM 1558 from Genesis 11:10 ("an hundred years
old … two years after the flood"), not Noah's 500th year (Gen 5:32), which had given AM 1556.

## 3. Tests and results (2026-12-05)

| ID | Check | Result |
|---|---|---|
| T-ERA-01…04 | every band has eras; sourced spans; sourced years and "c."; lanes never overlap; white-on-colour contrast ≥ 4.5:1 | pass |
| T-PPL-01 | 29 people, ages from the text, Seder Olam years (Shem 1558–2158, Moses 2368–2488, David 2854–2924) | pass |
| T-MD-08 | overview at 1000 BC shows era bars on several bands and David on the Hebrew band | pass |
| T-MD-09 | Hebrew row shows Moses and the Exodus; the detail panel lists people and eras | pass |
| Node | 115 tests | pass |
| Browser | ui-smoke 20/20, master/detail 9/9, axe 0 violations on four pages | pass |

## 4. Revision 0.9.1 (2026-12-08, owner's request)

- **Chinese names.** The Chinese band shows each dynasty in traditional Chinese characters
  (夏, 商, 西周 … 清, 中華民國, 中華人民共和國), the same script as the band's 閏 leap-month mark.
  The English name stays in the tooltip, in the screen-reader label and, in small type, in the
  detail page's table. Dates and sources are unchanged.
- **Leaner tables.** The detail pages' era tables no longer have a Source column. One line under
  each table names the source (Wikipedia, retrieved 2026-12-05), and each era bar's tooltip still
  names its article. Every source stays in `src/markers/eras.js`, and T-ERA-01 still requires one.
- T-MD-08 now looks for 西周 rather than "Western Zhou". Node 115/115, ui-smoke 20/20,
  master/detail 9/9, axe 0 violations on four pages.
