# 20 — Overview (master) page, band detail pages, Hebrew appointed times

Requested by the owner on 2026-12-05, with a screenshot of the ChristianCalendarCodex timeline
page: keep that page's UI as the master view, show an exploded view of each band on its own page
(master/detail), and add every year's ritual Sabbaths to the Hebrew view "as the Hebrew calendar
is used by Israelites". On the follow-up questions the owner answered: abandon the Codex code
except that one master-view UI, and keep every calculation and record of this project exactly as
it is; mark the Leviticus 23 holy days plus the feast periods.

## 1. Pages

| Page | What it is |
|---|---|
| `v2/index.html` — **overview (master)** | The Codex timeline page's layout and stylesheet (`src/styles/master.css`, copied from the Codex repository with additions), driven by this project's engine (`src/ui/master.js`). Bands: Sabbath, Hebrew, Julian, Gregorian, Chinese — as in the Codex page — plus Civil date and 1844. Five ticks per band, scales day/week/month/year/century, Find by Sabbath number / Gregorian / Julian / Hebrew / Chinese / JDN, Selected-day table, conversion-details dialog with each calendar's certainty, the days-since-1844 counter, and "More views" |
| `v2/timeline.html?band=<id>` — **detail** | The existing zoomable timeline reduced to the Sabbath row, that band's row(s) and the markers, with the band's own panel below (`src/ui/band-panels.js`). Bands: sabbath, hebrew, julian, gregorian, chinese, civil, p1844, events, eclipses |
| `v2/timeline.html` — **full timeline** | The previous v2 home page, unchanged: every row together |

Band names on the overview (in the timeline and in the Selected-day table) link to the detail
pages. All pages share the `#j=<JDN>&z=<zoom>` address, so the selected day carries over. The
Julian row is drawn on the Julian detail page and on the overview; the full timeline keeps the
1844 row in its place (ADR-017).

Detail panels: Sabbath — every Sabbath of the Gregorian year with its number and any Hebrew rest
day on it; Hebrew — month grid (weekly Sabbaths numbered, appointed times marked) and the year's
appointed times table; Julian, Gregorian, Chinese — month grid with Sabbath numbers (Julian also
compares the nine Roman reconstructions for 45 BC – AD 4); Civil date — month grid in the chosen
region and the region switch table; 1844 — counter and both reckonings; Bible events — the full
list for a chronology; Eclipses — four before and after the selected day, solar and lunar, and the
recorded eclipses.

## 2. Codex code

Only the master page's markup structure and stylesheet were taken from ChristianCalendarCodex
(`v2/index.html`, `v2/timeline.css`). None of its TypeScript (chronology, calendars, conversion
tables) is used; every number on the page comes from this project's modules and is covered by its
tests. Labels follow the Codex page's format (for example "22 November 2026 CE",
"Month 10 · Day 27 · 2026").

## 3. Hebrew appointed times (`src/markers/hebrew-feasts.js`)

Leviticus 23 in the fixed (rabbinic) Hebrew calendar, as kept in the Land of Israel, one day each:

| Appointed time | Hebrew date | Kind |
|---|---|---|
| Feast of Trumpets | 1 Tishri | rest day |
| Day of Atonement | 10 Tishri | rest day |
| Feast of Tabernacles | 15–21 Tishri | period; first day a rest day |
| The Eighth Day | 22 Tishri | rest day |
| Passover | 14 Nisan | feast |
| Feast of Unleavened Bread | 15–21 Nisan | period; first and seventh days rest days |
| Firstfruits | 16 Nisan (rabbinic reading of Lev 23:11) | feast |
| Counting of the omer | 16 Nisan – 5 Sivan, 49 days | period |
| Feast of Weeks | 6 Sivan, the 50th day | rest day |

The seven rest days are the "ritual Sabbaths". Shown: ✦ on the overview's Hebrew ticks and a note
in the Selected-day table; a wine diamond above the Hebrew row of every timeline, every year (up to
350 in view, else omitted); the Hebrew detail page's grid and table, with the weekly Sabbath number
when a rest day falls on a Saturday. A Hebrew day begins at sunset on the evening before the civil
date. Not marked: Rosh Hashanah's second day (rabbinic, kept even in Israel) and the Diaspora
second days; the Karaite Sunday reading of Firstfruits is mentioned, not computed.

Verification: the seven rest days equal Hebcal's Israel calendar for 98 dates in 14 sample years
from 1844 to 2100 (`test/vectors/hebrew-feasts-hebcal.json`, retrieved 2026-12-05).

## 4. Tests and results (2026-12-05)

| ID | Check | Result |
|---|---|---|
| T-FEAST-01…04 | Hebcal vectors; seven rest days in order; Shavuot = 16 Nisan + 49; AM 5787 dates; queries | pass |
| T-MD-01 | overview reproduces the screenshot values for 5 Dec 2026 | pass |
| T-MD-02 | seven bands, each linking to its detail page with the same hash | pass |
| T-MD-03 | Find by Hebrew 1 Tishri 5787 → 12 Sep 2026, rest-day ✦, Feast of Trumpets named | pass |
| T-MD-04 | year scale steps whole Gregorian years and keeps the day of the month | pass |
| T-MD-05 | counter and 1844 band | pass |
| T-MD-06 | all nine detail pages render their panel and only their rows | pass |
| T-MD-07 | Hebrew detail: 12 appointed times, 7 rest days, 10 marked Tishri days, rest-day diamonds | pass |
| ui-smoke | the full timeline, 20 checks | 20/20 |
| axe-core | overview, full timeline, Hebrew detail, guide | 0 violations each |
| Node | 110 tests | pass |

Found and fixed while testing: month/year/century stepping on the overview kept the day of the
month only from the 28th on (it jumped to the 28th); the detail heading was outside the main
landmark; a view wider than the Hebrew calendar's whole range listed no rest days instead of
reporting "too many".
