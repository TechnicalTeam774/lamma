/* ===== لمّة — كورة الأساطير 2: محرك الماتش (فيزيا + كمبيوتر + رسم + تحكم) =====
   ملف لوحده بيتحمّل بس لما حد يفتح قسم الكورة.
   كل اللعيبة والأندية أصلية من عندنا، واللاعب يقدر يسمّيهم زي ما يحب من شاشة "فريقي". */
(function (root) {
'use strict';

/* ---------- الملعب ---------- */
var FW = 1000, FH = 560, GY = 486;
var GOAL_W = 86, GOAL_H = 178, BAR_Y = GY - GOAL_H, BAR_T = 11;
var GRAV = 1900, BALL_R = 19, MAX_BALL = 1800, MATCH_T = 90;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function seeded(seed) { var s = seed || 7; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

/* ---------- القوى الخاصة (عدّاد القوة) ---------- */
var SUPERS = {
  fire:    { ic: '🔥', ar: 'ضربة نار', en: 'Fire shot', dAr: 'الشوطة الجاية بتطلع نار، ولو خبطت الخصم بتوقّعه', dEn: 'Your next shot burns, and knocks the opponent down' },
  freeze:  { ic: '❄️', ar: 'تجميد', en: 'Freeze', dAr: 'بيجمّد اللي قدامك كام ثانية', dEn: 'Freezes your opponent for a few seconds' },
  giant:   { ic: '🗿', ar: 'راس عملاقة', en: 'Giant head', dAr: 'راسك بتكبر وتقفل المرمى', dEn: 'Your head grows huge' },
  bolt:    { ic: '⚡', ar: 'برق', en: 'Lightning', dAr: 'سرعة ونطّ زيادة', dEn: 'Extra speed and jump' },
  wall:    { ic: '🧱', ar: 'حيطة', en: 'Wall', dAr: 'حيطة قدام مرماك', dEn: 'A wall in front of your goal' },
  twister: { ic: '🌪️', ar: 'إعصار', en: 'Twister', dAr: 'الكورة بتلف وتطير على مرمى الخصم', dEn: 'The ball spins toward their goal' },
  magnet:  { ic: '🧲', ar: 'مغناطيس', en: 'Magnet', dAr: 'الكورة بتلزق في رجلك', dEn: 'The ball sticks to your foot' },
  shrink:  { ic: '🐜', ar: 'تصغير', en: 'Shrink', dAr: 'الخصم بيصغر ومبيعرفش ينط', dEn: 'Your opponent shrinks' },
  quake:   { ic: '💥', ar: 'زلزال', en: 'Quake', dAr: 'بتخبط الأرض والخصم بيدوخ', dEn: 'Stomp: your opponent gets dizzy' }
};

/* ---------- المهارات اللي بتتشترى (بتتلبس في خانتين) ---------- */
var SKILLS = {
  djump:   { ic: '🦘', price: 900,  ar: 'نطّة دبل', en: 'Double jump', dAr: 'دوس نطّ تاني وانت في الهوا', dEn: 'Tap jump again while in the air' },
  dash:    { ic: '💨', price: 1000, ar: 'انطلاقة', en: 'Dash', dAr: 'دوس على السهم مرتين بسرعة وانطلق', dEn: 'Double-tap an arrow to burst forward' },
  slide:   { ic: '🛷', price: 1100, ar: 'زحلقة', en: 'Slide tackle', dAr: 'شوطة وانت جاري على الخصم بتبقى زحلقة بتوقّعه', dEn: 'Kick while running at your opponent to slide-tackle' },
  phead:   { ic: '🎯', price: 1200, ar: 'راسية قنّاص', en: 'Sniper header', dAr: 'راسياتك أقوى وبتروح ناحية المرمى', dEn: 'Stronger headers aimed at goal' },
  lob:     { ic: '🌈', price: 1300, ar: 'لوبّ', en: 'Lob', dAr: 'لو الخصم قريب منك الشوطة بتطير فوق راسه', dEn: 'Shots chip over a nearby opponent' },
  bicycle: { ic: '🚲', price: 1500, ar: 'مقصّية', en: 'Bicycle kick', dAr: 'شوطة وانت في الهوا والكورة فوقك بتطلع صاروخ على المرمى', dEn: 'Kick in the air under a high ball for a rocket at goal' },
  keeper:  { ic: '🧤', price: 1600, ar: 'إيدين حارس', en: 'Keeper hands', dAr: 'لما تقف قدام مرماك الكورة بتهدى وتتصد أسهل', dEn: 'Shots slow down when you guard your goal' }
};
var SKILL_SLOTS = 2;

/* ---------- الأطقم ---------- */
var PATTERNS = ['plain', 'stripes', 'hoops', 'halves', 'sash', 'chevron'];
var PALETTE = ['#d7263d', '#8b1e3f', '#ff7a1a', '#f2c94c', '#2fbf5b', '#0b6e4f', '#14967f', '#7fd0ff', '#2d7dd2', '#1a2a6c', '#7b2cbf', '#ff8fab', '#ffffff', '#9aa0a6', '#2b2b33', '#111111'];

/* ---------- اللعيبة (أصلية) — كل لعيب ليه نادي بطقمه لما يلعب ضدك ---------- */
var CHARS = [
  { id: 'hamo', ar: 'حمّو', en: 'Hamo', tier: 0, price: 0, sup: 'fire', st: { spd: 5, jmp: 5, sht: 5, hed: 5 },
    look: { skin: '#e8b48a', hair: 'short', hc: '#2b1d14', beard: 0, boots: '#111' },
    club: { ar: 'شباب الحتّة', en: 'Hetta Youth', short: 'HTA', kit: { p: 'hoops', c1: '#d7263d', c2: '#ffffff', sh: '#1a2a6c', so: '#d7263d' } } },
  { id: 'asfour', ar: 'عصفور', en: 'Asfour', tier: 0, price: 600, sup: 'bolt', st: { spd: 6, jmp: 8, sht: 4, hed: 5 },
    look: { skin: '#f2c7a5', hair: 'spiky', hc: '#e0a526', beard: 0, boots: '#d7263d' },
    club: { ar: 'عصافير الدلتا', en: 'Delta Sparrows', short: 'DLT', kit: { p: 'plain', c1: '#f2c94c', c2: '#0b6e4f', sh: '#0b6e4f', so: '#f2c94c' } } },
  { id: 'dozer', ar: 'بلدوزر', en: 'Dozer', tier: 0, price: 800, sup: 'quake', st: { spd: 3, jmp: 4, sht: 8, hed: 6 },
    look: { skin: '#9c6a43', hair: 'bald', hc: '#000', beard: 2, boots: '#222' },
    club: { ar: 'بلدوزرات المصانع', en: 'Factory Dozers', short: 'FCT', kit: { p: 'halves', c1: '#2b2b33', c2: '#ff7a1a', sh: '#2b2b33', so: '#ff7a1a' } } },
  { id: 'hita', ar: 'الحيطة', en: 'The Wall', tier: 0, price: 900, sup: 'wall', st: { spd: 4, jmp: 5, sht: 5, hed: 8 },
    look: { skin: '#c68a5e', hair: 'buzz', hc: '#1a1a1a', beard: 1, boots: '#2d7dd2' },
    club: { ar: 'سور الميناء', en: 'Harbour Wall', short: 'HRB', kit: { p: 'stripes', c1: '#2d7dd2', c2: '#ffffff', sh: '#ffffff', so: '#2d7dd2' } } },
  { id: 'bar2', ar: 'البرق', en: 'Flash', tier: 1, price: 2200, sup: 'bolt', st: { spd: 9, jmp: 6, sht: 6, hed: 5 },
    look: { skin: '#6e4a2e', hair: 'mohawk', hc: '#f2c94c', beard: 0, boots: '#f2c94c' },
    club: { ar: 'برق الجنوب', en: 'Southern Lightning', short: 'STH', kit: { p: 'chevron', c1: '#111111', c2: '#f2c94c', sh: '#111111', so: '#f2c94c' } } },
  { id: 'hawy', ar: 'الحاوي', en: 'Trickster', tier: 1, price: 2600, sup: 'twister', st: { spd: 7, jmp: 6, sht: 7, hed: 6 },
    look: { skin: '#e0ac83', hair: 'curly', hc: '#3b2412', beard: 3, boots: '#fff' },
    club: { ar: 'حواة القنال', en: 'Canal Tricksters', short: 'CNL', kit: { p: 'sash', c1: '#7b2cbf', c2: '#f2c94c', sh: '#2b0f45', so: '#7b2cbf' } } },
  { id: 'madfa3', ar: 'المدفع', en: 'Cannon', tier: 1, price: 3000, sup: 'fire', st: { spd: 5, jmp: 6, sht: 10, hed: 6 },
    look: { skin: '#f2c7a5', hair: 'long', hc: '#5a3a22', band: '#d7263d', beard: 2, boots: '#f2c94c' },
    club: { ar: 'مدفعية الساحل', en: 'Coast Cannons', short: 'CST', kit: { p: 'stripes', c1: '#d7263d', c2: '#111111', sh: '#111111', so: '#111111' } } },
  { id: 'nesr', ar: 'النسر', en: 'Eagle', tier: 1, price: 3200, sup: 'giant', st: { spd: 6, jmp: 10, sht: 6, hed: 8 },
    look: { skin: '#c68a5e', hair: 'afro', hc: '#1a1a1a', beard: 0, boots: '#fff' },
    club: { ar: 'نسور الجبل', en: 'Mountain Eagles', short: 'MTN', kit: { p: 'plain', c1: '#14967f', c2: '#ffffff', sh: '#0b4f43', so: '#ffffff' } } },
  { id: 'sa7er', ar: 'الساحر', en: 'The Wizard', tier: 2, price: 7500, sup: 'magnet', st: { spd: 9, jmp: 8, sht: 9, hed: 8 },
    look: { skin: '#e8b48a', hair: 'long', hc: '#2b1d14', band: '#f2c94c', beard: 3, boots: '#f2c94c' },
    club: { ar: 'سحرة البحر', en: 'Sea Wizards', short: 'SEA', kit: { p: 'hoops', c1: '#1a2a6c', c2: '#7fd0ff', sh: '#1a2a6c', so: '#7fd0ff' } } },
  { id: 'maestro', ar: 'المايسترو', en: 'Maestro', tier: 2, price: 8000, sup: 'freeze', st: { spd: 8, jmp: 8, sht: 9, hed: 9 },
    look: { skin: '#f2c7a5', hair: 'bald', hc: '#000', beard: 1, boots: '#111' },
    club: { ar: 'مايسترو المدينة', en: 'City Maestros', short: 'CTY', kit: { p: 'sash', c1: '#ffffff', c2: '#2d7dd2', sh: '#2d7dd2', so: '#ffffff' } } },
  { id: 'emperor', ar: 'الإمبراطور', en: 'The Emperor', tier: 2, price: 9000, sup: 'giant', st: { spd: 8, jmp: 9, sht: 10, hed: 9 },
    look: { skin: '#9c6a43', hair: 'curly', hc: '#111', beard: 0, boots: '#fff' },
    club: { ar: 'أباطرة الهرم', en: 'Pyramid Emperors', short: 'PYR', kit: { p: 'halves', c1: '#f2c94c', c2: '#0b6e4f', sh: '#0b6e4f', so: '#f2c94c' } } },
  { id: 'legend', ar: 'الأسطورة', en: 'The Legend', tier: 2, price: 12000, sup: 'twister', st: { spd: 10, jmp: 9, sht: 10, hed: 10 },
    look: { skin: '#6e4a2e', hair: 'spiky', hc: '#111', beard: 2, boots: '#f2c94c' },
    club: { ar: 'أساطير النيل', en: 'Nile Legends', short: 'NIL', kit: { p: 'chevron', c1: '#111111', c2: '#d9a521', sh: '#d9a521', so: '#111111' } } }
];
var CHAR = {}; CHARS.forEach(function (c) { CHAR[c.id] = c; });
var MY_CLUB = { ar: 'لمّة إف سي', en: 'Lamma FC', short: 'LMA', kit: { p: 'stripes', c1: '#d7263d', c2: '#ffffff', sh: '#111111', so: '#d7263d' } };

/** الأرقام الفعلية من المستوى والترقيات (up: {spd,jmp,sht,hed,sup}) */
function params(ch, up) {
  up = up || {};
  var s = function (k) { return ch.st[k] + (up[k] || 0); };
  return { speed: 260 + s('spd') * 20, jump: 660 + s('jmp') * 27, shot: 560 + s('sht') * 40, head: 0.45 + s('hed') * 0.08, headR: 35, supLv: up.sup || 0 };
}
function rating(ch, up) {
  up = up || {}; var t = 0;
  ['spd', 'jmp', 'sht', 'hed'].forEach(function (k) { t += ch.st[k] + (up[k] || 0); });
  return Math.round(40 + t * 1.25 + (up.sup || 0) * 1.5);
}
function hexRgb(h) { var n = parseInt(String(h).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function colorDist(a, b) { var x = hexRgb(a), y = hexRgb(b); return Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]); }
/** لو الطقمين شبه بعض، الضيف بيلبس الطقم التاني */
function awayKit(home, away) {
  if (colorDist(home.c1, away.c1) > 150) return away;
  return { p: away.p, c1: away.c2, c2: away.c1, sh: away.so || away.c1, so: away.c1 };
}

/* ---------- اللاعب ---------- */
function Player(side, ch, up, skills) {
  this.side = side; this.f = side === 0 ? 1 : -1; this.ch = ch; this.P = params(ch, up); this.sk = {};
  var self = this; (skills || []).forEach(function (k) { if (SKILLS[k]) self.sk[k] = true; });
  this.reset(); this.sup = 0; this.fx = {}; this.goals = 0; this.touches = 0; this.phase = 0;
}
Player.prototype.reset = function () {
  this.x = this.side === 0 ? FW * 0.27 : FW * 0.73; this.y = GY; this.vx = 0; this.vy = 0;
  this.ground = true; this.kickT = 0; this.kickHit = false; this.hitDone = false; this.stun = 0; this.mood = 0;
  this.airJ = 0; this.dashT = 0; this.dashCd = 0; this.slideT = 0; this.camp = 0; this.headCd = 0; this.prev = {}; this.tap = { l: -9, r: -9 }; this.t = 0;
};
Player.prototype.headR = function () { var r = this.P.headR; if (this.fx.giant > 0) r *= 1.7; if (this.fx.shrink > 0) r *= 0.62; return r; };
Player.prototype.scale = function () { return this.fx.shrink > 0 ? 0.72 : 1; };
Player.prototype.headY = function () { return this.y - 76 * this.scale() - this.headR() * 0.82; };
Player.prototype.frozen = function () { return this.fx.freeze > 0 || this.stun > 0; };
Player.prototype.speed = function () { var s = this.P.speed; if (this.fx.bolt > 0) s *= 1.5; if (this.fx.shrink > 0) s *= 0.85; return s; };
Player.prototype.update = function (dt, inp) {
  var spd = this.speed(), jmp = this.P.jump, pv = this.prev;
  if (this.fx.bolt > 0) jmp *= 1.14;
  if (this.fx.shrink > 0) jmp *= 0.78;
  this.t += dt;
  var dir = this.frozen() ? 0 : (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  // انطلاقة: دوسة مرتين على نفس السهم
  ['l', 'r'].forEach(function (k) {
    if (inp[k] && !pv[k]) {
      if (this.sk.dash && this.t - this.tap[k] < 0.28 && this.dashCd <= 0 && !this.frozen()) { this.dashT = 0.24; this.dashCd = 2.2; this.dashDir = k === 'r' ? 1 : -1; this.dashed = true; }
      this.tap[k] = this.t;
    }
  }, this);
  var want = dir * spd;
  if (this.dashT > 0) { want = this.dashDir * spd * 2.1; this.dashT -= dt; }
  if (this.slideT > 0) { want = this.vx; this.slideT -= dt; }
  this.vx += (want - this.vx) * Math.min(1, dt * (this.ground ? 16 : 7));
  if (this.dashCd > 0) this.dashCd -= dt;
  // النطّ: مسكة الزرار بتنطّ تاني أول ما تنزل، ونطّة دبل بدوسة جديدة في الهوا
  if (inp.jump && !this.frozen() && this.slideT <= 0) {
    if (this.ground) { this.vy = -jmp; this.ground = false; this.airJ = 0; this.jumped = true; }
    else if (!pv.jump && this.sk.djump && this.airJ < 1 && this.vy > -jmp * 0.7) { this.vy = -jmp * 0.86; this.airJ++; this.jumped = true; this.dj = true; }
  }
  if (inp.kick && this.kickT <= 0 && !this.frozen()) { this.kickT = 0.3; this.kickHit = false; this.hitDone = false; this.kicked = true; }
  this.vy += GRAV * dt; this.x += this.vx * dt; this.y += this.vy * dt;
  if (this.y >= GY) { this.y = GY; this.vy = 0; this.ground = true; this.airJ = 0; }
  this.x = clamp(this.x, 24, FW - 24);
  // العارضة بتقفل النطّ جوه المرمى
  var inGoal = this.x < GOAL_W + 6 || this.x > FW - GOAL_W - 6, top = this.headY() - this.headR();
  if (inGoal && this.vy < 0 && top < BAR_Y + BAR_T && this.y > BAR_Y + 40) this.vy = 0;
  // مفيش ركنة جوه المرمى: بعد ثانيتين ونص بتتزق برّه
  var own = this.side === 0 ? this.x < GOAL_W - 4 : this.x > FW - GOAL_W + 4;
  this.camp = own ? this.camp + dt : Math.max(0, this.camp - dt * 2);
  if (this.camp > 2.5) { this.vx = this.f * 420; this.x += this.f * 6; this.camped = true; this.camp = 1.6; }
  if (this.kickT > 0) this.kickT -= dt;
  if (this.stun > 0) this.stun -= dt;
  if (this.headCd > 0) this.headCd -= dt;
  for (var k in this.fx) if (this.fx[k] > 0) this.fx[k] -= dt;
  if (this.mood > 0) this.mood -= dt;
  this.phase += Math.abs(this.vx) * dt * 0.05;
  this.prev = { l: !!inp.l, r: !!inp.r, jump: !!inp.jump, kick: !!inp.kick };
};

/* ---------- العالم (من غير رسم: نفس الكود للماتش وللاختبار) ---------- */
function World(o) {
  this.rnd = o.rnd || Math.random;
  this.p = [new Player(0, o.c1, o.u1, o.s1), new Player(1, o.c2, o.u2, o.s2)];
  this.time = o.time || MATCH_T; this.score = [0, 0];
  this.ball = { x: FW / 2, y: 160, vx: 0, vy: 0, spin: 0, fire: 0, twist: 0, tside: 0, last: -1, rest: 0 };
  this.state = 'count'; this.stT = 2.4; this.events = []; this.shake = 0; this.lastGoal = -1;
  this.kickoff(-1);
}
World.prototype.kickoff = function (conceded) {
  var b = this.ball; b.x = FW / 2 + (conceded === 0 ? -40 : conceded === 1 ? 40 : 0); b.y = 150; b.vx = 0; b.vy = 0; b.fire = 0; b.twist = 0; b.rest = 0;
  this.p.forEach(function (p) { p.reset(); });
};
World.prototype.ev = function (n, a) { this.events.push({ n: n, a: a }); };
World.prototype.useSuper = function (i) {
  var p = this.p[i], o = this.p[1 - i], lv = p.P.supLv, b = this.ball;
  if (p.sup < 100 || this.state !== 'play' || p.frozen()) return false;
  p.sup = 0; p.mood = 1.2;
  switch (p.ch.sup) {
    case 'fire': p.fx.fire = 6 + lv; break;
    case 'freeze': o.fx.freeze = 2.1 + lv * 0.3; break;
    case 'giant': p.fx.giant = 6 + lv; break;
    case 'bolt': p.fx.bolt = 5 + lv * 0.6; break;
    case 'wall': p.fx.wall = 5 + lv * 0.8; break;
    case 'twister': b.twist = 1.25 + lv * 0.08; b.tside = i; b.tT = 0; b.last = i; break;
    case 'magnet': p.fx.magnet = 3 + lv * 0.4; break;
    case 'shrink': o.fx.shrink = 5 + lv * 0.6; break;
    case 'quake': this.shake = 0.5; if (o.ground) o.stun = 1.3 + lv * 0.2; if (b.y > GY - 80) b.vy = -760; break;
  }
  this.ev('super', { i: i, s: p.ch.sup });
  return true;
};
World.prototype.step = function (dt, inputs) {
  var self = this, b = this.ball;
  if (this.shake > 0) this.shake -= dt;
  if (this.state === 'count') { this.stT -= dt; if (this.stT <= 0) { this.state = 'play'; this.ev('whistle'); } }
  else if (this.state === 'goal') {
    this.stT -= dt; this.p.forEach(function (p) { p.update(dt, {}); }); this.ballPhys(dt);
    if (this.stT <= 0) { this.kickoff(this.lastGoal === 0 ? 1 : 0); this.state = this.time > 0 ? 'count' : 'end'; this.stT = 1.3; if (this.state === 'end') this.ev('end'); }
    return;
  } else if (this.state === 'end') return;
  var play = this.state === 'play';
  this.p.forEach(function (p, i) {
    var inp = play ? (inputs[i] || {}) : {};
    if (inp.sup) self.useSuper(i);
    var wasKick = p.kickT > 0;
    p.update(dt, inp);
    if (p.kicked) { p.kicked = false; self.startKick(p, i); }
    if (p.camped) { p.camped = false; self.ev('camp', i); }
    if (p.dashed) { p.dashed = false; self.ev('dash', i); }
    if (play) p.sup = Math.min(100, p.sup + dt * 7.2);
  });
  if (!play) return;
  this.time -= dt;
  this.players();
  this.ballPhys(dt);
  this.fr = (this.fr || 0) + 1;
  if (this.fr % 2) { this.touch(this.p[0], 0); this.touch(this.p[1], 1); } else { this.touch(this.p[1], 1); this.touch(this.p[0], 0); }
  this.goalCheck();
  if (this.time <= 0 && this.state === 'play') { this.time = 0; this.state = 'end'; this.ev('end'); }
};
/** الشوطة بتبدأ: لو معاك زحلقة وجاري على الخصم بتبقى زحلقة */
World.prototype.startKick = function (p, i) {
  var o = this.p[1 - i], ahead = (o.x - p.x) * p.f;
  if (p.sk.slide && p.ground && Math.abs(p.vx) > p.speed() * 0.7 && p.vx * p.f > 0 && ahead > 20 && ahead < 190 && o.ground) {
    p.slideT = 0.4; p.vx = p.f * Math.max(Math.abs(p.vx), p.speed()) * 1.55; p.sliding = true; this.ev('slide', i);
  }
};
World.prototype.players = function () {
  var a = this.p[0], c = this.p[1], dx = c.x - a.x, minD = 46;
  if (Math.abs(dx) < minD && Math.abs(a.y - c.y) < 80) {
    var push = (minD - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1); a.x -= push; c.x += push;
  }
  // نطّة على راس الخصم: بيتنطّط عليها مش بيدخل جواه
  [[a, c], [c, a]].forEach(function (pr) {
    var p = pr[0], o = pr[1], top = o.headY() - o.headR();
    if (p.vy > 0 && Math.abs(p.x - o.x) < 34 && p.y > top - 6 && p.y < top + 26) { p.y = top - 6; p.vy = -380; }
  });
  // الزحلقة بتوقّع الخصم
  for (var i = 0; i < 2; i++) {
    var p = this.p[i], o = this.p[1 - i];
    if (p.slideT > 0 && !p.slideHit && Math.abs(o.x - (p.x + p.f * 34)) < 36 && o.y > GY - 40 && !o.frozen()) {
      o.stun = 0.8; o.vx = p.f * 300; p.slideHit = true; this.ev('tackle', i);
    }
    if (p.slideT <= 0) p.slideHit = false;
  }
};
World.prototype.ballPhys = function (dt) {
  var b = this.ball, n = 3, h = dt / n;
  for (var s = 0; s < n; s++) {
    if (b.twist > 0) {
      b.twist -= h; b.tT = (b.tT || 0) + h;
      b.vx = (b.tside === 0 ? 1 : -1) * 760; b.vy = Math.sin(b.tT * 13) * 420 - 40;
    } else b.vy += GRAV * 0.9 * h;
    b.vx *= 1 - 0.08 * h; b.x += b.vx * h; b.y += b.vy * h; b.spin += b.vx * h / BALL_R;
    if (b.y > GY - BALL_R) {
      b.y = GY - BALL_R;
      if (b.vy > 0) { if (b.vy > 220) this.ev('bounce', Math.min(1, b.vy / 900)); b.vy = -b.vy * 0.64; }
      if (Math.abs(b.vy) < 70) b.vy = 0;
      b.vx *= Math.pow(0.35, h);
    }
    if (b.y < BALL_R) { b.y = BALL_R; b.vy = Math.abs(b.vy) * 0.7; }
    if (b.x < BALL_R) { b.x = BALL_R; b.vx = Math.abs(b.vx) * 0.6; }
    if (b.x > FW - BALL_R) { b.x = FW - BALL_R; b.vx = -Math.abs(b.vx) * 0.6; }
    for (var g = 0; g < 2; g++) {   // العارضة: ولو الكورة نامت فوقها بتتزحلق للملعب
      var x0 = g ? FW - GOAL_W : 0, x1 = g ? FW : GOAL_W;
      if (circRect(b, x0, BAR_Y, x1, BAR_Y + BAR_T, 0.55)) {
        if (Math.abs(b.vy) > 120 || Math.abs(b.vx) > 120) this.ev('post');
        if (b.y < BAR_Y && Math.abs(b.vx) < 90) b.vx += (g ? -1 : 1) * 160;
      }
    }
    for (var i = 0; i < 2; i++) {
      var p = this.p[i];
      if (p.fx.wall > 0) { var wx = i === 0 ? GOAL_W + 8 : FW - GOAL_W - 26; if (circRect(b, wx, GY - 225, wx + 18, GY, 0.75)) b.twist = 0; }
      if (p.fx.magnet > 0) {
        var mx = p.x + p.f * 34, my = p.y - 20, ddx = mx - b.x, ddy = my - b.y, d = Math.sqrt(ddx * ddx + ddy * ddy);
        if (d < 260 && d > 1) { b.vx += ddx / d * 2600 * h; b.vy += ddy / d * 2600 * h; b.vx *= 1 - 3 * h; b.vy *= 1 - 3 * h; }
      }
      // إيدين حارس: الكورة بتهدى لما توصل قدامك وانت واقف قدام مرماك
      if (p.sk.keeper && b.last !== i) {
        var gx = i === 0 ? 0 : FW, near = Math.abs(p.x - gx) < 190, toward = (b.vx * (i === 0 ? -1 : 1)) > 350, close = Math.abs(b.x - p.x) < 110 && b.y > BAR_Y - 40;
        if (near && toward && close) { b.vx *= 1 - 3.2 * h; }
      }
    }
  }
  var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (sp > MAX_BALL) { b.vx *= MAX_BALL / sp; b.vy *= MAX_BALL / sp; }
  if (b.fire > 0) b.fire -= dt;
  // الكورة واقفة مكانها كتير (ما بين لعيبين مثلاً): نطّة صغيرة تحرّكها
  b.rest = sp < 25 && this.state === 'play' ? b.rest + dt : 0;
  if (b.rest > 3) { b.vy = -520; b.vx = (b.x < FW / 2 ? 1 : -1) * 80; b.rest = 0; }
};
function circRect(b, x0, y0, x1, y1, e) {
  var cx = clamp(b.x, x0, x1), cy = clamp(b.y, y0, y1), dx = b.x - cx, dy = b.y - cy, d2 = dx * dx + dy * dy;
  if (d2 >= BALL_R * BALL_R) return false;
  var d = Math.sqrt(d2), nx, ny;
  if (d < 0.001) { nx = 0; ny = b.y < (y0 + y1) / 2 ? -1 : 1; } else { nx = dx / d; ny = dy / d; }
  b.x = cx + nx * BALL_R; b.y = cy + ny * BALL_R;
  var vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; }
  return true;
}
World.prototype.touch = function (p, i) {
  var b = this.ball, o = this.p[1 - i], hit = false, s = p.scale(), og = i === 0 ? FW : 0;
  // الراس
  var hx = p.x, hy = p.headY(), r = p.headR() + BALL_R, dx = b.x - hx, dy = b.y - hy, d2 = dx * dx + dy * dy;
  if (d2 < r * r) {
    var d = Math.sqrt(d2) || 0.001, nx = dx / d, ny = dy / d;
    b.x = hx + nx * r; b.y = hy + ny * r;
    var rvx = b.vx - p.vx, rvy = b.vy - p.vy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { b.vx -= 1.72 * vn * nx; b.vy -= 1.72 * vn * ny; }
    if (p.headCd <= 0) {
      var up = p.vy < -60, pw = (90 + 110 * p.P.head) * (up ? 1.45 : 0.75) * (p.sk.phead ? 1.4 : 1);
      if (p.sk.phead && up) {   // راسية قنّاص: بتتوجّه ناحية المرمى
        var tx = og - b.x, ty = (BAR_Y + GY) / 2 - 30 - b.y, tl = Math.hypot(tx, ty) || 1;
        nx = nx * 0.45 + tx / tl * 0.55; ny = ny * 0.45 + ty / tl * 0.55;
      }
      b.vx += nx * pw + p.f * 70 + p.vx * 0.3; b.vy += ny * pw * 0.85 + Math.min(0, p.vy) * 0.2;
      p.headCd = 0.09;
    }
    if (ny < -0.82 && Math.abs(b.vx) < 90) b.vx += p.f * 140;   // الكورة متنامش على الراس
    if (b.fire > 0 && b.last !== i) { p.stun = 0.9; p.vx = -p.f * 380; b.vx *= 0.85; this.ev('burn', i); }
    hit = 'head';
  }
  // الجسم
  if (!hit && circRect(b, p.x - 21 * s, p.y - 78 * s, p.x + 21 * s, p.y, 0.4)) {
    b.vx += p.vx * (p.vx * p.f > 0 ? 0.35 : 0.1); hit = 'body';
    if (b.fire > 0 && b.last !== i) { p.stun = 0.9; p.vx = -p.f * 380; this.ev('burn', i); }
  }
  // الشوطة: اتجاهها على حسب الكورة جت فين من رجلك
  if (p.kickT > 0.1 && p.kickT < 0.27 && !p.kickHit) {
    var fx = p.x + p.f * 30 * s, fy = p.y - 30 * s, kx = b.x - fx, ky = b.y - fy;
    if ((kx * kx) / (52 * 52) + (ky * ky) / (46 * 46) < 1 && kx * p.f > -26) {
      var fire = p.fx.fire > 0, rel = (fy - b.y) / 46, air = !p.ground, ang, pwr = p.P.shot * (fire ? 1.7 : 1);
      if (air && p.sk.bicycle && b.y < p.headY() + 10) {   // مقصّية
        var tx2 = og - b.x, ty2 = (BAR_Y + GY) / 2 - b.y; ang = Math.atan2(-ty2, Math.abs(tx2)); pwr *= 1.3; this.ev('bicycle', i);
      } else if (fire) ang = 0.1;
      else if (rel > 0.55) ang = 0.08;            // الكورة عالية: فولي سريعة
      else if (rel > 0.05) ang = 0.3;             // على مستوى الوسط
      else ang = 0.6;                             // الكورة على الأرض: بتطير لفوق
      var opAhead = (o.x - p.x) * p.f;
      if (p.sk.lob && !fire && opAhead > 40 && opAhead < 260 && o.ground) { ang = 0.98; pwr *= 0.9; this.ev('lob', i); }
      b.vx = p.f * Math.cos(ang) * pwr + p.vx * 0.3; b.vy = -Math.sin(ang) * pwr;
      b.twist = 0; p.kickHit = true; hit = 'kick';
      if (fire) { p.fx.fire = 0; b.fire = 1.3; this.ev('fireshot', i); }
    }
    if (!p.hitDone && Math.abs(o.x - (p.x + p.f * 30)) < 34 && Math.abs(o.y - p.y) < 50 && !o.frozen()) {
      o.vx = p.f * 430; o.stun = 0.3; p.hitDone = true; this.ev('tackle', i);
    }
  }
  if (p.slideT > 0 && !hit && Math.abs(b.x - (p.x + p.f * 30)) < 40 && b.y > GY - 70) { b.vx = p.f * p.P.shot * 0.8; b.vy = -260; hit = 'kick'; }
  if (hit) {
    b.last = i; p.touches++;
    if (!p.lastTouchT || this.time < p.lastTouchT - 0.25) { p.sup = Math.min(100, p.sup + 5); p.lastTouchT = this.time; this.ev(hit, i); }
  }
};
World.prototype.goalCheck = function () {
  var b = this.ball, who = -1;
  if (b.x + BALL_R < GOAL_W && b.y > BAR_Y + BAR_T) who = 1;
  else if (b.x - BALL_R > FW - GOAL_W && b.y > BAR_Y + BAR_T) who = 0;
  if (who < 0) return;
  this.score[who]++; this.p[who].goals++; this.p[who].mood = 2.5; this.lastGoal = who;
  this.state = 'goal'; this.stT = 1.8; b.twist = 0; this.ev('goal', who);
};

/* ---------- الكمبيوتر ---------- */
var AI_LV = [
  { react: 0.3, err: 70, jumpP: 0.45, kickP: 0.55, superAt: 99, slack: 0.22, look: 0.25, hold: 0.15 },
  { react: 0.18, err: 38, jumpP: 0.7, kickP: 0.78, superAt: 0.55, slack: 0.1, look: 0.35, hold: 0.45 },
  { react: 0.1, err: 14, jumpP: 0.88, kickP: 0.92, superAt: 0.3, slack: 0.04, look: 0.45, hold: 0.42 },
  { react: 0.05, err: 5, jumpP: 0.97, kickP: 0.98, superAt: 0.15, slack: 0, look: 0.55, hold: 0.45 }
];
function AI(level, rnd) { this.L = AI_LV[clamp(level | 0, 0, 3)]; this.rnd = rnd || Math.random; this.noise = 0; this.nT = 0; this.inp = {}; this.dT = 0; this.jHold = 0; }
/** مكان الكورة بعد t ثانية: نفس فيزيا الماتش (أرض وحيطان وعارضة) */
function predict(b, t) {
  var x = b.x, y = b.y, vx = b.vx, vy = b.vy, h = 1 / 60;
  for (var s = 0; s < t; s += h) {
    vy += GRAV * 0.9 * h; vx *= 1 - 0.08 * h; x += vx * h; y += vy * h;
    if (y > GY - BALL_R) { y = GY - BALL_R; vy = vy > 0 ? -vy * 0.64 : vy; if (Math.abs(vy) < 70) vy = 0; vx *= Math.pow(0.35, h); }
    if (x < BALL_R) { x = BALL_R; vx = Math.abs(vx) * 0.6; } if (x > FW - BALL_R) { x = FW - BALL_R; vx = -Math.abs(vx) * 0.6; }
    if (y > BAR_Y - BALL_R && y < BAR_Y + BAR_T + BALL_R && (x < GOAL_W + BALL_R || x > FW - GOAL_W - BALL_R) && vy > 0 && y < BAR_Y) { y = BAR_Y - BALL_R; vy = -vy * 0.55; }
  }
  return { x: clamp(x, BALL_R, FW - BALL_R), y: y, vx: vx, vy: vy };
}
AI.prototype.think = function (w, i, dt) {
  var L = this.L, me = w.p[i], op = w.p[1 - i], b = w.ball, f = me.f, R = this.rnd;
  this.dT -= dt;
  if (this.jHold > 0) { this.jHold -= dt; if (this.jHold <= 0) this.inp.jump = false; }
  if (this.dT > 0) return this.inp;
  this.dT = L.react * (0.7 + R() * 0.6);
  this.nT -= this.dT; if (this.nT <= 0) { this.noise = (R() * 2 - 1) * L.err; this.nT = 0.6; }
  var myGoal = i === 0 ? 0 : FW, guard = i === 0 ? GOAL_W + 46 : FW - GOAL_W - 46, toGoal = function (x) { return Math.abs(x - myGoal); };
  var pr = predict(b, L.react + 0.12), land = predict(b, L.look), tx, jump = false;
  var behind = (b.x - me.x) * f < -6, coming = b.vx * f < -90, myD = Math.abs(land.x - me.x), opD = Math.abs(land.x - op.x);
  // اللي هيوصل للكورة الأول هو اللي يروحلها، والتاني يستنى بين الكورة ومرماه (على قد انضباط المستوى)
  var oppGoal = FW - myGoal, first = myD + 30 < opD || myD < 70 || Math.abs(op.x - oppGoal) > 400 && myD < opD + 120;   // الخصم بعيد عن مرماه = فرصة
  var mode = behind && toGoal(b.x) < toGoal(me.x) + 10 ? 'recover'
    : coming && toGoal(b.x) < 560 ? 'block'
    : !first && R() < 0.35 + L.hold * 0.65 ? 'defend' : 'attack';
  if (mode === 'recover') {        // الكورة ورايا: أرجع وأعدّيها بنطّة، من غير ما أزقّها على مرماي
    tx = b.x - f * 64;
    if (Math.abs(b.x - me.x) < 78 && b.y > me.headY() - 30 && me.ground) jump = true;
  } else if (mode === 'block') {   // جاية على مرماي: أقف في طريقها وأنطّ لو هتعدّي من فوقي
    var tt = (guard - b.x) / (b.vx || -1);
    tx = guard + f * 6;
    if (tt > 0 && tt < 1.6) { var at = predict(b, tt); if (at.y < me.headY() - 8 && at.y > me.headY() - 210 && tt < 0.42) jump = true; if (at.y > GY - 40) tx = guard + f * 30; }
  } else if (mode === 'defend') {  // الخصم هيوصل الأول: أستنى بين الكورة ومرماي
    var d = 150 + 170 * L.hold; tx = land.x - f * d;
    if ((tx - guard) * f < 0) tx = guard;
  } else {                         // هجوم: ورا الكورة وادفعها، والعالية آخدها راسية
    if (b.y < me.headY() - 30 && Math.abs(b.vy) > 60) tx = land.x - f * 16;
    else tx = land.x - f * 26;
  }
  tx = clamp(tx + this.noise, 30, FW - 30);
  var inp = { l: tx < me.x - 10, r: tx > me.x + 10, jump: false, kick: false, sup: false };
  if (R() < L.slack) { inp.l = inp.r = false; }
  // النطّ للراسية: لما الكورة هتبقى فوق راسي بعد ربع ثانية (وقت طلعة النطّة)
  var up = predict(b, 0.22), reach = up.y < me.headY() - 6 && up.y > me.headY() - 190 && Math.abs(up.x - me.x) < 62 && (up.x - me.x) * f > -24;
  if (mode !== 'recover' && reach && b.vy > -200) jump = true;
  if (jump && me.ground && R() < L.jumpP) { inp.jump = true; this.jHold = 0.12; }
  // نطّة دبل: الكورة لسه فوقي وأنا قربت من آخر النطّة
  if (me.sk.djump && !me.ground && me.airJ < 1 && me.vy > -140 && b.y < me.headY() - 30 && Math.abs(b.x - me.x) < 80 && !this.inp.jump) { inp.jump = true; this.jHold = 0.1; }
  var fd = (b.x - me.x) * f;
  if (mode !== 'recover' && fd > -10 && fd < 82 && b.y > me.y - 115 && R() < L.kickP) inp.kick = true;
  if (me.sk.bicycle && !me.ground && fd > -20 && fd < 60 && b.y < me.headY() + 10 && b.y > me.headY() - 60) inp.kick = true;
  if (me.sup >= 100 && R() < L.superAt * 4 * this.dT + (L.superAt < 1 ? 0.02 : 0)) {
    var attack = (b.x - (FW - myGoal)) * f < 0 && Math.abs(b.x - (FW - myGoal)) < 420;
    if (attack || me.ch.sup === 'freeze' || me.ch.sup === 'shrink' || me.ch.sup === 'bolt') inp.sup = true;
  }
  this.inp = inp; return inp;
};

/* ---------- محاكاة من غير رسم (للاختبار) ---------- */
function simulate(o) {
  var rnd = o.rnd || Math.random, w = new World({ c1: o.c1, c2: o.c2, u1: o.u1, u2: o.u2, s1: o.s1, s2: o.s2, time: o.time || MATCH_T, rnd: rnd });
  var a = new AI(o.ai1, rnd), c = new AI(o.ai2, rnd), dt = 1 / 120, n = 0, camp = 0, stuck = 0, barRest = 0;
  while (w.state !== 'end' && n < 120 * 60 * 6) {
    w.step(dt, [a.think(w, 0, dt), c.think(w, 1, dt)]);
    w.events.forEach(function (e) { if (e.n === 'camp') camp++; }); w.events.length = 0; n++;
    var b = w.ball; if (!isFinite(b.x) || !isFinite(b.y)) throw new Error('NaN ball');
    if (b.y < BAR_Y && b.y > BAR_Y - BALL_R - 2 && (b.x < GOAL_W || b.x > FW - GOAL_W) && Math.abs(b.vx) < 5 && Math.abs(b.vy) < 5) barRest++;
  }
  return { score: w.score.slice(), frames: n, touches: [w.p[0].touches, w.p[1].touches], camp: camp, barRest: barRest };
}

/* ======================= الرسم ======================= */
var INK = '#1d1630';
var ARENAS = [
  { ar: 'الشارع', en: 'The Street', sky: ['#ffb36b', '#ff8a5b', '#5b3f7a'], kind: 'street', day: 1 },
  { ar: 'الحارة بالليل', en: 'Night Alley', sky: ['#2a2350', '#141a3d', '#070b1f'], kind: 'street', lights: 1 },
  { ar: 'ملعب النادي', en: 'Club Ground', sky: ['#bfe6ff', '#7cc4ff', '#3d8fe0'], kind: 'club', day: 1 },
  { ar: 'الاستاد الكبير', en: 'Big Stadium', sky: ['#1b2a5a', '#0d1533', '#050816'], kind: 'stadium', flood: 1 },
  { ar: 'النهائي', en: 'The Final', sky: ['#5a1d6e', '#2a0f40', '#0e0618'], kind: 'stadium', flood: 1, gold: 1 }
];
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function shade(hex, p) { var c = hexRgb(hex), f = function (v) { return clamp(Math.round(v + (p < 0 ? v : 255 - v) * p / 100), 0, 255); }; return 'rgb(' + f(c[0]) + ',' + f(c[1]) + ',' + f(c[2]) + ')'; }
function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
var BG_X0 = -320, BG_X1 = FW + 320, BG_Y0 = -360, BG_Y1 = 680;

/** الخلفية كلها (سما ومدرجات وجمهور وأرض) مرسومة مرة واحدة. الجمهور بألوان الناديين */
function drawArena(ctx, A, k, cols) {
  var R = seeded(31 + k * 7), W0 = BG_X0, W1 = BG_X1, g = ctx.createLinearGradient(0, BG_Y0, 0, GY);
  g.addColorStop(0, A.sky[2]); g.addColorStop(0.55, A.sky[1]); g.addColorStop(1, A.sky[0]);
  ctx.fillStyle = g; ctx.fillRect(W0, BG_Y0, W1 - W0, GY - BG_Y0 + 2);
  var i, x, y;
  if (!A.day) { for (i = 0; i < 90; i++) { ctx.globalAlpha = 0.25 + R() * 0.7; ctx.fillStyle = '#fff'; var sz = R() < 0.1 ? 2.6 : 1.6; ctx.fillRect(W0 + R() * (W1 - W0), BG_Y0 + R() * 420, sz, sz); } ctx.globalAlpha = 1; }
  else if (k === 0) { var sun = ctx.createRadialGradient(780, 150, 10, 780, 150, 120); sun.addColorStop(0, 'rgba(255,245,200,1)'); sun.addColorStop(0.35, 'rgba(255,220,150,.8)'); sun.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = sun; ctx.fillRect(640, 20, 280, 280); }
  else { ctx.fillStyle = 'rgba(255,255,255,.85)'; [[120, 70, 1], [520, 40, 1.3], [880, 95, 0.9], [1150, 60, 1.1], [-150, 90, 1]].forEach(function (c) { var cx = c[0], cy = c[1], s = c[2]; [[0, 0, 34], [30, -10, 28], [58, 2, 30], [-28, 6, 24]].forEach(function (q) { ctx.beginPath(); ctx.arc(cx + q[0] * s, cy + q[1] * s, q[2] * s, 0, 7); ctx.fill(); }); }); }
  if (A.kind === 'street') {
    for (i = 0; i < 26; i++) {
      var bw = 60 + R() * 70, bh = 110 + R() * 190, bx = W0 + i * 66 - 10;
      ctx.fillStyle = A.day ? 'rgba(70,45,80,.92)' : 'rgba(18,20,44,.97)'; ctx.fillRect(bx, GY - 150 - bh, bw, bh + 10);
      ctx.fillStyle = A.day ? 'rgba(255,200,130,.32)' : 'rgba(255,210,120,.75)';
      for (y = GY - 140 - bh; y < GY - 165; y += 17) for (x = bx + 7; x < bx + bw - 9; x += 15) if (R() < 0.42) ctx.fillRect(x, y, 7, 9);
      if (R() < 0.3) { ctx.fillStyle = A.day ? '#4a3150' : '#0e1030'; ctx.fillRect(bx + bw * 0.6, GY - 170 - bh, 6, 22); }
    }
    ctx.fillStyle = A.day ? '#6b5560' : '#262a45'; ctx.fillRect(W0, GY - 150, W1 - W0, 150);
    ctx.fillStyle = A.day ? 'rgba(0,0,0,.14)' : 'rgba(0,0,0,.25)'; for (x = W0; x < W1; x += 64) ctx.fillRect(x, GY - 150, 3, 150);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; for (x = W0; x < W1; x += 32) for (y = GY - 140; y < GY - 8; y += 18) ctx.fillRect(x + ((y / 18) % 2) * 16, y, 28, 1.5);
    // جرافيتي ألوان الناديين
    [[210, cols[0]], [790, cols[2]]].forEach(function (q) { ctx.globalAlpha = 0.35; ctx.fillStyle = q[1]; ctx.beginPath(); ctx.ellipse(q[0], GY - 118, 46, 18, -0.1, 0, 7); ctx.fill(); ctx.globalAlpha = 0.55; ctx.font = '900 22px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('لمّة', q[0], GY - 110); });
    ctx.globalAlpha = 1;
    if (A.lights) { ctx.strokeStyle = '#3a3e5e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W0, 100); ctx.quadraticCurveTo(500, 200, W1, 100); ctx.stroke(); for (var l = 0; l < 34; l++) { var lx = W0 + l * 48, t = (lx - W0) / (W1 - W0), ly = 100 + 4 * t * (1 - t) * 100; var c = ['#ffd166', '#ef476f', '#06d6a0', '#4cc9f0'][l % 4]; var lg = ctx.createRadialGradient(lx, ly + 7, 1, lx, ly + 7, 16); lg.addColorStop(0, c); lg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = lg; ctx.fillRect(lx - 16, ly - 9, 32, 32); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(lx, ly + 7, 4.5, 0, 7); ctx.fill(); } }
  } else {
    var big = A.kind === 'stadium', roof = big ? GY - 420 : GY - 300;
    // الهيكل
    ctx.fillStyle = big ? '#0c1024' : '#33415e'; ctx.fillRect(W0, roof, W1 - W0, GY - roof);
    if (big) { ctx.fillStyle = '#141a38'; ctx.beginPath(); ctx.moveTo(W0, roof + 18); ctx.quadraticCurveTo(500, roof - 40, W1, roof + 18); ctx.lineTo(W1, roof - 30); ctx.lineTo(W0, roof - 30); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W0, roof + 18); ctx.quadraticCurveTo(500, roof - 40, W1, roof + 18); ctx.stroke(); }
    // الجمهور: صفوف لعيبة صغيرين بألوان الناديين، والصفوف اللي فوق أغمق
    var tiers = big ? [[roof + 30, GY - 250], [GY - 236, GY - 66]] : [[roof + 20, GY - 66]];
    tiers.forEach(function (tr, ti) {
      ctx.fillStyle = big ? (ti ? '#1a2142' : '#121733') : '#3b4b6e'; ctx.fillRect(W0, tr[0] - 8, W1 - W0, tr[1] - tr[0] + 8);
      for (y = tr[0]; y < tr[1] - 6; y += 14) {
        var dark = big ? 0.55 + 0.45 * (y - roof) / (GY - roof) : 0.85;
        for (x = W0 + 4 + (y % 28 ? 7 : 0); x < W1; x += 13.5) {
          if (R() < 0.08) continue;
          var side = x < FW / 2 ? 0 : 1, cc = R() < 0.72 ? cols[side * 2 + (R() < 0.6 ? 0 : 1)] : ['#ffffff', '#f2c94c', '#9aa0a6'][(R() * 3) | 0];
          ctx.globalAlpha = dark; ctx.fillStyle = cc; rr(ctx, x - 5, y + 1, 10, 9, 3); ctx.fill();
          ctx.fillStyle = ['#e8b48a', '#c68a5e', '#9c6a43', '#f2c7a5'][(R() * 4) | 0]; ctx.beginPath(); ctx.arc(x, y - 2, 3.6, 0, 7); ctx.fill();
          if (R() < 0.08) { ctx.fillStyle = cc; ctx.fillRect(x - 1, y - 14, 2, 10); ctx.fillRect(x - 1, y - 16, 9, 6); }
        }
      }
      ctx.globalAlpha = 1;
    });
    var dim = ctx.createLinearGradient(0, roof, 0, GY - 66); dim.addColorStop(0, big ? 'rgba(6,9,24,.55)' : 'rgba(20,30,50,.3)'); dim.addColorStop(1, big ? 'rgba(6,9,24,.3)' : 'rgba(20,30,50,.12)'); ctx.fillStyle = dim; ctx.fillRect(W0, roof, W1 - W0, GY - 66 - roof);
    if (big) { ctx.fillStyle = '#0a0d1d'; ctx.fillRect(W0, GY - 252, W1 - W0, 12); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(W0, GY - 252, W1 - W0, 2); }
    // الكشافات
    if (A.flood) [-120, 260, 740, 1120].forEach(function (fx) {
      var fy = roof - 70; ctx.fillStyle = '#2a3156'; ctx.fillRect(fx - 4, fy + 20, 8, roof - fy + 10);
      ctx.fillStyle = '#3a4270'; rr(ctx, fx - 40, fy, 80, 26, 5); ctx.fill();
      for (var q = 0; q < 8; q++) { ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(fx - 30 + (q % 4) * 20, fy + 7 + Math.floor(q / 4) * 12, 4.5, 0, 7); ctx.fill(); }
      var lg2 = ctx.createRadialGradient(fx, fy + 12, 5, fx, fy + 12, 300); lg2.addColorStop(0, 'rgba(255,252,225,.5)'); lg2.addColorStop(1, 'rgba(255,252,225,0)'); ctx.fillStyle = lg2; ctx.fillRect(fx - 300, fy - 290, 600, 600);
      ctx.fillStyle = 'rgba(255,250,220,.05)'; ctx.beginPath(); ctx.moveTo(fx - 30, fy + 20); ctx.lineTo(fx + (fx < 500 ? 520 : -520), GY); ctx.lineTo(fx + (fx < 500 ? 240 : -240), GY); ctx.closePath(); ctx.fill();
    });
    if (A.gold) { for (i = 0; i < 26; i++) { var px = W0 + R() * (W1 - W0), py = BG_Y0 + 20 + R() * 160, pr = 14 + R() * 28, pc = ['#ffd166', '#ef476f', '#ffffff', '#f2c94c'][i % 4]; ctx.globalAlpha = 0.5; ctx.strokeStyle = pc; ctx.lineWidth = 1.5; for (var a = 0; a < 10; a++) { var an = a / 10 * 6.283; ctx.beginPath(); ctx.moveTo(px + Math.cos(an) * pr * 0.3, py + Math.sin(an) * pr * 0.3); ctx.lineTo(px + Math.cos(an) * pr, py + Math.sin(an) * pr); ctx.stroke(); } } ctx.globalAlpha = 1; }
    if (!big) { ctx.fillStyle = '#2f7d3f'; for (x = W0; x < W1; x += 46) { ctx.beginPath(); ctx.arc(x + R() * 10, roof - 4, 26 + R() * 12, 0, 7); ctx.fill(); } }
  }
  // الأرض: نجيلة بخطوط القص (أو أسفلت للشارع)
  if (A.kind === 'street') {
    ctx.fillStyle = A.day ? '#7a7378' : '#353850'; ctx.fillRect(W0, GY, W1 - W0, BG_Y1 - GY);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; for (i = 0; i < 60; i++) ctx.fillRect(W0 + R() * (W1 - W0), GY + 8 + R() * (BG_Y1 - GY - 10), 30 + R() * 60, 2);
  } else {
    for (x = W0; x < W1; x += 100) { var gr = ctx.createLinearGradient(0, GY, 0, BG_Y1); var c1 = ((x - W0) / 100) % 2 ? '#2f9e4f' : '#39b25c'; gr.addColorStop(0, shade(c1, -6)); gr.addColorStop(1, shade(c1, 10)); ctx.fillStyle = gr; ctx.fillRect(x, GY, 101, BG_Y1 - GY); }
  }
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(W0, GY + 2); ctx.lineTo(W1, GY + 2); ctx.moveTo(FW / 2, GY + 2); ctx.lineTo(FW / 2 - 40, BG_Y1); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(FW / 2 - 14, GY + 46, 130, 26, 0, 0, 7); ctx.stroke();
  [0, 1].forEach(function (sd) { var gx = sd ? FW : 0, d = sd ? -1 : 1; ctx.beginPath(); ctx.moveTo(gx, GY + 2); ctx.lineTo(gx + d * 150, GY + 2); ctx.lineTo(gx + d * 110, GY + 60); ctx.lineTo(gx - d * 30, GY + 60); ctx.stroke(); });
  // ظلّ المرمى ورا (الشبكة اللي ورا)
  [0, 1].forEach(function (s) {
    var x0 = s ? FW - GOAL_W : 0, back = s ? FW + 24 : -24, gb = ctx.createLinearGradient(0, BAR_Y, 0, GY); gb.addColorStop(0, 'rgba(255,255,255,.06)'); gb.addColorStop(1, 'rgba(255,255,255,.16)');
    ctx.fillStyle = gb; ctx.beginPath(); ctx.moveTo(s ? FW - GOAL_W : GOAL_W, BAR_Y); ctx.lineTo(back, BAR_Y + 26); ctx.lineTo(back, GY); ctx.lineTo(s ? FW - GOAL_W : GOAL_W, GY); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.2; ctx.beginPath();
    for (var yy = BAR_Y + 26; yy < GY; yy += 16) { ctx.moveTo(x0, yy - 10); ctx.lineTo(back, yy); }
    for (var xx = 0; xx <= 6; xx++) { var px2 = (s ? FW - GOAL_W : GOAL_W) + (back - (s ? FW - GOAL_W : GOAL_W)) * xx / 6; ctx.moveTo(px2, BAR_Y + 26 * xx / 6); ctx.lineTo(px2, GY); }
    ctx.stroke();
  });
}
/** الشاشات اللي جنب الملعب: نص ماشي */
function drawBoards(ctx, A, t, cols) {
  if (A.kind === 'street') return;
  var y0 = GY - 40, h = 26;
  ctx.fillStyle = '#05070f'; ctx.fillRect(BG_X0, y0, BG_X1 - BG_X0, h);
  ctx.save(); ctx.beginPath(); ctx.rect(BG_X0, y0 + 3, BG_X1 - BG_X0, h - 6); ctx.clip();
  var msg = A.gold ? '★  النهائي  ★  لمّة  ★  ' : 'لمّة  ⚽  كورة الأساطير  ⚽  ', off = (t * 60) % 520;
  ctx.font = '900 17px system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.globalAlpha = 0.7;
  for (var x = BG_X0 - off; x < BG_X1; x += 520) { ctx.fillStyle = A.gold ? '#f2c94c' : cols[0]; ctx.fillText(msg, x, y0 + h / 2 + 1); ctx.fillStyle = cols[2] === '#ffffff' ? '#7fd0ff' : cols[2]; ctx.fillText(msg, x + 260, y0 + h / 2 + 1); }
  ctx.restore(); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(BG_X0, y0, BG_X1 - BG_X0, 2);
}
function drawGoalFront(ctx) {
  [0, 1].forEach(function (s) {
    var x0 = s ? FW - GOAL_W : 0, post = s ? FW - GOAL_W : GOAL_W;
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (var y = BAR_Y + 18; y < GY; y += 17) { ctx.moveTo(x0, y); ctx.lineTo(x0 + GOAL_W, y); }
    for (var x = x0 + 12; x < x0 + GOAL_W; x += 13) { ctx.moveTo(x, BAR_Y + BAR_T); ctx.lineTo(x, GY); }
    ctx.stroke();
    var bar = ctx.createLinearGradient(0, BAR_Y, 0, BAR_Y + BAR_T); bar.addColorStop(0, '#ffffff'); bar.addColorStop(1, '#c9ced8');
    ctx.fillStyle = bar; ctx.fillRect(x0, BAR_Y, GOAL_W, BAR_T);
    var pg = ctx.createLinearGradient(post - 6, 0, post + 6, 0); pg.addColorStop(0, '#d5dae3'); pg.addColorStop(0.5, '#ffffff'); pg.addColorStop(1, '#aab1be');
    ctx.fillStyle = pg; ctx.fillRect(post - 6, BAR_Y, 12, GOAL_H);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(x0, BAR_Y, GOAL_W, BAR_T); ctx.strokeRect(post - 6, BAR_Y, 12, GOAL_H);
  });
}
function drawBall(ctx, b) {
  var sp = Math.hypot(b.vx, b.vy);
  if (b.fire > 0) { for (var k = 1; k < 7; k++) { ctx.globalAlpha = 0.4 - k * 0.05; ctx.fillStyle = k % 2 ? '#ff7b00' : '#ffd000'; ctx.beginPath(); ctx.arc(b.x - b.vx * 0.012 * k, b.y - b.vy * 0.012 * k, BALL_R * (1 - k * 0.09), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  else if (sp > 900) { for (var q = 1; q < 4; q++) { ctx.globalAlpha = 0.16 - q * 0.04; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x - b.vx * 0.01 * q, b.y - b.vy * 0.01 * q, BALL_R, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
  if (b.twist > 0) { ctx.strokeStyle = 'rgba(180,230,255,.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R + 9, b.spin, b.spin + 4); ctx.stroke(); }
  ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.spin);
  var g = ctx.createRadialGradient(-6, -7, 2, 0, 0, BALL_R); g.addColorStop(0, b.fire > 0 ? '#fff7d6' : '#ffffff'); g.addColorStop(1, b.fire > 0 ? '#ffd27a' : '#d7dbe3');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, BALL_R, 0, 7); ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = '#1b1b24';
  var pent = function (x, y, r) { ctx.beginPath(); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283 - 1.57; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); ctx.fill(); };
  pent(0, 0, 6.6); for (var i = 0; i < 5; i++) { var a = i / 5 * 6.283 - 1.57; pent(Math.cos(a) * 15.5, Math.sin(a) * 15.5, 4.8); }
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, BALL_R, 0, 7); ctx.stroke();
  ctx.restore();
}

/* ---------- اللاعب: راس كبيرة بوش معبّر، وجسم بطقم ونمرة، وحركة جري ونطّ وشوطة ---------- */
function fillKit(ctx, kit, x, y, w, h) {
  ctx.fillStyle = kit.c1; ctx.fillRect(x, y, w, h); ctx.fillStyle = kit.c2;
  var p = kit.p, i;
  if (p === 'stripes') for (i = x + 4; i < x + w; i += 13) ctx.fillRect(i, y, 6.5, h);
  else if (p === 'hoops') for (i = y + 5; i < y + h; i += 14) ctx.fillRect(x, i, w, 7);
  else if (p === 'halves') ctx.fillRect(x + w / 2, y, w / 2, h);
  else if (p === 'sash') { ctx.beginPath(); ctx.moveTo(x, y + h * 0.05); ctx.lineTo(x + w * 0.3, y); ctx.lineTo(x + w, y + h * 0.75); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w * 0.75, y + h); ctx.closePath(); ctx.fill(); }
  else if (p === 'chevron') { ctx.beginPath(); ctx.moveTo(x, y + h * 0.15); ctx.lineTo(x + w / 2, y + h * 0.5); ctx.lineTo(x + w, y + h * 0.15); ctx.lineTo(x + w, y + h * 0.38); ctx.lineTo(x + w / 2, y + h * 0.73); ctx.lineTo(x, y + h * 0.38); ctx.closePath(); ctx.fill(); }
}
function textOn(hex) { var c = hexRgb(hex); return c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 > 150 ? '#1d1630' : '#ffffff'; }
function drawGuy(ctx, L, kit, o) {
  var x = o.x, y = o.y, f = o.f, s = o.s || 1, hr = o.hr || 35, kick = o.kick || 0, air = !!o.air, ph = o.phase || 0, run = o.run || 0, cheer = !!o.cheer, slide = !!o.slide;
  ctx.save(); ctx.translate(x, y); ctx.scale(f * s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (o.shadow !== false) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 3, 30, 6.5, 0, 0, 7); ctx.fill(); }
  if (o.frozen) ctx.globalAlpha = 0.9;
  if (slide) { ctx.translate(0, -4); ctx.rotate(-0.95); ctx.translate(14, 30); }
  var sw = Math.sin(ph) * 0.75 * Math.min(1, run), fl, bl;
  if (kick > 0) { fl = -0.7 + Math.sin(Math.min(1, kick) * Math.PI * 0.95) * 2.3; bl = -0.25; }
  else if (air) { fl = 0.55; bl = -0.35; }
  else { fl = sw; bl = -sw; }
  var leg = function (a, front) {
    ctx.save(); ctx.translate(front ? 3 : -3, -30); ctx.rotate(-a);
    ctx.fillStyle = shade(L.skin, front ? 0 : -12); rr(ctx, -5.5, 2, 11, 18, 5); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = front ? kit.so : shade(kit.so, -15); rr(ctx, -6, 12, 12, 13, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = front ? L.boots : shade(L.boots, -15); ctx.beginPath(); ctx.moveTo(-6, 23); ctx.lineTo(9, 23); ctx.quadraticCurveTo(17, 24, 16, 30); ctx.lineTo(-7, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  var arm = function (a, front) {
    ctx.save(); ctx.translate(front ? 6 : -8, -68); ctx.rotate(a);
    ctx.fillStyle = front ? kit.c1 : shade(kit.c1, -18); rr(ctx, -6, -3, 12, 15, 5); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = shade(L.skin, front ? 0 : -12); rr(ctx, -4.5, 10, 9, 14, 4.5); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 26, 5.2, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  var aSw = kick > 0 ? 0.9 : air ? -1.2 : -sw * 0.9;
  if (cheer) arm(-2.6, false); else arm(-aSw - 0.2, false);
  leg(bl, false);
  // الجسم بالطقم
  ctx.save(); rr(ctx, -19, -77, 38, 48, 12); ctx.clip(); fillKit(ctx, kit, -19, -77, 38, 48);
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-19, -77, 9, 48); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(8, -77, 6, 48);
  ctx.restore();
  rr(ctx, -19, -77, 38, 48, 12); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = kit.c2 === kit.c1 ? shade(kit.c1, -30) : kit.c2; ctx.beginPath(); ctx.moveTo(-8, -77); ctx.quadraticCurveTo(2, -69, 12, -77); ctx.lineTo(9, -77); ctx.quadraticCurveTo(2, -72, -5, -77); ctx.closePath(); ctx.fill();
  if (o.num != null) {
    ctx.save(); ctx.scale(f, 1); ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tc = textOn(kit.p === 'plain' || kit.p === 'chevron' ? kit.c1 : kit.c1); ctx.lineWidth = 3; ctx.strokeStyle = tc === '#ffffff' ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.55)'; ctx.strokeText(String(o.num), 1 * f, -50); ctx.fillStyle = tc; ctx.fillText(String(o.num), 1 * f, -50); ctx.restore();
  }
  ctx.fillStyle = kit.sh; rr(ctx, -18, -34, 36, 13, 5); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  leg(fl, true);
  if (cheer) arm(-2.8, true); else arm(aSw * 0.9 + 0.1, true);
  drawHead(ctx, L, 2, -77 - hr * 0.82, hr, o);
  ctx.restore();
}
function drawHead(ctx, L, x, y, r, o) {
  o = o || {};
  var hc = L.hc, H = L.hair, lw = Math.max(1.6, r * 0.075);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = lw;
  if (H === 'long') { ctx.fillStyle = hc; ctx.beginPath(); ctx.ellipse(x - r * 0.38, y + r * 0.2, r * 0.92, r * 1.08, 0.12, 0, 7); ctx.fill(); ctx.stroke(); }
  if (H === 'afro') { ctx.fillStyle = hc; ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.2, r * 1.32, 0, 7); ctx.fill(); ctx.stroke(); }
  var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05); g.addColorStop(0, shade(L.skin, 18)); g.addColorStop(1, shade(L.skin, -10));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = shade(L.skin, -6); ctx.beginPath(); ctx.ellipse(x - r * 0.52, y + r * 0.1, r * 0.17, r * 0.24, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(x - r * 0.52, y + r * 0.1, r * 0.07, r * 0.12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = hc;
  if (H === 'short' || H === 'long' || H === 'curly') { ctx.beginPath(); ctx.arc(x, y - r * 0.04, r * 1.03, Math.PI * 1.02, Math.PI * 2.04); ctx.quadraticCurveTo(x + r * 0.62, y - r * 0.5, x - r * 0.05, y - r * 0.46); ctx.quadraticCurveTo(x - r * 0.55, y - r * 0.32, x - r * 0.98, y + r * 0.12); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (H === 'curly') { for (var c = 0; c < 9; c++) { var a = Math.PI * (1.0 + c / 8); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.9, y - r * 0.05 + Math.sin(a) * r * 0.9, r * 0.25, 0, 7); ctx.fill(); ctx.stroke(); } ctx.beginPath(); ctx.arc(x, y - r * 0.04, r * 0.98, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); }
  if (H === 'buzz') { ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(x, y, r * 1.0, Math.PI * 1.08, Math.PI * 1.98); ctx.lineTo(x + r * 0.5, y - r * 0.6); ctx.quadraticCurveTo(x - r * 0.3, y - r * 0.68, x - r * 0.95, y - r * 0.02); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; }
  if (H === 'spiky') { ctx.beginPath(); ctx.moveTo(x - r * 0.98, y + r * 0.08); for (var sp = 0; sp <= 12; sp++) { var a2 = Math.PI * (1.04 + sp / 12 * 0.94), r2 = sp % 2 ? r * 0.98 : r * 1.26; ctx.lineTo(x + Math.cos(a2) * r2, y - r * 0.02 + Math.sin(a2) * r2); } ctx.quadraticCurveTo(x + r * 0.3, y - r * 0.48, x - r * 0.2, y - r * 0.43); ctx.quadraticCurveTo(x - r * 0.7, y - r * 0.28, x - r * 0.98, y + r * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (H === 'mohawk') { ctx.beginPath(); ctx.moveTo(x - r * 0.55, y - r * 0.74); ctx.quadraticCurveTo(x - r * 0.1, y - r * 1.8, x + r * 0.62, y - r * 0.72); ctx.quadraticCurveTo(x, y - r * 0.96, x - r * 0.55, y - r * 0.74); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (H === 'afro') { ctx.beginPath(); ctx.arc(x - r * 0.1, y - r * 0.44, r * 1.0, Math.PI * 0.95, Math.PI * 2.08); ctx.fill(); }
  if (L.band) { ctx.strokeStyle = L.band; ctx.lineWidth = r * 0.17; ctx.beginPath(); ctx.arc(x, y + r * 0.05, r * 0.98, Math.PI * 1.1, Math.PI * 1.92); ctx.stroke(); ctx.strokeStyle = INK; ctx.lineWidth = lw; }
  if (L.beard) {
    ctx.fillStyle = L.beard === 1 ? 'rgba(40,25,15,.3)' : hc; ctx.beginPath();
    if (L.beard === 3) ctx.ellipse(x + r * 0.45, y + r * 0.74, r * 0.2, r * 0.17, 0, 0, 7);
    else { ctx.moveTo(x - r * 0.45, y + r * 0.25); ctx.quadraticCurveTo(x - r * 0.1, y + r * 1.1, x + r * 0.72, y + r * 0.55); ctx.lineTo(x + r * 0.8, y + r * 0.25); ctx.quadraticCurveTo(x + r * 0.2, y + r * 0.62, x - r * 0.45, y + r * 0.25); ctx.closePath(); }
    ctx.fill(); if (L.beard > 1) ctx.stroke();
  }
  // العينين (تلت أرباع: العين القريبة أكبر) والبصّة ناحية الكورة
  var angry = o.kick > 0 || o.angry, lk = clamp(o.look || 0, -1, 1), dizzy = o.dizzy;
  [[0.62, 0.21, 1], [0.14, 0.17, 0.86]].forEach(function (e) {
    var ex = x + r * e[0], ey = y - r * 0.08, er = r * e[1];
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ex, ey, er * 0.85, o.frozen ? er * 0.35 : er * (o.happy ? 0.8 : 1.05), 0, 0, 7); ctx.fill(); ctx.lineWidth = lw * 0.8; ctx.stroke();
    if (dizzy) { ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.7; ctx.beginPath(); for (var q = 0; q < 14; q++) { var aa = q * 0.9, rr2 = er * 0.08 * q * 0.55; ctx.lineTo(ex + Math.cos(aa) * rr2, ey + Math.sin(aa) * rr2); } ctx.stroke(); }
    else if (!o.frozen) { ctx.fillStyle = '#20140f'; ctx.beginPath(); ctx.arc(ex + er * 0.25, ey + er * (0.08 + lk * 0.3), er * 0.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + er * 0.42, ey - er * 0.15 + lk * er * 0.3, er * 0.18, 0, 7); ctx.fill(); }
    ctx.strokeStyle = L.beard === 2 || H === 'bald' ? '#2a1a12' : hc; ctx.lineWidth = r * 0.1 * e[2];
    ctx.beginPath(); ctx.moveTo(ex - er * 0.8, ey - er * (angry ? 1.25 : 1.45)); ctx.lineTo(ex + er * 0.85, ey - er * (angry ? 0.85 : 1.4)); ctx.stroke();
    ctx.strokeStyle = INK;
  });
  ctx.lineWidth = lw * 0.9; ctx.beginPath(); ctx.moveTo(x + r * 0.9, y - r * 0.02); ctx.quadraticCurveTo(x + r * 1.08, y + r * 0.18, x + r * 0.86, y + r * 0.26); ctx.stroke();
  ctx.fillStyle = 'rgba(255,110,110,.25)'; ctx.beginPath(); ctx.ellipse(x + r * 0.42, y + r * 0.32, r * 0.16, r * 0.09, 0, 0, 7); ctx.fill();
  var mx = x + r * 0.56, my = y + r * 0.5;
  if (o.happy) { ctx.fillStyle = '#5a1f22'; ctx.beginPath(); ctx.moveTo(mx - r * 0.24, my - r * 0.04); ctx.quadraticCurveTo(mx, my + r * 0.36, mx + r * 0.26, my - r * 0.08); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(mx - r * 0.18, my - r * 0.03, r * 0.36, r * 0.07); }
  else if (o.shout) { ctx.fillStyle = '#5a1f22'; ctx.beginPath(); ctx.ellipse(mx, my + r * 0.04, r * 0.14, r * 0.17, 0, 0, 7); ctx.fill(); ctx.stroke(); }
  else if (angry) { ctx.beginPath(); ctx.moveTo(mx - r * 0.2, my + r * 0.06); ctx.lineTo(mx + r * 0.22, my + r * 0.02); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(mx - r * 0.22, my); ctx.quadraticCurveTo(mx, my + r * 0.12, mx + r * 0.22, my - r * 0.02); ctx.stroke(); }
  if (o.frozen) { ctx.fillStyle = 'rgba(150,220,255,.45)'; ctx.beginPath(); ctx.arc(x, y, r * 1.08, 0, 7); ctx.fill(); }
}
/** صورة اللاعب للكروت (راس وكتاف بالطقم) */
function portrait(canvas, ch, opt) {
  opt = opt || {}; var dpr = Math.min(2, root.devicePixelRatio || 1), w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
  canvas.width = w * dpr; canvas.height = h * dpr; var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  var L = ch.look, kit = opt.kit || ch.club.kit, r = Math.min(w, h) * 0.3;
  ctx.save(); ctx.translate(w / 2, h * 0.5); ctx.lineJoin = 'round';
  rr(ctx, -r * 0.98, r * 0.55, r * 1.96, r * 1.5, r * 0.45); ctx.save(); ctx.clip(); fillKit(ctx, kit, -r * 0.98, r * 0.55, r * 1.96, r * 1.5); ctx.restore();
  rr(ctx, -r * 0.98, r * 0.55, r * 1.96, r * 1.5, r * 0.45); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.6, r * 0.075); ctx.stroke();
  ctx.restore();
  drawHead(ctx, L, w / 2, h * 0.39, r, { happy: opt.happy });
}
/** اللاعب كله بالطقم (لشاشة الفريق) */
function figure(canvas, ch, kit, opt) {
  opt = opt || {}; var dpr = Math.min(2, root.devicePixelRatio || 1), w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
  canvas.width = w * dpr; canvas.height = h * dpr; var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  var s = h / 190; ctx.save(); ctx.translate(w / 2, h - 10 * s); ctx.scale(s, s);
  drawGuy(ctx, ch.look, kit || ch.club.kit, { x: 0, y: 0, f: opt.f || 1, hr: 35, num: opt.num, happy: opt.happy, cheer: opt.cheer, look: 0.2 });
  ctx.restore();
}
function badge(canvas, club) {
  var dpr = Math.min(2, root.devicePixelRatio || 1), w = canvas.clientWidth || canvas.width, h = canvas.clientHeight || canvas.height;
  canvas.width = w * dpr; canvas.height = h * dpr; var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  var r = Math.min(w, h) / 2 - 2, kit = club.kit;
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.beginPath(); ctx.moveTo(-r * 0.86, -r * 0.9); ctx.lineTo(r * 0.86, -r * 0.9); ctx.lineTo(r * 0.86, r * 0.1); ctx.quadraticCurveTo(r * 0.8, r * 0.75, 0, r); ctx.quadraticCurveTo(-r * 0.8, r * 0.75, -r * 0.86, r * 0.1); ctx.closePath();
  ctx.save(); ctx.clip(); fillKit(ctx, kit, -r, -r, r * 2, r * 2); ctx.restore();
  ctx.lineWidth = Math.max(2, r * 0.12); ctx.strokeStyle = kit.c2 === kit.c1 ? '#fff' : kit.c2; ctx.stroke(); ctx.lineWidth = Math.max(1, r * 0.05); ctx.strokeStyle = INK; ctx.stroke();
  ctx.font = '900 ' + Math.round(r * 0.52) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = r * 0.14; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.strokeText(club.short || '', 0, r * 0.04); ctx.fillStyle = '#fff'; ctx.fillText(club.short || '', 0, r * 0.04);
  ctx.restore();
}

/* ======================= الماتش على الشاشة ======================= */
var SVG = {
  l: '<svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  r: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  jump: '<svg viewBox="0 0 24 24"><path d="M12 19V6M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  kick: '<svg viewBox="0 0 24 24"><path d="M4 15c3 0 4-3 4-6h4l1 3 6 1c1.5.3 2 1.3 2 2.5V17H4z" fill="currentColor"/></svg>'
};
var CSS = '.ko-stage{position:fixed;inset:0;z-index:25;background:#05070f;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;display:flex;flex-direction:column;color:#fff}' +
  '.ko-hud{position:absolute;left:0;right:0;top:0;z-index:3;display:flex;align-items:flex-start;justify-content:center;gap:8px;padding:calc(env(safe-area-inset-top) + 6px) 56px 0;pointer-events:none}' +
  '.ko-stage.port .ko-hud{position:relative;flex:none;gap:5px;padding:calc(env(safe-area-inset-top) + 6px) 8px 6px 54px;background:linear-gradient(#0b1024,#080b18)}.ko-stage.port .ko-tm canvas{width:28px;height:28px}.ko-stage.port .ko-sc b{min-width:24px;font-size:22px}.ko-stage.port .ko-sc span{min-width:32px;font-size:13px}' +
  '.ko-tm{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:7px;max-width:240px}.ko-tm.t0{justify-content:flex-end}.ko-tm.t1{flex-direction:row-reverse;justify-content:flex-end}' +
  '.ko-tm canvas{flex:none;width:34px;height:34px}.ko-tn{min-width:0;flex:1 1 auto;display:grid;gap:3px}.ko-tm.t0 .ko-tn{justify-items:end}' +
  '.ko-tn b{font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;text-shadow:0 1px 2px rgba(0,0,0,.6)}' +
  '.ko-pw{display:block;width:84px;max-width:100%;height:7px;border-radius:4px;background:rgba(0,0,0,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.15);overflow:hidden}.ko-pw i{display:block;height:100%;width:0;background:#4fc3f7;border-radius:4px}.ko-pw.ready i{background:#ffd23f;box-shadow:0 0 8px #ffd23f}' +
  '.ko-tm.t1 .ko-pw i{margin-left:auto}' +
  '.ko-sc{flex:none;display:flex;align-items:center;gap:2px;padding:4px 6px;border-radius:14px;background:linear-gradient(#141b3d,#0a0f26);box-shadow:0 6px 16px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(255,255,255,.14)}' +
  '.ko-sc b{min-width:30px;text-align:center;font-size:26px;font-weight:900;color:#ffd23f;line-height:1.1}.ko-sc span{min-width:38px;text-align:center;font-size:15px;font-weight:800;padding:3px 6px;border-radius:9px;background:rgba(255,255,255,.08)}.ko-sc span.low{color:#ff6b6b}' +
  '.ko-x{all:unset;position:absolute;z-index:4;top:calc(env(safe-area-inset-top) + 8px);left:calc(env(safe-area-inset-left) + 10px);width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:rgba(0,0,0,.4);font-size:16px;cursor:pointer}' +
  '.ko-game{position:relative;flex:1;min-height:0}.ko-cv{position:absolute;left:0;top:0;width:100%;height:100%}' +
  '.ko-msg{position:absolute;left:50%;top:22%;transform:translateX(-50%);padding:7px 14px;border-radius:999px;background:rgba(170,24,34,.9);font-size:13px;font-weight:800;opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap}.ko-msg.on{opacity:1}' +
  '.ko-pad{position:absolute;z-index:3;bottom:calc(env(safe-area-inset-bottom) + 10px);display:flex;gap:10px;align-items:flex-end;pointer-events:none}' +
  '.ko-pad.solo .ko-mv,.ko-pad.p0 .ko-mv{left:calc(env(safe-area-inset-left) + 12px)}' +
  '.ko-mv,.ko-ac{position:absolute;bottom:0;display:flex;gap:10px;align-items:flex-end;pointer-events:auto}.ko-mv{left:12px}.ko-ac{right:12px}' +
  '.ko-pad{left:0;right:0;height:0}.ko-pad.p0 .ko-ac{right:auto;left:146px}.ko-pad.p1 .ko-mv{left:auto;right:226px}.ko-pad.p1 .ko-ac{right:12px}' +
  '.kb{all:unset;position:relative;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.28),rgba(255,255,255,.08) 60%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.3),0 6px 14px rgba(0,0,0,.35);color:#fff;-webkit-tap-highlight-color:transparent;overflow:hidden}' +
  '.kb svg{width:28px;height:28px}.kb.on{background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.5),rgba(255,255,255,.2) 60%);transform:scale(.94)}' +
  '.kb-k{background:radial-gradient(circle at 35% 30%,#ff7a7a,#d7263d 65%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.4),0 6px 14px rgba(0,0,0,.4)}.kb-k.on{background:radial-gradient(circle at 35% 30%,#ff9a9a,#b51d31 65%)}' +
  '.kb-j{background:radial-gradient(circle at 35% 30%,#7fd0ff,#2d7dd2 65%);box-shadow:inset 0 0 0 2px rgba(255,255,255,.4),0 6px 14px rgba(0,0,0,.4)}.kb-j.on{background:radial-gradient(circle at 35% 30%,#a8e0ff,#2366ad 65%)}' +
  '.kb-s{width:50px;height:50px;align-self:center;font-size:22px;background:rgba(0,0,0,.45)}.kb-s i{position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(#ffd23f,#ff9f1c);opacity:.55}.kb-s span{position:relative}.kb-s.ready{box-shadow:inset 0 0 0 2.5px #ffd23f,0 0 16px rgba(255,210,63,.7);animation:kbPulse .8s ease-in-out infinite}@keyframes kbPulse{50%{transform:scale(1.08)}}' +
  '.ko-stage.port .ko-deck{flex:none;position:relative;background:radial-gradient(120% 90% at 50% 0%,#16203f,#070a16);box-shadow:inset 0 2px 0 rgba(255,255,255,.06)}' +
  '.ko-stage.port .ko-pad{position:absolute;inset:0;height:auto;bottom:0}' +
  '.ko-stage.port .ko-mv,.ko-stage.port .ko-ac{bottom:auto;top:50%;transform:translateY(-50%)}.ko-stage.port .kb{width:78px;height:78px}.ko-stage.port .kb svg{width:36px;height:36px}.ko-stage.port .kb-s{width:58px;height:58px}' +
  '.ko-stage.port .ko-ac{flex-wrap:wrap;width:178px;justify-content:flex-end}.ko-stage.port .ko-ac .kb-s{order:-1;margin-right:auto}' +
  '.ko-stage.port .ko-pad.p0,.ko-stage.port .ko-pad.p1{width:50%}.ko-stage.port .ko-pad.p0{left:0;right:auto}.ko-stage.port .ko-pad.p1{left:auto;right:0}' +
  '.ko-stage.port .ko-pad.p0 .ko-mv,.ko-stage.port .ko-pad.p1 .ko-mv{top:28%;left:50%;right:auto;transform:translate(-50%,-50%)}.ko-stage.port .ko-pad.p0 .ko-ac,.ko-stage.port .ko-pad.p1 .ko-ac{top:72%;left:50%;right:auto;transform:translate(-50%,-50%);width:auto;flex-wrap:nowrap}' +
  '.ko-stage.port .ko-pad.p0 .kb,.ko-stage.port .ko-pad.p1 .kb{width:62px;height:62px}.ko-stage.port .ko-pad .ko-ac .kb-s{order:0;margin:0}.ko-stage.port .ko-pad.p0 .kb-s,.ko-stage.port .ko-pad.p1 .kb-s{width:46px;height:46px}' +
  '.ko-tag{position:absolute;top:6px;left:50%;transform:translateX(-50%);font-size:11px;font-weight:800;opacity:.75;white-space:nowrap}';

function Match(o) {
  var self = this; this.o = o; this.alive = true; this.en = o.lang === 'en';
  this.world = new World({ c1: o.c1, c2: o.c2, u1: o.u1, u2: o.u2, s1: o.s1, s2: o.s2, time: o.time || MATCH_T });
  this.ai = o.mode === 'local' ? null : new AI(o.ai == null ? 1 : o.ai);
  this.inp = [{}, {}]; this.latch = [{}, {}]; this.ak = clamp(o.arena | 0, 0, ARENAS.length - 1); this.arena = ARENAS[this.ak];
  this.kit1 = o.kit1 || o.c1.club.kit; this.kit2 = awayKit(this.kit1, o.kit2 || o.c2.club.kit);
  this.club1 = o.club1 || { ar: o.c1.ar, en: o.c1.en, short: 'P1', kit: this.kit1 }; this.club2 = o.club2 || { ar: o.c2.club.ar, en: o.c2.club.en, short: o.c2.club.short, kit: this.kit2 };
  this.club2 = { ar: this.club2.ar, en: this.club2.en, short: this.club2.short, kit: this.kit2 };
  this.names = [o.n1 || (this.en ? o.c1.en : o.c1.ar), o.n2 || (this.en ? o.c2.en : o.c2.ar)];
  this.cols = [this.kit1.c1, this.kit1.c2, this.kit2.c1, this.kit2.c2];
  this.fx = []; this.banner = null; this.t0 = 0; this.acc = 0; this.cam = FW / 2; this.time = 0; this.cheer = 0;
  if (!document.getElementById('kora-css')) { var st = document.createElement('style'); st.id = 'kora-css'; st.textContent = CSS; document.head.appendChild(st); }
  this.build();
  this.loop = function (ts) { if (!self.alive) return; self.frame(ts); self.raf = root.requestAnimationFrame(self.loop); };
  this.raf = root.requestAnimationFrame(this.loop);
  api.active = this;
}
Match.prototype.build = function () {
  var o = this.o, self = this, el = document.createElement('div'), local = o.mode === 'local';
  el.className = 'ko-stage'; el.setAttribute('dir', 'ltr');
  var pad = function (pi, cls) {
    var sp = SUPERS[(pi ? o.c2 : o.c1).sup];
    return '<div class="ko-pad ' + cls + '" data-p="' + pi + '">' + (local ? '<span class="ko-tag">' + self.names[pi] + '</span>' : '') +
      '<div class="ko-mv"><button class="kb" data-k="l" aria-label="left">' + SVG.l + '</button><button class="kb" data-k="r" aria-label="right">' + SVG.r + '</button></div>' +
      '<div class="ko-ac"><button class="kb kb-s" data-k="sup" aria-label="super"><i></i><span>' + sp.ic + '</span></button>' +
      '<button class="kb kb-j" data-k="jump" aria-label="jump">' + SVG.jump + '</button><button class="kb kb-k" data-k="kick" aria-label="kick">' + SVG.kick + '</button></div></div>';
  };
  el.innerHTML = '<div class="ko-hud"><div class="ko-tm t0"><div class="ko-tn"><b></b><span class="ko-pw"><i></i></span></div><canvas></canvas></div>' +
    '<div class="ko-sc"><b class="s0">0</b><span class="tm">90</span><b class="s1">0</b></div>' +
    '<div class="ko-tm t1"><div class="ko-tn"><b></b><span class="ko-pw"><i></i></span></div><canvas></canvas></div></div>' +
    '<button class="ko-x" data-exit aria-label="exit">✕</button>' +
    '<div class="ko-game"><canvas class="ko-cv"></canvas><div class="ko-msg"></div></div>' +
    '<div class="ko-deck">' + (local ? pad(0, 'p0') + pad(1, 'p1') : pad(0, 'solo')) + '</div>';
  (o.mount || document.body).appendChild(el);
  this.el = el; this.game = el.querySelector('.ko-game'); this.cv = el.querySelector('.ko-cv'); this.ctx = this.cv.getContext('2d'); this.deck = el.querySelector('.ko-deck');
  this.msgEl = el.querySelector('.ko-msg');
  var tms = el.querySelectorAll('.ko-tm');
  this.hud = { s: [el.querySelector('.s0'), el.querySelector('.s1')], tm: el.querySelector('.tm'), pw: [tms[0].querySelector('.ko-pw'), tms[1].querySelector('.ko-pw')] };
  tms[0].querySelector('b').textContent = this.names[0]; tms[1].querySelector('b').textContent = this.names[1];
  tms[0].querySelector('b').setAttribute('dir', 'auto'); tms[1].querySelector('b').setAttribute('dir', 'auto');
  var cvs = el.querySelectorAll('.ko-tm canvas'); badge(cvs[0], this.club1); badge(cvs[1], this.club2);
  // الدوسة السريعة بتتسجّل حتى لو الصباع اترفع قبل ما اللعبة تقرا الزرار
  var set = function (b, v) { var p = +b.closest('.ko-pad').getAttribute('data-p'), k = b.getAttribute('data-k'); self.inp[p][k] = v; if (v) self.latch[p][k] = true; b.classList.toggle('on', v); if (v && k !== 'l' && k !== 'r' && navigator.vibrate) try { navigator.vibrate(8); } catch (e) { } };
  Array.prototype.forEach.call(el.querySelectorAll('.kb'), function (b) {
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } set(b, true); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { b.addEventListener(t, function () { set(b, false); }); });
    b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  el.querySelector('[data-exit]').addEventListener('click', function () { if (o.onExit) o.onExit(); });
  this.keys = function (e) {
    var down = e.type === 'keydown', k = e.key.toLowerCase(), p2 = local ? 1 : 0, m = { a: [0, 'l'], d: [0, 'r'], w: [0, 'jump'], s: [0, 'kick'], e: [0, 'sup'], ' ': [0, 'jump'],
      arrowleft: [p2, 'l'], arrowright: [p2, 'r'], arrowup: [p2, 'jump'], arrowdown: [p2, 'kick'], enter: [p2, 'sup'] }[k];
    if (m) { self.inp[m[0]][m[1]] = down; if (down) self.latch[m[0]][m[1]] = true; e.preventDefault(); }
  };
  root.addEventListener('keydown', this.keys); root.addEventListener('keyup', this.keys);
  this.resize = function () { self.layout(); }; root.addEventListener('resize', this.resize);
  this.layout();
};
/** طول: الملعب فوق والكاميرا ماشية مع الكورة، والزراير تحت. عرض: الملعب كله والزراير في الشريط اللي تحت الأرض */
Match.prototype.layout = function () {
  var W = root.innerWidth, H = root.innerHeight, port = H > W * 1.1, local = this.o.mode === 'local';
  this.el.classList.toggle('port', port); this.port = port;
  var deckH = port ? Math.round(Math.min(H * (local ? 0.4 : 0.39), 350)) : 0;
  this.deck.style.height = port ? deckH + 'px' : '0px';
  var g = this.game, gw = g.clientWidth || W, gh = g.clientHeight || H, dpr = Math.min(2, root.devicePixelRatio || 1);
  if (port) { this.vw = clamp(gw / Math.max(0.5, gh / 640), 500, FW + 40); this.sc = gw / this.vw; this.vh = gh / this.sc; this.vy0 = GY + 58 - this.vh; }
  else { this.vh = 520; this.sc = Math.min(gh / this.vh, gw / (FW + 40)); this.vw = gw / this.sc; this.vh = gh / this.sc; this.vy0 = GY + 84 - this.vh; }
  this.cv.width = Math.round(gw * dpr); this.cv.height = Math.round(gh * dpr); this.dpr = dpr; this.gw = gw; this.gh = gh;
  var s = this.sc * dpr;
  this.bg = mkCanvas((BG_X1 - BG_X0) * s, (BG_Y1 - BG_Y0) * s);
  var bc = this.bg.getContext('2d'); bc.setTransform(s, 0, 0, s, -BG_X0 * s, -BG_Y0 * s); drawArena(bc, this.arena, this.ak, this.cols);
  if (!port) this.cam = FW / 2;
};
Match.prototype.frame = function (ts) {
  var dt = this.t0 ? Math.min(0.05, (ts - this.t0) / 1000) : 1 / 60; this.t0 = ts; this.time += dt;
  var w = this.world, step = 1 / 120;
  this.acc += dt;
  while (this.acc >= step) {
    var in1 = this.eff(0), in2 = this.ai ? this.ai.think(w, 1, step) : this.eff(1);
    w.step(step, [in1, in2]);
    this.latch[0] = {}; this.inp[0].sup = false; if (!this.ai) { this.latch[1] = {}; this.inp[1].sup = false; }
    this.acc -= step;
    this.handle(w.events); w.events.length = 0;
    if (!this.alive) return;
  }
  this.draw(dt);
};
Match.prototype.eff = function (i) { var a = this.inp[i], l = this.latch[i]; return { l: a.l || l.l, r: a.r || l.r, jump: a.jump || l.jump, kick: a.kick || l.kick, sup: a.sup || l.sup }; };
Match.prototype.say = function (t) { var m = this.msgEl, self = this; m.textContent = t; m.classList.add('on'); clearTimeout(this.msgT); this.msgT = setTimeout(function () { if (self.alive) m.classList.remove('on'); }, 1600); };
Match.prototype.handle = function (evs) {
  var o = this.o, w = this.world, self = this, sfx = o.sfx || function () { };
  evs.forEach(function (e) {
    if (e.n === 'kick' || e.n === 'fireshot') sfx('kick');
    else if (e.n === 'head') sfx('head');
    else if (e.n === 'post') sfx('post');
    else if (e.n === 'whistle') sfx('whistle');
    else if (e.n === 'tackle' || e.n === 'slide') sfx('tackle');
    else if (e.n === 'bicycle' || e.n === 'lob') { sfx('super'); self.flash((e.n === 'bicycle' ? SKILLS.bicycle.ic + ' ' + (self.en ? SKILLS.bicycle.en : SKILLS.bicycle.ar) : SKILLS.lob.ic + ' ' + (self.en ? SKILLS.lob.en : SKILLS.lob.ar)), e.a, true); }
    else if (e.n === 'camp') { if (e.a === 0 || !self.ai) self.say(self.en ? 'No parking in your goal!' : 'ممنوع تركن جوه المرمى!'); }
    else if (e.n === 'super') { sfx('super'); self.flash(SUPERS[w.p[e.a.i].ch.sup].ic + ' ' + (self.en ? SUPERS[e.a.s].en : SUPERS[e.a.s].ar), e.a.i); }
    else if (e.n === 'goal') { sfx('goal'); self.goalFx(e.a); }
    else if (e.n === 'end') {
      sfx('whistle');
      setTimeout(function () { if (self.alive && o.onEnd) o.onEnd({ score: w.score.slice(), win: w.score[0] > w.score[1] ? 0 : w.score[1] > w.score[0] ? 1 : -1, goals: [w.p[0].goals, w.p[1].goals] }); }, 900);
    }
  });
};
Match.prototype.flash = function (txt, side, small) { this.banner = { t: small ? 1 : 1.4, T: small ? 1 : 1.4, txt: txt, side: side, small: small }; };
Match.prototype.goalFx = function (who) {
  this.banner = { t: 1.7, T: 1.7, txt: this.en ? 'GOOOAL!' : 'جوووول!', big: 1, side: who }; this.cheer = 2;
  for (var i = 0; i < 90; i++) this.fx.push({ x: who === 0 ? FW - 60 : 60, y: GY - 130, vx: (Math.random() - 0.5) * 760, vy: -300 - Math.random() * 650, t: 1.8, c: [this.cols[who * 2], this.cols[who * 2 + 1], '#ffd23f', '#fff'][i % 4], r: Math.random() * 6 });
  if (navigator.vibrate) try { navigator.vibrate([30, 40, 60]); } catch (e) { }
};
Match.prototype.draw = function (dt) {
  var c = this.ctx, w = this.world, b = w.ball, o = this.o, self = this, s = this.sc * this.dpr;
  if (this.port) {   // الكاميرا ماشية مع الكورة، ومتقفلة على حدود الملعب
    var half = this.vw / 2, tgt = clamp(b.x + b.vx * 0.12, half - 40, FW - half + 40);
    if (this.vw >= FW + 40) tgt = FW / 2;
    this.cam += (tgt - this.cam) * Math.min(1, dt * 4.5);
  }
  var vx0 = this.cam - this.vw / 2;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#05070f'; c.fillRect(0, 0, this.cv.width, this.cv.height);
  c.setTransform(s, 0, 0, s, -vx0 * s, -this.vy0 * s);
  if (w.shake > 0) c.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10);
  // بنرسم الجزء اللي باين من الخلفية بس (الخلفية كبيرة)
  var x0 = Math.max(BG_X0, vx0 - 20), y0 = Math.max(BG_Y0, this.vy0 - 20), x1 = Math.min(BG_X1, vx0 + this.vw + 20), y1 = Math.min(BG_Y1, this.vy0 + this.vh + 20);
  if (x1 > x0 && y1 > y0) c.drawImage(this.bg, (x0 - BG_X0) * s, (y0 - BG_Y0) * s, (x1 - x0) * s, (y1 - y0) * s, x0, y0, x1 - x0, y1 - y0);
  if (this.cheer > 0) {   // الجمهور بينطّ مع الجون
    this.cheer -= dt; var jump = Math.abs(Math.sin(this.time * 14)) * 6, top = this.arena.kind === 'street' ? GY - 150 : GY - 430;
    var sy = (top - BG_Y0) * s, sh = (GY - 66 - top) * s; sy = Math.max(0, sy);
    if (this.arena.kind !== 'street') c.drawImage(this.bg, 0, sy, this.bg.width, sh, BG_X0, top - jump, BG_X1 - BG_X0, GY - 66 - top);
  }
  drawBoards(c, this.arena, this.time, this.cols);
  w.p.forEach(function (p, i) { if (p.fx.wall > 0) { var wx = i === 0 ? GOAL_W + 8 : FW - GOAL_W - 26; c.fillStyle = '#b5532c'; c.fillRect(wx, GY - 225, 18, 225); c.fillStyle = 'rgba(0,0,0,.25)'; for (var y = GY - 225; y < GY; y += 20) c.fillRect(wx, y, 18, 2); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(wx, GY - 225, 18, 225); } });
  c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(b.x, GY + 4, BALL_R * (0.5 + 0.5 * clamp(b.y / GY, 0, 1)), 5, 0, 0, 7); c.fill();
  w.p.forEach(function (p, i) {
    var L = (i ? o.c2 : o.c1).look, kit = i ? self.kit2 : self.kit1, kick = p.kickT > 0 ? (0.3 - p.kickT) / 0.3 : 0;
    if (p.fx.bolt > 0) { c.globalAlpha = 0.22; drawGuy(c, L, kit, { x: p.x - p.vx * 0.05, y: p.y, f: p.f, s: p.scale(), hr: p.headR(), shadow: false, phase: p.phase, run: 1, air: !p.ground }); c.globalAlpha = 1; }
    if (p.dashT > 0) { c.fillStyle = 'rgba(255,255,255,.35)'; for (var q = 1; q < 4; q++) c.fillRect(p.x - p.f * (20 + q * 18), p.y - 80 + q * 16, -p.f * 26, 4); }
    if (p.fx.fire > 0) { c.fillStyle = 'rgba(255,120,0,.35)'; c.beginPath(); c.arc(p.x + p.f * 30, p.y - 16, 18 + Math.random() * 6, 0, 7); c.fill(); }
    drawGuy(c, L, kit, { x: p.x, y: p.y, f: p.f, s: p.scale(), hr: p.headR(), kick: kick, air: !p.ground, phase: p.phase, run: Math.min(1, Math.abs(p.vx) / 120), slide: p.slideT > 0,
      frozen: p.fx.freeze > 0, happy: p.mood > 0 && w.lastGoal === i, cheer: p.mood > 0.6 && w.lastGoal === i && w.state === 'goal', angry: p.stun > 0, dizzy: p.stun > 0.35, shout: p.kickT > 0 && p.kickHit, look: (b.y - p.headY()) / 220, num: i ? o.num2 : o.num1 });
    if (p.stun > 0 && !(p.fx.freeze > 0)) { c.font = '22px system-ui'; c.textAlign = 'center'; c.fillText('💫', p.x, p.headY() - p.headR() - 8); }
    if (p.fx.magnet > 0) { c.strokeStyle = 'rgba(120,200,255,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(p.x + p.f * 34, p.y - 20, 30 + Math.random() * 6, 0, 7); c.stroke(); }
  });
  drawBall(c, b);
  drawGoalFront(c);
  if (b.y < this.vy0 + 8) {   // الكورة طلعت فوق الشاشة: سهم بيوريك مكانها
    c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(b.x, this.vy0 + 8); c.lineTo(b.x - 10, this.vy0 + 24); c.lineTo(b.x + 10, this.vy0 + 24); c.closePath(); c.fill();
  }
  this.fx = this.fx.filter(function (q) { q.t -= dt; q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 8; c.globalAlpha = clamp(q.t, 0, 1); c.fillStyle = q.c; c.save(); c.translate(q.x, q.y); c.rotate(q.r); c.fillRect(-3.5, -5.5, 7, 11); c.restore(); return q.t > 0; });
  c.globalAlpha = 1;
  // العدّ والكلام الكبير في نص الشاشة
  c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle';
  var cx = this.gw / 2, cy = this.gh * (this.port ? 0.42 : 0.4), u = Math.min(this.gw, this.gh * 1.8) / 900;
  if (w.state === 'count') { var n = Math.ceil(w.stT); c.font = '900 ' + Math.round(130 * u) + 'px system-ui, sans-serif'; c.lineWidth = 10 * u; c.strokeStyle = 'rgba(0,0,0,.55)'; c.strokeText(n, cx, cy); c.fillStyle = '#fff'; c.fillText(n, cx, cy); }
  if (this.banner) {
    var B = this.banner; B.t -= dt; var k = Math.min(1, (B.T - B.t) * 5);
    c.save(); c.translate(cx, cy - (B.small ? 40 * u : 0)); c.scale(k, k);
    c.font = '900 ' + Math.round((B.big ? 104 : B.small ? 40 : 50) * u) + 'px system-ui, sans-serif'; c.lineWidth = (B.big ? 12 : 8) * u; c.strokeStyle = 'rgba(0,0,0,.6)';
    c.strokeText(B.txt, 0, 0); c.fillStyle = B.big ? '#ffd23f' : '#fff'; c.fillText(B.txt, 0, 0); c.restore();
    if (B.t <= 0) this.banner = null;
  }
  this.paintHud();
};
Match.prototype.paintHud = function () {
  var w = this.world, h = this.hud, tl = Math.ceil(Math.max(0, w.time));
  if (h.lt !== tl) { h.lt = tl; h.tm.textContent = tl; h.tm.classList.toggle('low', tl <= 10 && w.state === 'play'); }
  for (var i = 0; i < 2; i++) {
    if (h['s' + i] !== w.score[i]) { h['s' + i] = w.score[i]; h.s[i].textContent = w.score[i]; }
    var v = Math.round(w.p[i].sup); if (h['p' + i] !== v) { h['p' + i] = v; h.pw[i].firstChild.style.width = v + '%'; h.pw[i].classList.toggle('ready', v >= 100); }
  }
  var sb = this.el.querySelectorAll('.kb-s');
  for (var j = 0; j < sb.length; j++) { var pi = +sb[j].closest('.ko-pad').getAttribute('data-p'), sv = w.p[pi].sup; sb[j].classList.toggle('ready', sv >= 100); sb[j].firstChild.style.height = sv + '%'; }
};
Match.prototype.destroy = function () {
  this.alive = false; root.cancelAnimationFrame(this.raf); if (api.active === this) api.active = null; clearTimeout(this.msgT);
  root.removeEventListener('keydown', this.keys); root.removeEventListener('keyup', this.keys); root.removeEventListener('resize', this.resize);
  if (this.el) this.el.remove();
};

var api = { FW: FW, FH: FH, CHARS: CHARS, CHAR: CHAR, SUPERS: SUPERS, SKILLS: SKILLS, SKILL_SLOTS: SKILL_SLOTS, ARENAS: ARENAS, PATTERNS: PATTERNS, PALETTE: PALETTE, MY_CLUB: MY_CLUB,
  params: params, rating: rating, awayKit: awayKit, World: World, AI: AI, simulate: simulate, seeded: seeded, portrait: portrait, figure: figure, badge: badge,
  start: function (o) { return new Match(o); }, active: null };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
root.Kora = api;
})(typeof window !== 'undefined' ? window : globalThis);
