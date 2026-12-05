# Sabbath Calendar v2

This directory holds the second-generation Sabbath Calendar, which the site root now opens. The original application is the reference implementation; it is preserved byte-for-byte in `../classic/` (ADR-018) and is never modified (design package:
`../docs/sabbath-calendar-v2/`, approved 2026-11-11).

Open `index.html` (served over HTTP or from a static host; ES modules need a server for `file://` in some browsers). Phases 1–4 of the roadmap are implemented; see `test/reports/phase4-verification.md`. Phase 5 adds a Bible-events row (four chronological systems, 52 events, each dating sourced) and calculated and recorded eclipse rows from the NASA Five Millennium Canon; see `../docs/sabbath-calendar-v2/17-PHASE5-EVENTS-AND-ECLIPSES.md`. A civil-date row shows how each day was written in a chosen region (30 regions, with each one's switch to the Gregorian calendar, and nine reconstructions of the Roman leap years of 45 BC – AD 8); see `../docs/sabbath-calendar-v2/18-PHASE5-CIVIL-CALENDAR.md`. The 1844 row (in place of the former Julian row) traces the 2300 days of Daniel 8:14 to 22 October 1844 with a running count of days since; `guide.html` is the user guide (doc 19). The overview links each band to its own detail page, and the Hebrew band marks the appointed times of Leviticus 23 every year (doc 20). Every band shows coloured eras of world history, and the Hebrew band the people and events of the Bible (doc 21).

## Contents

```
v2/
├── index.html                    overview (master): the Codex-style timeline page on this engine
├── timeline.html                 full timeline; ?band=<id> is a band's detail page
├── guide.html                    user guide, including how to trace 22 October 1844
├── src/core/                     Chronology Core (BigInt): bigint-math, chronology, invariants
├── src/calendars/                adapters: gregorian, julian, hebrew, chinese/ (astronomy + rules), civil (date as written by region), registry
├── src/timeline/                 pure timeline model: zoom ladder, O(visible) ticks, cursor, URL state, Sabbath-row rules
├── src/markers/                  Phase 5: Bible-event systems and datings, Genesis arithmetic, eclipse canon reader, recorded eclipses
├── data/eclipses/                NASA canon as compact JSON (solar.json, lunar.json) + PROVENANCE.md
├── src/ui/                       DOM: app wiring, SVG rows, cursor card, cycle view, go-to dialog, format
├── src/styles/v2.css             stylesheet (baseline palette)
├── test/                         node:test suites, reference vectors with provenance, browser self-test page
├── scripts/check-core.mjs        layer/purity check (imports, forbidden identifiers, literals)
├── scripts/build-eclipses.mjs    rebuilds data/eclipses/ from the NASA raw files
├── scripts/cross-engine.sh       core invariant digest in every JS engine on the machine (Node, jsc, Chrome, Firefox)
├── scripts/export-sample.mjs + scripts/independent-recompute.py   Phase 4 independent recomputation (Python, no v2 code)
└── test/browser/                 invariants.html (cross-engine), ui-smoke.html (T-UI checks), a11y.html (axe-core)
```

## Running

```bash
cd v2
npm install          # fast-check only (dev dependency for property tests)
npm run verify       # core purity check + baseline diff guard + all tests
npm run check:browser  # UI smoke harness + axe-core in headless Chrome (needs Chrome or Chromium)
```

No runtime dependencies. No network access is needed or used by any test.

## The contract

```
ANCHOR_JDN = 1733205           Sabbath #1 = Saturday, 4 April AD 33 (Julian)
SabbathJDN(n) = ANCHOR_JDN + 7 × (n − 1)     for every integer n (…, −1, 0, 1, 2, …)
Cycle n = [SabbathJDN(n) − 6, SabbathJDN(n)]  Sunday → Saturday, ending on Sabbath n
dayOfWeek(JDN) = floorMod(JDN, 7)            0 = Monday … 5 = Saturday, 6 = Sunday
```

All inputs may be `bigint`, safe-integer `number`, or decimal strings (optionally signed with
`-` or `−`, thousands separators tolerated). All outputs that are day counts or indices are `bigint`.
