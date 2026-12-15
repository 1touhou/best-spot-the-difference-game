// Twinlight painter: every scene is a list of items (kind, place, size, colours,
// variant) and both panels render from that data, so the twin can never drift
// from the original except where a difference was deliberately dealt.
// Logical scene size is 580 x 450; canvases scale it up for crispness.
(function () {
  'use strict';

  var W = 580, H = 450;

  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
    var g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
    var b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function circle(ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function ellipse(ctx, x, y, rx, ry, fill) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function rr(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function poly(ctx, pts, fill) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function line(ctx, x1, y1, x2, y2, stroke, width) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = stroke; ctx.lineWidth = width || 2; ctx.lineCap = 'round';
    ctx.stroke();
  }
  function shadow(ctx, x, y, rx) { ellipse(ctx, x, y, rx, rx * 0.22, 'rgba(20,16,40,0.18)'); }

  // ---- sky items ---------------------------------------------------------
  function paintSun(ctx, it) {
    var r = 26 * it.s;
    circle(ctx, it.x, it.y, r * 1.55, 'rgba(255,214,120,0.25)');
    circle(ctx, it.x, it.y, r * 1.22, 'rgba(255,214,120,0.35)');
    circle(ctx, it.x, it.y, r, it.c);
    circle(ctx, it.x - r * 0.3, it.y - r * 0.3, r * 0.55, 'rgba(255,255,255,0.35)');
  }
  function paintMoon(ctx, it) {
    var r = 24 * it.s;
    circle(ctx, it.x, it.y, r * 1.5, 'rgba(220,228,255,0.16)');
    circle(ctx, it.x, it.y, r, it.c);
    circle(ctx, it.x + r * 0.45, it.y - r * 0.28, r * 0.82, it.c2);
    circle(ctx, it.x - r * 0.35, it.y + r * 0.3, r * 0.16, 'rgba(160,170,210,0.5)');
    circle(ctx, it.x - r * 0.1, it.y - r * 0.45, r * 0.11, 'rgba(160,170,210,0.5)');
  }
  function paintCloud(ctx, it) {
    var s = it.s;
    ctx.fillStyle = it.c;
    ellipse(ctx, it.x, it.y, 34 * s, 15 * s, it.c);
    circle(ctx, it.x - 20 * s, it.y + 2 * s, 15 * s, it.c);
    circle(ctx, it.x + 2 * s, it.y - 9 * s, 19 * s, it.c);
    circle(ctx, it.x + 24 * s, it.y + 3 * s, 14 * s, it.c);
    ellipse(ctx, it.x + 4 * s, it.y + 9 * s, 30 * s, 8 * s, shade(it.c, 0.9));
  }
  function paintBird(ctx, it) {
    var s = it.s, f = it.flip ? -1 : 1;
    ctx.strokeStyle = it.c; ctx.lineWidth = 2.4 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(it.x - 11 * s * f, it.y);
    ctx.quadraticCurveTo(it.x - 4 * s * f, it.y - 7 * s, it.x, it.y);
    ctx.quadraticCurveTo(it.x + 4 * s * f, it.y - 7 * s, it.x + 11 * s * f, it.y);
    ctx.stroke();
  }
  function paintStar(ctx, it) {
    var r = 5.5 * it.s;
    ctx.fillStyle = it.c;
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
      var rad = i % 2 === 0 ? r : r * 0.38;
      var px = it.x + Math.cos(ang) * rad, py = it.y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    circle(ctx, it.x, it.y, r * 1.7, 'rgba(255,240,190,0.14)');
  }
  function paintBalloon(ctx, it) {
    var s = it.s;
    ellipse(ctx, it.x, it.y, 17 * s, 21 * s, it.c);
    ellipse(ctx, it.x - 6 * s, it.y - 7 * s, 6 * s, 10 * s, 'rgba(255,255,255,0.35)');
    poly(ctx, [[it.x - 4 * s, it.y + 20 * s], [it.x + 4 * s, it.y + 20 * s], [it.x, it.y + 27 * s]], shade(it.c, 0.75));
    ctx.strokeStyle = 'rgba(60,50,80,0.65)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(it.x, it.y + 27 * s);
    ctx.quadraticCurveTo(it.x + 7 * s, it.y + 40 * s, it.x - 2 * s, it.y + 54 * s);
    ctx.stroke();
  }
  function paintKite(ctx, it) {
    var s = it.s;
    poly(ctx, [[it.x, it.y - 20 * s], [it.x + 15 * s, it.y], [it.x, it.y + 24 * s], [it.x - 15 * s, it.y]], it.c);
    poly(ctx, [[it.x, it.y - 20 * s], [it.x + 15 * s, it.y], [it.x, it.y]], it.c2);
    line(ctx, it.x, it.y - 20 * s, it.x, it.y + 24 * s, 'rgba(60,50,80,0.4)', 1.2);
    ctx.strokeStyle = 'rgba(60,50,80,0.55)'; ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(it.x, it.y + 24 * s);
    ctx.quadraticCurveTo(it.x - 14 * s, it.y + 44 * s, it.x - 6 * s, it.y + 66 * s);
    ctx.stroke();
    for (var i = 0; i < 3; i++) {
      var bx = it.x - (9 - i * 2) * s, by = it.y + (36 + i * 13) * s;
      poly(ctx, [[bx - 5 * s, by], [bx + 5 * s, by], [bx, by + 6 * s]], i % 2 ? it.c2 : it.c);
    }
  }

  // ---- buildings & big props ----------------------------------------------
  function paintHouse(ctx, it) {
    var s = it.s, w = 74 * s, h = 56 * s, x = it.x - w / 2, y = it.y - h;
    shadow(ctx, it.x, it.y + 3, w * 0.58);
    rr(ctx, x, y, w, h, 3, it.c);
    poly(ctx, [[x - 7 * s, y + 2 * s], [it.x, y - 30 * s], [x + w + 7 * s, y + 2 * s]], it.c2);
    rr(ctx, it.x + w * 0.22, y - 26 * s, 9 * s, 18 * s, 2, shade(it.c, 0.72));
    var lit = it.v % 2 === 0 ? '#ffd98a' : '#bfe3ee';
    rr(ctx, x + 9 * s, y + 12 * s, 15 * s, 17 * s, 2, lit);
    rr(ctx, x + w - 24 * s, y + 12 * s, 15 * s, 17 * s, 2, lit);
    line(ctx, x + 16.5 * s, y + 12 * s, x + 16.5 * s, y + 29 * s, shade(it.c, 0.6), 1.6);
    line(ctx, x + w - 16.5 * s, y + 12 * s, x + w - 16.5 * s, y + 29 * s, shade(it.c, 0.6), 1.6);
    rr(ctx, it.x - 8 * s, it.y - 30 * s, 16 * s, 30 * s, 6 * s, shade(it.c2, 0.85));
    circle(ctx, it.x + 4.5 * s, it.y - 15 * s, 1.8 * s, '#ffe9b0');
    if (it.v >= 2) { // striped awning over the door
      for (var i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? '#f6efe0' : it.c2;
        ctx.fillRect(it.x - 14 * s + i * 7 * s, it.y - 38 * s, 7 * s, 7 * s);
      }
    }
  }
  function paintLighthouse(ctx, it) {
    var s = it.s, h = 118 * s, w = 30 * s;
    shadow(ctx, it.x, it.y + 3, w * 0.9);
    poly(ctx, [[it.x - w / 2, it.y], [it.x - w * 0.36, it.y - h], [it.x + w * 0.36, it.y - h], [it.x + w / 2, it.y]], '#f6efe0');
    for (var i = 0; i < 3; i++) {
      var y0 = it.y - h * (0.18 + i * 0.27), y1 = y0 - h * 0.14;
      var w0 = w * (0.5 - (0.18 + i * 0.27) * 0.14), w1 = w * (0.5 - (0.32 + i * 0.27) * 0.14);
      poly(ctx, [[it.x - w0, y0], [it.x - w1, y1], [it.x + w1, y1], [it.x + w0, y0]], it.c);
    }
    rr(ctx, it.x - 13 * s, it.y - h - 8 * s, 26 * s, 6 * s, 2, '#3c4066');
    rr(ctx, it.x - 9 * s, it.y - h - 24 * s, 18 * s, 17 * s, 3, '#ffd98a');
    poly(ctx, [[it.x - 13 * s, it.y - h - 24 * s], [it.x, it.y - h - 38 * s], [it.x + 13 * s, it.y - h - 24 * s]], it.c);
    circle(ctx, it.x, it.y - h - 15 * s, 5 * s, '#fff3c4');
    rr(ctx, it.x - 5 * s, it.y - 20 * s, 10 * s, 20 * s, 4 * s, '#3c4066');
  }
  function paintDome(ctx, it) { // observatory
    var s = it.s, w = 96 * s, h = 52 * s, x = it.x - w / 2, y = it.y - h;
    shadow(ctx, it.x, it.y + 3, w * 0.6);
    rr(ctx, x, y, w, h, 4, it.c);
    ctx.beginPath(); ctx.arc(it.x, y, w * 0.42, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = it.c2; ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(it.x, y, w * 0.42, Math.PI, 0); ctx.closePath(); ctx.clip();
    ctx.fillStyle = 'rgba(16,18,40,0.55)';
    ctx.fillRect(it.x + w * 0.1, y - w * 0.44, 13 * s, w * 0.44);
    ctx.restore();
    line(ctx, it.x + w * 0.1 + 6 * s, y - w * 0.3, it.x + w * 0.42, y - w * 0.52, '#2c3054', 7 * s);
    circle(ctx, it.x + w * 0.44, y - w * 0.53, 5 * s, '#ffd98a');
    rr(ctx, it.x - 9 * s, it.y - 32 * s, 18 * s, 32 * s, 7 * s, shade(it.c, 0.62));
    rr(ctx, x + 12 * s, y + 14 * s, 14 * s, 16 * s, 2, '#ffd98a');
    rr(ctx, x + w - 26 * s, y + 14 * s, 14 * s, 16 * s, 2, '#ffd98a');
  }
  function paintStall(ctx, it) { // market stall with striped canopy
    var s = it.s, w = 92 * s;
    shadow(ctx, it.x, it.y + 3, w * 0.58);
    rr(ctx, it.x - w / 2, it.y - 34 * s, w, 34 * s, 3, shade(it.c, 0.55));
    rr(ctx, it.x - w / 2 - 3 * s, it.y - 40 * s, w + 6 * s, 9 * s, 3, shade(it.c, 0.75));
    for (var i = 0; i < 6; i++) { // goods on the counter
      circle(ctx, it.x - w / 2 + 12 * s + i * 14 * s, it.y - 44 * s, 6.5 * s,
        ['#e4572e', '#f2b950', '#7fb069', '#c65d8f', '#e4572e', '#f2b950'][(i + it.v) % 6]);
    }
    line(ctx, it.x - w / 2 + 4 * s, it.y - 40 * s, it.x - w / 2 + 4 * s, it.y - 78 * s, '#5b4636', 4 * s);
    line(ctx, it.x + w / 2 - 4 * s, it.y - 40 * s, it.x + w / 2 - 4 * s, it.y - 78 * s, '#5b4636', 4 * s);
    for (var j = 0; j < 7; j++) {
      ctx.fillStyle = j % 2 ? '#f6efe0' : it.c;
      var sx = it.x - w / 2 - 6 * s + j * ((w + 12 * s) / 7);
      poly(ctx, [[sx, it.y - 76 * s], [sx + (w + 12 * s) / 7, it.y - 76 * s],
                 [sx + (w + 12 * s) / 7 - 4 * s, it.y - 94 * s], [sx + 4 * s, it.y - 94 * s]], ctx.fillStyle);
      circle(ctx, sx + (w + 12 * s) / 14, it.y - 75 * s, 4.6 * s, ctx.fillStyle);
    }
  }
  function paintBoat(ctx, it) {
    var s = it.s, f = it.flip ? -1 : 1;
    ellipse(ctx, it.x, it.y + 8 * s, 44 * s, 6 * s, 'rgba(255,255,255,0.22)');
    poly(ctx, [[it.x - 42 * s, it.y - 12 * s], [it.x + 42 * s, it.y - 12 * s],
               [it.x + 30 * s, it.y + 6 * s], [it.x - 30 * s, it.y + 6 * s]], it.c);
    rr(ctx, it.x - 44 * s, it.y - 17 * s, 88 * s, 7 * s, 3, shade(it.c, 0.7));
    line(ctx, it.x, it.y - 14 * s, it.x, it.y - 74 * s, '#5b4636', 3.4 * s);
    poly(ctx, [[it.x + 3 * s * f, it.y - 72 * s], [it.x + 3 * s * f, it.y - 20 * s],
               [it.x + 34 * s * f, it.y - 20 * s]], it.c2);
    poly(ctx, [[it.x - 3 * s * f, it.y - 66 * s], [it.x - 3 * s * f, it.y - 20 * s],
               [it.x - 24 * s * f, it.y - 20 * s]], shade(it.c2, 0.88));
    poly(ctx, [[it.x, it.y - 74 * s], [it.x + 15 * s * f, it.y - 69 * s], [it.x, it.y - 63 * s]], '#e4572e');
    circle(ctx, it.x - 18 * s, it.y - 6 * s, 4 * s, '#f6efe0');
    circle(ctx, it.x + 16 * s, it.y - 6 * s, 4 * s, '#f6efe0');
  }
  function paintFountain(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 4, 52 * s);
    ellipse(ctx, it.x, it.y - 8 * s, 50 * s, 15 * s, shade(it.c, 0.8));
    ellipse(ctx, it.x, it.y - 12 * s, 46 * s, 13 * s, '#7fd4e8');
    ellipse(ctx, it.x - 14 * s, it.y - 14 * s, 16 * s, 4 * s, 'rgba(255,255,255,0.5)');
    rr(ctx, it.x - 6 * s, it.y - 52 * s, 12 * s, 42 * s, 4, it.c);
    ellipse(ctx, it.x, it.y - 52 * s, 24 * s, 8 * s, shade(it.c, 0.85));
    ellipse(ctx, it.x, it.y - 55 * s, 20 * s, 6.5 * s, '#7fd4e8');
    circle(ctx, it.x, it.y - 66 * s, 6 * s, it.c);
    ctx.strokeStyle = 'rgba(190,235,250,0.85)'; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
    [-1, 1].forEach(function (dir) {
      ctx.beginPath();
      ctx.moveTo(it.x, it.y - 64 * s);
      ctx.quadraticCurveTo(it.x + dir * 22 * s, it.y - 58 * s, it.x + dir * 30 * s, it.y - 34 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(it.x + dir * 18 * s, it.y - 52 * s);
      ctx.quadraticCurveTo(it.x + dir * 38 * s, it.y - 44 * s, it.x + dir * 42 * s, it.y - 16 * s);
      ctx.stroke();
    });
  }
  function paintTelescope(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 3, 30 * s);
    line(ctx, it.x, it.y - 34 * s, it.x - 20 * s, it.y, '#3c4066', 4 * s);
    line(ctx, it.x, it.y - 34 * s, it.x + 20 * s, it.y, '#3c4066', 4 * s);
    line(ctx, it.x, it.y - 34 * s, it.x, it.y, '#3c4066', 4 * s);
    ctx.save();
    ctx.translate(it.x, it.y - 40 * s);
    ctx.rotate(-0.62);
    rr(ctx, -34 * s, -8 * s, 68 * s, 16 * s, 7 * s, it.c);
    rr(ctx, 26 * s, -10 * s, 12 * s, 20 * s, 4 * s, shade(it.c, 0.7));
    circle(ctx, 38 * s, 0, 6 * s, '#bfe3ee');
    rr(ctx, -42 * s, -4 * s, 10 * s, 8 * s, 3 * s, '#2c3054');
    ctx.restore();
    circle(ctx, it.x, it.y - 36 * s, 6 * s, '#f2b950');
  }

  // ---- plants & street furniture ------------------------------------------
  function paintTree(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 3, 30 * s);
    poly(ctx, [[it.x - 5 * s, it.y], [it.x - 2.5 * s, it.y - 34 * s],
               [it.x + 2.5 * s, it.y - 34 * s], [it.x + 5 * s, it.y]], '#6b4a33');
    circle(ctx, it.x, it.y - 58 * s, 27 * s, it.c);
    circle(ctx, it.x - 22 * s, it.y - 42 * s, 19 * s, shade(it.c, 0.92));
    circle(ctx, it.x + 22 * s, it.y - 42 * s, 19 * s, shade(it.c, 1.06));
    circle(ctx, it.x - 8 * s, it.y - 66 * s, 15 * s, shade(it.c, 1.14));
    if (it.v % 2 === 0) { // fruit dots
      var spots = [[-16, -52], [10, -70], [20, -44], [-4, -40], [14, -58]];
      spots.forEach(function (p) { circle(ctx, it.x + p[0] * s, it.y + p[1] * s, 3.4 * s, it.c2); });
    }
  }
  function paintPine(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 3, 24 * s);
    rr(ctx, it.x - 4 * s, it.y - 16 * s, 8 * s, 16 * s, 2, '#6b4a33');
    for (var i = 0; i < 3; i++) {
      var w = (44 - i * 11) * s, yb = it.y - (12 + i * 24) * s;
      poly(ctx, [[it.x - w / 2, yb], [it.x, yb - 34 * s], [it.x + w / 2, yb]], shade(it.c, 0.88 + i * 0.1));
    }
    if (it.v % 2 === 1) circle(ctx, it.x, it.y - 92 * s, 4 * s, '#f2b950');
  }
  function paintLamp(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 2, 14 * s);
    line(ctx, it.x, it.y, it.x, it.y - 62 * s, '#33365c', 4.5 * s);
    rr(ctx, it.x - 8 * s, it.y - 4 * s, 16 * s, 5 * s, 2, '#33365c');
    circle(ctx, it.x, it.y - 70 * s, 17 * s, 'rgba(255,217,138,0.28)');
    poly(ctx, [[it.x - 11 * s, it.y - 60 * s], [it.x + 11 * s, it.y - 60 * s],
               [it.x + 7 * s, it.y - 80 * s], [it.x - 7 * s, it.y - 80 * s]], it.c);
    poly(ctx, [[it.x - 13 * s, it.y - 80 * s], [it.x, it.y - 90 * s], [it.x + 13 * s, it.y - 80 * s]], '#33365c');
    circle(ctx, it.x, it.y - 70 * s, 4.5 * s, '#fff3c4');
  }
  function paintBench(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 2, 36 * s);
    rr(ctx, it.x - 34 * s, it.y - 26 * s, 68 * s, 6 * s, 3, it.c);
    rr(ctx, it.x - 34 * s, it.y - 38 * s, 68 * s, 6 * s, 3, shade(it.c, 1.08));
    rr(ctx, it.x - 36 * s, it.y - 14 * s, 72 * s, 7 * s, 3, shade(it.c, 0.92));
    line(ctx, it.x - 28 * s, it.y - 38 * s, it.x - 28 * s, it.y, '#3c4066', 4 * s);
    line(ctx, it.x + 28 * s, it.y - 38 * s, it.x + 28 * s, it.y, '#3c4066', 4 * s);
  }
  function paintSign(ctx, it) {
    var s = it.s, f = it.flip ? -1 : 1;
    shadow(ctx, it.x, it.y + 2, 12 * s);
    line(ctx, it.x, it.y, it.x, it.y - 54 * s, '#6b4a33', 5 * s);
    poly(ctx, [[it.x - 4 * s, it.y - 54 * s], [it.x + 30 * s * f, it.y - 54 * s],
               [it.x + 38 * s * f, it.y - 47 * s], [it.x + 30 * s * f, it.y - 40 * s],
               [it.x - 4 * s, it.y - 40 * s]], it.c);
    poly(ctx, [[it.x - 4 * s, it.y - 36 * s], [it.x - 26 * s * f, it.y - 36 * s],
               [it.x - 33 * s * f, it.y - 30 * s], [it.x - 26 * s * f, it.y - 24 * s],
               [it.x - 4 * s, it.y - 24 * s]], it.c2);
    circle(ctx, it.x, it.y - 56 * s, 3.5 * s, '#f2b950');
  }
  function paintCrate(ctx, it) {
    var s = it.s, w = 36 * s;
    shadow(ctx, it.x, it.y + 2, w * 0.6);
    rr(ctx, it.x - w / 2, it.y - w, w, w, 3, it.c);
    ctx.strokeStyle = shade(it.c, 0.68); ctx.lineWidth = 2.4 * s;
    ctx.strokeRect(it.x - w / 2 + 3 * s, it.y - w + 3 * s, w - 6 * s, w - 6 * s);
    line(ctx, it.x - w / 2 + 3 * s, it.y - w + 3 * s, it.x + w / 2 - 3 * s, it.y - 3 * s, shade(it.c, 0.68), 2.2 * s);
    line(ctx, it.x + w / 2 - 3 * s, it.y - w + 3 * s, it.x - w / 2 + 3 * s, it.y - 3 * s, shade(it.c, 0.68), 2.2 * s);
    if (it.v % 2 === 0) { // apples peeking out
      circle(ctx, it.x - 9 * s, it.y - w - 2 * s, 6 * s, '#d94f3d');
      circle(ctx, it.x + 3 * s, it.y - w - 5 * s, 6.5 * s, '#e4572e');
      circle(ctx, it.x + 13 * s, it.y - w - 1 * s, 5.5 * s, '#d94f3d');
    }
  }
  function paintBarrel(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 2, 20 * s);
    ctx.beginPath();
    ctx.moveTo(it.x - 15 * s, it.y);
    ctx.quadraticCurveTo(it.x - 20 * s, it.y - 22 * s, it.x - 14 * s, it.y - 42 * s);
    ctx.lineTo(it.x + 14 * s, it.y - 42 * s);
    ctx.quadraticCurveTo(it.x + 20 * s, it.y - 22 * s, it.x + 15 * s, it.y);
    ctx.closePath(); ctx.fillStyle = it.c; ctx.fill();
    ellipse(ctx, it.x, it.y - 42 * s, 14 * s, 4.5 * s, shade(it.c, 1.18));
    ctx.strokeStyle = shade(it.c, 0.6); ctx.lineWidth = 3 * s;
    [-10, -30].forEach(function (dy) {
      ctx.beginPath();
      ctx.moveTo(it.x - 18 * s, it.y + dy * s);
      ctx.quadraticCurveTo(it.x, it.y + (dy + 4) * s, it.x + 18 * s, it.y + dy * s);
      ctx.stroke();
    });
  }
  function paintLantern(ctx, it) { // hanging paper lantern
    var s = it.s;
    line(ctx, it.x, it.y - 34 * s, it.x, it.y - 16 * s, 'rgba(50,44,80,0.7)', 1.6);
    circle(ctx, it.x, it.y, 21 * s, 'rgba(255,205,110,0.22)');
    ellipse(ctx, it.x, it.y, 15 * s, 17 * s, it.c);
    ctx.strokeStyle = shade(it.c, 0.78); ctx.lineWidth = 1.6 * s;
    [-9, -4.5, 0, 4.5, 9].forEach(function (dx) {
      ctx.beginPath();
      ctx.ellipse(it.x, it.y, Math.abs(dx) * s + 2 * s, 17 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    rr(ctx, it.x - 6 * s, it.y - 20 * s, 12 * s, 5 * s, 2, '#8a5a2b');
    rr(ctx, it.x - 6 * s, it.y + 15 * s, 12 * s, 5 * s, 2, '#8a5a2b');
    line(ctx, it.x, it.y + 20 * s, it.x, it.y + 30 * s, '#d94f3d', 2.4 * s);
  }
  function paintBunting(ctx, it) { // string of pennant flags between two poles' span
    var s = it.s, w = 120 * s;
    ctx.strokeStyle = 'rgba(50,44,80,0.75)'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(it.x - w / 2, it.y - 26 * s);
    ctx.quadraticCurveTo(it.x, it.y - 6 * s, it.x + w / 2, it.y - 26 * s);
    ctx.stroke();
    var cols = [it.c, it.c2, '#f2b950', '#4fd1c5', '#c65d8f'];
    for (var i = 0; i < 7; i++) {
      var t = (i + 0.5) / 7;
      var px = it.x - w / 2 + w * t;
      var py = it.y - 26 * s + 20 * s * (1 - Math.pow(2 * t - 1, 2)) * 0.85;
      poly(ctx, [[px - 8 * s, py], [px + 8 * s, py], [px, py + 17 * s]], cols[(i + it.v) % cols.length]);
    }
  }
  function paintCat(ctx, it) {
    var s = it.s, f = it.flip ? -1 : 1;
    shadow(ctx, it.x, it.y + 2, 20 * s);
    ellipse(ctx, it.x, it.y - 12 * s, 17 * s, 13 * s, it.c);
    circle(ctx, it.x + 15 * s * f, it.y - 24 * s, 10.5 * s, it.c);
    poly(ctx, [[it.x + 7 * s * f, it.y - 31 * s], [it.x + 10 * s * f, it.y - 41 * s], [it.x + 14 * s * f, it.y - 32 * s]], it.c);
    poly(ctx, [[it.x + 17 * s * f, it.y - 32 * s], [it.x + 21 * s * f, it.y - 41 * s], [it.x + 24 * s * f, it.y - 30 * s]], it.c);
    ctx.strokeStyle = it.c; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(it.x - 15 * s * f, it.y - 14 * s);
    ctx.quadraticCurveTo(it.x - 28 * s * f, it.y - 26 * s, it.x - 24 * s * f, it.y - 40 * s);
    ctx.stroke();
    circle(ctx, it.x + 18 * s * f, it.y - 25 * s, 1.7 * s, '#2c2440');
    if (it.v % 2 === 0) { // chest patch + collar bell
      ellipse(ctx, it.x + 10 * s * f, it.y - 12 * s, 7 * s, 9 * s, 'rgba(255,255,255,0.75)');
      circle(ctx, it.x + 14 * s * f, it.y - 15 * s, 3 * s, '#f2b950');
    }
  }
  function paintBush(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 2, 26 * s);
    circle(ctx, it.x - 16 * s, it.y - 12 * s, 15 * s, shade(it.c, 0.92));
    circle(ctx, it.x + 16 * s, it.y - 12 * s, 15 * s, shade(it.c, 1.04));
    circle(ctx, it.x, it.y - 20 * s, 18 * s, it.c);
    if (it.v % 2 === 0) {
      [[-14, -22], [4, -30], [16, -16], [-2, -14]].forEach(function (p) {
        circle(ctx, it.x + p[0] * s, it.y + p[1] * s, 3.2 * s, it.c2);
      });
    }
  }
  function paintFlower(ctx, it) {
    var s = it.s;
    line(ctx, it.x, it.y, it.x, it.y - 16 * s, '#4e7d46', 2.4 * s);
    ellipse(ctx, it.x - 5 * s, it.y - 7 * s, 5 * s, 2.6 * s, '#5d9455');
    for (var i = 0; i < 5; i++) {
      var ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
      circle(ctx, it.x + Math.cos(ang) * 6 * s, it.y - 20 * s + Math.sin(ang) * 6 * s, 5 * s, it.c);
    }
    circle(ctx, it.x, it.y - 20 * s, 4 * s, '#f2b950');
  }
  function paintMushroom(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 1, 13 * s);
    rr(ctx, it.x - 5 * s, it.y - 16 * s, 10 * s, 16 * s, 4 * s, '#f3e7d3');
    ctx.beginPath(); ctx.arc(it.x, it.y - 14 * s, 15 * s, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = it.c; ctx.fill();
    circle(ctx, it.x - 7 * s, it.y - 22 * s, 3 * s, 'rgba(255,255,255,0.85)');
    circle(ctx, it.x + 5 * s, it.y - 26 * s, 2.4 * s, 'rgba(255,255,255,0.85)');
    circle(ctx, it.x + 10 * s, it.y - 18 * s, 2 * s, 'rgba(255,255,255,0.85)');
  }
  function paintRock(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 2, 22 * s);
    poly(ctx, [[it.x - 20 * s, it.y], [it.x - 14 * s, it.y - 16 * s], [it.x - 2 * s, it.y - 23 * s],
               [it.x + 13 * s, it.y - 18 * s], [it.x + 20 * s, it.y]], it.c);
    poly(ctx, [[it.x - 14 * s, it.y - 16 * s], [it.x - 2 * s, it.y - 23 * s],
               [it.x + 4 * s, it.y - 8 * s], [it.x - 6 * s, it.y - 4 * s]], shade(it.c, 1.16));
  }
  function paintGrass(ctx, it) {
    var s = it.s;
    ctx.strokeStyle = it.c; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
    [-8, -3, 2, 7].forEach(function (dx, i) {
      ctx.beginPath();
      ctx.moveTo(it.x + dx * s, it.y);
      ctx.quadraticCurveTo(it.x + dx * s, it.y - 10 * s, it.x + (dx + (i % 2 ? 5 : -5)) * s, it.y - 16 * s);
      ctx.stroke();
    });
  }
  function paintCart(ctx, it) { // hand cart with pumpkins / sacks
    var s = it.s;
    shadow(ctx, it.x, it.y + 3, 42 * s);
    poly(ctx, [[it.x - 38 * s, it.y - 34 * s], [it.x + 38 * s, it.y - 34 * s],
               [it.x + 30 * s, it.y - 12 * s], [it.x - 30 * s, it.y - 12 * s]], it.c);
    line(ctx, it.x + 34 * s, it.y - 26 * s, it.x + 52 * s, it.y - 40 * s, shade(it.c, 0.7), 4 * s);
    circle(ctx, it.x - 20 * s, it.y - 8 * s, 11 * s, '#4a3a2e');
    circle(ctx, it.x - 20 * s, it.y - 8 * s, 4.5 * s, '#c9a876');
    circle(ctx, it.x + 22 * s, it.y - 8 * s, 11 * s, '#4a3a2e');
    circle(ctx, it.x + 22 * s, it.y - 8 * s, 4.5 * s, '#c9a876');
    circle(ctx, it.x - 18 * s, it.y - 40 * s, 12 * s, it.c2);
    circle(ctx, it.x + 4 * s, it.y - 45 * s, 13 * s, shade(it.c2, 1.08));
    circle(ctx, it.x + 24 * s, it.y - 39 * s, 11 * s, shade(it.c2, 0.92));
    line(ctx, it.x + 4 * s, it.y - 57 * s, it.x + 7 * s, it.y - 63 * s, '#4e7d46', 3 * s);
  }
  function paintWell(ctx, it) {
    var s = it.s;
    shadow(ctx, it.x, it.y + 3, 34 * s);
    rr(ctx, it.x - 28 * s, it.y - 30 * s, 56 * s, 30 * s, 5 * s, it.c);
    ellipse(ctx, it.x, it.y - 30 * s, 28 * s, 8 * s, shade(it.c, 1.14));
    ellipse(ctx, it.x, it.y - 30 * s, 21 * s, 5.5 * s, '#2e4a66');
    line(ctx, it.x - 24 * s, it.y - 28 * s, it.x - 24 * s, it.y - 72 * s, '#6b4a33', 5 * s);
    line(ctx, it.x + 24 * s, it.y - 28 * s, it.x + 24 * s, it.y - 72 * s, '#6b4a33', 5 * s);
    poly(ctx, [[it.x - 34 * s, it.y - 70 * s], [it.x, it.y - 92 * s], [it.x + 34 * s, it.y - 70 * s]], it.c2);
    line(ctx, it.x, it.y - 70 * s, it.x, it.y - 48 * s, 'rgba(50,44,80,0.8)', 1.8);
    poly(ctx, [[it.x - 8 * s, it.y - 48 * s], [it.x + 8 * s, it.y - 48 * s],
               [it.x + 6 * s, it.y - 36 * s], [it.x - 6 * s, it.y - 36 * s]], '#8a5a2b');
  }

  var PAINTERS = {
    sun: paintSun, moon: paintMoon, cloud: paintCloud, bird: paintBird,
    star: paintStar, balloon: paintBalloon, kite: paintKite,
    house: paintHouse, lighthouse: paintLighthouse, dome: paintDome,
    stall: paintStall, boat: paintBoat, fountain: paintFountain,
    telescope: paintTelescope, tree: paintTree, pine: paintPine,
    lamp: paintLamp, bench: paintBench, sign: paintSign, crate: paintCrate,
    barrel: paintBarrel, lantern: paintLantern, bunting: paintBunting,
    cat: paintCat, bush: paintBush, flower: paintFlower,
    mushroom: paintMushroom, rock: paintRock, grass: paintGrass,
    cart: paintCart, well: paintWell
  };
  // approximate visual radius (logical px at scale 1) for hit-testing
  var RADIUS = {
    sun: 30, moon: 27, cloud: 36, bird: 15, star: 11, balloon: 24, kite: 26,
    house: 46, lighthouse: 40, dome: 52, stall: 54, boat: 48, fountain: 52,
    telescope: 40, tree: 42, pine: 40, lamp: 34, bench: 38, sign: 34,
    crate: 26, barrel: 24, lantern: 24, bunting: 44, cat: 26, bush: 28,
    flower: 15, mushroom: 17, rock: 22, grass: 13, cart: 44, well: 40
  };
  // vertical centre offset from the item anchor (anchor = ground point)
  var CENTER_DY = {
    sun: 0, moon: 0, cloud: 0, bird: 0, star: 0, balloon: 6, kite: 8,
    house: -42, lighthouse: -66, dome: -46, stall: -52, boat: -30,
    fountain: -34, telescope: -38, tree: -48, pine: -46, lamp: -46,
    bench: -20, sign: -36, crate: -20, barrel: -22, lantern: 0,
    bunting: -14, cat: -20, bush: -16, flower: -14, mushroom: -14,
    rock: -10, grass: -8, cart: -30, well: -44
  };

  // ---- backdrop ------------------------------------------------------------
  function paintBackdrop(ctx, theme) {
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, theme.sky[0]);
    sky.addColorStop(0.62, theme.sky[1]);
    sky.addColorStop(1, theme.sky[2]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // distant silhouette ridge / rooftops
    ctx.fillStyle = theme.far;
    ctx.beginPath();
    ctx.moveTo(0, theme.horizon);
    theme.ridge.forEach(function (p) { ctx.lineTo(p[0], p[1]); });
    ctx.lineTo(W, theme.horizon);
    ctx.closePath(); ctx.fill();

    // ground / water
    var g = ctx.createLinearGradient(0, theme.horizon, 0, H);
    g.addColorStop(0, theme.ground[0]);
    g.addColorStop(1, theme.ground[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, theme.horizon, W, H - theme.horizon);

    if (theme.shore) { // sandy far shore the harbour houses stand on
      ctx.fillStyle = theme.shore;
      ctx.beginPath();
      ctx.moveTo(0, theme.horizon + 4);
      ctx.quadraticCurveTo(W * 0.3, theme.horizon - 6, W * 0.55, theme.horizon + 3);
      ctx.quadraticCurveTo(W * 0.8, theme.horizon + 10, W, theme.horizon + 2);
      ctx.lineTo(W, theme.horizon + 24);
      ctx.quadraticCurveTo(W * 0.5, theme.horizon + 34, 0, theme.horizon + 24);
      ctx.closePath(); ctx.fill();
    }
    if (theme.water) {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (var i = 0; i < 26; i++) {
        var wx = (i * 83) % W, wy = theme.horizon + 16 + ((i * 47) % (H - theme.horizon - 30));
        var wl = 16 + (i % 4) * 9;
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + wl, wy); ctx.stroke();
      }
      // sun glitter path
      ctx.fillStyle = 'rgba(255,214,120,0.20)';
      ctx.beginPath();
      ctx.moveTo(theme.glitter - 16, theme.horizon);
      ctx.lineTo(theme.glitter + 16, theme.horizon);
      ctx.lineTo(theme.glitter + 52, H);
      ctx.lineTo(theme.glitter - 52, H);
      ctx.closePath(); ctx.fill();
    }
    if (theme.path) {
      ctx.fillStyle = theme.path;
      ctx.beginPath();
      ctx.moveTo(W * 0.36, theme.horizon + 6);
      ctx.lineTo(W * 0.64, theme.horizon + 6);
      ctx.lineTo(W * 0.94, H);
      ctx.lineTo(W * 0.06, H);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,70,50,0.25)'; ctx.lineWidth = 2;
      for (var j = 1; j <= 4; j++) {
        var py = theme.horizon + 6 + j * ((H - theme.horizon) / 4.4);
        var spread = 0.14 + j * 0.075;
        ctx.beginPath();
        ctx.moveTo(W * (0.5 - spread), py);
        ctx.lineTo(W * (0.5 + spread), py);
        ctx.stroke();
      }
    }
    if (theme.dock) { // wooden pier across the foreground
      var dy = H - 62;
      ctx.fillStyle = '#8a6642';
      ctx.fillRect(0, dy, W, 62);
      ctx.fillStyle = '#75552f';
      ctx.fillRect(0, dy, W, 7);
      ctx.strokeStyle = 'rgba(70,48,26,0.55)'; ctx.lineWidth = 2;
      for (var d = 0; d < 12; d++) {
        ctx.beginPath(); ctx.moveTo(d * 52 + 8, dy + 7); ctx.lineTo(d * 52 + 8, H); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,226,170,0.16)';
      ctx.fillRect(0, dy + 7, W, 4);
    }
    if (theme.speckle) {
      ctx.fillStyle = theme.speckle;
      for (var k = 0; k < 90; k++) {
        var sx = (k * 61 + 17) % W;
        var sy = theme.horizon + 8 + ((k * 37) % (H - theme.horizon - 14));
        ctx.fillRect(sx, sy, 3, 2);
      }
    }
    // soft vignette so panels feel like framed pictures
    var v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(10,8,30,0.20)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }

  function paintScene(ctx, theme, items) {
    paintBackdrop(ctx, theme);
    var sorted = items.slice().sort(function (a, b) {
      return (a.layer - b.layer) || (a.y - b.y);
    });
    sorted.forEach(function (it) {
      var fn = PAINTERS[it.kind];
      if (fn) fn(ctx, it);
    });
  }

  window.Twinlight = window.Twinlight || {};
  window.Twinlight.paint = {
    W: W, H: H, paintScene: paintScene, shade: shade,
    radiusOf: function (it) { return (RADIUS[it.kind] || 24) * it.s; },
    centerOf: function (it) {
      return { x: it.x, y: it.y + (CENTER_DY[it.kind] || 0) * it.s };
    }
  };
})();
