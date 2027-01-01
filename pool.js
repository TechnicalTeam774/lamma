/* ===== لمّة — بلياردو 8 (فيزيا + قواعد + كمبيوتر + رسم + تحكم) =====
   ملف لوحده بيتحمّل بس لما حد يفتح البلياردو. كل الرسم معمول بالكود، مفيش صور. */
(function (root) {
'use strict';

/* ---------- الترابيزة: وحدات منطقية، الطول 1000 والعرض 500 ---------- */
var W = 1000, H = 500, R = 12, D = 24, D2 = D * D, F = 38;
var CP = 35, SP = 25, HEAD_X = 250, FOOT_X = 735;
var MAXV = 3300, MINV = 220, PEXP = 1.25, SLIDE = 900, DECEL = 125, DRAG = 0.24, E_BALL = 0.96, E_RAIL = 0.86, E_JAW = 0.5, MU_RAIL = 0.2, SPIN = 1.25, SPIN_DEC = 420, MAXFRAME = 0.1, STRIKE = 0.11, AIM_LAG = 0.075, CONTACT = D + 0.7, SCATTER = 0.36;
// زي الترابيزة الحقيقية: الكورة بعد الخبطة بتزحلق الأول (SLIDE) لحد ما لفّتها تلحق سرعتها، وبعدها بتتدحرج وتهدّي بالراحة (DECEL وDRAG)
var POCKETS = [
  { x: -3, y: -3, r: 29, ax: 9, ay: 9, vx: -3, vy: -3, vr: 27 }, { x: W / 2, y: -14, r: 23.5, ax: W / 2, ay: 3, vx: W / 2, vy: -14, vr: 24 },
  { x: W + 3, y: -3, r: 29, ax: W - 9, ay: 9, vx: W + 3, vy: -3, vr: 27 }, { x: -3, y: H + 3, r: 29, ax: 9, ay: H - 9, vx: -3, vy: H + 3, vr: 27 },
  { x: W / 2, y: H + 14, r: 23.5, ax: W / 2, ay: H - 3, vx: W / 2, vy: H + 14, vr: 24 }, { x: W + 3, y: H + 3, r: 29, ax: W - 9, ay: H - 9, vx: W + 3, vy: H + 3, vr: 27 }
];
var SEGS = [
  [CP, 0, W / 2 - SP, 0], [W / 2 + SP, 0, W - CP, 0], [CP, H, W / 2 - SP, H], [W / 2 + SP, H, W - CP, H], [0, CP, 0, H - CP], [W, CP, W, H - CP],
  [CP, 0, CP - 14, -14], [0, CP, -14, CP - 14], [W - CP, 0, W - CP + 14, -14], [W, CP, W + 14, CP - 14],
  [CP, H, CP - 14, H + 14], [0, H - CP, -14, H - CP + 14], [W - CP, H, W - CP + 14, H + 14], [W, H - CP, W + 14, H - CP + 14],
  [W / 2 - SP, 0, W / 2 - SP + 4, -16], [W / 2 + SP, 0, W / 2 + SP - 4, -16], [W / 2 - SP, H, W / 2 - SP + 4, H + 16], [W / 2 + SP, H, W / 2 + SP - 4, H + 16]
].map(function (s, i) { var dx = s[2] - s[0], dy = s[3] - s[1]; return [s[0], s[1], dx, dy, dx * dx + dy * dy, i > 5]; });   // من السادس: شفايف الجيوب
var COLORS = ['#f7f3e8', '#f4c20d', '#1a57c4', '#dd2a24', '#5a2a91', '#f5761a', '#13874a', '#8b2318', '#141414'];
function colorOf(id) { return COLORS[id > 8 ? id - 8 : id]; }
function groupOf(id) { return id === 0 ? 'cue' : id === 8 ? 'eight' : id < 8 ? 'solid' : 'stripe'; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function speedOf(power, vmax) { return MINV + ((vmax || MAXV) - MINV) * Math.pow(clamp(power, 0, 1), PEXP); }
function powerOf(v, vmax) { return Math.pow(clamp((v - MINV) / ((vmax || MAXV) - MINV), 0, 1), 1 / PEXP); }
/** المسافة اللي الكورة المخبوطة بتمشيها لحد ما سرعتها تقل من v0 لـ v1: زحلقة لحد 5/7 من السرعة وبعدين دحرجة (من غير حروف) */
function travel(v0, v1) {
  var vr = Math.max(v1, v0 * 5 / 7), a = DECEL, k = DRAG;
  return (v0 * v0 - vr * vr) / (2 * SLIDE) + (vr - v1) / k - (a / (k * k)) * Math.log((a + k * vr) / (a + k * v1));
}
/** السرعة اللازمة عشان الكورة توصل لمسافة dist ولسه سرعتها v1 */
function speedFor(dist, v1) { var lo = v1, hi = 9000; for (var i = 0; i < 40; i++) { var m = (lo + hi) / 2; if (travel(m, v1) < dist) lo = m; else hi = m; } return hi; }

/* ---------- دوران الكورة (عشان الرقم والشريط يلفّوا وهي ماشية) ---------- */
function qmul(a, b) {
  return [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
}
function qaxis(x, y, z, ang) { var s = Math.sin(ang / 2); return [Math.cos(ang / 2), x * s, y * s, z * s]; }
function qnorm(q) { var l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; q[0] /= l; q[1] /= l; q[2] /= l; q[3] /= l; return q; }
function qmat(q) {
  var w = q[0], x = q[1], y = q[2], z = q[3];
  return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
}
function startQuat(rnd) {   // الرقم باصص لفوق بلفّة عشوائية
  var q = qaxis(0, 1, 0, -Math.PI / 2);
  q = qmul(qaxis(0, 0, 1, rnd() * 6.2832), q);
  var a = rnd() * 6.2832; q = qmul(qaxis(Math.cos(a), Math.sin(a), 0, (rnd() - 0.5) * 0.8), q);
  return qnorm(q);
}
/** لفّة الكورة حوالين نفسها: rx,ry سرعة الدحرجة وside اللفّة الجانبية (ممكن تكون عكس اتجاه المشي في الرجوع) */
function roll(b, h) {
  var wx = -b.ry, wy = b.rx, wz = -b.side, w0 = Math.sqrt(wx * wx + wy * wy + wz * wz); if (w0 < 1) return;
  var ang = w0 * h / R, s = Math.sin(ang / 2) / w0, cw = Math.cos(ang / 2), ax = wx * s, ay = wy * s, az = wz * s, q = b.q;
  var w = q[0], x = q[1], y = q[2], z = q[3];
  q[0] = cw * w - ax * x - ay * y - az * z; q[1] = cw * x + ax * w + ay * z - az * y; q[2] = cw * y - ax * z + ay * w + az * x; q[3] = cw * z + ax * y - ay * x + az * w;
  qnorm(q); b.dirty = true;
}

/* ---------- الكور ---------- */
function Ball(id, x, y, rnd, vis) {
  this.id = id; this.x = x; this.y = y; this.vx = 0; this.vy = 0; this.on = true; this.pk = -1;
  this.rx = 0; this.ry = 0; this.side = 0;
  if (vis) { this.q = startQuat(rnd); this.dirty = true; }
}
function rack(rnd, vis) {
  var balls = [new Ball(0, HEAD_X - 30, H / 2, rnd, vis)], rest = [2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15], i;
  for (i = rest.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = rest[i]; rest[i] = rest[j]; rest[j] = t; }
  // القمة 1، والسودا في النص، والركنتين ورا: واحدة صلبة وواحدة مخططة
  var sC = rest.filter(function (x) { return x < 8; })[0], tC = rest.filter(function (x) { return x > 8; })[0];
  rest = rest.filter(function (x) { return x !== sC && x !== tC; });
  var corners = rnd() < 0.5 ? [sC, tC] : [tC, sC], k = 0, dx = D * 0.8660254 + 0.3, gap = D + 0.3;
  for (var row = 0; row < 5; row++) for (var c = 0; c <= row; c++) {
    var id = row === 0 ? 1 : row === 2 && c === 1 ? 8 : row === 4 && c === 0 ? corners[0] : row === 4 && c === 4 ? corners[1] : rest[k++];
    balls.push(new Ball(id, FOOT_X + row * dx, H / 2 + (c - row / 2) * gap, rnd, vis));
  }
  return balls;
}

/* ---------- العالم: الحركة والخبطات ---------- */
function World(rnd, vis) { this.rnd = rnd || Math.random; this.vis = !!vis; this.balls = rack(this.rnd, this.vis); this.moving = false; this.shot = null; this.events = []; this.t = 0; }
World.prototype.clone = function () {
  var w = Object.create(World.prototype); w.rnd = this.rnd; w.vis = false; w.moving = false; w.events = []; w.shot = null; w.t = 0;
  w.balls = this.balls.map(function (b) { var n = new Ball(b.id, b.x, b.y); n.on = b.on; return n; });
  return w;
};
World.prototype.cue = function () { return this.balls[0]; };
World.prototype.get = function (id) { for (var i = 0; i < this.balls.length; i++) if (this.balls[i].id === id) return this.balls[i]; return null; };
World.prototype.strike = function (ang, power, side, top, vmax, brk) {
  var c = this.cue(), v = speedOf(power, vmax);
  c.vx = Math.cos(ang) * v; c.vy = Math.sin(ang) * v; c.rx = c.vx * SPIN * (top || 0); c.ry = c.vy * SPIN * (top || 0); c.side = v * SPIN * (side || 0);
  this.shot = { firstHit: null, railAfter: false, pocketed: [], pockets: [], dir: [Math.cos(ang), Math.sin(ang)], power: power, brk: !!brk };
  this.moving = true; this.t = 0;
};
World.prototype.step = function (dt) {
  var bs = this.balls, mv = 0, i, b;
  for (i = 0; i < bs.length; i++) { b = bs[i]; if (b.on) { var s = Math.max(Math.abs(b.vx) + Math.abs(b.vy), (Math.abs(b.rx) + Math.abs(b.ry)) * 0.3); if (s > mv) mv = s; } }
  var n = Math.max(1, Math.min(30, Math.ceil(mv * dt / 3))), h = dt / n;
  for (i = 0; i < n; i++) this.sub(h);
  this.t += dt;
  var any = false;
  for (i = 0; i < bs.length; i++) { b = bs[i]; if (b.on && (b.vx || b.vy || b.rx || b.ry)) { any = true; break; } }
  if (this.moving && (!any || this.t > 30)) { bs.forEach(function (x) { x.vx = x.vy = x.rx = x.ry = x.side = 0; }); this.moving = false; this.ev('stop'); }
};
World.prototype.sub = function (h) {
  var bs = this.balls, n = bs.length, i, j, b, c, sc = this.sc = (this.sc || 0) + 1;
  for (i = 0; i < n; i++) {
    b = bs[i]; if (!b.on) continue;
    if (b.side) { var sd = SPIN_DEC * h; b.side = Math.abs(b.side) <= sd ? 0 : b.side - (b.side > 0 ? sd : -sd); }
    var vx = b.vx, vy = b.vy; if (vx === 0 && vy === 0 && b.rx === 0 && b.ry === 0) { if (this.vis && b.side) roll(b, h); continue; }
    var ux = vx - b.rx, uy = vy - b.ry, slip = Math.sqrt(ux * ux + uy * uy), f = SLIDE * h;
    if (slip > 3.5 * f) {   // لسه بتزحلق: الجوخ بيغيّر السرعة واللفّة لحد ما يتساووا (ومن هنا المتابعة والرجوع والأقواس)
      ux *= f / slip; uy *= f / slip; b.vx -= ux; b.vy -= uy; b.rx += 2.5 * ux; b.ry += 2.5 * uy;
    } else {
      vx = (5 * vx + 2 * b.rx) / 7; vy = (5 * vy + 2 * b.ry) / 7;
      var sp = Math.sqrt(vx * vx + vy * vy), ns = sp - DECEL * h - DRAG * sp * h;
      if (ns < 3) { b.vx = b.vy = b.rx = b.ry = 0; continue; }
      b.vx = b.rx = vx * ns / sp; b.vy = b.ry = vy * ns / sp;
    }
    b.x += b.vx * h; b.y += b.vy * h;
    if (this.vis) roll(b, h);
  }
  // الخبطات: أول لفّة مظبوطة باللحظة، واللفّات اللي بعدها بتوصّل الخبطة للكور اللازقة في بعض في نفس اللحظة
  // (زي الرصّة الحقيقية: الخبطة بتسري في الكور كلها مرة واحدة، مش كورة ورا كورة)
  for (var it = 0; it < 8; it++) {
    var hits = 0, lim = it ? CONTACT : D, lim2 = lim * lim;
    for (i = 0; i < n; i++) {
      b = bs[i]; if (!b.on) continue;
      for (j = i + 1; j < n; j++) {
        c = bs[j]; if (!c.on) continue;
        if (b.vx === 0 && b.vy === 0 && c.vx === 0 && c.vy === 0) continue;
        if (it && b.hs !== sc && c.hs !== sc) continue;
        var dx = c.x - b.x; if (dx >= lim || dx <= -lim) continue;
        var dy = c.y - b.y; if (dy >= lim || dy <= -lim) continue;
        var dd = dx * dx + dy * dy;
        if (dd < D2) { if (this.pair(b, c, h, it > 0)) hits++; }
        else if (it && dd < lim2 && this.touch(b, c)) hits++;
      }
    }
    if (!hits) break;
  }
  for (i = 0; i < n; i++) {
    b = bs[i]; if (!b.on || (b.x > 52 && b.x < W - 52 && b.y > 52 && b.y < H - 52)) continue;
    if (b.vx !== 0 || b.vy !== 0) for (j = 0; j < SEGS.length; j++) {
      var vn = segHit(b, SEGS[j], h);
      if (vn) { if (this.shot && this.shot.firstHit !== null) this.shot.railAfter = true; if (this.vis) this.ev('rail', b, vn); }
    }
    for (j = 0; j < 6; j++) {
      var pk = POCKETS[j], ex = b.x - pk.x, ey = b.y - pk.y;
      if (ex * ex + ey * ey < pk.r * pk.r) { this.sink(b, j); break; }
    }
    if (b.on && (b.x < -70 || b.x > W + 70 || b.y < -70 || b.y > H + 70)) this.sink(b, this.nearestPocket(b));   // أمان: مفيش كورة تطلع برّه
  }
};
World.prototype.sink = function (b, j) {
  b.on = false; b.pk = j; var vx = b.vx, vy = b.vy; b.vx = b.vy = b.rx = b.ry = b.side = 0;
  if (this.shot) { this.shot.pocketed.push(b.id); this.shot.pockets.push(j); }
  if (this.vis) this.ev('pocket', b, Math.hypot(vx, vy));
};
World.prototype.nearestPocket = function (b) { var best = 0, bd = 1e9; POCKETS.forEach(function (p, i) { var d = Math.hypot(b.x - p.x, b.y - p.y); if (d < bd) { bd = d; best = i; } }); return best; };
World.prototype.ev = function (n, b, v) { if (this.vis) this.events.push({ n: n, b: b, v: v }); };
/** خبطة كورتين: بنرجع للحظة اللمس بالظبط، فاتجاه الكورة بيطلع مظبوط زي خط التنشين */
World.prototype.pair = function (a, b, h, noRewind) {
  var dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, rvx = b.vx - a.vx, rvy = b.vy - a.vy, dot = dx * rvx + dy * rvy, d, nx, ny;
  if (dot >= 0) { d = Math.sqrt(d2) || 0.01; var ov = (D - d) / 2 + 0.001; nx = dx / d; ny = dy / d; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov; return false; }
  var vv = rvx * rvx + rvy * rvy, tau = noRewind ? 0 : (dot + Math.sqrt(Math.max(0, dot * dot - vv * (d2 - D2)))) / vv;
  if (!(tau >= 0 && tau <= 2 * h)) tau = 0;
  a.x -= a.vx * tau; a.y -= a.vy * tau; b.x -= b.vx * tau; b.y -= b.vy * tau;
  dx = b.x - a.x; dy = b.y - a.y; d = Math.sqrt(dx * dx + dy * dy) || 0.01; nx = dx / d; ny = dy / d;
  var rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rv > 0) {
    var cue = a.id === 0 ? a : b.id === 0 ? b : null, before = cue ? Math.sqrt(cue.vx * cue.vx + cue.vy * cue.vy) : 0, sh = this.shot;
    var jj = rv * (1 + E_BALL) / 2;
    a.vx -= jj * nx; a.vy -= jj * ny; b.vx += jj * nx; b.vy += jj * ny; a.hs = b.hs = this.sc;
    if (cue && sh && sh.firstHit === null) { sh.firstHit = a.id === 0 ? b.id : a.id; if (sh.brk) this.scatter(before); }
    if (this.vis) this.ev('click', a, rv);
  }
  a.x += a.vx * tau; a.y += a.vy * tau; b.x += b.vx * tau; b.y += b.vy * tau;
  if (!tau && d < D) { var ov2 = (D - d) / 2 + 0.001; a.x -= nx * ov2; a.y -= ny * ov2; b.x += nx * ov2; b.y += ny * ov2; }
  return rv > 0;
};
/** الكسر: الرصّة بتفرقع وتتفرّق على الترابيزة كلها زي 8 Ball Pool (على قد قوة الكسر) */
World.prototype.scatter = function (v) {
  var k = SCATTER * Math.pow(clamp(v / MAXV, 0, 1), 1.5), rnd = this.rnd, cx = 0, cy = 0, n = 0, bs = this.balls, i, b;
  if (k < 0.015) return;
  for (i = 1; i < bs.length; i++) { b = bs[i]; if (b.on) { cx += b.x; cy += b.y; n++; } }
  if (!n) return; cx /= n; cy /= n;
  for (i = 1; i < bs.length; i++) {
    b = bs[i]; if (!b.on || Math.hypot(b.x - cx, b.y - cy) > 90) continue;
    var a = Math.atan2(b.y - cy, b.x - cx) + (rnd() - 0.5) * 1.3, m = v * k * (0.45 + rnd() * 0.9);
    b.vx += Math.cos(a) * m; b.vy += Math.sin(a) * m; b.hs = this.sc;
  }
};
/** كورتين لازقين (فرق شعرة) والخبطة لسه واصلة: الخبطة بتعدّي من غير ما نستنى تلمس */
World.prototype.touch = function (a, b) {
  var dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy), nx = dx / d, ny = dy / d;
  var rv = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rv <= 0.5) return false;
  var jj = rv * (1 + E_BALL) / 2; a.vx -= jj * nx; a.vy -= jj * ny; b.vx += jj * nx; b.vy += jj * ny; a.hs = b.hs = this.sc;
  var sh = this.shot, cue = a.id === 0 ? a : b.id === 0 ? b : null;
  if (cue && sh && sh.firstHit === null) { sh.firstHit = a.id === 0 ? b.id : a.id; if (sh.brk) this.scatter(Math.hypot(cue.vx, cue.vy) + rv); }
  if (this.vis) this.ev('click', a, rv);
  return true;
};
/** خبطة في الحرف: نفس فكرة الرجوع للحظة اللمس، والسبين الجانبي بيغيّر زاوية الرجوع */
function segHit(b, s, h) {
  var t = ((b.x - s[0]) * s[2] + (b.y - s[1]) * s[3]) / s[4]; t = t < 0 ? 0 : t > 1 ? 1 : t;
  var px = s[0] + t * s[2], py = s[1] + t * s[3], ex = b.x - px, ey = b.y - py, d2 = ex * ex + ey * ey;
  if (d2 >= R * R) return 0;
  var d = Math.sqrt(d2) || 0.001, nx = ex / d, ny = ey / d, vn = b.vx * nx + b.vy * ny;
  if (vn >= 0) { b.x = px + nx * R; b.y = py + ny * R; return 0; }
  var tau = (R - d) / -vn; if (tau > 2 * h) tau = 2 * h;
  b.x -= b.vx * tau; b.y -= b.vy * tau;
  // الحرف بيمتص أكتر من الخبطة القوية، وبيمسك في الكورة فالسبين الجانبي بيغيّر زاوية الرجوع واللفّة بتتبدّل
  var tx = -ny, ty = nx, e = s[5] || t === 0 || t === 1 ? E_JAW : E_RAIL - Math.min(0.16, -vn * 0.00006),   // شفّة الجيب بتمتص فالكورة تقع جوه بدل ما تنط برّه
    jn = -vn * (1 + e), slip = b.vx * tx + b.vy * ty + b.side;
  var jt = Math.min(MU_RAIL * jn, Math.abs(slip) * 2 / 7) * (slip > 0 ? -1 : 1), ix = jn * nx + jt * tx, iy = jn * ny + jt * ty;
  b.vx += ix; b.vy += iy; b.rx += ix; b.ry += iy; b.side += 2.5 * jt;
  b.x += b.vx * tau; b.y += b.vy * tau;
  t = ((b.x - s[0]) * s[2] + (b.y - s[1]) * s[3]) / s[4]; t = t < 0 ? 0 : t > 1 ? 1 : t;
  px = s[0] + t * s[2]; py = s[1] + t * s[3]; ex = b.x - px; ey = b.y - py; d2 = ex * ex + ey * ey;
  if (d2 < R * R) { d = Math.sqrt(d2) || 0.001; b.x = px + ex / d * R; b.y = py + ey / d * R; }
  return -vn;
}
World.prototype.runShot = function (ang, power, side, top, vmax, brk) {   // محاكاة سريعة للكمبيوتر والاختبارات
  this.strike(ang, power, side, top, vmax, brk);
  while (this.moving) this.step(1 / 120);
  return this.shot;
};
World.prototype.placeOk = function (x, y, kitchen) {
  if (!(x >= R && x <= W - R && y >= R && y <= H - R)) return false;
  if (kitchen && x > HEAD_X) return false;
  for (var j = 0; j < 6; j++) { var p = POCKETS[j]; if (Math.hypot(x - p.x, y - p.y) < p.r + 4) return false; }
  for (var i = 1; i < this.balls.length; i++) { var b = this.balls[i]; if (b.on && Math.hypot(b.x - x, b.y - y) < D + 0.5) return false; }
  return true;
};

/* ---------- القواعد (8 Ball Pool / WPA) ---------- */
function Game(o) {
  o = o || {};
  this.rnd = o.rnd || Math.random; this.vis = !!o.vis; this.w = new World(this.rnd, this.vis);
  this.groups = [null, null]; this.turn = o.first || 0; this.isBreak = true; this.inHand = true; this.kitchen = true;
  this.called = -1; this.over = false; this.winner = -1; this.lastMsg = null; this.shots = 0;
}
Game.prototype.onTable = function (grp) { var n = 0; this.w.balls.forEach(function (b) { if (b.on && groupOf(b.id) === grp) n++; }); return n; };
/** الهدف الحالي للاعب: 'open' (مفتوحة) أو 'solid' أو 'stripe' أو 'eight' */
Game.prototype.target = function (p) { var g = this.groups[p]; if (!g) return 'open'; return this.onTable(g) === 0 ? 'eight' : g; };
/** الهدف زي ما كان قبل الضربة (لأن الكور اللي دخلت بقت برّه الترابيزة) */
Game.prototype.targetBefore = function (p, sh) {
  var g = this.groups[p]; if (!g) return 'open';
  var n = this.onTable(g); sh.pocketed.forEach(function (id) { if (groupOf(id) === g) n++; });
  return n === 0 ? 'eight' : g;
};
function legalFor(tg, id) { if (id === 0 || id == null) return false; if (tg === 'open') return id !== 8; if (tg === 'eight') return id === 8; return groupOf(id) === tg; }
Game.prototype.legalFirst = function (p, id) { return legalFor(this.target(p), id); };
/** بعد ما الكور تقف: نطبّق القواعد ونقرر الدور على مين */
Game.prototype.judge = function (sh) {
  var me = this.turn, op = 1 - me, tg = this.targetBefore(me, sh), pot = sh.pocketed.filter(function (x) { return x !== 0; });
  var eight = pot.indexOf(8) >= 0, scratch = sh.pocketed.indexOf(0) >= 0;
  var r = { foul: null, next: op, win: -1, assign: null, rerack: false, pot: pot, msg: null, tg: tg, shooter: me };
  this.shots++;
  if (this.isBreak) {
    this.isBreak = false;
    if (eight) { r.rerack = true; r.next = me; r.msg = 'eightBreak'; return this.apply(r); }
    if (sh.firstHit === null) r.foul = 'nohit'; else if (scratch) r.foul = 'scratch';
    if (!r.foul && pot.length) r.next = me;
    return this.apply(r);
  }
  if (sh.firstHit === null) r.foul = 'nohit';
  else if (!legalFor(tg, sh.firstHit)) r.foul = tg === 'eight' ? 'hitEight' : sh.firstHit === 8 ? 'hit8early' : 'wrongBall';
  else if (!sh.pocketed.length && !sh.railAfter) r.foul = 'noRail';
  if (scratch) r.foul = 'scratch';
  if (eight) {
    var pk = sh.pockets[sh.pocketed.indexOf(8)];
    if (tg === 'eight' && !r.foul && (this.called < 0 || pk === this.called)) { r.win = me; r.msg = 'win8'; }
    else { r.win = op; r.msg = tg !== 'eight' ? 'lose8early' : r.foul ? 'lose8foul' : 'lose8pocket'; }
    return this.apply(r);
  }
  if (r.foul) return this.apply(r);
  if (tg === 'open') {
    if (pot.length) { var g = groupOf(pot[0]); this.groups[me] = g; this.groups[op] = g === 'solid' ? 'stripe' : 'solid'; r.assign = g; r.next = me; }
    return this.apply(r);
  }
  r.next = pot.some(function (x) { return groupOf(x) === tg; }) ? me : op;
  return this.apply(r);
};
Game.prototype.apply = function (r) {
  if (r.win >= 0) { this.over = true; this.winner = r.win; }
  else if (r.rerack) { this.w = new World(this.rnd, this.vis); this.isBreak = true; this.inHand = true; this.kitchen = true; this.turn = r.next; }
  else {
    this.turn = r.next; this.inHand = !!r.foul; this.kitchen = false;
    var c = this.w.cue();
    if (!c.on) {   // البيضا دخلت: ترجع على الترابيزة في مكان فاضي
      c.on = true; c.pk = -1; var p = this.freeSpot(HEAD_X - 30, H / 2); c.x = p.x; c.y = p.y;
    }
    c.vx = c.vy = c.rx = c.ry = c.side = 0;
  }
  this.called = -1; this.lastMsg = r;
  return r;
};
Game.prototype.freeSpot = function (x, y) {
  for (var rr = 0; rr < 700; rr += 5) for (var a = 0; a < 6.283; a += 0.35) {
    var px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (this.w.placeOk(px, py, this.kitchen)) return { x: px, y: py };
  }
  return { x: x, y: y };
};

/* ---------- الكمبيوتر ---------- */
var AI_LV = [
  { ang: 0.02, pw: 0.12, top: 2, sims: false },
  { ang: 0.0085, pw: 0.07, top: 5, sims: true },
  { ang: 0.0038, pw: 0.04, top: 8, sims: true },
  { ang: 0.0014, pw: 0.02, top: 12, sims: true }
];
function gauss(rnd) { var u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * rnd()); }
function pathClear(w, ax, ay, bx, by, skip, rad) {
  var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1, lim = rad || D - 0.5;
  for (var i = 0; i < w.balls.length; i++) {
    var b = w.balls[i]; if (!b.on || skip.indexOf(b.id) >= 0) continue;
    var t = clamp(((b.x - ax) * dx + (b.y - ay) * dy) / L2, 0, 1), px = ax + t * dx, py = ay + t * dy;
    if (Math.hypot(b.x - px, b.y - py) < lim) return false;
  }
  return true;
}
/** كل الضربات المباشرة الممكنة (كورة × جيب) مترتبة من الأسهل */
function candidates(g, cx, cy, who) {
  var me = who == null ? g.turn : who, w = g.w, out = [], tg = g.target(me);
  w.balls.forEach(function (t) {
    if (!t.on || !legalFor(tg, t.id)) return;
    POCKETS.forEach(function (p, pi) {
      var dx = p.ax - t.x, dy = p.ay - t.y, dist = Math.hypot(dx, dy), ux = dx / dist, uy = dy / dist;
      if (pi === 1 || pi === 4) { if (Math.abs(uy) < 0.55) return; }   // الجيب النص مبيقبلش زوايا مايلة قوي
      var gx = t.x - ux * D, gy = t.y - uy * D, vx = gx - cx, vy = gy - cy, cd = Math.hypot(vx, vy);
      if (cd < 1) return;
      var cos = (vx * ux + vy * uy) / cd; if (cos < 0.26) return;
      if (gx < R || gx > W - R || gy < R || gy > H - R) return;
      if (!pathClear(w, cx, cy, gx, gy, [0, t.id]) || !pathClear(w, t.x, t.y, p.ax, p.ay, [t.id, 0], D - 1)) return;
      var vObj = speedFor(dist, 220), vCue = vObj / (cos * (1 + E_BALL) / 2), v0 = speedFor(cd, vCue);
      out.push({ ang: Math.atan2(vy, vx), v: v0, cos: cos, id: t.id, pk: pi, dist: dist, cd: cd,
        score: cos * 2 - dist / 800 - cd / 1600 - (v0 > MAXV ? 3 : 0) });
    });
  });
  return out.sort(function (a, b) { return b.score - a.score; });
}
function bestScore(g, who) { var c = g.w.cue(); var cs = candidates(g, c.x, c.y, who); return cs.length ? clamp(cs[0].score, -1, 2.5) : -1; }
function cloneGame(g) { var s = Object.create(Game.prototype); for (var k in g) s[k] = g[k]; s.groups = g.groups.slice(); s.vis = false; s.w = g.w.clone(); return s; }
function evalShot(g, place, ang, power, side, top, pk) {
  var me = g.turn, sim = cloneGame(g), c = sim.w.cue();
  if (place) { c.x = place.x; c.y = place.y; }
  sim.called = pk == null ? -1 : pk;
  var r = sim.judge(sim.w.runShot(ang, power, side, top, null, sim.isBreak));
  if (r.win === me) return 10000;
  if (r.win >= 0) return -10000;
  if (r.rerack) return 0;
  if (r.foul) return -250 - Math.max(0, bestScore(sim, sim.turn)) * 40;
  if (r.next === me) return 300 + r.pot.length * 10 + bestScore(sim, me) * 60;
  return -Math.max(0, bestScore(sim, sim.turn)) * 45 - 20;
}
/** الكمبيوتر بيجرب الضربات في محاكاة ويختار أحسن واحدة، وبعدين يغلط شوية على قد مستواه */
function aiPlan(g, level, rnd) {
  var L = AI_LV[clamp(level | 0, 0, 3)], w = g.w, cue = w.cue(), place = null, best = null;
  if (g.isBreak) {
    place = { x: HEAD_X - 28 - rnd() * 24, y: H / 2 + (rnd() - 0.5) * 90 };
    var ap = w.get(1) || { x: FOOT_X, y: H / 2 }, ba = Math.atan2(ap.y - place.y, ap.x - place.x);
    if (L.sims) {
      [0, -0.35].forEach(function (top) { [-0.0045, 0, 0.0045].forEach(function (off) {
        var v = evalShot(g, place, ba + off, 1, 0, top, -1); if (!best || v > best.v) best = { v: v, ang: ba + off, power: 1, top: top };
      }); });
    } else best = { ang: ba, power: 0.9, top: 0 };
    return { place: place, ang: best.ang + gauss(rnd) * L.ang * 0.3, power: best.power, side: 0, top: best.top, pk: -1 };
  }
  if (g.inHand) place = aiPlace(g);
  var cx = place ? place.x : cue.x, cy = place ? place.y : cue.y, onEight = g.target(g.turn) === 'eight';
  var cands = candidates(g, cx, cy).slice(0, L.top);
  if (!L.sims) {
    var c0 = cands[0];
    if (c0) best = { ang: c0.ang, power: clamp(powerOf(c0.v * 1.25), 0.15, 1), top: 0, pk: c0.pk };
  } else {
    cands.forEach(function (c) {
      [1.12, 1.45, 1.9].forEach(function (m) {
        var power = clamp(powerOf(c.v * m), 0.12, 1);
        [0, 0.55, -0.6].forEach(function (top) {
          var v = evalShot(g, place, c.ang, power, 0, top, c.pk) + c.score * 5;
          if (!best || v > best.v) best = { v: v, ang: c.ang, power: power, top: top, pk: c.pk };
        });
      });
    });
    if (!best || best.v < 100) {   // مفيش ضربة مضمونة: ضربة أمان على كورة مسموحة
      w.balls.forEach(function (t) {
        if (!t.on || !g.legalFirst(g.turn, t.id) || !pathClear(w, cx, cy, t.x, t.y, [0, t.id])) return;
        var ang = Math.atan2(t.y - cy, t.x - cx), dd = Math.hypot(t.x - cx, t.y - cy);
        [speedFor(dd, 420), speedFor(dd, 900)].forEach(function (v0) {
          var power = clamp(powerOf(v0), 0.1, 1), v = evalShot(g, place, ang, power, 0, 0, onEight ? 0 : -1);
          if (!best || v > best.v) best = { v: v, ang: ang, power: power, top: 0, pk: -1 };
        });
      });
    }
  }
  if (!best) {   // ولا حتى أمان: يخبط أقرب كورة مسموحة من الحرف
    var tgt = null, td = 1e9;
    w.balls.forEach(function (t) { if (t.on && g.legalFirst(g.turn, t.id)) { var dd = Math.hypot(t.x - cx, t.y - cy); if (dd < td) { td = dd; tgt = t; } } });
    best = { ang: tgt ? Math.atan2(tgt.y - cy, tgt.x - cx) : rnd() * 6.283, power: 0.55, top: 0, pk: -1 };
  }
  var pk = best.pk;
  if (onEight && pk < 0) { var c8 = w.get(8), bd = 1e9; POCKETS.forEach(function (p, i) { var dd = Math.hypot(p.x - c8.x, p.y - c8.y); if (dd < bd) { bd = dd; pk = i; } }); }
  return { place: place, ang: best.ang + gauss(rnd) * L.ang, power: clamp(best.power * (1 + gauss(rnd) * L.pw), 0.08, 1), side: 0, top: best.top, pk: pk };
}
function aiPlace(g) {
  var best = null, w = g.w, cue = w.cue();
  for (var x = R + 14; x < (g.kitchen ? HEAD_X : W - R); x += 38) for (var y = R + 14; y < H - R; y += 34) {
    if (!w.placeOk(x, y, g.kitchen)) continue;
    var c = candidates(g, x, y), s = c.length ? c[0].score + (c.length > 1 ? 0.15 : 0) : -9;
    if (!best || s > best.s) best = { x: x, y: y, s: s };
  }
  return best ? { x: best.x, y: best.y } : { x: cue.x, y: cue.y };
}

/* ---------- جيم كامل بين كمبيوترين (للاختبار) ---------- */
function simulateGame(l1, l2, rnd, maxShots) {
  var g = new Game({ rnd: rnd }), n = 0, fouls = 0, log = [];
  while (!g.over && n < (maxShots || 250)) {
    var who = g.turn, plan = aiPlan(g, who === 0 ? l1 : l2, rnd);
    if (plan.place) { var c = g.w.cue(); c.x = plan.place.x; c.y = plan.place.y; }
    if (g.target(who) === 'eight') g.called = plan.pk;
    var sh = g.w.runShot(plan.ang, plan.power, plan.side, plan.top, null, g.isBreak), r = g.judge(sh); if (r.foul) fouls++; n++;
    log.push(who + ':' + (r.foul || (r.pot.length ? 'pot' + r.pot.join('+') : 'miss')));
    g.w.balls.forEach(function (b) {   // الكورة ممكن تقف على حرف الجيب (معلّقة)، بس عمرها ما تطلع برّه الترابيزة
      var mouth = Math.abs(b.x - W / 2) < SP + 3 || b.x < CP + 6 || b.x > W - CP - 6;
      if (b.on && (!isFinite(b.x) || !isFinite(b.y) || b.x < -4 || b.x > W + 4 || b.y < (mouth ? -6 : R - 2) || b.y > (mouth ? H + 6 : H - R + 2) || (!mouth && (b.x < R - 2 || b.x > W - R + 2)))) throw new Error('ball off the bed ' + b.id + ' ' + b.x.toFixed(1) + ',' + b.y.toFixed(1));
    });
  }
  return { winner: g.winner, shots: n, fouls: fouls, over: g.over, log: log, msg: g.lastMsg && g.lastMsg.msg };
}

/* ======================= العصيان ======================= */
var CUES = {
  classic: { aim: 1, power: 1, spin: 1, look: ['#f1dfb6', '#c79a5b', '#5a3317', '#2a160a', '#e9d3a5'] },
  nile: { aim: 2, power: 2, spin: 2, look: ['#eef3f8', '#9fc1e6', '#1d4f8f', '#0b2140', '#7fd0ff'] },
  pharaoh: { aim: 3, power: 3, spin: 2, look: ['#f6e7b8', '#d8b25a', '#1c1610', '#000000', '#f2c14e'] },
  storm: { aim: 4, power: 3, spin: 4, look: ['#f4f0ff', '#b9a6ff', '#3b1f8f', '#120838', '#a3ffef'] },
  legend: { aim: 5, power: 5, spin: 5, look: ['#fff6da', '#ffd56a', '#7a1010', '#2a0303', '#ffe27a'] }
};
function cueStats(id) { var c = CUES[id] || CUES.classic; return { aim: c.aim, power: c.power, spin: c.spin, vmax: MAXV * (0.94 + c.power * 0.03), spinMax: 0.6 + c.spin * 0.08, objLen: 200 + c.aim * 40, cueLen: 60 + c.aim * 14, look: c.look }; }

/* ======================= الرسم والتحكم ======================= */
var T = {
  ar: { you: 'إنت', turnPhone: 'اقلب الموبايل بالعرض', cpu: 'الكمبيوتر', p2: 'صاحبك', yourTurn: 'دورك 🎱', hisTurn: 'دور {n}', open: 'الترابيزة مفتوحة', solid: 'الصلبة', stripe: 'المخططة',
    inHand: '✋ البيضا في إيدك — اسحبها وحطها مكان ما تحب', breakHand: 'حط البيضا ورا الخط واكسر 💥', callPk: '🎯 دوس على الجيب اللي السودا هتدخل فيه',
    foul: { nohit: 'فاول: البيضا مخبطتش في أي كورة', scratch: 'فاول: البيضا دخلت', wrongBall: 'فاول: خبطت كورة مش بتاعتك الأول', hit8early: 'فاول: خبطت السودا قبل وقتها', hitEight: 'فاول: لازم تخبط السودا الأول', noRail: 'فاول: مفيش كورة لمست الحرف بعد الخبطة' },
    assignMe: 'إنت {g} 👌', assignOther: '{n} {g}', eightBreak: 'السودا دخلت في الكسر — هنرصّ تاني', win8: 'السودا جوه! 🎱', lose8early: 'السودا دخلت قبل ما الكور تخلص', lose8foul: 'السودا دخلت مع فاول', lose8pocket: 'السودا دخلت في جيب غير اللي اتحدد', oppWin8: '{n} دخّل السودا 🎱', getsMe: 'البيضا في إيدك ✋',
    spin: 'السبين', spinHint: 'دوس على الكورة: فوق = متابعة، تحت = رجوع، يمين وشمال = سبين جانبي', reset: 'في النص', ok: 'تمام', thinking: 'بيفكر…', gets: 'البيضا في إيد {n}', foulBy: 'على {n}' },
  en: { you: 'You', turnPhone: 'Turn your phone sideways', cpu: 'Computer', p2: 'Friend', yourTurn: 'Your turn 🎱', hisTurn: "{n}'s turn", open: 'Table is open', solid: 'Solids', stripe: 'Stripes',
    inHand: '✋ Ball in hand — drag the cue ball anywhere', breakHand: 'Place the cue ball behind the line and break 💥', callPk: '🎯 Tap the pocket for the 8',
    foul: { nohit: 'Foul: no ball hit', scratch: 'Foul: cue ball potted', wrongBall: 'Foul: wrong ball hit first', hit8early: 'Foul: hit the 8 too early', hitEight: 'Foul: you must hit the 8 first', noRail: 'Foul: no ball hit a rail after contact' },
    assignMe: 'You are {g} 👌', assignOther: '{n}: {g}', eightBreak: '8 on the break — re-rack', win8: '8 ball down! 🎱', lose8early: '8 potted too early', lose8foul: '8 potted with a foul', lose8pocket: '8 in the wrong pocket', oppWin8: '{n} potted the 8 🎱', getsMe: 'you have ball in hand ✋',
    spin: 'Spin', spinHint: 'Tap the ball: top = follow, bottom = draw, sides = side spin', reset: 'Center', ok: 'OK', thinking: 'Thinking…', gets: '{n} has ball in hand', foulBy: 'on {n}' }
};
function fmt(s, o) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return o && o[k] != null ? o[k] : m; }); }
function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function shade(hex, p) { var c = hexRgb(hex), f = function (v) { return clamp(Math.round(v + (p < 0 ? v : 255 - v) * p / 100), 0, 255); }; return 'rgb(' + f(c[0]) + ',' + f(c[1]) + ',' + f(c[2]) + ')'; }
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

var CSS = '.pool-stage{position:fixed;inset:0;z-index:25;display:flex;flex-direction:column;background:radial-gradient(130% 90% at 50% 45%,#1d2c3f,#070b12 72%);color:#fff;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overflow:hidden;--st:env(safe-area-inset-top);--sr:env(safe-area-inset-right);--sb:env(safe-area-inset-bottom);--sl:env(safe-area-inset-left)}' +
  '.pool-stage.turned{--st:env(safe-area-inset-right);--sr:env(safe-area-inset-bottom);--sb:env(safe-area-inset-left);--sl:env(safe-area-inset-top)}' +
  '.pl-turn{position:absolute;left:50%;top:50%;z-index:6;transform:translate(-50%,-50%) rotate(-90deg);display:grid;justify-items:center;gap:8px;padding:18px 24px;border-radius:20px;background:rgba(8,12,20,.9);font-size:17px;font-weight:800;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .3s}.pl-turn.on{opacity:1}.pl-turn b{font-size:34px;line-height:1}' +
  '.pl-hud{flex:none;display:flex;align-items:center;gap:8px;padding:calc(var(--st) + 6px) calc(var(--sr) + 10px) 4px calc(var(--sl) + 10px);direction:ltr}' +
  '.pl-x{all:unset;flex:none;width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(255,255,255,.1);font-size:17px;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
  '.pl-p{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8px;padding:5px 9px;border-radius:14px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);transition:box-shadow .25s,background .25s}' +
  '.pl-p.p1{flex-direction:row-reverse}.pl-p.p1 .pl-nm{justify-items:end}' +
  '.pl-p.turn{background:rgba(255,210,63,.13);box-shadow:inset 0 0 0 2px #ffd23f,0 0 16px rgba(255,210,63,.3)}' +
  '.pl-av{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#2c4566,#162538);font-size:15px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.18)}' +
  '.pl-nm{min-width:0;display:grid;gap:3px}.pl-nm b{font-size:13px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}' +
  '.pl-g{display:flex;gap:2px;align-items:center;min-height:12px}.pl-p.p1 .pl-g{flex-direction:row-reverse}' +
  '.pl-g i{flex:none;width:11px;height:11px;border-radius:50%;background:var(--c);box-shadow:inset -1.5px -1.5px 2px rgba(0,0,0,.45),inset 1px 1px 1px rgba(255,255,255,.35)}' +
  '.pl-g i.st{background:linear-gradient(#f6f2e6 0 26%,var(--c) 26% 74%,#f6f2e6 74%)}.pl-g i.gone{opacity:.16}.pl-g i.e8{box-shadow:0 0 0 1.5px #ffd23f,inset -1.5px -1.5px 2px rgba(0,0,0,.45)}' +
  '.pl-g small{font-size:10.5px;opacity:.72;white-space:nowrap}' +
  '.pl-area{position:relative;flex:1;min-height:0;margin:0 var(--sr) var(--sb) var(--sl)}' +
  '.pl-bg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}' +
  '.pl-cv{position:absolute;left:0;top:0;width:100%;height:100%;touch-action:none}' +
  '.pl-msg{position:absolute;top:4px;left:50%;transform:translateX(-50%);max-width:88%;padding:7px 14px;border-radius:999px;background:rgba(8,12,20,.82);box-shadow:0 6px 16px rgba(0,0,0,.35);font-size:13px;font-weight:700;line-height:1.35;text-align:center;pointer-events:none;opacity:0;transition:opacity .25s;z-index:2}' +
  '.pl-msg.on{opacity:1}.pl-msg.warn{background:rgba(170,24,34,.9)}' +
  '.pl-power{position:absolute;border-radius:16px;background:linear-gradient(90deg,#101722,#1f2d42 50%,#101722);box-shadow:inset 0 0 0 1px rgba(255,255,255,.13),0 6px 16px rgba(0,0,0,.4);overflow:hidden;touch-action:none}' +
  '.pl-power .pf{position:absolute;left:0;right:0;top:0;height:0;background:linear-gradient(#3ddc84,#ffd23f 60%,#ff4d3d);opacity:.85}' +
  '.pl-power .pc{position:absolute;left:50%;width:9px;margin-left:-4.5px;top:8px;bottom:8px;border-radius:5px;background:linear-gradient(#2b6cb0 0 6px,#f4ead2 6px 18px,#e3c58f 18px 62%,#1b1b1b 62% 66%,#5a3317 66%);box-shadow:0 2px 6px rgba(0,0,0,.6)}' +
  '.pl-power .pt{position:absolute;left:0;right:0;bottom:6px;text-align:center;font-size:9.5px;font-weight:800;opacity:.75;pointer-events:none}' +
  '.pl-fine{position:absolute;border-radius:14px;background-image:repeating-linear-gradient(0deg,#33445d 0 2px,#121a26 2px 7px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),inset 0 14px 14px -6px rgba(0,0,0,.75),inset 0 -14px 14px -6px rgba(0,0,0,.75),0 6px 16px rgba(0,0,0,.4);touch-action:none}' +
  '.pl-fine.h{background-image:repeating-linear-gradient(90deg,#33445d 0 2px,#121a26 2px 7px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),inset 14px 0 14px -6px rgba(0,0,0,.75),inset -14px 0 14px -6px rgba(0,0,0,.75),0 6px 16px rgba(0,0,0,.4)}' +
  '.pl-spin{all:unset;position:absolute;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 36% 30%,#fff,#dedede 55%,#8f8f8f);box-shadow:0 5px 12px rgba(0,0,0,.55);cursor:pointer;-webkit-tap-highlight-color:transparent}' +
  '.pl-spin i,.pl-big i{position:absolute;left:50%;top:50%;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#e0262b;box-shadow:0 0 0 2px rgba(255,255,255,.7)}' +
  '.pl-pad{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(3,6,12,.72);padding:16px}.pl-pad[hidden]{display:none}' +
  '.pl-pad h4{margin:0;font-size:17px}.pl-pad p{margin:0;max-width:300px;text-align:center;font-size:12.5px;opacity:.8;line-height:1.5}' +
  '.pl-big{position:relative;width:min(56vmin,230px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 36% 30%,#fff,#dedede 55%,#8a8a8a);box-shadow:0 14px 34px rgba(0,0,0,.6);touch-action:none}' +
  '.pl-big::before{content:"";position:absolute;inset:calc(50% - var(--lim) * 50%);border-radius:50%;box-shadow:inset 0 0 0 1.5px rgba(0,0,0,.25)}' +
  '.pl-big::after{content:"";position:absolute;left:50%;top:12%;bottom:12%;border-left:1px dashed rgba(0,0,0,.18)}' +
  '.pl-big i{width:20px;height:20px;margin:-10px 0 0 -10px}' +
  '.pl-row{display:flex;gap:10px}.pl-row button{all:unset;padding:10px 20px;border-radius:12px;background:rgba(255,255,255,.12);font-weight:800;font-size:14px;cursor:pointer}.pl-row button.ok{background:#ffd23f;color:#1a1230}';

function Match(o) {
  var self = this; this.o = o; this.alive = true; this.L = T[o.lang === 'en' ? 'en' : 'ar'];
  this.net = o.mode === 'net' ? o.net : null;   // أونلاين: أنا دايمًا اللاعب 0 على جهازي
  this.dice = this.net ? netRnd(o.seed) : o.rnd;
  this.g = new Game({ rnd: this.dice, vis: true, first: o.first || 0 });
  this.names = [o.n1 || this.L.you, o.n2 || (o.mode === 'local' ? this.L.p2 : this.L.cpu)];
  var a1 = o.av1 || '🙂'; this.avs = [a1, o.av2 || (o.mode === 'local' ? (a1 === '😎' ? '🤠' : '😎') : '🤖')];
  this.ai = o.mode === 'local' || this.net ? null : clamp(o.ai == null ? 1 : o.ai, 0, 3);
  this.cues = [cueStats(o.cue), cueStats(o.mode === 'local' || this.net ? o.cue2 || (this.net ? 'classic' : o.cue) : 'classic')]; this.solo = this.ai != null || !!this.net;
  this.felt = o.felt || '#1f7a4a'; this.aim = 0; this.power = 0; this.spin = [0, 0]; this.busy = false; this.drops = []; this.px = []; this.flash = [];
  this.calm = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!document.getElementById('pool-css')) { var st = document.createElement('style'); st.id = 'pool-css'; st.textContent = CSS; document.head.appendChild(st); }
  this.build(); this.layout(); this.aimAtRack(); this.paintHud();
  this.say(this.isHuman() ? this.L.breakHand : fmt(this.L.hisTurn, { n: this.names[this.g.turn] }));
  this.loop = function (ts) { if (!self.alive) return; self.frame(ts); self.raf = root.requestAnimationFrame(self.loop); };
  this.raf = root.requestAnimationFrame(this.loop);
  api.active = this; if (this.net) { this.busy = true; this.turnUp(); } else this.maybeAI();
}
Match.prototype.isHuman = function () { return !(this.solo && this.g.turn === 1); };
Match.prototype.cue = function () { return this.cues[this.ai != null ? 0 : this.g.turn]; };
Match.prototype.build = function () {
  var self = this, el = document.createElement('div'); el.className = 'pool-stage';
  el.innerHTML = '<div class="pl-hud"><button class="pl-x" data-exit aria-label="exit">✕</button>' + (this.o.onChat ? '<button class="pl-x" data-chat aria-label="chat">💬</button>' : '') +
    '<div class="pl-p p0"><span class="pl-av"></span><div class="pl-nm"><b dir="auto"></b><span class="pl-g"></span></div></div>' +
    '<div class="pl-p p1"><span class="pl-av"></span><div class="pl-nm"><b dir="auto"></b><span class="pl-g"></span></div></div></div>' +
    '<div class="pl-area"><canvas class="pl-bg"></canvas><canvas class="pl-cv"></canvas><div class="pl-msg"></div>' +
    '<div class="pl-power" aria-label="power"><div class="pf"></div><div class="pc"></div><div class="pt"></div></div><div class="pl-fine" aria-label="fine aim"></div>' +
    '<button class="pl-spin" aria-label="spin"><i></i></button>' +
    '<div class="pl-pad" hidden><h4></h4><div class="pl-big"><i></i></div><p></p><div class="pl-row"><button data-reset></button><button class="ok" data-ok></button></div></div></div><div class="pl-turn"><b>🔄</b><span></span></div>';
  el.querySelector('.pl-turn span').textContent = this.L.turnPhone;
  (this.o.mount || document.body).appendChild(el);
  var q = function (s) { return el.querySelector(s); };
  this.el = el; this.area = q('.pl-area'); this.bg = q('.pl-bg'); this.cv = q('.pl-cv'); this.ctx = this.cv.getContext('2d');
  this.msgEl = q('.pl-msg'); this.pw = q('.pl-power'); this.fine = q('.pl-fine'); this.spinBtn = q('.pl-spin'); this.pad = q('.pl-pad');
  q('.pl-pad h4').textContent = this.L.spin; q('.pl-pad p').textContent = this.L.spinHint; q('[data-reset]').textContent = this.L.reset; q('[data-ok]').textContent = this.L.ok;
  this.pwText = q('.pl-power .pt'); this.pwText.textContent = this.pullText = this.o.lang === 'en' ? 'PULL' : 'اسحب';
  q('[data-exit]').addEventListener('click', function () { if (self.o.onExit) self.o.onExit(); });
  if (this.o.onChat) q('[data-chat]').addEventListener('click', function () { self.o.onChat(); });
  // التنشين على الترابيزة: دوسة = البيضا تبص على المكان ده، سحب = تلف معاك. والبيضا في إيدك = اسحبها
  // التنشين: السحب بيلفّ العصاية من مكانها من غير ما تنط، والدوسة السريعة بتوجّهها للمكان ده
  var drag = null, aimAt = null, pid = null, q0 = null;
  this.cv.addEventListener('pointerdown', function (e) {
    if (drag || !self.canAct()) return;
    pid = e.pointerId; e.preventDefault(); var p = self.toWorld(e), c = self.g.w.cue();
    try { self.cv.setPointerCapture(e.pointerId); } catch (x) { }
    if (self.g.target(self.g.turn) === 'eight') {
      for (var i = 0; i < 6; i++) if (Math.hypot(p.x - POCKETS[i].vx, p.y - POCKETS[i].vy) < 44) { self.g.called = i; self.pkSet = true; self.sfx('tap'); return; }
    }
    if (self.g.inHand && Math.hypot(p.x - c.x, p.y - c.y) < D * 2) { drag = 'cue'; self.grab = { dx: c.x - p.x, dy: c.y - p.y }; return; }
    drag = 'aim'; q0 = self.local(e); aimAt = { a: Math.atan2(p.y - c.y, p.x - c.x), x: q0.x, y: q0.y, t: e.timeStamp, v: 0, tap: true }; self.trail = [];
  });
  this.cv.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== pid || !self.canAct()) return; var p = self.toWorld(e), c = self.g.w.cue();
    if (drag === 'cue') {
      var x = clamp(p.x + self.grab.dx, R, self.g.kitchen ? HEAD_X : W - R), y = clamp(p.y + self.grab.dy, R, H - R);
      if (self.g.w.placeOk(x, y, self.g.kitchen)) { c.x = x; c.y = y; }
    } else {
      q0 = self.local(e); var mv = Math.hypot(q0.x - aimAt.x, q0.y - aimAt.y); if (aimAt.tap && mv < 6) return;
      var a = Math.atan2(p.y - c.y, p.x - c.x), d = aimAt.tap ? 0 : Math.atan2(Math.sin(a - aimAt.a), Math.cos(a - aimAt.a));
      aimAt.v += (mv / Math.max(1, e.timeStamp - aimAt.t) - aimAt.v) * 0.35;   // سرعة الصباع: بالراحة = تنشين دقيق، بسرعة = لفّة كاملة
      var gain = 0.15 + 0.7 * clamp((aimAt.v - 0.06) / 0.5, 0, 1);
      aimAt.tap = false; aimAt.a = a; aimAt.x = q0.x; aimAt.y = q0.y; aimAt.t = e.timeStamp;
      self.turnTo(self.aimGoal() + d * gain * Math.min(1, Math.hypot(p.x - c.x, p.y - c.y) / 110)); self.keep(e.timeStamp, self.aimTo);
    }
  });
  this.cv.addEventListener('pointerup', function (e) {
    if (e.pointerId !== pid) return;
    if (drag === 'aim' && self.canAct()) self.turnTo(aimAt.tap ? self.aim + Math.atan2(Math.sin(aimAt.a - self.aim), Math.cos(aimAt.a - self.aim)) : self.steady(e.timeStamp, self.aimGoal(), 0.03));
    drag = null;
  });
  this.cv.addEventListener('pointercancel', function (e) { if (e.pointerId === pid) { drag = null; } });
  // القوة: اسحب لتحت وسيب عشان تضرب، ولو رجّعت صباعك لفوق الضربة بتتلغي
  var pw = this.pw, pStart = null, pId = null;
  pw.addEventListener('pointerdown', function (e) { if (pStart != null || !self.canAct()) return; e.preventDefault(); try { pw.setPointerCapture(e.pointerId); } catch (x) { } pId = e.pointerId; pStart = self.local(e).y; self.power = 0; self.trail = []; });
  pw.addEventListener('pointermove', function (e) { if (pStart == null || e.pointerId !== pId) return; self.power = clamp((self.local(e).y - pStart - 6) / (pw.clientHeight * 0.8), 0, 1); self.keep(e.timeStamp, self.power); });
  pw.addEventListener('pointerup', function (e) { if (pStart == null || e.pointerId !== pId) return; pStart = null; var p = self.power < 0.03 ? 0 : self.steady(e.timeStamp, self.power, 0.07); self.power = 0; if (p >= 0.03 && self.canAct()) self.shoot(p); });
  pw.addEventListener('pointercancel', function (e) { if (e.pointerId === pId) { pStart = null; self.power = 0; } });
  // التنشين الدقيق: عجلة على الجنب (أو تحت في الطول)
  var fn = this.fine, last = null, fId = null;
  fn.addEventListener('pointerdown', function (e) { if (last != null || !self.canAct()) return; e.preventDefault(); try { fn.setPointerCapture(e.pointerId); } catch (x) { } fId = e.pointerId; last = self.port ? self.local(e).x : self.local(e).y; self.trail = []; });
  fn.addEventListener('pointermove', function (e) {
    if (last == null || e.pointerId !== fId || !self.canAct()) return; var v = self.port ? self.local(e).x : self.local(e).y, d = v - last; last = v;
    self.turnTo(self.aimGoal() + d * 0.0007 * (self.port ? -1 : 1)); self.fineOff = (self.fineOff || 0) + d; self.paintFine(); self.keep(e.timeStamp, self.aimTo);
  });
  var fUp = function (e) { if (last == null || e.pointerId !== fId) return; if (self.canAct()) self.turnTo(self.steady(e.timeStamp, self.aimGoal(), 0.01)); last = null; };
  fn.addEventListener('pointerup', fUp); fn.addEventListener('pointercancel', fUp);
  // السبين
  var big = q('.pl-big');
  this.spinBtn.addEventListener('click', function () { if (!self.canAct()) return; self.sfx('tap'); big.style.setProperty('--lim', self.cue().spinMax); self.pad.hidden = false; self.paintSpin(); });
  q('[data-ok]').addEventListener('click', function () { self.pad.hidden = true; });
  q('[data-reset]').addEventListener('click', function () { self.spin = [0, 0]; self.paintSpin(); });
  this.pad.addEventListener('pointerdown', function (e) { if (e.target === self.pad) self.pad.hidden = true; });
  var setSpin = function (e) {
    var r = big.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width * 2 - 1, dy = (e.clientY - r.top) / r.height * 2 - 1, x = self.turned ? dy : dx, y = self.turned ? -dx : dy, l = Math.hypot(x, y), m = self.cue().spinMax;
    if (l > m) { x *= m / l; y *= m / l; }
    self.spin = [x, y]; self.paintSpin();
  };
  big.addEventListener('pointerdown', function (e) { e.preventDefault(); try { big.setPointerCapture(e.pointerId); } catch (x) { } setSpin(e); big.onpointermove = setSpin; });
  big.addEventListener('pointerup', function () { big.onpointermove = null; });
  this.resize = function () { self.layout(); }; root.addEventListener('resize', this.resize);
  this.paintSpin();
};
/** الصباع بيتهز وهو بيسيب الشاشة: بنفتكر آخر قيم وبنرجع للي كانت قبلها بلحظة لو الفرق رعشة بس */
Match.prototype.keep = function (t, v) { this.trail.push([t, v]); if (this.trail.length > 24) this.trail.shift(); };
Match.prototype.steady = function (t, v, max) {
  for (var i = this.trail.length - 1; i >= 0; i--) if (t - this.trail[i][0] >= 70) return Math.abs(this.trail[i][1] - v) <= max ? this.trail[i][1] : v;
  return v;
};
Match.prototype.canAct = function () { return this.alive && this.isHuman() && !this.busy && !this.g.over && !this.g.w.moving && this.pad.hidden; };
Match.prototype.sfx = function (n, v) { if (this.o.sfx) try { this.o.sfx(n, v); } catch (e) { } };
Match.prototype.paintSpin = function () {
  var s = this.spin, dots = this.el.querySelectorAll('.pl-spin i, .pl-big i');
  for (var i = 0; i < dots.length; i++) { dots[i].style.left = (50 + s[0] * 50) + '%'; dots[i].style.top = (50 + s[1] * 50) + '%'; }
};
Match.prototype.paintFine = function () { var o = (this.fineOff || 0) % 7; this.fine.style.backgroundPosition = this.port ? o + 'px 0' : '0 ' + o + 'px'; };
Match.prototype.layout = function () {
  // البلياردو بيتلعب بالعرض: لو الموبايل واقف بنلف شاشة اللعب نفسها، فتشتغل حتى لو لفّ الشاشة مقفول
  var es = this.el.style; es.cssText = ''; this.turned = false; this.el.classList.remove('turned');
  var box = this.el.getBoundingClientRect();
  if (box.height > box.width * 1.05 && root.matchMedia && root.matchMedia('(pointer: coarse)').matches) {
    this.turned = true; this.el.classList.add('turned');
    es.right = es.bottom = 'auto'; es.left = box.left + 'px'; es.top = box.top + 'px'; es.width = box.height + 'px'; es.height = box.width + 'px';
    es.transformOrigin = '0 0'; es.transform = 'translateX(' + box.width + 'px) rotate(90deg)';
    if (!this.turnHint) { this.turnHint = true; var hint = this.el.querySelector('.pl-turn'); hint.classList.add('on'); setTimeout(function () { hint.classList.remove('on'); }, 2600); }
  }
  var a = this.area, aw = a.clientWidth, ah = a.clientHeight; if (!aw || !ah) return;
  var port = ah > aw * 1.05, fw = (port ? H : W) + F * 2, fh = (port ? W : H) + F * 2, strip = port ? 34 : 44, gap = port ? 5 : 10, bottom = port ? 58 : 0;
  var sc = Math.min((aw - (port ? strip + gap * 2 + 4 : (strip + gap) * 2 + 8)) / fw, (ah - 8 - bottom) / fh);
  var tw = fw * sc, th = fh * sc, left = port ? Math.max(strip + gap * 2, (aw - tw) / 2) : (aw - tw) / 2, top = Math.max(4, (ah - bottom - th) / 2);
  if (port && left + tw > aw - 4) left = aw - 4 - tw;
  this.port = port; this.sc = sc; this.ox = left + F * sc; this.oy = top + F * sc; this.tw = tw; this.th = th; this.tl = left; this.tt = top;
  var dpr = clamp(root.devicePixelRatio || 1, 1.5, 2);   // على شاشة الكمبيوتر بنرسم أدق فالحركة البطيئة متبانش بتنطط
  this.dpr = dpr;
  this.cv.width = this.bg.width = Math.round(aw * dpr); this.cv.height = this.bg.height = Math.round(ah * dpr);
  var ps = this.pw.style, fs = this.fine.style, ss = this.spinBtn.style;
  ps.width = strip + 'px'; ps.height = Math.round(th * (port ? 0.62 : 0.86)) + 'px'; ps.left = Math.max(2, left - strip - gap) + 'px'; ps.top = Math.round(top + th * (port ? 0.19 : 0.07)) + 'px';
  if (port) {
    this.fine.classList.add('h'); fs.height = '42px'; fs.width = Math.round(tw - 66) + 'px'; fs.left = Math.round(left) + 'px'; fs.top = Math.round(top + th + 8) + 'px';
    ss.left = Math.round(left + tw - 50) + 'px'; ss.top = Math.round(top + th + 6) + 'px';
  } else {
    this.fine.classList.remove('h'); fs.width = strip + 'px'; fs.height = Math.round(th * 0.62) + 'px'; fs.left = Math.round(left + tw + gap) + 'px'; fs.top = Math.round(top + th * 0.31) + 'px';
    ss.left = Math.round(left + tw + gap + strip / 2 - 23) + 'px'; ss.top = Math.round(top + th * 0.07) + 'px';
  }
  // الإضاءة جاية من فوق شمال الشاشة في الحالتين
  this.light = port ? [0.42, -0.36, 0.83] : [-0.36, -0.42, 0.83];
  var sh = port ? [-4, 3] : [3, 4]; this.shadow = sh;
  this.paintTable(); this.atlas = null; this.paintFine();
  // الترابيزة ثابتة، فبتترسم مرة واحدة على طبقة لوحدها ورا الكور
  var bc = this.bg.getContext('2d'); this.base(bc); bc.drawImage(this.tbl, -F, -F, W + F * 2, H + F * 2); this.tbl = null;
  this.el.classList.toggle('port', port);
};
/** مكان الصباع جوه شاشة اللعب، حتى وهي ملفوفة بالعرض على موبايل واقف */
Match.prototype.local = function (e) {
  var r = this.el.getBoundingClientRect();
  return this.turned ? { x: e.clientY - r.top, y: r.right - e.clientX } : { x: e.clientX - r.left, y: e.clientY - r.top };
};
/** العصاية تقيلة: بتلف ناحية التنشين المطلوب بنعومة مش بتنط معاه */
Match.prototype.aimGoal = function () { return this.aimTo == null ? this.aim : this.aimTo; };
Match.prototype.turnTo = function (a) { this.aimTo = a; };
Match.prototype.toWorld = function (e) {
  var q = this.local(e), u = (q.x - this.area.offsetLeft - this.ox) / this.sc, v = (q.y - this.area.offsetTop - this.oy) / this.sc;
  return this.port ? { x: W - v, y: u } : { x: u, y: v };
};
Match.prototype.base = function (c) {   // من وحدات الترابيزة لبكسلات الشاشة
  var s = this.sc * this.dpr; c.setTransform(s, 0, 0, s, this.ox * this.dpr, this.oy * this.dpr);
  if (this.port) { c.translate(0, W); c.rotate(-Math.PI / 2); }
};
Match.prototype.aimAtRack = function () { var c = this.g.w.cue(), a = this.g.w.get(1); this.aim = Math.atan2((a ? a.y : H / 2) - c.y, (a ? a.x : FOOT_X) - c.x); };
Match.prototype.say = function (t, warn, ms) {
  var m = this.msgEl, self = this; m.textContent = t; m.classList.toggle('warn', !!warn); m.classList.add('on');
  clearTimeout(this.msgT); if (ms !== 0) this.msgT = setTimeout(function () { if (self.alive) m.classList.remove('on'); }, ms || 2600);
};
Match.prototype.paintHud = function () {
  var g = this.g, self = this;
  [0, 1].forEach(function (p) {
    var box = self.el.querySelector('.pl-p.p' + p); box.classList.toggle('turn', g.turn === p && !g.over);
    box.querySelector('b').textContent = self.names[p]; box.querySelector('.pl-av').textContent = self.avs[p];
    var grp = g.groups[p], html = '';
    if (grp) {
      (grp === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15]).forEach(function (id) { var b = g.w.get(id); html += '<i class="' + (grp === 'stripe' ? 'st ' : '') + (b && b.on ? '' : 'gone') + '" style="--c:' + colorOf(id) + '"></i>'; });
      if (g.target(p) === 'eight') html += '<i class="e8" style="--c:#141414"></i>';
    } else html = '<small>' + self.L.open + '</small>';
    box.querySelector('.pl-g').innerHTML = html;
  });
};
Match.prototype.shoot = function (power) {
  var g = this.g, st = this.cue(); if (this.aimTo != null) { this.aim = this.aimTo; this.aimTo = null; }
  if (g.target(g.turn) === 'eight' && g.called < 0) g.called = this.guessPocket();
  this.busy = true;
  var s = { ang: this.aim, power: power, side: this.spin[0], top: -this.spin[1], vmax: st.vmax };
  if (this.net) { this.rec = this.plan(s); this.net.send(this.rec); }
  this.strikeAnim = { t: STRIKE, ang: s.ang, power: power, side: s.side, top: s.top, vmax: st.vmax };
};
/* ---------- أونلاين: اللي بيضرب جهازه بيحسب الضربة كلها مرة، ويبعتها بنتيجتها، فالترابيزة واحدة عند الاتنين ---------- */
function netRnd(seed) {
  var s = 1, f = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
  f.seed = function (v) { s = Math.abs(v | 0) % 2147483646 + 1; for (var i = 0; i < 4; i++) f(); };
  f.seed(seed); return f;
}
function r3(v) { return Math.round(v * 1000) / 1000; }
Match.prototype.plan = function (s) {
  var g = this.g, c = g.w.cue(), sim = g.w.clone(), seed = 1 + Math.floor(Math.random() * 1e9);
  sim.rnd = netRnd(seed);
  var sh = sim.runShot(s.ang, s.power, s.side, s.top, s.vmax, g.isBreak);
  return { x: c.x, y: c.y, ang: s.ang, power: s.power, side: s.side, top: s.top, vmax: s.vmax, called: g.called, seed: seed,
    hit: sh.firstHit, rail: sh.railAfter, pot: sh.pocketed, pks: sh.pockets, end: sim.balls.map(function (b) { return [b.id, r3(b.x), r3(b.y), b.on ? 1 : 0]; }) };
};
/** الكور تقف بالظبط في الأماكن اللي اتحسبت، والحكم على نفس النتيجة عند الاتنين */
Match.prototype.settle = function (rec) {
  var w = this.g.w;
  (rec.end || []).forEach(function (q) { var b = w.get(q[0]); if (b && isFinite(q[1]) && isFinite(q[2])) { b.x = q[1]; b.y = q[2]; b.on = !!q[3]; b.vx = b.vy = b.rx = b.ry = b.side = 0; } });
  w.moving = false; w.events.length = 0;
  w.shot = { firstHit: rec.hit == null ? null : rec.hit, railAfter: !!rec.rail, pocketed: (rec.pot || []).slice(), pockets: (rec.pks || []).slice() };
  this.g.called = rec.called == null ? -1 : rec.called;
  this.dice.seed(rec.seed + 1);
};
/** ضربة صاحبك: البيضا تتحط، والعصاية تلف، وتضرب */
Match.prototype.remoteShot = function (rec) { this.rec = rec; this.busy = true; this.act({ ang: rec.ang, power: rec.power, side: rec.side, top: rec.top, vmax: rec.vmax, place: { x: rec.x, y: rec.y }, pk: rec.called }); };
/** راجعين لجيم شغّال: نطبّق الضربة على طول من غير عرض */
Match.prototype.applyFast = function (rec) { this.rec = null; this.settle(rec); var r = this.g.judge(this.g.w.shot); this.paintHud(); return r; };
Match.prototype.turnUp = function () { var self = this; setTimeout(function () { if (self.alive) self.net.next(); }, 0); };
Match.prototype.yourTurn = function () {
  this.busy = false; this.paintHud(); if (this.g.w.cue().on && !this.g.isBreak) this.aimAtNearest();
  this.say(this.g.isBreak ? this.L.breakHand : this.g.inHand ? this.L.inHand : this.g.target(0) === 'eight' ? this.L.callPk : this.L.yourTurn, false, 3600);
};
Match.prototype.theirTurn = function () { this.busy = true; this.paintHud(); this.say(this.names[1] + ' ' + this.L.thinking, false, 0); };
Match.prototype.guessPocket = function () {   // الجيب اللي التنشين رايح ناحيته
  var gd = this.guide(), b = gd && gd.hit === 8 ? this.g.w.get(8) : this.g.w.get(8);
  if (!b) return 0;
  var dir = gd && gd.hit === 8 ? gd.obj : null, best = 0, bs = -1e9;
  POCKETS.forEach(function (p, i) {
    var dx = p.ax - b.x, dy = p.ay - b.y, l = Math.hypot(dx, dy), s = dir ? (dx * dir[0] + dy * dir[1]) / l * 4 - l / 1200 : -l;
    if (s > bs) { bs = s; best = i; }
  });
  return best;
};
Match.prototype.maybeAI = function () {
  var self = this, g = this.g;
  if (g.over || this.isHuman()) return;
  this.busy = true; this.say(this.names[1] + ' ' + this.L.thinking, false, 0);
  setTimeout(function () {
    if (self.alive) self.act(aiPlan(g, self.ai, g.rnd));
  }, 380);
};
Match.prototype.act = function (plan) {
    var self = this, g = this.g, c = g.w.cue();
    if (plan.place && Math.hypot(plan.place.x - c.x, plan.place.y - c.y) < 0.5) { c.x = plan.place.x; c.y = plan.place.y; plan.place = null; }
    if (plan.place) { self.slideCue = { fx: c.x, fy: c.y, tx: plan.place.x, ty: plan.place.y, t0: performance.now() }; }
    if (g.target(1) === 'eight') g.called = plan.pk;
    var from = self.aim, d = Math.atan2(Math.sin(plan.ang - from), Math.cos(plan.ang - from)), t0 = performance.now() + (plan.place ? 450 : 0);
    self.aiAnim = function (now) {
      if (now < t0) return;
      var k = Math.min(1, (now - t0) / 650); self.aim = from + d * (1 - Math.pow(1 - k, 3));
      if (k >= 1) {
        self.aiAnim = null; var pt0 = performance.now();
        self.aiPull = function (n2) {
          var kk = Math.min(1, (n2 - pt0) / 420); self.power = plan.power * kk;
          if (kk >= 1) { self.aiPull = null; self.power = 0; self.msgEl.classList.remove('on'); self.strikeAnim = { t: STRIKE, ang: plan.ang, power: plan.power, side: plan.side, top: plan.top, vmax: plan.vmax || MAXV }; }
        };
      }
    };
};
Match.prototype.frame = function (ts) {
  // بنمشي بالوقت الحقيقي حتى لو الموبايل بيرسم أبطأ من 30 صورة في الثانية، وإلا اللعب كله بيبطّأ
  var dt = this.t0 ? clamp((ts - this.t0) / 1000, 0, MAXFRAME) : 1 / 60; this.t0 = ts;
  var g = this.g, w = g.w;
  if (this.slideCue) { var s = this.slideCue, k = Math.min(1, (performance.now() - s.t0) / 420), e = 1 - Math.pow(1 - k, 3), c = w.cue(); c.x = s.fx + (s.tx - s.fx) * e; c.y = s.fy + (s.ty - s.fy) * e; if (k >= 1) this.slideCue = null; }
  if (this.aimTo != null) {
    if (!this.canAct()) this.aimTo = null;
    else { this.aim += (this.aimTo - this.aim) * (1 - Math.exp(-dt / AIM_LAG)); if (Math.abs(this.aimTo - this.aim) < 1e-5) { this.aim = this.aimTo; this.aimTo = null; } }
  }
  if (this.aiAnim) this.aiAnim(performance.now());
  if (this.aiPull) this.aiPull(performance.now());
  if (this.strikeAnim) { this.strikeAnim.t -= dt; if (this.strikeAnim.t <= 0) { var a = this.strikeAnim, cb = w.cue(); this.strikeAnim = null; this.sfx('cue', a.power); this.follow = { x: cb.x, y: cb.y, ang: a.ang, power: a.power, t: 0 }; this.spray(cb.x - Math.cos(a.ang) * R, cb.y - Math.sin(a.ang) * R, Math.round(4 + a.power * 10), 70, ['#9cc4ee', '#dcebfb'], true); if (this.rec) { this.dice.seed(this.rec.seed); this.facc = 0; } w.strike(a.ang, a.power, a.side, a.top, a.vmax, g.isBreak); this.shotOn = true; this.spin = [0, 0]; this.paintSpin(); } }
  if (w.moving) {
    if (this.rec) { for (this.facc += dt; w.moving && this.facc >= 1 / 120; this.facc -= 1 / 120) w.step(1 / 120); }   // خطوة ثابتة زي الحسبة اللي اتبعتت
    else for (var left = dt; w.moving && left > 1e-6; left -= 1 / 60) w.step(Math.min(left, 1 / 60));
    this.handle(w.events); w.events.length = 0;
  }
  if (this.shotOn && !w.moving) { this.shotOn = false; this.afterShot(); }
  this.draw(dt);
};
Match.prototype.handle = function (evs) {
  var self = this, clicks = 0, rails = 0;
  evs.forEach(function (e) {
    if (e.n === 'click' && e.v > 420 && clicks < 4) { self.spray(e.b.x, e.b.y, Math.round(3 + e.v / 220), 120 + e.v * 0.16, ['#fff', '#ffe9b0', '#ffd27a']); if (e.v > 2200 && !self.calm) self.flash.push({ x: e.b.x, y: e.b.y, t: 0, T: 0.22, c: '255,244,214' }); }
    else if (e.n === 'rail' && e.v > 420 && rails < 3) self.spray(e.b.x, e.b.y, 5, 60, [shade(self.felt, 45)], true);
    if (e.n === 'click') { if (clicks++ < 3 && e.v > 40) self.sfx('clack', Math.min(1, e.v / 1800)); }
    else if (e.n === 'rail') { if (rails++ < 2 && e.v > 260) self.sfx('cushion', Math.min(1, e.v / 2200)); }
    else if (e.n === 'pocket') {
      self.sfx('pocket'); if (self.o.buzz) self.o.buzz(14);
      var p = POCKETS[e.b.pk]; self.drops.push({ b: e.b, x: e.b.x, y: e.b.y, px: p.vx, py: p.vy, t: 0, T: clamp(26 / Math.max(60, e.v), 0.12, 0.34) });
      if (!self.calm) self.flash.push({ x: p.vx, y: p.vy, t: 0, T: 0.55, p: 1, c: e.b.id ? hexRgb(colorOf(e.b.id === 8 ? 1 : e.b.id)).join(',') : '255,90,80' });
      self.spray(p.vx, p.vy, 12, 210, ['#fff', '#ffe9b0', e.b.id ? colorOf(e.b.id) : '#ff6a5a']);
      self.paintHud();
    }
  });
};
Match.prototype.afterShot = function () {
  if (this.rec) { this.settle(this.rec); this.rec = null; }
  var g = this.g, sh = g.w.shot, me = g.turn, r = g.judge(sh), L = this.L, self = this, nm = this.names, vsAI = this.solo;
  this.busy = false; this.pkSet = false; this.paintHud();
  if (g.over) {
    var meWon = g.winner === 0;
    this.say(r.msg === 'win8' && vsAI && !meWon ? fmt(L.oppWin8, { n: nm[g.winner] }) : (L[r.msg] || ''), vsAI ? !meWon : false, 0);
    if (this.o.buzz) this.o.buzz(meWon || !vsAI ? 30 : 60);
    setTimeout(function () { if (self.alive && self.o.onEnd) self.o.onEnd({ winner: g.winner, reason: r.msg, shots: g.shots, groups: g.groups.slice() }); }, 1500);
    return;
  }
  var nextName = nm[g.turn], turnMsg = vsAI ? (g.turn === 0 ? L.yourTurn : fmt(L.hisTurn, { n: nextName })) : fmt(L.hisTurn, { n: nextName });
  if (r.rerack) { this.say(L.eightBreak); this.aimAtRack(); }
  else if (r.foul) { this.say(L.foul[r.foul] + ' — ' + (vsAI && g.turn === 0 ? L.getsMe : fmt(L.gets, { n: nextName })), true, 3200); this.sfx('foul'); if (this.o.buzz) this.o.buzz(40); }
  else if (r.assign) this.say(vsAI && me === 0 ? fmt(L.assignMe, { g: L[r.assign] }) : fmt(L.assignOther, { n: nm[me], g: L[r.assign] }));
  else this.say(turnMsg);
  if (r.next !== me && !r.rerack) { var c = g.w.cue(); if (c.on) this.aimAtNearest(); }
  if (this.isHuman()) {
    var later = this.net ? function () { } : function (t) { setTimeout(function () { if (self.alive && self.canAct()) self.say(t, false, 3600); }, r.foul ? 3300 : 1800); };
    if (g.inHand) later(g.isBreak ? L.breakHand : L.inHand);
    else if (g.target(g.turn) === 'eight') later(L.callPk);
  }
  if (this.net) { this.busy = true; setTimeout(function () { if (self.alive) self.net.next(); }, r.foul || r.assign || r.rerack ? 1500 : 500); } else this.maybeAI();
};
Match.prototype.aimAtNearest = function () {
  var g = this.g, c = g.w.cue(), best = null, bd = 1e9, me = g.turn;
  g.w.balls.forEach(function (b) { if (b.on && b.id && g.legalFirst(me, b.id)) { var d = Math.hypot(b.x - c.x, b.y - c.y); if (d < bd) { bd = d; best = b; } } });
  if (best) this.aim = Math.atan2(best.y - c.y, best.x - c.x);
};
/** خط التنشين: لحد أول كورة أو حرف، واتجاه الكورتين بعد الخبطة */
Match.prototype.guide = function () {
  var w = this.g.w, c = w.cue(), dx = Math.cos(this.aim), dy = Math.sin(this.aim), best = Infinity, hit = null;
  w.balls.forEach(function (b) {
    if (!b.on || b.id === 0) return;
    var fx = b.x - c.x, fy = b.y - c.y, proj = fx * dx + fy * dy; if (proj <= 0) return;
    var perp2 = fx * fx + fy * fy - proj * proj; if (perp2 >= D2) return;
    var t = proj - Math.sqrt(D2 - perp2); if (t < best) { best = t; hit = b; }
  });
  var tw = Infinity; if (dx > 1e-9) tw = Math.min(tw, (W - R - c.x) / dx); if (dx < -1e-9) tw = Math.min(tw, (R - c.x) / dx); if (dy > 1e-9) tw = Math.min(tw, (H - R - c.y) / dy); if (dy < -1e-9) tw = Math.min(tw, (R - c.y) / dy);
  if (!hit || tw < best) { var hx = c.x + dx * tw, hy = c.y + dy * tw, vertical = Math.abs(hx - R) < 0.6 || Math.abs(hx - (W - R)) < 0.6; return { x: hx, y: hy, wall: true, rx: vertical ? -dx : dx, ry: vertical ? dy : -dy }; }
  var gx = c.x + dx * best, gy = c.y + dy * best, nx = (hit.x - gx) / D, ny = (hit.y - gy) / D, cut = dx * nx + dy * ny;
  var tx = dx - cut * nx, ty = dy - cut * ny, tl = Math.hypot(tx, ty);
  return { x: gx, y: gy, hit: hit.id, obj: [nx, ny], cueDir: tl > 1e-6 ? [tx / tl, ty / tl] : [0, 0], cut: cut, legal: this.g.legalFirst(this.g.turn, hit.id) };
};

/* ---------- الرسم ---------- */
Match.prototype.paintTable = function () {
  var s = this.sc * this.dpr, cv = this.tbl || (this.tbl = document.createElement('canvas'));
  cv.width = Math.ceil((W + F * 2) * s); cv.height = Math.ceil((H + F * 2) * s);
  var c = cv.getContext('2d'), felt = this.felt, L = this.port ? [0.42, -0.36] : [-0.36, -0.42];
  c.setTransform(s, 0, 0, s, F * s, F * s);
  // الخشب
  var wood = c.createLinearGradient(-F, -F, W + F, H + F); wood.addColorStop(0, '#5a2e14'); wood.addColorStop(0.5, '#3e1d0b'); wood.addColorStop(1, '#5a2e14');
  c.fillStyle = wood; rrect(c, -F, -F, W + F * 2, H + F * 2, 30); c.fill();
  c.save(); rrect(c, -F, -F, W + F * 2, H + F * 2, 30); c.clip();
  var rs = 9; for (var i = 0; i < 70; i++) { rs = (rs * 16807) % 2147483647; var yy = -F + (rs % 1000) / 1000 * (H + F * 2); rs = (rs * 16807) % 2147483647; c.strokeStyle = 'rgba(' + (rs % 2 ? '255,220,170,.05' : '0,0,0,.12') + ')'; c.lineWidth = 0.6 + (rs % 7) / 5; c.beginPath(); c.moveTo(-F, yy); c.bezierCurveTo(W * 0.3, yy + (rs % 9) - 4, W * 0.7, yy - (rs % 7) + 3, W + F, yy + (rs % 5) - 2); c.stroke(); }
  c.restore();
  c.strokeStyle = 'rgba(255,225,180,.28)'; c.lineWidth = 2; rrect(c, -F + 3, -F + 3, W + F * 2 - 6, H + F * 2 - 6, 27); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3; rrect(c, -17.5, -17.5, W + 35, H + 35, 6); c.stroke();
  // النقط (الديموند)
  c.fillStyle = '#efe2c2';
  var dia = function (x, y) { c.beginPath(); c.moveTo(x, y - 4.5); c.lineTo(x + 3, y); c.lineTo(x, y + 4.5); c.lineTo(x - 3, y); c.closePath(); c.fill(); };
  [1, 2, 3, 5, 6, 7].forEach(function (k) { dia(W * k / 8, -(F + 16) / 2); dia(W * k / 8, H + (F + 16) / 2); });
  [1, 2, 3].forEach(function (k) { dia(-(F + 16) / 2, H * k / 4); dia(W + (F + 16) / 2, H * k / 4); });
  // جلد الجيوب
  POCKETS.forEach(function (p) { var gr = c.createRadialGradient(p.vx, p.vy, p.vr * 0.5, p.vx, p.vy, p.vr + 9); gr.addColorStop(0, '#120c08'); gr.addColorStop(1, '#2a1b10'); c.fillStyle = gr; c.beginPath(); c.arc(p.vx, p.vy, p.vr + 8, 0, 6.2832); c.fill(); });
  // الجوخ
  var bed = c.createRadialGradient(W / 2 + L[0] * 160, H / 2 + L[1] * 120, 40, W / 2, H / 2, W * 0.66); bed.addColorStop(0, shade(felt, 14)); bed.addColorStop(0.5, shade(felt, 2)); bed.addColorStop(1, shade(felt, -36));
  c.fillStyle = bed; c.fillRect(0, 0, W, H);
  var nz = document.createElement('canvas'); nz.width = nz.height = 64; var nc = nz.getContext('2d'), id = nc.createImageData(64, 64);
  for (i = 0; i < id.data.length; i += 4) { rs = (rs * 16807) % 2147483647; var v = rs % 2 ? 255 : 0; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 6 + rs % 10; }
  nc.putImageData(id, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, F * s, F * s); c.fillStyle = c.createPattern(nz, 'repeat'); c.fillRect(0, 0, W * s, H * s); c.restore();
  // الحروف (الكوشن)
  var cush = [[[CP, 0], [W / 2 - SP, 0], [W / 2 - SP + 4, -16], [CP - 16, -16]], [[W / 2 + SP, 0], [W - CP, 0], [W - CP + 16, -16], [W / 2 + SP - 4, -16]],
    [[CP, H], [W / 2 - SP, H], [W / 2 - SP + 4, H + 16], [CP - 16, H + 16]], [[W / 2 + SP, H], [W - CP, H], [W - CP + 16, H + 16], [W / 2 + SP - 4, H + 16]],
    [[0, CP], [0, H - CP], [-16, H - CP + 16], [-16, CP - 16]], [[W, CP], [W, H - CP], [W + 16, H - CP + 16], [W + 16, CP - 16]]];
  cush.forEach(function (q, k) {
    var horiz = k < 4, out = k < 2 ? -1 : k < 4 ? 1 : k === 4 ? -1 : 1, g2 = horiz ? c.createLinearGradient(0, q[0][1], 0, q[0][1] + out * 16) : c.createLinearGradient(q[0][0], 0, q[0][0] + out * 16, 0);
    g2.addColorStop(0, shade(felt, 8)); g2.addColorStop(0.35, shade(felt, -12)); g2.addColorStop(1, shade(felt, -34));
    c.fillStyle = g2; c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (var j = 1; j < 4; j++) c.lineTo(q[j][0], q[j][1]); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(q[0][0], q[0][1]); c.lineTo(q[1][0], q[1][1]); c.stroke();
  });
  // ضل الحروف على الجوخ
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 10 * s; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 4; c.strokeRect(-2, -2, W + 4, H + 4); c.restore();
  // الجيوب
  POCKETS.forEach(function (p) {
    var gr = c.createRadialGradient(p.vx, p.vy, 2, p.vx, p.vy, p.vr); gr.addColorStop(0, '#000'); gr.addColorStop(0.8, '#050505'); gr.addColorStop(1, '#1b1b1b');
    c.fillStyle = gr; c.beginPath(); c.arc(p.vx, p.vy, p.vr, 0, 6.2832); c.fill();
  });
  // نور اللمبة اللي فوق الترابيزة: دافي في النص، والأطراف والخشب أهدى
  c.save(); rrect(c, -F, -F, W + F * 2, H + F * 2, 30); c.clip(); c.globalCompositeOperation = 'lighter';
  [W * 0.27, W * 0.73].forEach(function (x) { c.save(); c.translate(x, H / 2); c.scale(1.25, 0.86); var lg = c.createRadialGradient(0, 0, 10, 0, 0, 270); lg.addColorStop(0, 'rgba(255,226,170,.11)'); lg.addColorStop(1, 'rgba(255,232,180,0)'); c.fillStyle = lg; c.fillRect(-270, -270, 540, 540); c.restore(); });
  c.globalCompositeOperation = 'source-over';
  var vg = c.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, W * 0.66); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)'); c.fillStyle = vg; c.fillRect(-F, -F, W + F * 2, H + F * 2);
  var rl = c.createLinearGradient(0, -F, 0, -17); rl.addColorStop(0, 'rgba(255,214,160,.3)'); rl.addColorStop(0.5, 'rgba(255,214,160,.04)'); rl.addColorStop(1, 'rgba(0,0,0,.25)'); c.fillStyle = rl; c.fillRect(-F, -F, W + F * 2, F - 17);
  c.restore();
  // خط الكسر ونقطة الرصّ
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(FOOT_X, H / 2, 2.6, 0, 6.2832); c.fill(); c.beginPath(); c.arc(HEAD_X, H / 2, 2.6, 0, 6.2832); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.1)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(HEAD_X, 0); c.lineTo(HEAD_X, H); c.stroke();
};
/** الإضاءة بتعتمد على مكان البكسل بس مش على لفّة الكورة، فبتتحسب مرة واحدة لكل مقاس */
Match.prototype.ballShade = function (N, rp) {
  var L = this.light, fc = hexRgb(this.felt), hx = L[0], hy = L[1], hz = L[2] + 1, hl = Math.hypot(hx, hy, hz), ctr = N / 2, out = [];
  hx /= hl; hy /= hl; hz /= hl;
  for (var py = 0; py < N; py++) for (var px = 0; px < N; px++) {
    var u = (px + 0.5 - ctr) / rp, v = (py + 0.5 - ctr) / rp, r2 = u * u + v * v;
    if (r2 > 1.1) continue;
    var rr = Math.sqrt(r2), al = clamp((1 - rr) * rp + 0.5, 0, 1);
    if (!al) continue;
    if (rr > 1) { u /= rr; v /= rr; }
    var z = Math.sqrt(Math.max(0, 1 - u * u - v * v)), dif = Math.max(0, u * L[0] + v * L[1] + z * L[2]);
    var hi = Math.pow(Math.max(0, u * hx + v * hy + z * hz), 46) * 235 + Math.pow(z, 6) * 10;
    var rim = Math.pow(1 - z, 2.4) * (1 - dif) * 0.75;   // لون الجوخ بينعكس على الحرف اللي في الضل
    out.push(px, py, u, v, z, (0.36 + 0.64 * dif) * (0.8 + 0.2 * z), hi + fc[0] * rim, hi + fc[1] * rim, hi + fc[2] * rim, al * 255);
  }
  return new Float32Array(out);
};
/** الكور كلها مرسومة بكسل بكسل كأنها كرات حقيقية على لوحة واحدة 4×4، وبتتحدّث مرة واحدة في كل صورة */
Match.prototype.paintBalls = function () {
  var s = this.sc * this.dpr, at = this.atlas, bs = this.g.w.balls, any = false;
  if (!at) {
    var n = Math.ceil(D * s) + 4, cv = document.createElement('canvas'); cv.width = cv.height = n * 4;
    at = this.atlas = { N: n, cv: cv, c: cv.getContext('2d'), sh: this.ballShade(n, D * s / 2), num: {} };
    at.img = at.c.createImageData(n * 4, n * 4); bs.forEach(function (b) { b.dirty = true; });
  }
  for (var i = 0; i < bs.length; i++) {
    var b = bs[i]; if (!b.dirty) continue;
    b.dirty = false; b.m = qmat(b.q);
    this.paintBall(b, at); any = true;
  }
  if (any) at.c.putImageData(at.img, 0, 0);
};
Match.prototype.paintBall = function (b, at) {
  var N = at.N, sh = at.sh, d = at.img.data, w4 = N * 4, x0 = (b.id % 4) * N, y0 = (b.id >> 2) * N, col = b.id ? hexRgb(colorOf(b.id)) : [214, 40, 36], stripe = b.id > 8, plain = b.id === 0;
  var m = b.m, m0 = m[0], m3 = m[3], m6 = m[6], m2 = m[2], m5 = m[5], m8 = m[8], m1 = m[1], m4 = m[4], m7 = m[7], g = this.sc * this.dpr * D / 6.4, wr = 247, wg = 243, wb = 232;
  for (var i = 0; i < sh.length; i += 10) {
    var u = sh[i + 2], v = sh[i + 3], z = sh[i + 4], lit = sh[i + 5], k = 0;
    if (plain) {   // 6 نقط حمرا زي كورة البطولات، عشان اللفّة والسبين يبانوا
      k = clamp((Math.max(Math.abs(m0 * u + m3 * v + m6 * z), Math.abs(m1 * u + m4 * v + m7 * z), Math.abs(m2 * u + m5 * v + m8 * z)) - 0.965) * g * 3.8 + 0.5, 0, 1);
    } else {
      k = 1 - clamp((Math.abs(m0 * u + m3 * v + m6 * z) - 0.855) * g + 0.5, 0, 1);
      if (stripe && k) k *= clamp((0.5 - Math.abs(m2 * u + m5 * v + m8 * z)) * g + 0.5, 0, 1);
    }
    var o = ((y0 + sh[i + 1]) * w4 + x0 + sh[i]) * 4;
    d[o] = (wr + (col[0] - wr) * k) * lit + sh[i + 6]; d[o + 1] = (wg + (col[1] - wg) * k) * lit + sh[i + 7]; d[o + 2] = (wb + (col[2] - wb) * k) * lit + sh[i + 8]; d[o + 3] = sh[i + 9];
  }
};
/** رقم الكورة كصورة جاهزة، عشان الخط ميترسمش من الأول مع كل لفّة */
Match.prototype.ballNum = function (id) {
  var at = this.atlas, k = at.num[id]; if (k) return k;
  var q = Math.max(1, this.sc * this.dpr * R * 0.056 * 2), c;
  k = at.num[id] = document.createElement('canvas'); k.width = Math.ceil(16 * q); k.height = Math.ceil(12 * q); c = k.getContext('2d');
  c.setTransform(k.width / 16, 0, 0, k.height / 12, k.width / 2, k.height / 2);
  c.fillStyle = '#151515'; c.font = '800 10px system-ui,Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(id), 0, 0.8);
  return k;
};
Match.prototype.drawBall = function (c, b, x, y, scale, alpha) {
  var at = this.atlas, N = at.N, sz = N / (this.sc * this.dpr) * (scale || 1);
  c.globalAlpha = alpha == null ? 1 : alpha;
  c.drawImage(at.cv, (b.id % 4) * N, (b.id >> 2) * N, N, N, x - sz / 2, y - sz / 2, sz, sz);
  if (b.id && (scale || 1) > 0.8) {   // الرقم: مرسوم على مماس الكورة فبيبان مايل ومتلفّ زي الحقيقة
    var m = b.m; for (var sg = 1; sg >= -1; sg -= 2) {
      var cx = m[0] * sg, cy = m[3] * sg, cz = m[6] * sg; if (cz < 0.32) continue;
      var ex = m[1], ey = m[4], fx = m[2], fy = m[5]; if (ex * fy - ey * fx < 0) { ex = -ex; ey = -ey; }
      var k = R * 0.056 * (b.id > 9 ? 0.92 : 1);
      c.save(); c.globalAlpha = (alpha == null ? 1 : alpha) * clamp((cz - 0.32) / 0.2, 0, 1);
      c.transform(ex * k * (b.id > 9 ? 0.78 : 1), ey * k * (b.id > 9 ? 0.78 : 1), fx * k, fy * k, x + cx * R * 0.96, y + cy * R * 0.96);
      c.drawImage(this.ballNum(b.id), -8, -6, 16, 12);
      c.restore();
    }
  }
  c.globalAlpha = 1;
};
Match.prototype.softShadow = function () {
  if (this.shS) return this.shS;
  var k = document.createElement('canvas'), c; k.width = k.height = 64; c = k.getContext('2d');
  var g = c.createRadialGradient(32, 32, 9, 32, 32, 31); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.45, 'rgba(0,0,0,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return (this.shS = k);
};
/** شرر الخبطة، تراب الطباشير، ونور الجيب لما الكورة تدخل */
Match.prototype.spray = function (x, y, n, v, cols, soft) {
  if (this.calm) return;
  for (var i = 0; i < n && this.px.length < 140; i++) { var a = Math.random() * 6.283, s = v * (0.3 + Math.random() * 0.8); this.px.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, T: soft ? 0.4 + Math.random() * 0.4 : 0.16 + Math.random() * 0.22, r: soft ? 3 + Math.random() * 4 : 1.3 + Math.random() * 1.3, c: cols[i % cols.length], s: soft }); }
};
Match.prototype.drawFx = function (c, dt) {
  this.px = this.px.filter(function (q) {
    q.t += dt; if (q.t >= q.T) return false; var k = q.t / q.T, dr = 1 - 4 * dt; q.vx *= dr; q.vy *= dr; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.s) { c.globalAlpha = 0.2 * (1 - k); c.fillStyle = q.c; c.beginPath(); c.arc(q.x, q.y, q.r * (1 + k * 1.8), 0, 6.2832); c.fill(); }
    else { c.globalAlpha = 1 - k; c.strokeStyle = q.c; c.lineWidth = q.r; c.lineCap = 'round'; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * 0.03, q.y - q.vy * 0.03); c.stroke(); }
    return true;
  });
  this.flash = this.flash.filter(function (f) {
    f.t += dt; var k = f.t / f.T; if (k >= 1) return false;
    if (f.p) { var g = c.createRadialGradient(f.x, f.y, 2, f.x, f.y, 62); g.addColorStop(0, 'rgba(' + f.c + ',' + 0.7 * (1 - k) + ')'); g.addColorStop(1, 'rgba(' + f.c + ',0)'); c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, 62, 0, 6.2832); c.fill(); }
    c.globalAlpha = 0.85 * (1 - k); c.strokeStyle = 'rgb(' + f.c + ')'; c.lineWidth = 3.4 * (1 - k) + 0.4; c.beginPath(); c.arc(f.x, f.y, (f.p ? 20 : R) + (f.p ? 34 : 18) * k, 0, 6.2832); c.stroke();
    return true;
  });
  c.globalAlpha = 1;
};
Match.prototype.draw = function (dt) {
  var c = this.ctx, g = this.g, w = g.w, self = this, st = this.cue();
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cv.width, this.cv.height);
  this.base(c);
  this.paintBalls();
  var idle = !w.moving && !g.over && !this.busy && this.isHuman();
  if (g.inHand && g.kitchen && !w.moving) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.setLineDash([9, 9]); c.beginPath(); c.moveTo(HEAD_X, 0); c.lineTo(HEAD_X, H); c.stroke(); c.setLineDash([]); }
  if (idle && g.target(g.turn) === 'eight') {   // اختيار جيب السودا
    if (!this.pkSet) g.called = this.guessPocket();
    var pulse = 0.55 + 0.45 * Math.sin(performance.now() / 220);
    POCKETS.forEach(function (p, i) {
      c.beginPath(); c.arc(p.vx, p.vy, p.vr + 5, 0, 6.2832); c.lineWidth = i === g.called ? 4.5 : 2;
      c.strokeStyle = i === g.called ? 'rgba(255,210,63,' + (0.6 + 0.4 * pulse) + ')' : 'rgba(255,255,255,.28)'; c.setLineDash(i === g.called ? [] : [6, 7]); c.stroke(); c.setLineDash([]);
    });
  }
  // الضلّ
  // كل كورة ضلها ناعم وبيروح بعيد عن اللمبة اللي في النص
  var sh = this.shadow, soft = this.softShadow();
  w.balls.forEach(function (b) { if (b.on) { var ox = sh[0] * 0.7 + (b.x - W / 2) * 0.012, oy = sh[1] * 0.7 + (b.y - H / 2) * 0.016; c.drawImage(soft, b.x + ox - R * 1.7, b.y + oy - R * 1.7, R * 3.4, R * 3.4); } });
  w.balls.forEach(function (b) {   // ديل خفيف ورا الكورة السريعة
    var v = b.on ? Math.hypot(b.vx, b.vy) : 0; if (v < 620 || self.calm) return;
    var n = Math.min(64, v * 0.03), tx = b.x - b.vx / v * n, ty = b.y - b.vy / v * n, tg = c.createLinearGradient(b.x, b.y, tx, ty), rgb = hexRgb(b.id ? colorOf(b.id) : '#fff6dc').join(',');
    tg.addColorStop(0, 'rgba(' + rgb + ',.42)'); tg.addColorStop(1, 'rgba(' + rgb + ',0)'); c.strokeStyle = tg; c.lineWidth = R * 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(tx, ty); c.stroke();
  });
  // الكور اللي بتقع في الجيب
  this.drops = this.drops.filter(function (d) {
    d.t += dt; var k = Math.min(1, d.t / d.T), e = 1 - (1 - k) * (1 - k);   // بتدخل بسرعتها وتغطس في الجيب
    self.drawBall(c, d.b, d.x + (d.px - d.x) * e, d.y + (d.py - d.y) * e, 1 - 0.45 * e, 1 - e * 0.85);
    return k < 1;
  });
  w.balls.forEach(function (b) { if (b.on) self.drawBall(c, b, b.x, b.y, 1, 1); });
  this.drawFx(c, dt);
  var cue = w.cue();
  if (!w.moving && !g.over && cue.on && (this.busy || this.isHuman())) {
    if (idle) {
      var gd = this.guide(); c.lineCap = 'round';
      this.drawGuide(c, gd, st, cue);
    }
    var sa = this.strikeAnim, pull = 8 + this.power * 120;
    if (sa) { var sk = 1 - Math.max(0, sa.t) / STRIKE; pull = (8 + sa.power * 120) * (1 - sk * sk); }
    this.drawCue(c, cue.x, cue.y, this.aim, pull, this.isHuman() ? st.look : CUES.classic.look);
    if (idle && g.inHand) {
      c.save(); c.translate(cue.x, cue.y); if (this.port) c.rotate(Math.PI / 2);
      c.strokeStyle = 'rgba(255,255,255,' + (0.45 + 0.3 * Math.sin(performance.now() / 260)) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R + 7, 0, 6.2832); c.stroke();
      c.font = '20px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✋', 0, -R - 17); c.restore();
    }
  }
  if (this.follow) {   // العصاية بتكمّل ورا الكورة شوية وبعدين تختفي
    var fo = this.follow; fo.t += dt;
    if (fo.t > 0.34) this.follow = null;
    else { c.globalAlpha = clamp((0.34 - fo.t) / 0.2, 0, 1); this.drawCue(c, fo.x, fo.y, fo.ang, -(8 + fo.power * 34) * (1 - Math.pow(1 - Math.min(1, fo.t / 0.14), 3)), this.isHuman() ? st.look : CUES.classic.look); c.globalAlpha = 1; }
  }
  if (this.pwShown !== this.power) {
    this.pwShown = this.power; this.pwText.textContent = this.power > 0 ? Math.round(this.power * 100) + '%' : this.pullText;
    this.el.querySelector('.pl-power .pf').style.height = (this.power * 100) + '%'; this.el.querySelector('.pl-power .pc').style.transform = 'translateY(' + (this.power * this.pw.clientHeight * 0.8) + 'px)';
  }
};
/** سهم التنشين: خط واضح بحرف غامق وراس سهم، بيقف عند الحرف */
Match.prototype.arrow = function (c, x, y, dx, dy, len, col, w, head) {
  if (dx) len = Math.min(len, ((dx > 0 ? W - R / 2 : R / 2) - x) / dx); if (dy) len = Math.min(len, ((dy > 0 ? H - R / 2 : R / 2) - y) / dy);
  if (!(len > 2)) return;
  var ex = x + dx * len, ey = y + dy * len, h = head && len > R * 2 ? 13 : 0, bx = ex - dx * h, by = ey - dy * h;
  for (var k = 0; k < 2; k++) {
    c.lineWidth = k ? w : w + 2; c.strokeStyle = c.fillStyle = k ? col : 'rgba(0,0,0,.32)';
    c.beginPath(); c.moveTo(x, y); c.lineTo(bx, by); c.stroke();
    if (h) { c.lineWidth = 2; c.beginPath(); c.moveTo(ex, ey); c.lineTo(bx - dy * 6, by + dx * 6); c.lineTo(bx + dy * 6, by - dx * 6); c.closePath(); if (!k) c.stroke(); c.fill(); }
  }
};
Match.prototype.drawGuide = function (c, gd, st, cue) {
  var dx = Math.cos(this.aim), dy = Math.sin(this.aim), d = Math.hypot(gd.x - cue.x, gd.y - cue.y) - R, bad = gd.hit && !gd.legal;
  if (d > R) this.arrow(c, cue.x + dx * R, cue.y + dy * R, dx, dy, d - R, 'rgba(255,255,255,.92)', 2.2);
  c.lineWidth = 2; c.strokeStyle = bad ? '#ff4d4d' : 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(gd.x, gd.y, R, 0, 6.2832); c.stroke();
  if (bad) { c.beginPath(); c.moveTo(gd.x - 6, gd.y - 6); c.lineTo(gd.x + 6, gd.y + 6); c.moveTo(gd.x + 6, gd.y - 6); c.lineTo(gd.x - 6, gd.y + 6); c.stroke(); }
  else if (gd.hit) {
    var hb = this.g.w.get(gd.hit), o = gd.obj, thin = Math.sqrt(Math.max(0, 1 - gd.cut * gd.cut));
    this.arrow(c, gd.x + gd.cueDir[0] * R, gd.y + gd.cueDir[1] * R, gd.cueDir[0], gd.cueDir[1], st.cueLen * thin, 'rgba(160,220,255,.85)', 1.8);
    this.arrow(c, hb.x + o[0] * R, hb.y + o[1] * R, o[0], o[1], st.objLen * (0.5 + 0.5 * Math.max(0, gd.cut)), '#fff', 2.8, true);
  } else if (gd.wall) this.arrow(c, gd.x, gd.y, gd.rx, gd.ry, st.cueLen, 'rgba(255,255,255,.5)', 1.6);
};
Match.prototype.drawCue = function (c, x, y, ang, pull, look) {
  c.save(); c.translate(x, y); c.rotate(ang + Math.PI);
  var s0 = R + pull, L = 470, sh = this.shadow;
  c.save(); c.translate(sh[0] * 1.6, sh[1] * 1.6); c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.moveTo(s0, -3.2); c.lineTo(s0 + L, -8.6); c.lineTo(s0 + L, 8.6); c.lineTo(s0, 3.2); c.closePath(); c.fill(); c.restore();
  var g = c.createLinearGradient(s0, 0, s0 + L, 0);
  g.addColorStop(0, '#2f6db5'); g.addColorStop(0.006, '#2f6db5'); g.addColorStop(0.007, '#f7f2e6'); g.addColorStop(0.03, '#f7f2e6'); g.addColorStop(0.031, look[0]);
  g.addColorStop(0.5, look[1]); g.addColorStop(0.62, look[1]); g.addColorStop(0.621, look[4]); g.addColorStop(0.63, look[4]); g.addColorStop(0.631, look[2]);
  g.addColorStop(0.8, look[2]); g.addColorStop(0.801, '#151515'); g.addColorStop(0.93, '#222'); g.addColorStop(0.931, look[3]); g.addColorStop(1, look[3]);
  c.fillStyle = g; c.beginPath(); c.moveTo(s0, -3); c.lineTo(s0 + L, -8); c.lineTo(s0 + L, 8); c.lineTo(s0, 3); c.closePath(); c.fill();
  var hl = c.createLinearGradient(0, -6, 0, 6); hl.addColorStop(0, 'rgba(255,255,255,.32)'); hl.addColorStop(0.45, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(0,0,0,.3)');
  c.fillStyle = hl; c.fill();
  c.restore();
};
/** زرار الرجوع في الموبايل: يقفل لوحة السبين الأول لو مفتوحة */
Match.prototype.back = function () { if (this.pad && !this.pad.hidden) { this.pad.hidden = true; return true; } return false; };
Match.prototype.destroy = function () {
  this.alive = false; root.cancelAnimationFrame(this.raf); root.removeEventListener('resize', this.resize); clearTimeout(this.msgT);
  if (api.active === this) api.active = null; if (this.el) this.el.remove();
};

var api = { W: W, H: H, R: R, D: D, POCKETS: POCKETS, CUES: CUES, Game: Game, World: World, aiPlan: aiPlan, simulateGame: simulateGame, groupOf: groupOf, colorOf: colorOf,
  candidates: candidates, cueStats: cueStats, speedOf: speedOf, powerOf: powerOf, speedFor: speedFor, travel: travel,
  seeded: function (seed) { var s = seed || 7; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; },
  text: function (k, lang, vars) { var L = T[lang === 'en' ? 'en' : 'ar']; return fmt(L[k] || L.foul[k] || '', vars); },
  start: function (o) { return new Match(o); }, active: null };
root.Pool = api;
})(typeof window !== 'undefined' ? window : globalThis);
