# 22 — World calendars and the two overview pages

Owner's request (2026-12-09): add bands for other known calendars and civilisations
("Egyptian, Indian, Mesopotamian(?), or Muslim(?) etc., if you think it's appropriate"), and
show only the Sabbath, Hebrew, Gregorian and 1844 bands on the home page, with the other bands
on a separate page that links to each band's detail page. Decision record: ADR-021.

## 1. Pages

| Page | Bands |
|---|---|
| `index.html` (home) | Sabbath, Hebrew, Gregorian, 1844 |
| `world.html` (World calendars) | Sabbath (reference), Julian, Chinese, Civil date, Islamic, Egyptian, Coptic, Indian, Maya |

Both pages run `src/ui/master.js`; `world.html` is the home page's markup with
`<body data-page="world">`. Each band name opens `timeline.html?band=<id>`; a world band's
detail page links back to `world.html`. The full timeline (`timeline.html`) is unchanged.

## 2. Calendars chosen

Only calendars that are **rules** were added, so every date is computed, never looked up.

| Band | Rule | Epoch (JDN) | Certainty | Sources |
|---|---|---|---|---|
| Islamic | tabular Hijri: months 30/29, leap years 2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29 of 30 | 16 Jul 622 Julian (1,948,440) | APPROXIMATE: observed months begin with the crescent sighting or a national calendar | Reingold & Dershowitz; Wikipedia "Tabular Islamic calendar" (2026-12-09); ICU islamic-civil |
| Egyptian | 12 × 30 days + 5 epagomenal, no leap day; Era of Nabonassar (NE) | 26 Feb 747 BC Julian (1,448,638) | CONVENTIONAL: Egyptians dated by regnal years; the era is the astronomers' | Reingold & Dershowitz; Wikipedia "Ancient Egyptian calendar", "Nabonassar" ("an era beginning at noon on 26 February 747 BC") |
| Coptic | Egyptian months, 6th epagomenal day when year mod 4 = 3; Era of the Martyrs (AM) | 29 Aug 284 Julian (1,825,030) | CONVENTIONAL | Wikipedia "Coptic calendar"; ICU coptic |
| Indian | national calendar: 1 Chaitra = 22 Mar (21 Mar in a Gregorian leap year); Chaitra 30/31, Vaisakha–Bhadra 31, Asvina–Phalguna 30; Saka = Gregorian − 78 | 1 Chaitra 1 Saka | EXACT from 22 Mar 1957 (official adoption), CONVENTIONAL before | Wikipedia "Indian national calendar"; ICU indian |
| Maya | Long Count, Tzolkʼin, Haabʼ; GMT correlation | 584,283 = 13.0.0.0.0 4 Ajaw 8 Kumkʼu, 11 Aug 3114 BC proleptic Gregorian | CONVENTIONAL: other correlations shift every date | Wikipedia "Mesoamerican Long Count calendar"; Reingold & Dershowitz |

Month names for the Islamic, Coptic and Indian calendars are Unicode CLDR's (as ICU prints
them); the Egyptian names are the Greek forms (Thoth … Mesore); the Maya names follow the
modern orthography. Before each epoch a calendar has no date (UNSUPPORTED).

**Not added at first** (both added later, doc 23). *Babylonian*: months began with the observed crescent and had no fixed
length (Wikipedia "Babylonian calendar": "Until the 5th century BCE, the calendar was fully
observational"), so day-by-day dates need reconstructed tables; Babylon appears as eras and
through the Era of Nabonassar. *Persian (Solar Hijri)* and India's *traditional lunisolar
calendars*: their official forms are astronomical; possible later work.

The Maya adapter's fields are tun count / winal + 1 / kʼin + 1, so the shared tick and grid
code can step it; labels use the Long Count. Inscriptions write the era base 13.0.0.0.0; the
adapter prints it 0.0.0.0.0, and 13.0.0.0.0 is 21 December 2012.

## 3. Eras (retrieved 2026-12-09, infobox years)

- **Islamic**: Rashidun 632–661, Umayyad 661–750, Abbasid 750–1258, Fatimid 909–1171, Mamluk 1250–1517, Ottoman c. 1299–1922, Safavid 1501–1736, Mughal 1526–1857.
- **Egypt** (Egyptian and Coptic bands): Early Dynastic c. 3150–c. 2686 BC, Old Kingdom c. 2686–c. 2181, First Intermediate c. 2181–c. 2055, Middle Kingdom c. 2055–c. 1650, Second Intermediate c. 1700–1550, New Kingdom c. 1570–c. 1069, Third Intermediate c. 1077–c. 664, Late Period 664–332, Ptolemaic 305–30 BC, Roman Egypt 30 BC–AD 646 (the lead says 642), Fatimid, Mamluk.
- **India**: Indus Valley c. 3300–c. 1300 BCE, Vedic c. 1500–c. 500 BCE, Maurya c. 321–185 BCE, Kushan 30–375, Gupta c. 240–c. 579, Delhi Sultanate 1206–1526, Mughal 1526–1857, Company rule 1757–1858, British Raj 1858–1947, Republic of India 1947–.
- **Mesoamerica**: Maya Preclassic c. 2000 BC–250, Olmecs c. 1200–c. 400 BC, Teotihuacan c. 100 BCE–c. 750 CE, Maya Classic c. 250–c. 900, Maya Postclassic c. 950–c. 1539, Aztec Empire 1428–1521.

The Chola dynasty and al-Andalus are omitted: the articles read gave no single span.

## 4. Tests and results (2026-12-09)

| ID | Check | Result |
|---|---|---|
| T-WC-01 | Islamic = ICU islamic-civil every day, AH 1 to AD 2200 (over 500,000 days) | pass |
| T-WC-02 | Coptic = ICU coptic every day, 284 to 2200; CLDR month names | pass |
| T-WC-03 | Indian = ICU indian every day, 1957 to 2200; 22 Mar 1957 = 1 Chaitra 1879 | pass |
| T-WC-04 | Egyptian epoch and 365-day drift (1 Thoth NE 5 = 25 Feb 743 BC) | pass |
| T-WC-05 | Maya: 584,283 = 4 Ajaw 8 Kumkʼu; 21 Dec 2012 = 13.0.0.0.0 4 Ajaw 3 Kʼankʼin; 52-year round | pass |
| T-WC-06 | round trips, range ends, month and year boundaries | pass |
| T-MD-01…10 | home shows four bands; world page nine; detail pages for all fourteen bands; Maya search | pass |
| Node | 121 tests | pass |
| Browser | ui-smoke 20/20, master/detail 10/10, axe 0 violations on five pages | pass |
