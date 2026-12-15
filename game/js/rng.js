// Twinlight seeded randomness: every scene and every twin is dealt from a seed,
// so the Daily Twin is the same for everyone today and replays can be shared.
(function () {
  'use strict';

  // xmur3 string hash -> 32-bit seed
  function hashSeed(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  }

  // mulberry32: small, fast, good enough for dealing scenes
  function makeRng(seed) {
    var a = typeof seed === 'string' ? hashSeed(seed) : (seed >>> 0);
    var rng = function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rng.range = function (lo, hi) { return lo + rng() * (hi - lo); };
    rng.int = function (lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); };
    rng.pick = function (arr) { return arr[Math.floor(rng() * arr.length)]; };
    rng.chance = function (p) { return rng() < p; };
    rng.shuffle = function (arr) {
      var out = arr.slice();
      for (var i = out.length - 1; i > 0; i--) {
        var j = Math.floor(rng() * (i + 1));
        var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
      }
      return out;
    };
    return rng;
  }

  function todayKey(date) {
    var d = date || new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  window.Twinlight = window.Twinlight || {};
  window.Twinlight.rng = { makeRng: makeRng, hashSeed: hashSeed, todayKey: todayKey };
})();
