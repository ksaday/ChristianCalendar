# 23 — Persian and Babylonian calendars

Owner's request (2026-12-09): "add Persian and Babylonian calendars too". Decision: ADR-022.
Both appear on `world.html` and have detail pages (`timeline.html?band=persian|babylonian`).

## 1. Persian (Solar Hijri) — `src/calendars/persian.js`

- **Official rule** (Wikipedia "Solar Hijri calendar", retrieved 2026-12-09): the year begins on the
  day of the March equinox "if the exact moment … occurs before noon (Tehran time)", otherwise the
  next day; "Iranian calendars" gives the meridian of Tehran as 52.5°E. Months: 31 × 6, 30 × 5,
  Esfand 29/30. Legally adopted 31 March 1925.
- **Implemented rule**: the 33-year arithmetic cycle (leap when (25y + 11) mod 33 < 8), epoch
  JDN 1,948,320 (18 March 622 Julian) as in ICU. Wikipedia gives the epoch equinox as "March 19,
  622 CE"; years before 1925 are proleptic either way.
- **Checks**: equal to ICU `persian` every day from AP 1 to AD 2100 (T-PB-01; ICU applies
  corrections from 2124 on). Nowruz equal to the astronomical rule computed with Meeus's Sun for
  every year 1925–2100 except five where the equinox is within 20 minutes of noon and the Sun model
  cannot decide: 1930, 1963, 1992, 2025, 2091 (T-PB-02). 1 Farvardin 1403 = 20 March 2024 and
  1404 = 21 March 2025 (T-PB-01).
- **Certainty**: EXACT 21 March 1925 – 20 March 2101, CONVENTIONAL elsewhere. The 1975–1978
  Imperial year numbering (the two Wikipedia articles disagree on its dates) is not shown.
- **Eras** (Wikipedia infoboxes, 2026-12-09): Median kingdom c. 678–c. 550 BCE, Achaemenid
  550–330 BC, Seleucid 312–63 BC, Parthian 247 BC–224 AD, Sasanian 224–651, the caliphates,
  Safavid 1501–1736, Afsharid 1736–1796, Zand 1751–1794, Qajar 1789–1925, Pahlavi 1925–1979,
  Islamic Republic 1979–.

## 2. Babylonian — `src/calendars/babylonian.js`, `astro.js`, `babylonian-table.js`

- **What the calendar was** (Wikipedia "Babylonian calendar"): months began when "a new crescent
  moon was first sighted … low on the western horizon at sunset"; "the calendar never used a
  specified number of days in any month"; a regular 19-year cycle of intercalation from about
  500 BC (van Gent: "after about 500 BCE a regular intercalation scheme … was adopted").
- **Range**: Seleucid Era 1–386, from 1 Nisānu SE 1 = 3 April 311 BC (Wikipedia "Seleucid era";
  Parker & Dubberstein) to the end of SE 386 (AD 76), the end of Parker & Dubberstein's tables.
  Year numbers before the Seleucid Era were regnal, and are not modelled.
- **Intercalation**: from the Parker & Dubberstein data digitised by R. H. van Gent: SE year
  mod 19 = 1, 4, 7, 9, 12, 15 → Addaru II; = 18 → Ulūlu II (seven leap years in 19; Ulūlu II in
  the 17th year of the cycle, as Wikipedia says).
- **Month starts**: for each lunation, the first evening at Babylon (32.54°N, 44.42°E) when
  Yallop's q > +0.216 (zone A, "easily visible"), computed at the best time (sunset + 4/9 of the
  lag) with Meeus's low-accuracy Sun, the main terms of his Moon, and the Espenak–Meeus ΔT; day 1
  is the next day. A month is never longer than 30 days (2 of 4,774 months were capped). The
  threshold was chosen to reproduce 21 sourced 1 Nisānu dates and then checked on 125 further
  month starts it was not tuned on (116 exact, 9 one day off) — in line with van Gent's own
  comparison of two crescent criteria (about 92% agreement).
- **Precomputation**: the 4,774 month lengths are written by `scripts/build-babylonian.mjs` into
  `babylonian-table.js` ('0' = 29 days, '1' = 30); T-PB-06 recomputes and compares.
- **Certainty**: APPROXIMATE everywhere — a reconstruction; actual months depended on sightings
  and weather.
- **Eras**: Sumer c. 3300–c. 1900 BC, Akkadian c. 2330–c. 2150, Ur III c. 2112–c. 2004, Old
  Babylonian c. 1894–c. 1595, Kassite c. 1531–c. 1155 (the article's lead), Neo-Assyrian 911–609,
  Neo-Babylonian 626–539, Achaemenid, Seleucid, Parthian.

## 3. Tests (2026-12-09)

| ID | Check | Result |
|---|---|---|
| T-PB-01 | Persian = ICU every day, AP 1 – AD 2100; CLDR month names; Nowruz 2024, 2025 | pass |
| T-PB-02 | arithmetic Nowruz = astronomical rule 1925–2100 (5 undecidable years skipped) | pass |
| T-PB-03 | Babylonian intercalation pattern; 1 Nisānu SE 1 = 3 April 311 BC; range ends SE 386 | pass |
| T-PB-04 | 146 Parker & Dubberstein month starts: all within 1 day, 137 exact | pass |
| T-PB-05 | months 29/30 days, years 12/13 months, round trips | pass |
| T-PB-06 | generated table = fresh computation | pass |
| T-MD-06, T-MD-10 | detail pages for 16 bands; world page with 11 bands; Persian date; Babylonian search | pass |
| Node / browser | 127 tests; ui-smoke 20/20, master/detail 10/10, axe 0 on five pages | pass |
