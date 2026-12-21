// Shared fitness math (Daniels/Gilbert VDOT). Used by the page (window.Fitness) and by pace-update.js (require).
(function (root) {
  const MI = 1609.344;
  const FRAC = { E: 0.65, T: 0.88, I: 0.98 }; // share of VO2max for each pace
  // VDOT score from one all-out-ish effort: distance in meters, time in seconds
  function vdot(distM, sec) {
    const m = sec / 60, v = distM / m;
    const vo2 = -4.6 + 0.182258 * v + 0.000104 * v * v;
    const f = 0.8 + 0.1894393 * Math.exp(-0.012778 * m) + 0.2989558 * Math.exp(-0.1932605 * m);
    return vo2 / f;
  }
  // meters per minute at a given oxygen cost
  function velAt(vo2) {
    const a = 0.000104, b = 0.182258, c = -4.6 - vo2;
    return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  }
  // seconds per mile for a VDOT score at a share of VO2max
  function paceAt(V, frac) { return MI / velAt(frac * V) * 60; }
  // predicted race time in seconds for a distance
  function raceSec(distM, V) {
    let lo = 1, hi = 1000;
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (vdot(distM, mid * 60) > V) lo = mid; else hi = mid; }
    return (lo + hi) / 2 * 60;
  }
  const HALF = 21097.5;
  const halfPace = V => raceSec(HALF, V) / (HALF / MI); // sec per mile
  const DIST = { '1k': 1000, mile: MI, '2mi': 2 * MI, '3k': 3000, '5k': 5000, '5mi': 5 * MI, '10k': 10000 };
  const api = { MI, FRAC, DIST, vdot, velAt, paceAt, raceSec, halfPace, HALF };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Fitness = api;
})(typeof window !== 'undefined' ? window : globalThis);
