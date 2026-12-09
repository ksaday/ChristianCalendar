# 15 — Architecture Decision Records

Format: Context · Decision · Consequences · Status. **All fourteen ADRs: Accepted 2026-11-11** (owner took every recommended default in doc 16).

## ADR-001 Keep the original app untouched; build v2 beside it around a shared core
**Context.** Rule 15 forbids altering the existing application; the baseline is the regression oracle; the new UI is a timeline, not a month grid.
**Decision.** Option C (doc 09 §1): `v2/` directory in the same repository; `core/` is pure and oracle-tested; original files byte-identical, enforced in CI.
**Consequences.** Two apps on one static host; some duplicated math (by design, as oracle vs implementation); zero regression risk to the baseline.

## ADR-002 BigInt for all day counts and indices; floor-division helpers
**Context.** `Number` is exact only to 2^53; the brief requires no numeric ceiling; JS `/` and `%` truncate toward zero.
**Decision.** `BigInt` throughout the core and adapters' integer paths; `floorDiv`/`floorMod` are the only division/modulo allowed on signed values; `Number` only at display when `isSafeInteger`.
**Consequences.** Slightly more verbose code (`n` suffixes); no precision bugs; ES2020 baseline (acceptable).

## ADR-003 Cycle convention: Sunday→Saturday, numbered by the Sabbath that ends it
**Context.** Every day needs exactly one cycle; the baseline has no rule; Genesis counts the seventh day as the end of the week.
**Decision.** `cycleOf(j) = floorDiv(j − A + 6, 7) + 1`; cycle n = [sabbathJdn(n) − 6, sabbathJdn(n)].
**Alternative kept documented.** Saturday→Friday (`floorDiv(j − A, 7) + 1`), one-line change.
**Consequences.** The number shown during the week equals the number of the coming Saturday; the baseline's "Next: Sabbath #N" countdown is consistent with it.

## ADR-004 Civil-day indexing in the core; religious sunset boundary as an optional layer
**Context.** The religious Sabbath runs Friday sunset to Saturday sunset and depends on location and date; the numbering must be location-free and deterministic.
**Decision.** Core and adapters work on whole JDN civil days. A Phase 5 layer may compute local sunset windows and display them as an "observance window" without altering indices. The baseline's "begins at sunset on Friday" sentence is retained as text.
**Consequences.** Determinism; no geolocation; a clearly separated extension.

## ADR-005 Hebrew adapter = fixed arithmetic calendar with certainty bands
**Context.** Only the calculated calendar is reconstructable by rule; observational-era dates are not.
**Decision.** Implement Dershowitz–Reingold's fixed calendar in BigInt; EXACT from 922 CE, CONVENTIONAL earlier, UNSUPPORTED below AM 1 and above AM 10,000; sunset caveat in the row legend.
**Consequences.** Honest labels; the anchor's Hebrew date is shown as calculated, not asserted.

## ADR-006 Chinese adapter = modern astronomical rules; UNSUPPORTED before 1645 in MVP
**Context.** Over a hundred historical Chinese calendar reforms; ICU/Intl are not historical authorities; reconstructions exist but carry licensing and uncertainty.
**Decision.** In-house D&R astronomical algorithm, UTC+8 (Beijing LMT before 1929), EXACT 1929–2100, APPROXIMATE 1645–1928 and 2101–2200, UNSUPPORTED otherwise; optional table-driven historical adapter in Phase 5 after a rights check.
**Consequences.** No fabricated dynastic dates; Chinese row is blank for the anchor era, which the UI explains.

## ADR-007 No framework; ES modules; SVG rendering; static hosting
**Context.** Rules 12–13; the baseline is plain HTML/CSS/JS; the visible tick count is small.
**Decision.** Vanilla ES modules without a build step; SVG rows; GitHub Pages or any static host; works from `file://`.
**Consequences.** Zero runtime dependencies; no bundler; code remains readable to the owner.

## ADR-008 Testing: `node:test` + seeded property tests + checked-in reference vectors
**Context.** Rule 16 and REQ-VER; no network in CI.
**Decision.** Built-in runner; `fast-check` as the only optional dev dependency (or an in-repo generator); vectors stored with URL and retrieval date; cross-engine runs.
**Consequences.** Reproducible; offline; provenance for every external number.

## ADR-009 Temporal and Intl are cross-checks, never sources of truth
**Context.** Temporal is not in stable Safari (late 2026); ICU calendars vary by engine and version and lack historical fidelity; neither supports BigInt.
**Decision.** Optional, skipped-when-absent comparison tests only.
**Consequences.** Determinism across browsers; one more set of tests to maintain.

## ADR-010 No Creation boundary in the engine; optional Tradition Markers
**Context.** Doc 08: no defensible absolute JDN; traditions differ by ~1,800 years.
**Decision.** Unbounded model; a separate, off-by-default markers module with INTERPRETATION labeling, built only after approval.
**Consequences.** Immutability of the anchor is not diluted by a second, weaker "axiom"; theological interest is served without false precision.

## ADR-011 Timeline coordinates in BigInt days; O(visible) tick planning via adapter `nextBoundary`
**Context.** Jumps of 10^12 cycles must not scan; calendar boundaries must be found arithmetically.
**Decision.** Viewport = [start, end] BigInt; pixel offsets from `(jdn − start)` converted to `Number` only within the viewport; every adapter exposes `nextBoundary(j, unit)`.
**Consequences.** Constant-time navigation; adapters carry one extra method.

## ADR-012 Day-of-week convention retained from the baseline
**Context.** Baseline: `JDN mod 7`, 0 = Monday … 5 = Saturday, 6 = Sunday; many references use `(JDN + 1) mod 7` with 0 = Sunday.
**Decision.** Keep the baseline convention in the core; provide `positionInCycle` (Sun = 1 … Sat = 7) for display.
**Consequences.** Regression tests compare directly; the Sunday-based form is a test oracle.

## ADR-013 Astronomical year numbering internally; era labels at presentation
**Context.** No historical year 0; conversion algorithms assume astronomical years.
**Decision.** Year 0 = 1 BC internally; `format` renders eras; "0" never printed.
**Consequences.** Clean arithmetic; one well-tested formatting rule.

## ADR-014 Certainty taxonomy is a fixed four-value enum (plus INTERPRETATION for markers only)
**Context.** Users must distinguish exact, conventional, approximate and unsupported labels at a glance.
**Decision.** Enum defined in `calendars/adapter.js`; every date carries one; markers may carry INTERPRETATION; UI legend fixed.
**Consequences.** Consistent vocabulary across docs, code and UI.

## ADR-015 Bible events and eclipses live in a separate markers layer; the events row is on by default
**Context.** On 2026-11-12 the owner approved Phase 5.2 (Tradition Markers) and 5.6 (eclipse rows) and asked for "dates or years from the Bible on the calendar, major ones like Adam, Noah, Moses", estimates included. A7/ADR-010 had made tradition markers off by default and placed them under `calendars/markers/`.
**Decision.** A new layer `src/markers/` holds four named chronological systems (Ussher, Seder Olam, early-date conservative, critical/historical), 52 events with a sourced dating per system, the Genesis 5/11 arithmetic, the NASA Five Millennium Canon reader, and 35 recorded eclipses. It may import core and calendars; `check-core` forbids nothing else from importing it and still bans Creation dates from core, calendars and timeline. Event positions are year bands or claimed days, certainty `INTERPRETATION` unless an external record fixes the day. The Bible events row is on by default, with the tradition styling, badge and tooltip disclaimer unchanged. Eclipse days are UT civil days with ΔT and its uncertainty shown. Design and results: doc 17.
**Consequences.** The engine is unchanged and every displayed event or eclipse can be deleted with its layer. The owner's request reverses the A7 default for presentation only; no event feeds the Sabbath count. The canon data adds about 1 MB, loaded only when an eclipse row is on.

## ADR-016 Civil date by region is a separate adapter; the Julian and Gregorian rows stay proleptic
**Context.** Roadmap 5.4 and 5.7, approved 2026-11-13. A region's switch to the Gregorian calendar, England's 25 March legal year, the Swedish calendar of 1700–1712 and the irregular Roman leap years of 45 BC – AD 8 change how a day was *written*, not which day it was.
**Decision.** `calendars/civil.js` builds an adapter per (region, reconstruction) that follows the existing adapter contract and is drawn as a "Civil date" row under the Gregorian row. The Julian and Gregorian adapters, their certainty rules and their tests are unchanged. Default region Rome; default reconstruction Bennett (2003), chosen as the most recent, not as a consensus. Design and tests: doc 18.
**Consequences.** Labels can skip (3–13 September 1752 in Britain) or repeat a number (24 February bis, 30 February 1712), but every JDN keeps exactly one civil label and the seven-day cycle is untouched. Date-line changes (Philippines 1844, Alaska 1867) are out of scope and recorded in doc 14.

## ADR-017 The Julian row is no longer drawn; an 1844 row takes its place
**Context.** On 2026-12-05 the owner asked to remove the Julian band if that loses nothing, and to show in its place the 2300-day reckoning that led to 22 October 1844, with a count of days since then and a user guide.
**Decision.** The timeline skips the Julian adapter's row. The Julian date stays in the cursor card, in Go to… and in the civil row before each region's switch; the adapter and its tests are unchanged. A new `markers/prophecy-1844.js` holds Miller's 1841 reckoning and the later Adventist one, each milestone with its quotation and source, and `since1844()` counts days and Sabbaths. The 1844 row, a counter strip and `guide.html` present them. Design: doc 19.
**Consequences.** The proleptic Julian date before 45 BC is visible only in the cursor card. Interpretation is labelled as such; no 1844 data feeds the Sabbath count.

## ADR-018 The site root opens v2; the original app is preserved under classic/
**Context.** After v2 was merged and published at /v2/ (2026-12-05), the owner chose to have the site root open the new calendar. ADR-001 had kept the four original files unchanged, with the root serving the original app.
**Decision.** The root `index.html` becomes a redirect to `v2/` that keeps any query and hash. The original `index.html`, `css/style.css` and `js/calendar.js` are copied byte-for-byte to `classic/`, where the original app runs unchanged. The root `css/`, `js/` and `README.md` are not touched. CI checks those and checks that each `classic/` file equals the original commit 6229702. v2's footer links to `classic/`.
**Consequences.** The baseline is still verifiably intact, at a new address. Old links to the root open v2, which has no use for the original app's parameters; the classic app remains one link away.

## ADR-019 Overview in the Codex page's layout; one detail page per band; Lev 23 appointed times
**Context.** On 2026-12-05 the owner chose the ChristianCalendarCodex timeline page as the preferred UI, asked for an exploded view of each band on its own page, and for every year's ritual Sabbaths in the Hebrew view; the Codex code is otherwise abandoned and this project's calculations kept exactly.
**Decision.** `v2/index.html` becomes the overview with the Codex markup and stylesheet, computed by this project's modules. `timeline.html` (the former home page) gains a band mode, `?band=<id>`, showing only that band's rows plus a detail panel. `markers/hebrew-feasts.js` computes the appointed times of Leviticus 23 from the Hebrew adapter. Design: doc 20.
**Consequences.** No Codex calculation code enters the project. The Julian row returns on the overview and its own detail page while the full timeline keeps the 1844 row in its place. The rest days are verified against Hebcal (Israel).

## ADR-020 Eras of world history on every band; Bible people and events on the Hebrew band
**Context.** On 2026-12-05 the owner asked for Bible events and characters in the Hebrew band and for nations or eras of world history, eye-catching, in each band.
**Decision.** `markers/eras.js` holds five sourced era sets (world empires, Israel and Judah, Rome and the medieval West, the modern world, Chinese dynasties) assigned per band; `markers/characters.js` holds 29 Bible people in Seder Olam years from the text's ages. Rows grow by lanes above their ticks; the overview shows lanes under each rail. Design: doc 21.
**Consequences.** Display only; nothing feeds the Sabbath count. Eras with no single sourced span are omitted. People are shown in one chronology (Seder Olam) on the Hebrew band, the one its year numbers follow.

## ADR-021 World calendars; the home page keeps four bands
**Context.** On 2026-12-09 the owner asked for bands of other known calendars and civilisations (Egyptian, Indian, Mesopotamian, Muslim were named as examples), and for the home page to show only the Sabbath, Hebrew, Gregorian and 1844 bands, with the others on a separate page linking to each band's detail page.
**Decision.** Five arithmetic calendars in `calendars/world.js` (Islamic tabular, Egyptian civil year in the Era of Nabonassar, Coptic, Indian national, Maya Long Count), built by `calendars/world-common.js` and kept out of the core `adapters` list so the full timeline, cycle view and lookup are unchanged; they are drawn on their detail pages and the new `world.html`, which shares `ui/master.js` (`<body data-page="world">`) and also carries the Julian, Chinese and civil-date bands plus the Sabbath band for reference. No Babylonian band: its months were observational, so day-by-day dates need reconstructed tables, not a rule. Four new sourced era sets (Islamic, Egypt, India, Mesoamerica). Design: doc 22.
**Consequences.** Display only; nothing feeds the Sabbath count. The Islamic, Coptic and Indian rules are checked day by day against ICU/CLDR (independent, built into Node); the Egyptian and Maya rules against their published epochs. The home page's search drops the Chinese mode (it is on the world page).

## ADR-022 Persian calendar; Babylonian calendar as a computed reconstruction
**Context.** On 2026-12-09 the owner asked to add the Persian and Babylonian calendars, after ADR-021 had left the Babylonian out because its months were observational.
**Decision.** Persian (Solar Hijri) by the 33-year arithmetic rule (`calendars/persian.js`), EXACT 1925–2100 where it is checked against the official astronomical Nowruz rule, CONVENTIONAL elsewhere. Babylonian (`calendars/babylonian.js`) for SE 1–386 (311 BC – AD 75/76): months start the day after the evening of computed first crescent visibility at Babylon (`calendars/astro.js`: Meeus Sun and Moon, Yallop q > +0.216), the 19-year intercalation pattern read from Parker & Dubberstein's data, every label APPROXIMATE. The month lengths are precomputed by `scripts/build-babylonian.mjs` into `calendars/babylonian-table.js` (computing them at load took about a second); a test recomputes and compares. Design: doc 23.
**Consequences.** The Babylonian band is a model, checked against 146 Parker & Dubberstein month starts (137 exact, 9 one day off); the P&D table itself was not downloaded into the app. Dates before 311 BC (irregular or unrecorded intercalation) are not given.
