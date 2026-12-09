/* ============================================================
   Sabbath Calendar v2 — calendars/world-common.js
   A small factory for the world-calendar adapters (doc 22):
   arithmetic calendars that start at an epoch, with whole
   months of known length. Each adapter supplies jdnOf/dateOf,
   its month lengths and its own support rule; the factory adds
   range checks, validation and month/year boundaries.
   Pure: imports only ../core and sibling files.
   ============================================================ */

import { toBigInt } from '../core/bigint-math.js';
import { unsupported, support, Certainty, CalendarDateError, assertAdapter } from './adapter.js';

/**
 * @param {{
 *   id: string, name: string, variant: string, sourceId: string,
 *   minYear: bigint, maxYear: bigint, months: (y: bigint) => number,
 *   daysInMonth: (y: bigint, m: number) => number,
 *   jdnOf: (y: bigint, m: number, d: number) => bigint,
 *   dateOf: (j: bigint) => {year: bigint, month: number, day: number, extras?: object},
 *   supportOf: (j: bigint) => {certainty: string, reason: string},
 *   format: (d: object) => string, monthShort: (d: object) => string, yearShort: (d: object) => string,
 *   dayShort?: (d: object) => string, fields: object[], extra?: object
 * }} spec
 */
export function makeWorldAdapter(spec) {
  const MIN_JDN = spec.jdnOf(spec.minYear, 1, 1);
  const lastMonth = spec.months(spec.maxYear);
  const MAX_JDN = spec.jdnOf(spec.maxYear, lastMonth, spec.daysInMonth(spec.maxYear, lastMonth));
  const RANGE = `outside the ${spec.name} calendar's range (year ${spec.minYear} to ${spec.maxYear})`;

  function fromJdn(jdn) {
    const j = toBigInt(jdn, 'jdn');
    if (j < MIN_JDN || j > MAX_JDN) return unsupported(j < MIN_JDN ? `before the ${spec.name} epoch` : RANGE);
    const d = spec.dateOf(j);
    return Object.freeze({ calendarId: spec.id, ...d, extras: Object.freeze(d.extras || {}) });
  }

  function validate(date) {
    if (date.calendarId !== undefined && date.calendarId !== spec.id) throw new CalendarDateError(`expected a ${spec.id} date, got ${date.calendarId}`);
    const year = toBigInt(date.year, 'year'), month = Number(date.month), day = Number(date.day);
    const mm = spec.months(year);
    if (!Number.isInteger(month) || month < 1 || month > mm) throw new CalendarDateError(`month must be 1..${mm}, got ${date.month}`);
    const dim = spec.daysInMonth(year, month);
    if (!Number.isInteger(day) || day < 1 || day > dim) throw new CalendarDateError(`day must be 1..${dim} for month ${month}, got ${date.day}`);
    return { year, month, day };
  }

  function toJdn(date) {
    const { year, month, day } = validate(date);
    if (year < spec.minYear || year > spec.maxYear) return unsupported(RANGE);
    return spec.jdnOf(year, month, day);
  }

  function supportOf(jdn) {
    const j = toBigInt(jdn, 'jdn');
    if (j < MIN_JDN) return support(Certainty.UNSUPPORTED, `before the ${spec.name} epoch: no date in this calendar`, spec.sourceId);
    if (j > MAX_JDN) return support(Certainty.UNSUPPORTED, RANGE, spec.sourceId);
    const s = spec.supportOf(j);
    return support(s.certainty, s.reason, spec.sourceId);
  }

  function nextBoundary(jdn, unit) {
    const d = fromJdn(toBigInt(jdn, 'jdn'));
    if (d.unsupported) return d;
    if (unit === 'year') return d.year + 1n > spec.maxYear ? unsupported(RANGE) : spec.jdnOf(d.year + 1n, 1, 1);
    if (unit === 'month') {
      if (d.month < spec.months(d.year)) return spec.jdnOf(d.year, d.month + 1, 1);
      return d.year + 1n > spec.maxYear ? unsupported(RANGE) : spec.jdnOf(d.year + 1n, 1, 1);
    }
    throw new TypeError(`unknown unit ${unit}`);
  }

  return assertAdapter(Object.freeze({
    id: spec.id,
    name: spec.name,
    variant: spec.variant,
    mathRange: Object.freeze({ minJdn: MIN_JDN, maxJdn: MAX_JDN }),
    fields: Object.freeze(spec.fields),
    fromJdn,
    toJdn,
    support: supportOf,
    format: (d) => spec.format(d),
    nextBoundary,
    monthShort: spec.monthShort,
    yearShort: spec.yearShort,
    dayShort: spec.dayShort,
    daysInMonth: spec.daysInMonth,
    monthsInYear: spec.months,
    ...(spec.extra || {}),
  }));
}
