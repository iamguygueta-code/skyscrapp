/* ===== Astro engine (Schlyter-style elements, tropical, geocentric) ===== */
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const norm = x => ((x % 360) + 360) % 360;
const sind = x => Math.sin(x * RAD), cosd = x => Math.cos(x * RAD);
const atan2d = (y, x) => Math.atan2(y, x) * DEG;

function jdFromUTC(ms) { return ms / 86400000 + 2440587.5; }

function kepler(M, e) {
  let E = M + DEG * e * sind(M) * (1 + e * cosd(M));
  for (let k = 0; k < 30; k++) {
    const dE = (E - DEG * e * sind(E) - M) / (1 - e * cosd(E));
    E -= dE; if (Math.abs(dE) < 1e-7) break;
  }
  return E;
}

function orbit(el) {
  const E = kepler(norm(el.M), el.e);
  const xv = el.a * (cosd(E) - el.e), yv = el.a * Math.sqrt(1 - el.e * el.e) * sind(E);
  const v = atan2d(yv, xv), r = Math.hypot(xv, yv);
  const vw = v + el.w;
  return {
    x: r * (cosd(el.N) * cosd(vw) - sind(el.N) * sind(vw) * cosd(el.i)),
    y: r * (sind(el.N) * cosd(vw) + cosd(el.N) * sind(vw) * cosd(el.i)),
    z: r * sind(vw) * sind(el.i), r, v
  };
}

function elements(d) {
  return {
    sun: { N: 0, i: 0, w: 282.9404 + 4.70935e-5 * d, a: 1, e: 0.016709 - 1.151e-9 * d, M: 356.0470 + 0.9856002585 * d },
    moon: { N: 125.1228 - 0.0529538083 * d, i: 5.1454, w: 318.0634 + 0.1643573223 * d, a: 60.2666, e: 0.0549, M: 115.3654 + 13.0649929509 * d },
    mercury: { N: 48.3313 + 3.24587e-5 * d, i: 7.0047 + 5e-8 * d, w: 29.1241 + 1.01444e-5 * d, a: 0.387098, e: 0.205635 + 5.59e-10 * d, M: 168.6562 + 4.0923344368 * d },
    venus: { N: 76.6799 + 2.4659e-5 * d, i: 3.3946 + 2.75e-8 * d, w: 54.891 + 1.38374e-5 * d, a: 0.72333, e: 0.006773 - 1.302e-9 * d, M: 48.0052 + 1.6021302244 * d },
    mars: { N: 49.5574 + 2.11081e-5 * d, i: 1.8497 - 1.78e-8 * d, w: 286.5016 + 2.92961e-5 * d, a: 1.523688, e: 0.093405 + 2.516e-9 * d, M: 18.6021 + 0.5240207766 * d },
    jupiter: { N: 100.4542 + 2.76854e-5 * d, i: 1.303 - 1.557e-7 * d, w: 273.8777 + 1.64505e-5 * d, a: 5.20256, e: 0.048498 + 4.469e-9 * d, M: 19.895 + 0.0830853001 * d },
    saturn: { N: 113.6634 + 2.3898e-5 * d, i: 2.4886 - 1.081e-7 * d, w: 339.3939 + 2.97661e-5 * d, a: 9.55475, e: 0.055546 - 9.499e-9 * d, M: 316.967 + 0.0334442282 * d },
    uranus: { N: 74.0005 + 1.3978e-5 * d, i: 0.7733 + 1.9e-8 * d, w: 96.6612 + 3.0565e-5 * d, a: 19.18171 - 1.55e-8 * d, e: 0.047318 + 7.45e-9 * d, M: 142.5905 + 0.011725806 * d },
    neptune: { N: 131.7806 + 3.0173e-5 * d, i: 1.77 - 2.55e-7 * d, w: 272.8461 - 6.027e-6 * d, a: 30.05826 + 3.313e-8 * d, e: 0.008606 + 2.15e-9 * d, M: 260.2471 + 0.005995147 * d }
  };
}

function longitudes(d) {
  const el = elements(d);
  const s = orbit(el.sun);
  const sunLon = norm(s.v + el.sun.w);
  const xs = s.r * cosd(sunLon), ys = s.r * sind(sunLon);
  const out = { sun: sunLon };

  // Moon (geocentric elements) + main perturbations
  const m = orbit(el.moon);
  let mLon = atan2d(m.y, m.x);
  const Ms = norm(el.sun.M), Mm = norm(el.moon.M);
  const Ls = norm(Ms + el.sun.w), Lm = norm(Mm + el.moon.w + el.moon.N);
  const D = Lm - Ls, F = Lm - el.moon.N;
  mLon += -1.274 * sind(Mm - 2 * D) + 0.658 * sind(2 * D) - 0.186 * sind(Ms) - 0.059 * sind(2 * Mm - 2 * D)
    - 0.057 * sind(Mm - 2 * D + Ms) + 0.053 * sind(Mm + 2 * D) + 0.046 * sind(2 * D - Ms) + 0.041 * sind(Mm - Ms)
    - 0.035 * sind(D) - 0.031 * sind(Mm + Ms) - 0.015 * sind(2 * F - 2 * D) + 0.011 * sind(Mm - 4 * D);
  out.moon = norm(mLon);

  const Mj = norm(el.jupiter.M), Msa = norm(el.saturn.M), Mu = norm(el.uranus.M);
  for (const p of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
    const h = orbit(el[p]);
    let lon = atan2d(h.y, h.x), lat = atan2d(h.z, Math.hypot(h.x, h.y));
    if (p === 'jupiter') lon += -0.332 * sind(2 * Mj - 5 * Msa - 67.6) - 0.056 * sind(2 * Mj - 2 * Msa + 21) + 0.042 * sind(3 * Mj - 5 * Msa + 21)
      - 0.036 * sind(Mj - 2 * Msa) + 0.022 * cosd(Mj - Msa) + 0.023 * sind(2 * Mj - 3 * Msa + 52) - 0.016 * sind(Mj - 5 * Msa - 69);
    if (p === 'saturn') lon += 0.812 * sind(2 * Mj - 5 * Msa - 67.6) - 0.229 * cosd(2 * Mj - 4 * Msa - 2) + 0.119 * sind(Mj - 2 * Msa - 3)
      + 0.046 * sind(2 * Mj - 6 * Msa - 69) + 0.014 * sind(Mj - 3 * Msa + 32);
    if (p === 'uranus') lon += 0.04 * sind(Msa - 2 * Mu + 6) + 0.035 * sind(Msa - 3 * Mu + 33) - 0.015 * sind(Mj - Mu + 20);
    const r = h.r;
    const xh = r * cosd(lon) * cosd(lat), yh = r * sind(lon) * cosd(lat);
    out[p] = norm(atan2d(yh + ys, xh + xs));
  }

  // Pluto (J2000 series, precessed to date)
  {
    const S = 50.03 + 0.033459652 * d, P = 238.95 + 0.003968789 * d;
    const lon = 238.9508 + 0.00400703 * d - 19.799 * sind(P) + 19.848 * cosd(P) + 0.897 * sind(2 * P) - 4.956 * cosd(2 * P)
      + 0.61 * sind(3 * P) + 1.211 * cosd(3 * P) - 0.341 * sind(4 * P) - 0.19 * cosd(4 * P) + 0.128 * sind(5 * P) - 0.034 * cosd(5 * P)
      - 0.038 * sind(6 * P) + 0.031 * cosd(6 * P) + 0.02 * sind(S - P) - 0.01 * cosd(S - P);
    const lat = -3.9082 - 5.453 * sind(P) - 14.975 * cosd(P) + 3.527 * sind(2 * P) + 1.673 * cosd(2 * P) - 1.051 * sind(3 * P)
      + 0.328 * cosd(3 * P) + 0.179 * sind(4 * P) - 0.292 * cosd(4 * P) + 0.019 * sind(5 * P) + 0.1 * cosd(5 * P)
      - 0.031 * sind(6 * P) - 0.026 * cosd(6 * P) + 0.011 * cosd(S - P);
    const r = 40.72 + 6.68 * sind(P) + 6.9 * cosd(P) - 1.18 * sind(2 * P) - 0.03 * cosd(2 * P) + 0.15 * sind(3 * P) - 0.14 * cosd(3 * P);
    const L = lon + 3.82394e-5 * d;
    const xh = r * cosd(L) * cosd(lat), yh = r * sind(L) * cosd(lat);
    out.pluto = norm(atan2d(yh + ys, xh + xs));
  }

  // Chiron (osculating J2000 elements, precessed)
  {
    const jd = d + 2451543.5;
    const n = 0.01945;                      // deg/day
    const M = n * (jd - CHIRON_TP);
    const h = orbit({ N: 209.3, i: 6.93, w: 339.3, a: 13.65, e: 0.381, M });
    const L = atan2d(h.y, h.x) + 3.82394e-5 * d, lat = atan2d(h.z, Math.hypot(h.x, h.y));
    const xh = h.r * cosd(L) * cosd(lat), yh = h.r * sind(L) * cosd(lat);
    out.chiron = norm(atan2d(yh + ys, xh + xs));
  }

  out.node = norm(el.moon.N);                     // mean North Node
  out.snode = norm(el.moon.N + 180);
  out.lilith = norm(el.moon.N + el.moon.w + 180); // mean Black Moon (lunar apogee)
  return out;
}
var CHIRON_TP = 2450128.0; // perihelion Feb 1996

function anglesAt(jd, lat, lonE) {
  const d = jd - 2451543.5;
  const eps = 23.4393 - 3.563e-7 * d;
  const gmst = norm(280.46061837 + 360.98564736629 * (jd - 2451545));
  const ramc = norm(gmst + lonE);
  const mc = norm(atan2d(sind(ramc), cosd(ramc) * cosd(eps)));
  const asc = norm(atan2d(cosd(ramc), -(sind(ramc) * cosd(eps) + Math.tan(lat * RAD) * sind(eps))));
  return { asc, mc };
}

/* local wall time in IANA zone -> UTC ms (uses browser tz history) */
function tzOffsetMs(tz, ms) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p = {}; for (const x of f.formatToParts(new Date(ms))) p[x.type] = x.value;
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - ms;
}
function localToUTC(y, mo, d, h, mi, tz) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let ms = guess - tzOffsetMs(tz, guess);
  ms = guess - tzOffsetMs(tz, ms);
  return ms;
}

const SIGN_KEYS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
const BODY_KEYS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'node', 'snode', 'lilith'];
const ASPECTS = [
  { k: 'conj', a: 0, orb: 8 }, { k: 'sext', a: 60, orb: 4 }, { k: 'sq', a: 90, orb: 6 }, { k: 'tri', a: 120, orb: 6 }, { k: 'opp', a: 180, orb: 8 }
];

function natalChart({ y, mo, d, h, mi, hasTime, tz, lat, lon }) {
  const hh = hasTime ? h : 12, mm = hasTime ? mi : 0;
  const ms = localToUTC(y, mo, d, hh, mm, tz);
  const jd = jdFromUTC(ms), dd = jd - 2451543.5;
  const L = longitudes(dd), L2 = longitudes(dd + 0.5), L0 = longitudes(dd - 0.5);
  const bodies = {};
  for (const k of BODY_KEYS) {
    let mv = norm(L2[k] - L0[k] + 180) - 180;
    bodies[k] = { lon: L[k], sign: Math.floor(L[k] / 30), deg: L[k] % 30, retro: !['sun', 'moon', 'node', 'snode', 'lilith'].includes(k) && mv < 0 };
  }
  // Moon sign certainty when no time
  let moonUnsure = false;
  if (!hasTime) {
    const a = longitudes(jdFromUTC(localToUTC(y, mo, d, 0, 0, tz)) - 2451543.5).moon;
    const b = longitudes(jdFromUTC(localToUTC(y, mo, d, 23, 59, tz)) - 2451543.5).moon;
    moonUnsure = Math.floor(a / 30) !== Math.floor(b / 30);
  }
  let angles = null, houses = null;
  if (hasTime) {
    angles = anglesAt(jd, lat, lon);
    bodies.asc = { lon: angles.asc, sign: Math.floor(angles.asc / 30), deg: angles.asc % 30 };
    bodies.mc = { lon: angles.mc, sign: Math.floor(angles.mc / 30), deg: angles.mc % 30 };
    const ascSign = Math.floor(angles.asc / 30);
    for (const k of BODY_KEYS) bodies[k].house = ((bodies[k].sign - ascSign + 12) % 12) + 1; // whole-sign houses
    bodies.mc.house = ((bodies.mc.sign - ascSign + 12) % 12) + 1;
    houses = ascSign;
  }
  const aspects = [];
  const aspBodies = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'].concat(hasTime ? ['asc', 'mc'] : []);
  for (let i = 0; i < aspBodies.length; i++) for (let j = i + 1; j < aspBodies.length; j++) {
    const A = aspBodies[i], B = aspBodies[j];
    if (A === 'asc' && B === 'mc') continue;
    const sep = Math.abs(norm(bodies[A].lon - bodies[B].lon + 180) - 180);
    for (const as of ASPECTS) {
      const orb = Math.abs(sep - as.a);
      const lim = (A === 'sun' || A === 'moon' || B === 'sun' || B === 'moon') ? as.orb : as.orb - 1;
      if (orb <= lim) aspects.push({ a: A, b: B, k: as.k, orb });
    }
  }
  aspects.sort((p, q) => p.orb - q.orb);
  return { bodies, aspects, hasTime, moonUnsure, houses, jd };
}

/* transits now: for 'current sky' notes */
function skyNow() {
  const jd = jdFromUTC(Date.now()); const L = longitudes(jd - 2451543.5);
  const o = {}; for (const k of BODY_KEYS) o[k] = { lon: L[k], sign: Math.floor(L[k] / 30) }; return o;
}

if (typeof module !== 'undefined') module.exports = { longitudes, natalChart, anglesAt, localToUTC, jdFromUTC, skyNow, setTp: v => CHIRON_TP = v };
