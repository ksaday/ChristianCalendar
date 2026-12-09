/* ============================================================
   Sabbath Calendar v2 — calendars/astro.js
   Low-precision Sun and Moon for the Babylonian reconstruction
   (doc 23): first visibility of the lunar crescent at Babylon.
   Formulas: J. Meeus, Astronomical Algorithms (2nd ed., 1998),
   ch. 13 (coordinates), 25 (Sun, low accuracy), 47 (Moon, main
   periodic terms), 49 (mean new moon); ΔT polynomial for
   −500…+500 by Espenak & Meeus (NASA); crescent criterion
   B. D. Yallop, "A Method for Predicting the First Sighting of
   the New Crescent Moon", NAO Technical Note 69 (1997).
   Accuracy: Moon ≈ 0.1–0.3°, which is why every Babylonian date
   built on this is APPROXIMATE (± 1 day).
   Floating point (JD numbers); pure.
   ============================================================ */

const D2R = Math.PI / 180;
const sin = (d) => Math.sin(d * D2R), cos = (d) => Math.cos(d * D2R);
const norm = (d) => ((d % 360) + 360) % 360;

/** ΔT = TD − UT in seconds, Espenak & Meeus polynomial for years −500 … +500. */
export function deltaT(year) {
  if (year < -500 || year > 500) { const u = (year - 1820) / 100; return -20 + 32 * u * u; }
  const u = year / 100;
  return 10583.6 - 1014.41 * u + 33.78311 * u ** 2 - 5.952053 * u ** 3 - 0.1798452 * u ** 4 + 0.022174192 * u ** 5 + 0.0090316521 * u ** 6;
}
const yearOfJd = (jd) => (jd - 1721058.5) / 365.25;   // rough astronomical year, enough for ΔT

/** Apparent geocentric ecliptic longitude of the Sun (degrees), Meeus ch. 25 low accuracy. */
function sunLongitude(T) {
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sin(M) + (0.019993 - 0.000101 * T) * sin(2 * M) + 0.000289 * sin(3 * M);
  const omega = 125.04 - 1934.136 * T;
  return norm(L0 + C - 0.00569 - 0.00478 * sin(omega));
}

/** Geocentric ecliptic longitude, latitude (degrees) and distance (km) of the Moon, Meeus ch. 47 main terms. */
function moonPosition(T) {
  const Lp = 218.3164477 + 481267.88123421 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const M = 357.5291092 + 35999.0502909 * T;
  const Mp = 134.9633964 + 477198.8675055 * T;
  const F = 93.2720950 + 483202.0175233 * T;
  const lon = Lp + 6.288774 * sin(Mp) + 1.274027 * sin(2 * D - Mp) + 0.658314 * sin(2 * D) + 0.213618 * sin(2 * Mp)
    - 0.185116 * sin(M) - 0.114332 * sin(2 * F) + 0.058793 * sin(2 * D - 2 * Mp) + 0.057066 * sin(2 * D - M - Mp)
    + 0.053322 * sin(2 * D + Mp) + 0.045758 * sin(2 * D - M) - 0.040923 * sin(M - Mp) - 0.034720 * sin(D)
    - 0.030383 * sin(M + Mp) + 0.015327 * sin(2 * D - 2 * F) - 0.012528 * sin(Mp + 2 * F) + 0.010980 * sin(Mp - 2 * F)
    + 0.010675 * sin(4 * D - Mp) + 0.010034 * sin(3 * Mp) + 0.008548 * sin(4 * D - 2 * Mp);
  const lat = 5.128122 * sin(F) + 0.280602 * sin(Mp + F) + 0.277693 * sin(Mp - F) + 0.173237 * sin(2 * D - F)
    + 0.055413 * sin(2 * D - Mp + F) + 0.046271 * sin(2 * D - Mp - F) + 0.032573 * sin(2 * D + F) + 0.017198 * sin(2 * Mp + F);
  const dist = 385000.56 - 20905.355 * cos(Mp) - 3699.111 * cos(2 * D - Mp) - 2955.968 * cos(2 * D) - 569.925 * cos(2 * Mp)
    + 246.158 * cos(2 * D - 2 * Mp) - 204.586 * cos(2 * D - M) - 170.733 * cos(2 * D + Mp) - 152.138 * cos(2 * D - M - Mp);
  return { lon: norm(lon), lat, dist };
}

function toEquatorial(lon, lat, T) {
  const eps = 23.439291 - 0.0130042 * T;
  const ra = Math.atan2(sin(lon) * cos(eps) - Math.tan(lat * D2R) * sin(eps), cos(lon)) / D2R;
  const dec = Math.asin(sin(lat) * cos(eps) + cos(lat) * sin(eps) * sin(lon)) / D2R;
  return { ra: norm(ra), dec };
}

/** Altitude (degrees, geocentric, airless) of a body at JD (UT) for a site. */
function altitude(ra, dec, jdUT, site) {
  const gmst = norm(280.46061837 + 360.98564736629 * (jdUT - 2451545));
  const H = gmst + site.lon - ra;
  return Math.asin(sin(site.lat) * sin(dec) + cos(site.lat) * cos(dec) * cos(H)) / D2R;
}

/** Sun and Moon at JD (UT): longitudes, altitudes, Moon parallax (degrees). */
export function sky(jdUT, site) {
  const T = (jdUT + deltaT(yearOfJd(jdUT)) / 86400 - 2451545) / 36525;
  const sl = sunLongitude(T), sunEq = toEquatorial(sl, 0, T);
  const m = moonPosition(T), moonEq = toEquatorial(m.lon, m.lat, T);
  return {
    sunLon: sl, moonLon: m.lon, moonLat: m.lat,
    sunAlt: altitude(sunEq.ra, sunEq.dec, jdUT, site),
    moonAlt: altitude(moonEq.ra, moonEq.dec, jdUT, site),
    parallax: Math.asin(6378.14 / m.dist) / D2R,
  };
}

/** First JD in [a, b] where f changes sign (f(a) > 0 ≥ f(b)), by bisection; null if no crossing. */
function crossing(f, a, b) {
  let fa = f(a);
  const fb = f(b);
  if (!(fa > 0 && fb <= 0)) return null;
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2, fm = f(m); if (fm > 0) { a = m; fa = fm; } else b = m; }
  return (a + b) / 2;
}

/**
 * Yallop's q for the evening of the civil day whose noon (local) is near jdNoonUT.
 * @returns {{q: number, lagMin: number} | null} null when the Sun or Moon does not set, or the Moon sets first
 */
export function crescentQ(jdNoonUT, site) {
  const sunset = crossing((t) => sky(t, site).sunAlt + 0.8333, jdNoonUT, jdNoonUT + 0.4);
  if (sunset === null) return null;
  const moonset = crossing((t) => { const s = sky(t, site); return s.moonAlt - (0.7275 * s.parallax - 0.5667); }, sunset, sunset + 0.25);
  if (moonset === null) return null;
  const lag = moonset - sunset, tb = sunset + (4 / 9) * lag;
  const s = sky(tb, site);
  const elong = Math.acos(cos(s.moonLat) * cos(s.moonLon - s.sunLon)) / D2R;              // ARCL
  if (norm(s.moonLon - s.sunLon) > 180) return null;                                       // Moon still west of the Sun: before conjunction
  const arcv = s.moonAlt - s.sunAlt;                                                        // geocentric, airless
  const sdTopo = 0.27245 * s.parallax * 60 * (1 + sin(s.moonAlt) * sin(s.parallax));      // arc minutes
  const W = sdTopo * (1 - cos(elong));
  const q = (arcv - (11.8371 - 6.3226 * W + 0.7319 * W * W - 0.1018 * W ** 3)) / 10;
  return { q, lagMin: lag * 1440 };
}

/** JDE of the mean new moon with lunation number k (k = 0 near 6 January 2000), Meeus ch. 49 without periodic terms. */
export function meanNewMoon(k) {
  const T = k / 1236.85;
  return 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3;
}
