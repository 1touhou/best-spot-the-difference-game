// Twinlight scenes: five hand-placed places, dealt fresh from a seed each play.
// A builder returns the item list for the original picture; dealTwin then copies
// it and quietly changes a chosen few items, recording a hit circle per change.
(function () {
  'use strict';
  var paint = window.Twinlight.paint;

  function item(kind, x, y, s, c, c2, v, layer, flip) {
    return {
      kind: kind, x: Math.round(x), y: Math.round(y), s: s,
      c: c, c2: c2 || c, v: v || 0, layer: layer || 2, flip: !!flip
    };
  }

  // scatter small items in a band, keeping a polite distance from each other
  function scatter(rng, items, kind, n, x0, x1, y0, y1, sLo, sHi, colors, layer) {
    var placed = [];
    for (var i = 0; i < n; i++) {
      for (var tries = 0; tries < 24; tries++) {
        var x = rng.range(x0, x1), y = rng.range(y0, y1);
        var ok = placed.every(function (p) {
          return Math.abs(p.x - x) > 34 || Math.abs(p.y - y) > 20;
        });
        if (!ok && tries < 23) continue;
        var it = item(kind, x, y, rng.range(sLo, sHi), rng.pick(colors),
          rng.pick(colors), rng.int(0, 3), layer || 3, rng.chance(0.5));
        items.push(it); placed.push(it);
        break;
      }
    }
  }

  function skyBits(rng, items, opts) {
    var i;
    for (i = 0; i < (opts.clouds || 0); i++) {
      items.push(item('cloud', rng.range(60, 520), rng.range(36, 110),
        rng.range(0.75, 1.25), opts.cloudColor, opts.cloudColor, 0, 0));
    }
    for (i = 0; i < (opts.birds || 0); i++) {
      items.push(item('bird', rng.range(50, 530), rng.range(44, 150),
        rng.range(0.8, 1.3), opts.birdColor, opts.birdColor, 0, 1, rng.chance(0.5)));
    }
    for (i = 0; i < (opts.stars || 0); i++) {
      items.push(item('star', rng.range(16, 564), rng.range(14, 210),
        rng.range(0.6, 1.5), rng.pick(['#fff3c4', '#ffe9a8', '#e8ecff']), '#fff3c4', 0, 0));
    }
  }

  var THEMES = {
    harbor: {
      sky: ['#7ec8e8', '#cdeef2', '#ffe3b3'], far: '#5d8aa8',
      ground: ['#3f9db8', '#2b7d9c'], horizon: 292, water: true, glitter: 452,
      shore: '#ecd9ac',
      dock: true,
      ridge: [[0, 262], [90, 238], [180, 258], [270, 232], [370, 256], [470, 240], [580, 260]]
    },
    market: {
      sky: ['#3a3568', '#7a4a72', '#e88a5a'], far: '#463a63',
      ground: ['#8a6a72', '#6e5468'], horizon: 268, speckle: 'rgba(255,220,190,0.14)',
      ridge: [[0, 210], [70, 196], [120, 222], [200, 192], [280, 218], [360, 196], [440, 220], [520, 198], [580, 216]]
    },
    garden: {
      sky: ['#8fd8f2', '#d8f4e8', '#fff3c4'], far: '#6fae7e',
      ground: ['#79c26a', '#4e9a52'], horizon: 258, path: 'rgba(240,222,178,0.85)',
      ridge: [[0, 226], [110, 202], [230, 228], [350, 204], [470, 226], [580, 208]]
    },
    observatory: {
      sky: ['#141838', '#232a5c', '#3d3a72'], far: '#1d2148',
      ground: ['#2c3560', '#1e2447'], horizon: 300, speckle: 'rgba(200,215,255,0.12)',
      ridge: [[0, 272], [120, 244], [260, 270], [400, 242], [580, 268]]
    },
    village: {
      sky: ['#5a6fc0', '#c97a8a', '#ffc98a'], far: '#4c4a78',
      ground: ['#7a6a7e', '#5d5068'], horizon: 300, path: 'rgba(226,204,190,0.5)',
      speckle: 'rgba(255,230,200,0.10)',
      ridge: [[0, 252], [100, 228], [220, 254], [340, 230], [460, 252], [580, 234]]
    }
  };

  function buildHarbor(rng) {
    var items = [];
    items.push(item('sun', 452, 84, 1.1, '#ffd166', '#ffd166', 0, 0));
    skyBits(rng, items, { clouds: 3, birds: 4, cloudColor: '#ffffff', birdColor: '#33526b' });
    items.push(item('lighthouse', 78, 296, 1.05, '#d94f3d', '#d94f3d', 0, 1));
    items.push(item('house', 196, 298, 0.92, '#f2e3c6', '#c65d4a', 2, 1));
    items.push(item('house', 300, 300, 0.8, '#cfe4ee', '#4a7d9c', 1, 1));
    items.push(item('house', 512, 298, 0.88, '#f6d9b8', '#8a5a7d', 3, 1));
    items.push(item('tree', 398, 300, 0.85, '#4e9a52', '#e4572e', 0, 1));
    items.push(item('boat', 168, 348, 1.0, '#c65d4a', '#f6efe0', 0, 2));
    items.push(item('boat', 356, 372, 0.82, '#3f7d9c', '#ffe3b3', 0, 2, true));
    items.push(item('boat', 492, 340, 0.66, '#7a5a9c', '#ffffff', 0, 2));
    items.push(item('lamp', 58, 446, 1.0, '#ffd98a', '#ffd98a', 0, 3));
    items.push(item('crate', 128, 444, 1.0, '#c9a876', '#c9a876', 0, 3));
    items.push(item('crate', 170, 446, 0.8, '#b89468', '#b89468', 1, 3));
    items.push(item('barrel', 232, 446, 1.0, '#9c6b42', '#9c6b42', 0, 3));
    items.push(item('barrel', 272, 447, 0.85, '#8a5f3a', '#8a5f3a', 0, 3));
    items.push(item('cat', 340, 444, 1.0, '#e8913d', '#e8913d', 0, 3));
    items.push(item('bench', 438, 446, 1.0, '#4a7d8c', '#4a7d8c', 0, 3));
    items.push(item('sign', 532, 446, 0.95, '#3f7d9c', '#e4572e', 0, 3));
    items.push(item('balloon', rng.range(240, 330), 120, 0.9, '#e4572e', '#e4572e', 0, 1));
    return items;
  }

  function buildMarket(rng) {
    var items = [];
    items.push(item('moon', 508, 70, 0.85, '#f6ead0', '#7a4a72', 0, 0));
    skyBits(rng, items, { clouds: 2, birds: 2, stars: 14, cloudColor: '#8a6a96', birdColor: '#2c2440' });
    items.push(item('house', 84, 272, 0.95, '#6e5a7d', '#463a63', 1, 1));
    items.push(item('house', 500, 272, 0.95, '#7d5a6e', '#463a63', 0, 1));
    items.push(item('bunting', 196, 118, 1.15, '#e4572e', '#f2b950', 0, 1));
    items.push(item('bunting', 408, 104, 1.15, '#4fd1c5', '#c65d8f', 2, 1));
    [110, 196, 290, 384, 478].forEach(function (x, i) {
      items.push(item('lantern', x, 158 + (i % 2) * 14, 0.95,
        ['#e4572e', '#f2b950', '#c65d8f', '#4fd1c5', '#e4572e'][i], '#f2b950', 0, 1));
    });
    items.push(item('stall', 128, 392, 1.05, '#c65d4a', '#c65d4a', 0, 2));
    items.push(item('stall', 306, 404, 1.15, '#3f7d9c', '#3f7d9c', 2, 2));
    items.push(item('stall', 482, 392, 1.0, '#7a5a9c', '#7a5a9c', 4, 2));
    items.push(item('cart', 212, 446, 0.95, '#8a6642', '#e8913d', 0, 3));
    items.push(item('crate', 392, 446, 0.9, '#c9a876', '#c9a876', 0, 3));
    items.push(item('barrel', 52, 446, 0.95, '#9c6b42', '#9c6b42', 0, 3));
    items.push(item('cat', 516, 444, 0.95, '#4a4a5e', '#4a4a5e', 0, 3, true));
    items.push(item('lamp', 306, 330, 0.8, '#ffd98a', '#ffd98a', 0, 1));
    scatter(rng, items, 'flower', 5, 30, 550, 424, 446, 0.8, 1.1,
      ['#e4572e', '#f2b950', '#c65d8f'], 3);
    return items;
  }

  function buildGarden(rng) {
    var items = [];
    items.push(item('sun', 86, 76, 1.0, '#ffd166', '#ffd166', 0, 0));
    skyBits(rng, items, { clouds: 3, birds: 3, cloudColor: '#ffffff', birdColor: '#3d6b4f' });
    items.push(item('kite', 448, 96, 1.0, '#e4572e', '#f2b950', 0, 1));
    items.push(item('tree', 76, 318, 1.25, '#3f8a4a', '#e4572e', 0, 2));
    items.push(item('tree', 512, 312, 1.15, '#4e9a52', '#f2b950', 0, 2));
    items.push(item('tree', 196, 292, 0.8, '#5da85e', '#c65d8f', 1, 1));
    items.push(item('tree', 398, 290, 0.75, '#3f8a4a', '#e4572e', 0, 1));
    items.push(item('fountain', 292, 386, 1.05, '#b8c4cc', '#b8c4cc', 0, 2));
    items.push(item('bench', 120, 412, 1.0, '#7d5a3d', '#7d5a3d', 0, 3));
    items.push(item('bench', 472, 416, 0.95, '#8a6642', '#8a6642', 0, 3));
    items.push(item('sign', 386, 446, 0.9, '#4e9a52', '#e4572e', 0, 3));
    items.push(item('cat', 196, 442, 0.95, '#f0e6da', '#f0e6da', 0, 3));
    items.push(item('bush', 44, 420, 1.0, '#3f8a4a', '#c65d8f', 0, 3));
    items.push(item('bush', 540, 428, 1.05, '#4e9a52', '#f2b950', 0, 3));
    items.push(item('mushroom', 150, 448, 1.0, '#d94f3d', '#d94f3d', 0, 3));
    items.push(item('lamp', 292, 300, 0.75, '#ffd98a', '#ffd98a', 0, 1));
    scatter(rng, items, 'flower', 14, 24, 556, 330, 448, 0.85, 1.25,
      ['#e4572e', '#f2b950', '#c65d8f', '#7a5a9c', '#ffffff'], 3);
    scatter(rng, items, 'grass', 10, 20, 560, 316, 448, 0.9, 1.4,
      ['#3f8a4a', '#5da85e'], 3);
    return items;
  }

  function buildObservatory(rng) {
    var items = [];
    items.push(item('moon', 92, 78, 1.15, '#f6ead0', '#232a5c', 0, 0));
    skyBits(rng, items, { stars: 42, birds: 0, clouds: 1, cloudColor: '#2c3263', birdColor: '#141838' });
    items.push(item('dome', 408, 330, 1.2, '#8a93b8', '#c9d2ee', 0, 2));
    items.push(item('house', 128, 336, 0.85, '#5d648f', '#33365c', 0, 2));
    items.push(item('telescope', 238, 420, 1.1, '#c65d4a', '#c65d4a', 0, 3));
    items.push(item('pine', 52, 392, 1.15, '#2e5d4f', '#2e5d4f', 1, 2));
    items.push(item('pine', 532, 398, 1.25, '#356854', '#356854', 0, 2));
    items.push(item('pine', 316, 348, 0.8, '#2e5d4f', '#2e5d4f', 0, 1));
    items.push(item('pine', 176, 360, 0.7, '#3d7560', '#3d7560', 1, 1));
    [150, 250, 350, 452].forEach(function (x, i) {
      items.push(item('lamp', x, 446 - (i % 2) * 8, 0.85, '#ffd98a', '#ffd98a', 0, 3));
    });
    items.push(item('bench', 96, 446, 0.95, '#5d648f', '#5d648f', 0, 3));
    items.push(item('sign', 500, 446, 0.9, '#3f7d9c', '#f2b950', 0, 3, true));
    items.push(item('cat', 300, 444, 0.9, '#2c2c3e', '#2c2c3e', 0, 3));
    items.push(item('rock', 196, 446, 1.0, '#6e7595', '#6e7595', 0, 3));
    items.push(item('rock', 540, 446, 0.8, '#7d84a5', '#7d84a5', 0, 3));
    items.push(item('balloon', 486, 130, 0.8, '#7a5a9c', '#7a5a9c', 0, 1));
    scatter(rng, items, 'grass', 8, 24, 556, 380, 448, 0.9, 1.3,
      ['#2e5d4f', '#3d7560'], 3);
    scatter(rng, items, 'flower', 6, 30, 550, 402, 448, 0.8, 1.05,
      ['#c9d2ee', '#f2b950', '#c65d8f'], 3);
    return items;
  }

  function buildVillage(rng) {
    var items = [];
    items.push(item('sun', 516, 92, 0.95, '#ffb35c', '#ffb35c', 0, 0));
    skyBits(rng, items, { clouds: 3, birds: 3, stars: 6, cloudColor: '#e8c9d4', birdColor: '#3c3558' });
    items.push(item('house', 92, 330, 1.1, '#f2e3c6', '#c65d4a', 2, 2));
    items.push(item('house', 228, 322, 0.95, '#cfe4ee', '#4a7d9c', 1, 2));
    items.push(item('house', 356, 330, 1.05, '#f6d9b8', '#8a5a7d', 3, 2));
    items.push(item('house', 492, 324, 0.92, '#e8d8ee', '#5d7d5a', 0, 2));
    items.push(item('bunting', 290, 168, 1.3, '#e4572e', '#4fd1c5', 1, 1));
    items.push(item('tree', 160, 356, 0.95, '#c97a3d', '#e4572e', 0, 2));
    items.push(item('tree', 430, 358, 0.9, '#b85c38', '#f2b950', 1, 2));
    items.push(item('lamp', 52, 444, 1.0, '#ffd98a', '#ffd98a', 0, 3));
    items.push(item('lamp', 540, 444, 1.0, '#ffd98a', '#ffd98a', 0, 3));
    items.push(item('cart', 292, 446, 1.0, '#8a6642', '#e4572e', 0, 3));
    items.push(item('crate', 150, 446, 0.95, '#c9a876', '#c9a876', 0, 3));
    items.push(item('barrel', 196, 447, 0.9, '#9c6b42', '#9c6b42', 0, 3));
    items.push(item('cat', 404, 444, 1.0, '#8a8a9c', '#8a8a9c', 0, 3, true));
    items.push(item('bench', 470, 446, 0.9, '#7d5a3d', '#7d5a3d', 0, 3));
    items.push(item('sign', 104, 446, 0.9, '#c65d4a', '#3f7d9c', 0, 3));
    items.push(item('well', 356, 446, 0.8, '#9aa3b8', '#c65d4a', 0, 3));
    scatter(rng, items, 'flower', 7, 28, 552, 414, 448, 0.8, 1.1,
      ['#e4572e', '#f2b950', '#c65d8f'], 3);
    return items;
  }

  var LEVELS = [
    { id: 'harbor', name: 'Harbor Dawn', build: buildHarbor,
      blurb: 'Fishing boats, a lighthouse, and one cat who supervises the pier.' },
    { id: 'market', name: 'Lantern Market', build: buildMarket,
      blurb: 'Dusk stalls under paper lanterns. The twin shops here too.' },
    { id: 'garden', name: 'Botanical Garden', build: buildGarden,
      blurb: 'A fountain, flower beds and a kite that will not sit still.' },
    { id: 'observatory', name: 'Observatory Hill', build: buildObservatory,
      blurb: 'Stars, pines and a telescope pointed at something changed.' },
    { id: 'village', name: 'Bakery Lane', build: buildVillage,
      blurb: 'Four cottages at golden hour, bunting overhead, bread in the cart.' }
  ];

  // ---- dealing the twin ----------------------------------------------------
  var RECOLORS = ['#d94f3d', '#3f7d9c', '#4e9a52', '#f2b950', '#c65d8f',
    '#7a5a9c', '#e8913d', '#4fd1c5', '#f6efe0', '#5d7d5a'];
  var NEVER = { star: 1, grass: 1, bunting: 1 };
  var FLIPPABLE = { boat: 1, cat: 1, sign: 1, kite: 1, bird: 1 };

  function cloneItems(items) {
    return items.map(function (it) {
      var copy = {};
      Object.keys(it).forEach(function (k) { copy[k] = it[k]; });
      return copy;
    });
  }

  function mutationTypesFor(it) {
    var types = ['remove', 'recolor', 'resize', 'move', 'variant'];
    if (FLIPPABLE[it.kind]) types.push('flip');
    if (it.kind === 'sun' || it.kind === 'moon' || it.kind === 'dome' ||
        it.kind === 'fountain' || it.kind === 'lighthouse') {
      types = ['recolor', 'resize', 'variant'];
    }
    if (it.kind === 'cloud') types = ['remove', 'move', 'resize'];
    if (it.kind === 'bird') types = ['remove', 'move', 'flip', 'resize'];
    return types;
  }

  function applyMutation(rng, twin, idx, type, subtle) {
    var it = twin[idx];
    if (type === 'remove') { twin.splice(idx, 1); return null; }
    if (type === 'recolor') {
      var choices = RECOLORS.filter(function (c) { return c !== it.c; });
      it.c = rng.pick(choices);
      if (rng.chance(0.5)) it.c2 = rng.pick(choices);
    } else if (type === 'resize') {
      it.s = it.s * (rng.chance(0.5) ? (subtle ? 1.24 : 1.38) : (subtle ? 0.8 : 0.7));
    } else if (type === 'move') {
      var dist = subtle ? rng.range(30, 42) : rng.range(40, 58);
      var ang = rng.range(0, Math.PI * 2);
      it.x = Math.max(24, Math.min(556, it.x + Math.cos(ang) * dist));
      it.y = Math.max(30, Math.min(448, it.y + Math.sin(ang) * dist * 0.55));
    } else if (type === 'variant') {
      it.v = (it.v + 1) % 4;
      // variants that change nothing visible for some kinds also shift colour
      if (['bench', 'barrel', 'rock', 'lamp', 'telescope', 'fountain'].indexOf(it.kind) >= 0) {
        it.c = rng.pick(RECOLORS.filter(function (c) { return c !== it.c; }));
      }
    } else if (type === 'flip') {
      it.flip = !it.flip;
    }
    return it;
  }

  // Returns { twin, diffs } — diffs carry hit circles in logical coordinates.
  function dealTwin(rng, items, count, subtle) {
    var twin = cloneItems(items);
    var eligible = items
      .map(function (it, i) { return i; })
      .filter(function (i) { return !NEVER[items[i].kind]; });
    var order = rng.shuffle(eligible);
    var diffs = [];
    var usedCenters = [];

    function farEnough(x, y) {
      return usedCenters.every(function (p) {
        var dx = p.x - x, dy = p.y - y;
        return dx * dx + dy * dy > 68 * 68;
      });
    }

    for (var n = 0; n < order.length && diffs.length < count; n++) {
      var idx = order[n];
      var orig = items[idx];
      var center = paint.centerOf(orig);
      if (!farEnough(center.x, center.y)) continue;
      var type = rng.pick(mutationTypesFor(orig));
      // find the same item in the twin (removals shift indices, so match by identity fields)
      var twinIdx = -1;
      for (var j = 0; j < twin.length; j++) {
        if (twin[j].kind === orig.kind && twin[j].x === orig.x && twin[j].y === orig.y &&
            !twin[j]._changed) { twinIdx = j; break; }
      }
      if (twinIdx < 0) continue;
      var changed = applyMutation(rng, twin, twinIdx, type, subtle);
      if (changed) changed._changed = true;
      var hit = { x: center.x, y: center.y };
      if (changed && type === 'move') {
        var nc = paint.centerOf(changed);
        hit = { x: (center.x + nc.x) / 2, y: (center.y + nc.y) / 2 };
      }
      diffs.push({
        id: diffs.length, kind: orig.kind, type: type,
        x: Math.round(hit.x), y: Math.round(hit.y),
        r: Math.max(27, Math.min(58, paint.radiusOf(orig) + 13)),
        found: false
      });
      usedCenters.push(center);
    }

    // top up with "extra item" differences if the scene ran short
    var extras = ['flower', 'bird', 'mushroom', 'balloon', 'cat', 'lantern'];
    var guard = 0;
    while (diffs.length < count && guard++ < 40) {
      var kind = rng.pick(extras);
      var ex = rng.range(50, 530), ey = kind === 'bird' || kind === 'balloon'
        ? rng.range(60, 150) : rng.range(400, 444);
      if (!farEnough(ex, ey)) continue;
      var extra = item(kind, ex, ey, rng.range(0.85, 1.1), rng.pick(RECOLORS),
        rng.pick(RECOLORS), rng.int(0, 3), 3, rng.chance(0.5));
      twin.push(extra);
      var ec = paint.centerOf(extra);
      diffs.push({
        id: diffs.length, kind: kind, type: 'extra',
        x: Math.round(ec.x), y: Math.round(ec.y),
        r: Math.max(27, paint.radiusOf(extra) + 13), found: false
      });
      usedCenters.push(ec);
    }
    twin.forEach(function (it) { delete it._changed; });
    return { twin: twin, diffs: diffs };
  }

  window.Twinlight = window.Twinlight || {};
  window.Twinlight.scenes = {
    THEMES: THEMES, LEVELS: LEVELS, dealTwin: dealTwin, cloneItems: cloneItems
  };
})();
