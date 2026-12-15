// Twinlight sound: tiny WebAudio synth, no audio files. A soft marimba-ish
// pluck for finds that climbs with the streak, a low thud for mistakes,
// a sparkle arpeggio for hints and a little fanfare for a solved scene.
(function () {
  'use strict';

  var ctx = null;
  var enabled = true;

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, gain, slideTo) {
    var ac = ensureCtx();
    if (!ac || !enabled) return;
    var t0 = ac.currentTime + start;
    var osc = ac.createOscillator();
    var env = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    env.gain.setValueAtTime(0, t0);
    env.gain.linearRampToValueAtTime(gain || 0.16, t0 + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(env).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0, 2093.0];

  var api = {
    get enabled() { return enabled; },
    toggle: function () {
      enabled = !enabled;
      if (enabled) api.click();
      return enabled;
    },
    unlock: function () { ensureCtx(); },
    click: function () { tone(740, 0, 0.09, 'triangle', 0.07); },
    found: function (streak) {
      var step = SCALE[Math.min(streak, SCALE.length - 1)];
      tone(step, 0, 0.34, 'sine', 0.2);
      tone(step * 2, 0.02, 0.22, 'sine', 0.07);
      tone(step * 1.5, 0.07, 0.3, 'triangle', 0.1);
    },
    wrong: function () {
      tone(196, 0, 0.22, 'sawtooth', 0.05, 147);
      tone(98, 0, 0.26, 'sine', 0.14, 73);
    },
    hint: function () {
      tone(1318.51, 0, 0.18, 'sine', 0.1);
      tone(1760.0, 0.09, 0.2, 'sine', 0.1);
      tone(2349.32, 0.18, 0.3, 'sine', 0.08);
    },
    tick: function () { tone(1174.66, 0, 0.05, 'square', 0.025); },
    win: function () {
      var notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51];
      notes.forEach(function (f, i) {
        tone(f, i * 0.11, 0.42, 'triangle', 0.16);
        tone(f / 2, i * 0.11, 0.42, 'sine', 0.07);
      });
    }
  };

  window.Twinlight = window.Twinlight || {};
  window.Twinlight.sound = api;
})();
