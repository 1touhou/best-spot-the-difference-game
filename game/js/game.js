// Twinlight controller: deals a scene and its twin, runs the hunt (clicks on
// either panel, markers ringed on both), and keeps score, streak, hints,
// timer, difficulty, daily seed and saved stars. Rendering is canvas 2D at
// twice logical size; the scene itself is data from scenes.js.
(function () {
  'use strict';
  var T = window.Twinlight;
  var paint = T.paint, scenes = T.scenes, sound = T.sound;

  var DIFFS = {
    cozy:    { label: 'Cozy',    count: 7,  hints: 3, subtle: false },
    classic: { label: 'Classic', count: 9,  hints: 2, subtle: false },
    expert:  { label: 'Expert',  count: 11, hints: 1, subtle: true }
  };
  var PRAISE = ['Sharp eyes!', 'There it is!', 'The twin blinked.', 'Caught it!',
    'Beautifully spotted.', 'One less lie.', 'Eagle-eyed!', 'Gotcha.'];

  var els = {};
  ['hud', 'level-name', 'left-count', 'left-dots', 'timer', 'score', 'streak',
   'btn-hint', 'hint-count', 'btn-restart', 'btn-menu', 'btn-sound',
   'play-area', 'message', 'howto-line', 'menu', 'level-grid', 'win',
   'win-title', 'win-stars', 'win-time', 'win-score', 'win-mistakes',
   'win-hints', 'win-streak', 'win-note', 'btn-next', 'btn-replay',
   'btn-win-menu', 'btn-daily', 'btn-random', 'foot-progress',
   'canvas-left', 'canvas-right', 'wrap-left', 'wrap-right'
  ].forEach(function (id) { els[id] = document.getElementById(id); });

  var state = {
    screen: 'menu', difficulty: 'classic',
    levelIndex: 0, level: null, theme: null, seedLabel: '',
    items: [], twin: [], diffs: [],
    startedAt: 0, penaltySec: 0, frozenSec: null,
    score: 0, streak: 0, bestStreak: 0, mistakes: 0,
    hintsLeft: 0, hintsUsed: 0, praiseAt: 0,
    hintMark: null, wrongMark: null, raf: 0, lastSecond: -1
  };

  // ---- saved progress (best effort; the game plays fine without it) -------
  var store = {
    read: function () {
      try { return JSON.parse(localStorage.getItem('twinlight-progress') || '{}'); }
      catch (e) { return {}; }
    },
    write: function (data) {
      try { localStorage.setItem('twinlight-progress', JSON.stringify(data)); }
      catch (e) { /* private mode: play on without saving */ }
    }
  };

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  function elapsedSec() {
    if (state.frozenSec !== null) return state.frozenSec;
    return (Date.now() - state.startedAt) / 1000 + state.penaltySec;
  }
  function remaining() {
    return state.diffs.filter(function (d) { return !d.found; }).length;
  }

  // ---- dealing a round ------------------------------------------------------
  function startRound(levelIndex, seed, label) {
    var diff = DIFFS[state.difficulty];
    state.levelIndex = levelIndex;
    state.level = scenes.LEVELS[levelIndex];
    state.theme = scenes.THEMES[state.level.id];
    state.seedLabel = label || '';
    var rng = T.rng.makeRng(seed);
    state.items = state.level.build(rng);
    var dealt = scenes.dealTwin(rng, state.items, diff.count, diff.subtle);
    state.twin = dealt.twin;
    state.diffs = dealt.diffs;
    state.startedAt = Date.now();
    state.penaltySec = 0;
    state.frozenSec = null;
    state.score = 0; state.streak = 0; state.bestStreak = 0;
    state.mistakes = 0; state.hintsUsed = 0;
    state.hintsLeft = diff.hints;
    state.hintMark = null; state.wrongMark = null; state.lastSecond = -1;
    state.screen = 'play';
    showScreen('play');
    els['level-name'].textContent = state.level.name +
      (state.seedLabel ? ' · ' + state.seedLabel : '');
    setMessage(state.diffs.length + ' differences hide in the twin. Find them all!', '');
    updateHud();
    startLoop();
  }

  function showScreen(name) {
    var play = name === 'play';
    els['play-area'].classList.toggle('hidden', !play);
    els['howto-line'].classList.toggle('hidden', !play);
    els['message'].classList.toggle('hidden', !play);
    els['hud'].classList.toggle('hidden', !play);
    els['btn-hint'].classList.toggle('hidden', !play);
    els['btn-restart'].classList.toggle('hidden', !play);
    els['btn-menu'].classList.toggle('hidden', !play);
    els['menu'].classList.toggle('hidden', name !== 'menu');
    els['win'].classList.toggle('hidden', name !== 'win');
    if (name === 'menu') buildMenu();
  }

  function setMessage(text, cls) {
    els['message'].textContent = text;
    els['message'].className = cls || '';
  }

  function updateHud() {
    var left = remaining();
    els['left-count'].textContent = left;
    var dots = '';
    state.diffs.forEach(function (d) {
      dots += '<i class="' + (d.found ? 'found' : '') + '"></i>';
    });
    els['left-dots'].innerHTML = dots;
    els['score'].textContent = state.score;
    els['streak'].textContent = '×' + state.streak;
    els['hint-count'].textContent = '(' + state.hintsLeft + ')';
    els['btn-hint'].disabled = state.hintsLeft <= 0 || left === 0;
    els['timer'].textContent = fmtTime(elapsedSec());
  }

  // ---- rendering -------------------------------------------------------------
  function drawPanel(canvas, items, side, now) {
    var ctx = canvas.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    paint.paintScene(ctx, state.theme, items);
    state.diffs.forEach(function (d) {
      if (!d.found) return;
      var age = Math.min(1, (now - (d.foundAt || 0)) / 320);
      var pop = 1 + Math.sin(age * Math.PI) * 0.22;
      var r = Math.min(d.r - 4, 47) * pop;
      ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(20,16,40,0.55)'; ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#f2b950'; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.beginPath(); ctx.arc(d.x, d.y, r - 4.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.6; ctx.stroke();
      // check badge at the ring's top right
      var bx = d.x + r * 0.72, by = d.y - r * 0.72;
      ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#2fbf9b'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx - 4.5, by + 0.5); ctx.lineTo(bx - 1, by + 4); ctx.lineTo(bx + 5, by - 4);
      ctx.stroke();
    });
    if (state.hintMark && now < state.hintMark.until) {
      var h = state.hintMark;
      var pulse = 1 + Math.sin(now / 130) * 0.1;
      ctx.beginPath(); ctx.arc(h.x, h.y, h.r * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = '#4fd1c5'; ctx.lineWidth = 3.4;
      ctx.setLineDash([9, 7]); ctx.stroke(); ctx.setLineDash([]);
    }
    if (state.wrongMark && state.wrongMark.side === side && now < state.wrongMark.until) {
      var w = state.wrongMark;
      var fade = (w.until - now) / 650;
      ctx.strokeStyle = 'rgba(251,113,133,' + (0.35 + fade * 0.65) + ')';
      ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w.x - 11, w.y - 11); ctx.lineTo(w.x + 11, w.y + 11);
      ctx.moveTo(w.x + 11, w.y - 11); ctx.lineTo(w.x - 11, w.y + 11);
      ctx.stroke();
    }
  }

  function frame(now) {
    if (state.screen !== 'play') return;
    drawPanel(els['canvas-left'], state.items, 'left', now);
    drawPanel(els['canvas-right'], state.twin, 'right', now);
    var sec = Math.floor(elapsedSec());
    if (sec !== state.lastSecond) {
      state.lastSecond = sec;
      els['timer'].textContent = fmtTime(sec);
    }
    state.raf = requestAnimationFrame(frame);
  }
  function startLoop() {
    cancelAnimationFrame(state.raf);
    state.raf = requestAnimationFrame(frame);
  }

  // ---- playing ----------------------------------------------------------------
  function onPanelClick(side, ev) {
    if (state.screen !== 'play' || remaining() === 0) return;
    sound.unlock();
    var canvas = side === 'left' ? els['canvas-left'] : els['canvas-right'];
    var rect = canvas.getBoundingClientRect();
    var x = (ev.clientX - rect.left) / rect.width * paint.W;
    var y = (ev.clientY - rect.top) / rect.height * paint.H;

    var best = null, bestDist = Infinity;
    state.diffs.forEach(function (d) {
      if (d.found) return;
      var dist = Math.hypot(d.x - x, d.y - y);
      if (dist <= d.r + 7 && dist < bestDist) { best = d; bestDist = dist; }
    });
    if (best) { findDifference(best); return; }

    var onFound = state.diffs.some(function (d) {
      return d.found && Math.hypot(d.x - x, d.y - y) <= d.r + 7;
    });
    if (onFound) return; // already ringed: no penalty for admiring it

    state.mistakes++;
    state.streak = 0;
    state.score = Math.max(0, state.score - 50);
    state.penaltySec += 5;
    state.wrongMark = { side: side, x: x, y: y, until: performance.now() + 650 };
    var wrap = side === 'left' ? els['wrap-left'] : els['wrap-right'];
    wrap.classList.remove('shake');
    void wrap.offsetWidth;
    wrap.classList.add('shake');
    sound.wrong();
    setMessage('Not a difference — +5 seconds. ' + remaining() + ' still hiding.', 'bad');
    updateHud();
  }

  function findDifference(d) {
    d.found = true;
    d.foundAt = performance.now();
    state.streak++;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    var gained = 100 + (state.streak - 1) * 15;
    state.score += gained;
    sound.found(state.streak - 1);
    var left = remaining();
    if (left === 0) { winRound(); return; }
    setMessage(PRAISE[state.praiseAt++ % PRAISE.length] + ' +' + gained +
      ' — ' + left + (left === 1 ? ' difference' : ' differences') + ' left.', 'good');
    updateHud();
  }

  function useHint() {
    if (state.screen !== 'play' || state.hintsLeft <= 0) return;
    var open = state.diffs.filter(function (d) { return !d.found; });
    if (!open.length) return;
    var d = open[Math.floor(Math.random() * open.length)];
    state.hintsLeft--;
    state.hintsUsed++;
    state.score = Math.max(0, state.score - 150);
    state.hintMark = { x: d.x, y: d.y, r: d.r + 16, until: performance.now() + 1600 };
    sound.hint();
    setMessage('The teal ring is warm… something there changed. (−150)', 'hint-msg');
    updateHud();
  }

  function winRound() {
    state.frozenSec = elapsedSec();
    var timeBonus = Math.max(0, 420 - Math.floor(state.frozenSec)) ;
    state.score += 250 + timeBonus;
    updateHud();
    sound.win();
    var stars = 1;
    if (state.mistakes <= 4 && state.hintsUsed <= 1) stars = 2;
    if (state.mistakes <= 1 && state.hintsUsed === 0) stars = 3;

    var progress = store.read();
    var key = state.level.id + ':' + state.difficulty;
    var prev = progress[key] || { stars: 0, best: null };
    progress[key] = {
      stars: Math.max(prev.stars, stars),
      best: prev.best === null ? Math.floor(state.frozenSec)
        : Math.min(prev.best, Math.floor(state.frozenSec))
    };
    store.write(progress);

    state.screen = 'win';
    cancelAnimationFrame(state.raf);
    // leave the solved panels up behind the card for a beat, then show results
    drawPanel(els['canvas-left'], state.items, 'left', performance.now());
    drawPanel(els['canvas-right'], state.twin, 'right', performance.now());
    els['win-title'].textContent = state.level.name + ', solved';
    var starHtml = '';
    for (var i = 0; i < 3; i++) {
      starHtml += i < stars ? '★' : '<span class="dim">★</span>';
    }
    els['win-stars'].innerHTML = starHtml;
    els['win-time'].textContent = fmtTime(state.frozenSec);
    els['win-score'].textContent = state.score;
    els['win-mistakes'].textContent = state.mistakes;
    els['win-hints'].textContent = state.hintsUsed;
    els['win-streak'].textContent = '×' + state.bestStreak;
    els['win-note'].textContent =
      stars === 3 ? 'Flawless hunting — the twin never stood a chance.' :
      stars === 2 ? 'Clean work. One star is still hiding; fewer mistakes or no hints will flush it out.' :
      'Solved! Replay it cleaner for more stars, or try the next scene.';
    var isLast = state.levelIndex >= scenes.LEVELS.length - 1;
    els['btn-next'].textContent = isLast ? 'Back to scenes' : 'Next scene';
    setTimeout(function () { if (state.screen === 'win') showScreen('win'); }, 900);
    setMessage('All ' + state.diffs.length + ' differences found!', 'good');
  }

  // ---- menu ---------------------------------------------------------------------
  function buildMenu() {
    var progress = store.read();
    var grid = els['level-grid'];
    grid.innerHTML = '';
    var totalStars = 0;
    scenes.LEVELS.forEach(function (level, idx) {
      var rec = progress[level.id + ':' + state.difficulty] || { stars: 0, best: null };
      totalStars += rec.stars;
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'level-card';
      var thumb = document.createElement('canvas');
      thumb.width = paint.W; thumb.height = paint.H;
      var tctx = thumb.getContext('2d');
      var rng = T.rng.makeRng('thumb-' + level.id);
      paint.paintScene(tctx, scenes.THEMES[level.id], level.build(rng));
      card.appendChild(thumb);
      var body = document.createElement('div');
      body.className = 'card-body';
      var stars = '';
      for (var i = 0; i < 3; i++) stars += i < rec.stars ? '★' : '☆';
      body.innerHTML = '<h3></h3><p></p><div class="card-meta">' +
        '<span class="card-stars">' + stars + '</span>' +
        '<span class="card-best">' +
        (rec.best === null ? 'not solved yet' : 'best ' + fmtTime(rec.best)) +
        '</span></div>';
      body.querySelector('h3').textContent = level.name;
      body.querySelector('p').textContent = level.blurb;
      card.appendChild(body);
      card.addEventListener('click', function () {
        sound.unlock(); sound.click();
        startRound(idx, 'play-' + level.id + '-' + Date.now(), '');
      });
      grid.appendChild(card);
    });
    els['foot-progress'].textContent =
      totalStars + ' / ' + (scenes.LEVELS.length * 3) + ' stars on ' +
      DIFFS[state.difficulty].label;
  }

  // ---- wiring ---------------------------------------------------------------------
  els['canvas-left'].addEventListener('click', function (ev) { onPanelClick('left', ev); });
  els['canvas-right'].addEventListener('click', function (ev) { onPanelClick('right', ev); });
  els['btn-hint'].addEventListener('click', useHint);
  els['btn-restart'].addEventListener('click', function () {
    sound.click();
    startRound(state.levelIndex,
      'play-' + state.level.id + '-' + Date.now(), state.seedLabel);
  });
  els['btn-menu'].addEventListener('click', function () {
    sound.click();
    state.screen = 'menu';
    cancelAnimationFrame(state.raf);
    showScreen('menu');
  });
  els['btn-sound'].addEventListener('click', function () {
    var on = sound.toggle();
    els['btn-sound'].textContent = on ? 'Sound on' : 'Sound off';
  });
  document.querySelectorAll('.diff-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.diff-btn').forEach(function (b) {
        b.classList.remove('selected');
      });
      btn.classList.add('selected');
      state.difficulty = btn.getAttribute('data-diff');
      sound.unlock(); sound.click();
      buildMenu();
    });
  });
  els['btn-daily'].addEventListener('click', function () {
    sound.unlock(); sound.click();
    var key = T.rng.todayKey();
    var idx = T.rng.hashSeed('daily-' + key) % scenes.LEVELS.length;
    startRound(idx, 'daily-' + key, 'Daily Twin ' + key);
  });
  els['btn-random'].addEventListener('click', function () {
    sound.unlock(); sound.click();
    var idx = Math.floor(Math.random() * scenes.LEVELS.length);
    startRound(idx, 'random-' + Date.now(), '');
  });
  els['btn-next'].addEventListener('click', function () {
    sound.click();
    if (state.levelIndex >= scenes.LEVELS.length - 1) {
      state.screen = 'menu'; showScreen('menu');
    } else {
      var next = state.levelIndex + 1;
      startRound(next, 'play-' + scenes.LEVELS[next].id + '-' + Date.now(), '');
    }
  });
  els['btn-replay'].addEventListener('click', function () {
    sound.click();
    startRound(state.levelIndex,
      'play-' + state.level.id + '-' + Date.now(), state.seedLabel);
  });
  els['btn-win-menu'].addEventListener('click', function () {
    sound.click();
    state.screen = 'menu';
    showScreen('menu');
  });
  document.addEventListener('keydown', function (ev) {
    if (state.screen !== 'play') return;
    var k = ev.key.toLowerCase();
    if (k === 'h') useHint();
    else if (k === 'r') els['btn-restart'].click();
    else if (k === 'm') els['btn-menu'].click();
  });

  // ---- screenshot staging: ?shot=cover|menu|market|win deals a fixed,
  // mid-hunt state so the maker's screenshots show the real game at work.
  function stageShot(name) {
    if (name === 'menu') { state.screen = 'menu'; showScreen('menu'); return; }
    var plans = {
      cover:  { level: 0, seed: 'shot-cover',  found: 4, sec: 84,  score: 610, streak: 4 },
      market: { level: 1, seed: 'shot-market', found: 3, sec: 57,  score: 430, streak: 3 },
      garden: { level: 2, seed: 'shot-garden', found: 5, sec: 112, score: 760, streak: 5 }
    };
    if (name === 'win') {
      startRound(0, 'shot-cover', '');
      state.diffs.forEach(function (d) { d.found = true; d.foundAt = 0; });
      state.frozenSec = 96; state.score = 1240; state.mistakes = 1;
      state.bestStreak = 6; state.streak = 6;
      state.screen = 'win';
      cancelAnimationFrame(state.raf);
      els['win-title'].textContent = state.level.name + ', solved';
      els['win-stars'].innerHTML = '★★★';
      els['win-time'].textContent = fmtTime(96);
      els['win-score'].textContent = 1240;
      els['win-mistakes'].textContent = 1;
      els['win-hints'].textContent = 0;
      els['win-streak'].textContent = '×6';
      els['win-note'].textContent = 'Flawless hunting — the twin never stood a chance.';
      showScreen('win');
      return;
    }
    var plan = plans[name] || plans.cover;
    startRound(plan.level, plan.seed, '');
    state.diffs.slice(0, plan.found).forEach(function (d) {
      d.found = true; d.foundAt = 0;
    });
    state.frozenSec = plan.sec;
    state.score = plan.score;
    state.streak = plan.streak;
    state.bestStreak = plan.streak;
    setMessage('Sharp eyes! +' + (100 + (plan.streak - 1) * 15) + ' — ' +
      remaining() + ' differences left.', 'good');
    updateHud();
  }

  var params = new URLSearchParams(location.search);
  if (params.has('shot')) {
    stageShot(params.get('shot'));
  } else {
    state.screen = 'menu';
    showScreen('menu');
  }
})();
