# 19 — The 1844 row, the day counter and the user guide

Requested by the owner on 2026-12-05: remove the Julian band if that causes no problem; put an
"1844 band" in its place showing 22 October 1844 and the Bible time line William Miller used to
reach it; show how many days have passed since that day; and describe in a user guide how to
trace the date in the calendar.

## 1. Removing the Julian row

No representation is lost:

- The anchor's Julian date (4 April AD 33) is in the header, the cursor card and the civil row
  (default region Rome: Julian until 4 October 1582).
- The cursor card still lists the Julian date of every day, and Go to… still accepts Julian dates.
- The Julian adapter, its tests and the civil row's use of it are unchanged.

The one view that is gone is the proleptic Julian date *drawn on the timeline* before 45 BC, where
the civil row is unsupported and the Gregorian row is proleptic Gregorian. That date remains in
the cursor card. Decision recorded as ADR-017.

## 2. The 1844 row

Second row, where the Julian row was. It shows:

- **Spans** as tinted brackets: the 2300 prophetic days read as years (Dan 8:14), from the decree
  year 457 BC to 22 October 1844; and the first 490 years, the seventy weeks (Dan 9:24), dashed.
- **Milestones** of one of two reckonings, chosen in Rows → Reckoning:

| Step | William Miller (1841) — default | Seventh-day Adventist (E. G. White, 1888) |
|---|---|---|
| Start | 457 BC, decree of Artaxerxes (Ezra 7) | autumn 457 BC |
| 69 weeks | — | autumn AD 27, baptism |
| Cross | AD 33, ending the 70 weeks ("he being 33 when he died, added to 457, will make 490 years") | AD 31, midst of the week |
| End of 70 weeks | AD 33 | AD 34 |
| End of 2300 | 2300 − 457 = 1843: the Jewish year 21 Mar 1843 – 21 Mar 1844 | 1844 (1810 years from AD 34), autumn |
| Both | 18 Apr 1844 (Karaite spring date); 12 Aug 1844 Snow's seventh-month message at Exeter; 23 Sep 1844 rabbinic Day of Atonement (computed: 10 Tishri 5605); **22 Oct 1844**, the tenth day of the seventh month by Karaite reckoning; 23 Oct 1844 Edson's insight (interpretation) | same |

Miller's own chain ends the seventy weeks at the cross in AD 33, in the week of Sabbath #1. The
AD 27/31/34 milestones are the later Adventist form, not Miller's; the row says which is which.

- **Right badge**: "day N", the days from 22 October 1844 to today.
- Every milestone's tooltip gives its quotation or figure, Bible reference and source, and its
  distance in days from 22 October 1844.

Facts, verified:

| Fact | Value | How |
|---|---|---|
| 22 October 1844 | Tuesday, JDN 2,394,862, cycle #94,524; its week ends on Sabbath #94,524 (Sat 26 Oct 1844) | core arithmetic |
| Rabbinic Day of Atonement 1844 | Monday 23 September 1844 (10 Tishri 5605), 29 days earlier | fixed Hebrew calendar |
| Hebrew date of 22 October 1844 | 9 Marheshvan 5605 (rabbinic) | fixed Hebrew calendar |
| 457 BC + 2300 years | 1843 by Miller's subtraction; 1844 counting full years with no year 0 | arithmetic |

Meaning is labelled as interpretation: the calendar states the dates and day counts; that
22 October 1844 marks Christ's entry into the Most Holy Place of the heavenly sanctuary to begin
its cleansing is presented as the Seventh-day Adventist understanding (Lev 16; Heb 8–9;
Fundamental Belief 24).

## 3. The day counter

A strip under the toolbar shows "N days since Tuesday, 22 October 1844", with whole weeks, the
remainder, and the Sabbaths since (from Sabbath #94,524). N = today's JDN − 2,394,862 by the
device's date; 23 October 1844 is day 1. The cursor card shows the same count for the cursor day,
signed, and the 1844 row's badge repeats today's count.

## 4. The user guide

`v2/guide.html`, linked from the toolbar ("Guide"), the counter strip, the cursor card and the
footer. Sections: what the calendar shows; moving around; the rows; certainty labels; **Tracing
22 October 1844** (the texts, the two reckonings side by side, why 1843 became 1844, eight steps
each with a link that opens the calendar on the right day and zoom, and what is asserted versus
interpreted); counting the days; sources.

## 5. Sources

- William Miller, *Evidence from Scripture and History of the Second Coming of Christ, about the
  Year 1843* (Boston, 1841), Lectures III–IV (archive.org `evidencefromscr01millgoog`).
- Ellen G. White, *The Great Controversy* (1911 ed.), ch. 18, pp. 326–329 (Project Gutenberg 25833).
- Wikipedia: "Great Disappointment", "Millerism", "William Miller (preacher)", "Samuel S. Snow",
  "Hiram Edson", "Investigative judgment", "Day-year principle" (retrieved 2026-12-05).

## 6. Tests and results (2026-12-05)

| ID | Check | Result |
|---|---|---|
| T-1844-01…06 | dates, rabbinic Atonement, 2300 arithmetic, milestone sources, day and Sabbath counts, Julian row absent and guide links | pass |
| T-UI-21 | no Julian row; 1844 row second; 22 Oct 1844 is the key mark; card text | pass |
| T-UI-22 | counter strip = today's JDN − 2,394,862; row badge agrees | pass |
| axe-core | calendar and guide | 0 violations each |
| Node suite | 106/106 | pass |
