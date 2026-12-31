'use strict';
// ===== 本体 =====
const Q = new URLSearchParams(location.search);
const SAVE = 'hyakki.v1', BAG = 48, BOX = 200;
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
const newSave = () => ({ v: 1, lvl: 1, xp: 0, gold: 60, shard: 0, sp: 1, sk: {}, bar: [null, null, null, null], eq: {}, bag: [], box: [], savedAt: 0, maxD: 1, maxY: 0, clr: {}, seen: {}, req: [], potLv: 0, potHp: 0, bless: null, run: null, mbest: 0, bosses: {}, kills: 0, deaths: 0, best: 0, opt: { s: 0.7, m: 0.5, auto: 0, aa: 1, bz: 1, lum: null, shake: 1, dmgNum: 1 } });
let S = newSave();
function save() {
  if (GM.state === 'title') return false; const t = S.savedAt; S.savedAt = Date.now(); GM.saveT = 0;
  try { localStorage.setItem(SAVE, JSON.stringify(S)); GM.saveNg = 0; UI.saved(); return true; }
  catch (e) { S.savedAt = t; if (!GM.saveNg) { GM.saveNg = 1; UI.toast('保存できなかった。設定の「ファイルに書き出す」で残せる', '#ff9a8a'); } return false; }
}
function load() { try { const j = JSON.parse(localStorage.getItem(SAVE)); if (j && j.v === 1) { const n = newSave(); S = Object.assign(n, j, { opt: Object.assign(n.opt, j.opt) }); S.maxD = Math.min(S.maxD, DUNS.well.max); for (const i of [...S.bag, ...S.box, ...Object.values(S.eq), ...(S.run ? [...S.run.home.bag, ...Object.values(S.run.home.eq)] : [])]) if (i && i.id > itemSeq) itemSeq = i.id; return true; } } catch (e) { } return false; }

const inp = { mx: 0, my: 0, atk: false, aim: 0, aimX: 0, aimY: 0, sk: [0, 0, 0, 0], tap: [0, 0, 0, 0], atkT: 0, dash: 0, pot: 0, use: 0, mode: 'key', mouseX: 0, mouseY: 0 };
const P = { x: 0, y: 0, r: 14, hp: 100, max: 100, ki: 0, st: {} };
const GM = { state: 'title', dg: 'well', pw: 0, d: 0, fl: null, t: 0, stop: 0, shake: 0, paused: false, zoom: 1, W: 0, H: 0, dpr: 1, camx: 0, camy: 0 };
let mobs = [], shots = [], zones = [], fires = [], parts = [], texts = [], loot = [], props = [], decals = [], beams = [], clones = [];

// ----- 能力値 -----
function statsOf(eq) {
  const s = { dmgF: 0, dmgP: 0, critC: 5, critD: 50, aspd: 0, hp: 0, arm: 0, regen: 0, leech: 0, ms: 0, cdr: 0, skill: 0, area: 0, fire: 0, ice: 0, volt: 0, thorn: 0, gf: 0, mf: 0 };
  for (const k in eq) { const it = eq[k]; if (!it) continue; const m = upMul(it); for (const a in it.st) s[a] += it.st[a] * m; if (it.arm) s.arm += it.arm * m; }
  const bl = S.bless && S.bless.k; if (bl === 'atk') s.dmgP += 20; if (bl === 'luck') s.mf += 40; if (bl === 'gold') s.gf += 50;
  const w = eq.weapon; s.w = w ? w.w : 'katana'; const wt = WT[s.w];
  s.critC = Math.min(75, s.critC + (s.w === 'yari' ? 8 : 0)); s.aspd = Math.min(80, s.aspd); s.ms = Math.min(45, s.ms); s.cdr = Math.min(50, s.cdr); s.leech = Math.min(8, s.leech); s.area = Math.min(70, s.area);
  s.max = Math.round(100 * Math.pow(1.075, S.lvl - 1) + s.hp);
  const base = (w ? w.dmg * upMul(w) : 7) / wt.dmg + s.dmgF;
  s.base = base * (1 + 0.045 * (S.lvl - 1)) * (1 + s.dmgP / 100);  // 技の基準
  s.hit = s.base * wt.dmg; s.spd = wt.spd * (1 + s.aspd / 100);
  s.leg = {}; for (const k in eq) if (eq[k] && eq[k].leg) s.leg[eq[k].leg] = eq[k].rar === 4 ? 1.5 : 1;
  const el = 1 + (s.fire + s.ice + s.volt) / 100;
  s.dps = s.hit * s.spd * (1 + s.critC / 100 * s.critD / 100) * el * (0.7 + 0.3 * (1 + s.skill / 100));
  s.red = Math.min(0.75, s.arm / (s.arm + 60 * EDMG(Math.max(1, GM.d ? GM.pw : S.maxD)) / 17));
  s.tough = s.max / (1 - s.red) + s.regen * 20;
  return s;
}
function refresh() { const r = P.max ? P.hp / P.max : 1; P.st = statsOf(S.eq); P.max = P.st.max; P.hp = clamp(P.max * r, 1, P.max); }

// ----- 演出の部品 -----
function part(o) { if (parts.length < 700) parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, g: 0, r: 3, life: 0.4, t: 0, c: '#fff', k: 'dot', dr: 0.92 }, o)); }
function burst(x, y, n, c, sp = 180, o = {}) { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(0.3, 1) * sp; part(Object.assign({ x, y, z: 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: rnd(20, 130), g: 380, r: rnd(1.5, 4), life: rnd(0.25, 0.6), c: Array.isArray(c) ? pick(c) : c }, o)); } }
function text(x, y, s, c, sz = 15, o = {}) { if (texts.length > 90) texts.shift(); texts.push(Object.assign({ x: x + rnd(-10, 10), y, s, c, sz, t: 0, life: 0.75, vx: rnd(-22, 22) }, o)); }
function shake(v) { if (S.opt.shake) GM.shake = Math.min(14, Math.max(GM.shake, v)); }
function hitstop(t) { GM.stop = Math.max(GM.stop, t); }
function ring(x, y, r, c, o = {}) { part(Object.assign({ x, y, k: 'ring', r, c, life: 0.35 }, o)); }
function decal(x, y, c, r) { decals.push({ x, y, c, r, s: rnd(9), t: 0 }); if (decals.length > 130) decals.shift(); }

// ----- 階に入る -----
const bossKey = () => GM.dg === 'well' ? GM.d : GM.dg[0] + GM.d;
const ilNow = () => Math.max(1, Math.round(GM.pw));
const potMax = () => S.run ? 4 : 4 + (S.potLv || 0), potPct = () => S.run ? 0.45 : 0.45 + 0.05 * (S.potHp || 0);
// 迷い路の種：run.rs（32bit）から階ごとの種を作る。古い記録には run.seed（0〜5）に合う種を足す
const runRs = () => { const r = S.run; if (r && !(Number.isInteger(r.rs) && r.rs >= 0)) r.rs = ri(0, 715827881) * 6 + (r.seed || 0); return r ? r.rs : 0; };
const mseed = (d, k) => (Math.imul(runRs(), 0x9E3779B1) ^ Math.imul(d + 1, 0x85EBCA6B) ^ Math.imul(k, 0xC2B2AE35)) >>> 0;
const mcode = () => S.run ? runRs().toString(36) : '';
function enter(d, dg = GM.dg) {
  const my = dg === 'mayoi' && d > 0 && S.run; if (my) console.info(`[迷い路] 種 ${mcode()} 地下 ${d} 階　作り直すには mayoiGo('${mcode()}', ${d})`);
  if (d === 0 && S.bless && S.bless.used) S.bless = null; if (d > 0 && S.bless) S.bless.used = 1;
  GM.dg = dg; GM.pw = d ? DUNS[dg].pw(d) : 0; GM.d = d; GM.fl = my ? seeded(mseed(d, 1), () => new Floor(d)) : new Floor(d); GM.t = 0; GM.floorT = 0; GM.kills = 0; GM.streak = 0; GM.streakT = 0; GM.revived = false; GM.bossE = null; GM.flowT = 0; GM.leave = null;
  mobs = []; shots = []; zones = []; fires = []; parts = []; texts = []; loot = []; props = []; decals = []; beams = []; clones = [];
  const F = GM.fl, C = r => [(r.x + r.w / 2) * TS, (r.y + r.h / 2) * TS];
  const [sx, sy] = C(F.start);
  Object.assign(P, { x: sx, y: sy + (d ? 0 : 60), vx: 0, vy: 0, aim: 0, face: 1, ph: 0, atk: 0, atkL: 0, combo: 0, comboT: 0, dash: 0, dashCd: 0, dashN: 1, inv: 1, whirl: 0, asura: 0, dead: 0, cds: [0, 0, 0, 0], pot: potMax(), potK: 0, buff: null, slow: 0, flash: 0, sure: 0, ki: 50, r: 14 });
  refresh(); P.hp = P.max;
  if (d === 0) {
    fillReq();
    props.push({ k: 'well', x: 13 * TS, y: 8.6 * TS, r: 34, use: 'well', lb: '古井戸：迷宮へ下りる' }, { k: 'house', x: 7.6 * TS, y: 8.2 * TS, r: 76 }, { k: 'house', x: 18.4 * TS, y: 8.2 * TS, r: 76 },
      { k: 'smith', x: 5.5 * TS, y: 10.5 * TS, r: 14, use: 'smith', lb: '鍛冶屋 源さん：装備を強くする' }, { k: 'trader', x: 20.5 * TS, y: 10.5 * TS, r: 14, use: 'trader', lb: '行商人 おつる：くじを引く' },
      { k: 'xnpc', n: 'shoya', ph: 'lamp', x: 7.6 * TS, y: 8.95 * TS, r: 14, use: 'shoya', lb: '庄屋の屋敷：話を聞く・依頼' }, { k: 'xnpc', n: 'kusushi', ph: 'lamp', x: 18.4 * TS, y: 8.95 * TS, r: 14, use: 'kusushi', lb: '薬師の家：薬を強くする' }, { k: 'xnpc', n: 'miko', ph: 'shrine', x: 15.7 * TS, y: 18.3 * TS, r: 18, use: 'yashiro', lb: '鳥居の社：出立の加護を願う' }, { k: 'fuse', x: 7.6 * TS, y: 15.4 * TS, r: 24, use: 'fuse', lb: '合成屋 九兵衛：同じ格 9 個を上の格にする' }, { k: 'kura', x: 18 * TS, y: 15.8 * TS, r: 44, use: 'box', lb: '倉庫：品を預ける・出す' }, { k: 'torii', x: 13 * TS, y: 18.6 * TS, r: 0, ghost: 1 });
    for (const [x, y] of [[10.6, 9.4], [15.4, 9.4], [6, 14], [20, 14], [10.6, 16], [15.4, 16]]) props.push({ k: 'lamp', x: x * TS, y: y * TS, r: 8, lit: 1 });
    Snd.music('village');
  } else {
    if (dg === 'well') S.maxD = Math.max(S.maxD, d); else if (dg === 'yomi') S.maxY = Math.max(S.maxY, d); else { S.run.d = d; S.mbest = Math.max(S.mbest, d); }
    const gen = () => F.boss ? spawnBoss() : populate(); if (my) seeded(mseed(d, 2), gen); else gen(); reqHit('floor');
    Snd.music(F.boss ? 'boss' : F.z.music); if (F.boss) setTimeout(() => Snd.play('boss'), 300);
  }
  F.reveal(P.x, P.y); GM.camx = P.x; GM.camy = P.y; GM.fade = 1; GM.mapDirty = true;
  UI.banner(d ? `${dg === 'well' ? '' : DUNS[dg].n + '　'}地下 ${d} 階` : F.z.n, d ? (F.boss ? GM.bossE.name + 'の間' : F.z.n) : '体力が戻った'); save();
  if (d && !S.seen[dg + 'in'] && SCENES[dg + 'in']) setTimeout(() => talk(dg + 'in'), 900);
}
const spot = (r, m = 1.6) => { for (let i = 0; i < 40; i++) { const x = (r.x + rnd(m, r.w - m)) * TS, y = (r.y + rnd(m, r.h - m)) * TS, F = GM.fl; if (!F.solid(x, y) && !F.solid(x - 26, y) && !F.solid(x + 26, y) && !F.solid(x, y - 26) && !F.solid(x, y + 26)) return [x, y]; } return [(r.x + r.w / 2) * TS, (r.y + r.h / 2) * TS]; };
function populate() {
  const F = GM.fl, d = GM.d, z = F.z, rs = F.rooms.filter(r => r !== F.start);
  const [ex, ey] = [(F.exit.x + F.exit.w / 2) * TS, (F.exit.y + F.exit.h / 2) * TS]; props.push({ k: 'well', x: ex, y: ey, r: 34, use: 'down', lb: `地下 ${d + 1} 階へ下りる`, lit: 1 });
  let el = 0; const wantEl = Math.min(6, 2 + (Math.round(GM.pw) >> 3));
  for (const r of rs) {
    const n = 4 + ri(0, 3) + Math.min(5, d >> 2), a = pick(z.mobs), b = pick(z.mobs), [cx, cy] = spot(r, 3);
    for (let i = 0; i < n; i++) { let [x, y] = spot(r); x = lerp(x, cx, 0.35); y = lerp(y, cy, 0.35); if (F.solid(x, y)) [x, y] = spot(r); addMob(Math.random() < 0.65 ? a : b, x, y, r.i); }
    if ((el < wantEl && Math.random() < 0.4) || (r === F.exit && !el)) { el++; const e = addMob(pick(z.mobs.filter(k => k !== 'onibi')), cx, cy, r.i); elite(e); }
    for (let i = ri(1, 4); i > 0; i--) { const c = pick([[1.1, 1.2], [r.w - 1.1, 1.2], [1.1, r.h - 0.8], [r.w - 1.1, r.h - 0.8]]), x = (r.x + c[0]) * TS + rnd(-6, 30) * (c[0] < 3 ? 1 : -1), y = (r.y + c[1]) * TS + rnd(0, 24) * (c[1] < 3 ? 1 : -1); if (!F.solid(x, y)) props.push({ k: Math.random() < 0.6 ? 'pot' : 'crate', x, y, r: 13, brk: 1 }); }
  }
  const free = rs.filter(r => r !== F.exit).sort(() => Math.random() - 0.5), put1 = (k, o) => { const r = free.pop(); if (!r) return; const [x, y] = spot(r, 2.4); props.push(Object.assign({ k, x, y, r: 22, room: r.i }, o)); };
  put1('chest', { use: 'chest', lb: '宝箱を開ける' }); if (Math.random() < 0.6) put1('chest', { use: 'chest', lb: '宝箱を開ける' });
  put1('shrine', { use: 'shrine', lb: '祠に祈る' }); if (Math.random() < 0.45) put1('curse', { use: 'curse', lb: '封印の箱：妖怪が湧く。勝てば良い品' });
  if (Math.random() < 0.5) put1('onsen', { use: 'onsen', lb: '湯につかる：体力と薬を全回復', r: 0, lit: 1 });
  const my = GM.dg === 'mayoi';
  if (d > 1 && Math.random() < (my ? 0.55 : 0.32)) put1('jar', { use: 'jar', lb: '合成の壺：品の力を移す', n: 3, r: 20, lit: 1 });
  if (d > 1 && Math.random() < (my ? 0.45 : 0.25)) put1('shop', { use: 'shop', lb: '行商人 おつる：品を買う', r: 14, stock: stock() });
}
function addMob(k, x, y, room = -1) {
  const T = ENEMY[k], d = GM.pw;
  const e = { k, T, x, y, r: T.r, hp: 0, max: 0, dmg: EDMG(d) * T.dmg, spd: T.spd * rnd(0.92, 1.08), st: 'idle', t: 0, cd: rnd(0.3, 1.1), ph: rnd(1), face: pick([-1, 1]), room, frz: 0, chill: 0, burn: 0, burnD: 0, stun: 0, flash: 0, kx: 0, ky: 0, z: 0, af: [], sc: 1, born: 0, wob: rnd(9) };
  e.max = e.hp = EHP(d) * T.hp; mobs.push(e); return e;
}
function elite(e) {
  const ks = Object.keys(EAFF).sort(() => Math.random() - 0.5).slice(0, GM.pw > 12 ? 2 : 1); e.af = ks; e.elite = 1; e.sc = 1.38; e.r *= 1.3;
  e.max *= ks.includes('stone') ? 8 : 5.5; e.hp = e.max; e.dmg *= ks.includes('might') ? 1.75 : 1.25; if (ks.includes('swift')) e.spd *= 1.5; e.name = ks.map(k => EAFF[k].n).join('・') + 'の' + e.T.n;
}
function spawnBoss() {
  const F = GM.fl, r = F.exit, D = DUNS[GM.dg], L = GM.d === D.max ? D.last : null, e = addMob(L ? L.k : F.z.boss, (r.x + r.w / 2) * TS, (r.y + 6) * TS, r.i), lap = Math.floor((GM.d - 1) / 15);
  e.max *= L ? L.hp : 1 + lap * 0.15; e.hp = e.max; e.boss = 1; GM.bossE = e;
  if (L) { e.last = L; e.name = L.n; e.sc = L.sc; e.r *= L.sc; e.tint = L.tint; e.xi = L.x; }
  else e.name = D.pre + (GM.dg === 'well' ? ['', '荒ぶる', '真・', '真・'][Math.min(3, lap)] : lap ? '真・' : '') + e.T.n;
}

// ----- 当てる -----
function dealt(e, mul, o = {}) {
  if (e.dead || e.born > 0) return;
  const s = P.st; let d = (o.skill ? s.base * (1 + s.skill / 100) : s.hit) * mul * rnd(0.92, 1.08);
  if (P.asura > 0) d *= 1 + (40 + (S.sk.asura || 1) * 5) / 100;
  if (P.buff && P.buff.k === 'might') d *= 1.5;
  if (s.leg.oni && P.hp < P.max * 0.4) d *= 1 + 0.6 * s.leg.oni;
  if (e.frz > 0 && s.leg.yuki) d *= 1 + 0.8 * s.leg.yuki;
  if (e.af.includes('stone')) d *= 0.8;
  const cr = Math.random() * 100 < s.critC || (P.sure > 0 && !o.skill); if (cr) d *= 1 + s.critD / 100;
  const el = o.el;
  if (!o.noEl) { // 属性の追加分
    const add = d * (s.fire + s.ice + s.volt) / 100; d += add;
    if (s.fire && Math.random() < 0.3) { e.burn = 3; e.burnD = Math.max(e.burnD, d * 0.12 + s.base * s.fire / 100 * 0.5); }
    if (s.ice && Math.random() < 0.35) e.chill = 2.5;
    if (s.volt && Math.random() < 0.18) bolt(e, 2, s.base * 0.5);
  }
  if (el === 'fire') { e.burn = 3; e.burnD = Math.max(e.burnD, s.base * 0.35); }
  if (el === 'ice') e.chill = 3;
  const lee = s.leech + (P.asura > 0 ? 3 : 0); if (lee) heal(Math.min(d, e.hp) * lee / 100, 1);
  hurtMob(e, d, { cr, el, kx: o.kx, ky: o.ky });
  if (o.ki !== 0) P.ki = Math.min(100, P.ki + (o.ki || 0));
  if (cr && !o.skill && s.leg.raiju && !o.noProc) bolt(e, 3, s.hit * 0.8 * s.leg.raiju);
  return cr;
}
function hurtMob(e, d, o = {}) {
  if (e.dead) return; e.hp -= d; e.flash = 0.09; if (e.st === 'idle') wake(e);
  const k = e.T.heavy ? 0.12 : e.elite ? 0.4 : 1; if (o.kx) { e.kx += o.kx * k; e.ky += o.ky * k; }
  if (S.opt.dmgNum && !o.dot) text(e.x, e.y - e.r * 2.6 * e.sc, fmt(d) + (o.cr ? '!' : ''), o.cr ? '#ffd84a' : o.el === 'fire' ? '#ff9a5a' : o.el === 'ice' ? '#a8e4ff' : o.el === 'volt' ? '#fff07a' : '#fff', o.cr ? 23 : 15, { crit: o.cr });
  if (o.cr) { hitstop(0.035); shake(2.5); Snd.play('crit'); } else if (!o.dot) Snd.play('hit');
  if (!o.dot) burst(e.x, e.y - e.r, o.cr ? 7 : 3, [e.T.ink, '#fff'], 170);
  if (e.hp <= 0) kill(e);
}
function kill(e) {
  e.dead = 1; GM.kills++; S.kills++; GM.streak++; GM.streakT = 3.2; S.best = Math.max(S.best, GM.streak);
  zones = zones.filter(z => z.src !== e);
  Snd.play('kill'); burst(e.x, e.y, e.boss ? 70 : e.elite ? 26 : 11, [e.T.ink, e.T.ink, '#241a2c', '#fff'], e.boss ? 420 : 230, { life: rnd(0.4, 0.8) });
  ring(e.x, e.y - 10, e.r * 2.2, e.T.ink); decal(e.x, e.y, '#1a1020', e.r * 1.3);
  for (let i = 0; i < (e.boss ? 14 : 2); i++) part({ k: 'soul', x: e.x, y: e.y, z: 14, vx: rnd(-70, 70), vy: rnd(-50, 50), life: 1.3, r: 3.2, c: '#bfe9ff', dr: 0.97 });
  P.potK++; if (P.potK >= 12) { P.potK = 0; if (P.pot < potMax()) { P.pot++; text(P.x, P.y - 60, '薬 +1', '#7dffb0', 14); } }
  P.ki = Math.min(100, P.ki + 3);
  gainXp(EXP(GM.pw) * e.T.xp * (e.elite ? 5 : 1) * (1 + Math.min(50, GM.streak) / 100));
  drops(e); if (!e.summoned) reqHit('kill', e);
  if (P.st.leg.chizome && Math.random() < 0.3 * P.st.leg.chizome) boom(e.x, e.y, 95, 1.1, 'blood');
  if (e.af.includes('blaze')) zones.push({ sh: 'circle', x: e.x, y: e.y, r: 105, t: 0, dl: 0.9, dmg: e.dmg * 1.5, fx: 'fire' });
  if (e.boss) { hitstop(0.25); shake(14); Snd.play('boom'); GM.bossE = null; Snd.music(GM.fl.z.music); const bk = bossKey(), first = !S.bosses[bk]; if (GM.dg !== 'mayoi') S.bosses[bk] = 1; for (const m of mobs) if (!m.dead && m !== e) hurtMob(m, m.hp + 1); shots = []; zones = []; const r = GM.fl.exit, X = (r.x + r.w / 2) * TS, Y = (r.y + r.h / 2) * TS;
    if (e.last) { props.push({ k: 'well', x: X, y: Y, r: 34, use: 'up', lb: '地上へ戻る', lit: 1 }); UI.banner(e.name + ' を討ち取った', DUNS[GM.dg].n + ' 踏破'); cleared(e.last); }
    else { props.push({ k: 'well', x: X, y: Y, r: 34, use: 'down', lb: `地下 ${GM.d + 1} 階へ下りる`, lit: 1 }); UI.banner(e.name + ' を討ち取った', '井戸が開いた'); const sc = GM.dg + GM.d; if (first && SCENES[sc]) setTimeout(() => talk(sc), 1600); }
    reqHit('boss'); save(); }
  if (e.cursed) { GM.curse.n--; if (GM.curse.n <= 0) { const p = GM.curse.p; p.k = 'chestO'; for (let i = 0; i < 4; i++) dropItem(p.x, p.y, rollItem(ilNow() + 1, { rar: i === 0 ? (Math.random() < 0.22 ? 3 : 2) : undefined, bonus: 1.5, mf: P.st.mf })); dropGold(p.x, p.y, 12, 3); GM.curse = null; UI.banner('封印の箱が開いた', ''); } }
}
function gainXp(x) {
  S.xp += x; let up = 0; while (S.xp >= NEED(S.lvl)) { S.xp -= NEED(S.lvl); S.lvl++; S.sp++; up++; }
  if (up) { refresh(); P.hp = P.max; Snd.play('level'); ring(P.x, P.y - 20, 150, '#ffe9a0', { life: 0.7 }); burst(P.x, P.y, 34, ['#ffe9a0', '#ffb84a', '#fff'], 260); const nw = Object.keys(SKILLS).find(k => SKILLS[k].lv === S.lvl); UI.toast(`段位 ${S.lvl} に上がった。技の点 +${up}` + (nw ? `。「${SKILLS[nw].n}」を覚えられる` : ''), '#ffe08a'); for (const e of mobs) { const a = Math.hypot(e.x - P.x, e.y - P.y); if (a < 170 && !e.dead) { const g = Math.atan2(e.y - P.y, e.x - P.x); if (!e.T.heavy) { e.kx += Math.cos(g) * 420; e.ky += Math.sin(g) * 420; } } } }
}
// ----- 落とし物 -----
function dropGold(x, y, n, mul = 1) { for (let i = 0; i < n; i++) loot.push({ k: 'gold', v: Math.max(1, Math.round(rnd(2, 5) * mul * Math.pow(1.12, GM.pw - 1) * (1 + P.st.gf / 100))), x, y, vx: rnd(-130, 130), vy: rnd(-110, 110), z: 10, vz: rnd(140, 250), t: 0 }); }
function dropItem(x, y, it) { loot.push({ k: 'item', it, x, y, vx: rnd(-95, 95), vy: rnd(-80, 80), z: 12, vz: rnd(200, 280), t: 0 }); Snd.play('drop' + Math.min(3, it.rar)); if (it.rar >= 3) { UI.toast(`${RAR[it.rar].n}「${it.n}」が落ちた`, RAR[it.rar].c); shake(5); } }
function drops(e) {
  const il = ilNow() + (e.elite || e.boss ? 1 : 0), o = { mf: P.st.mf };
  if (e.boss) { dropGold(e.x, e.y, 26, 4); const first = !S.bosses[bossKey()]; for (let i = 0; i < 5; i++) dropItem(e.x, e.y, rollItem(il + 1, { mf: P.st.mf, bonus: 1, rar: i === 0 ? (first || Math.random() < 0.4 ? 3 : 2) : i === 1 ? 2 : undefined })); loot.push({ k: 'shard', v: 12 + ilNow(), x: e.x, y: e.y, vx: 40, vy: 60, z: 10, vz: 200, t: 0 }); return; }
  if (e.elite) { dropGold(e.x, e.y, 7, 2.5); for (let i = ri(1, 2); i > 0; i--) dropItem(e.x, e.y, rollItem(il, { mf: o.mf, bonus: 0.9, rar: i === 1 && Math.random() < 0.35 ? 2 : undefined })); return; }
  if (e.summoned) return;
  if (Math.random() < 0.34) dropGold(e.x, e.y, ri(1, 3)); if (Math.random() < 0.095) dropItem(e.x, e.y, rollItem(il, o)); if (Math.random() < 0.025) loot.push({ k: 'heart', x: e.x, y: e.y, vx: 0, vy: 0, z: 10, vz: 180, t: 0 });
}
function take(l) {
  if (l.k === 'gold') { S.gold += l.v; Snd.play('coin'); return true; }
  if (l.k === 'shard') { S.shard += l.v; text(P.x, P.y - 50, `玉鋼 +${l.v}`, '#a8e4ff', 14); Snd.play('coin'); return true; }
  if (l.k === 'heart') { heal(P.max * 0.15); Snd.play('pot'); return true; }
  const it = l.it;
  if (!S.eq[it.slot]) { S.eq[it.slot] = it; refresh(); Snd.play('equip'); UI.toast(`${it.n} を身につけた`, RAR[it.rar].c); return true; }
  if (it.rar < S.opt.auto && weak(it)) { const v = salvage(it); S.shard += v.shard; S.gold += v.gold; text(P.x, P.y - 50, `玉鋼 +${v.shard}`, '#a8e4ff', 13); return true; }
  if (S.bag.length >= BAG && it.rar > 1 && S.box.length < BOX) { S.box.push(it); Snd.play('ui'); UI.toast(`持ち物がいっぱい。${it.n} は倉庫へ送った`, RAR[it.rar].c); return true; }
  if (S.bag.length >= BAG) { if (!GM.fullT || GM.t - GM.fullT > 4) { GM.fullT = GM.t; UI.toast('持ち物がいっぱい。分解して空けられる', '#ff9a8a'); } return false; }
  it.nw = 1; S.bag.push(it); Snd.play('ui'); UI.pick(it); return true;
}
function heal(v, quiet) { const b = P.hp; P.hp = Math.min(P.max, P.hp + v); if (!quiet && P.hp - b >= 1) text(P.x, P.y - 56, '+' + fmt(P.hp - b), '#7dffb0', 17); }
// ----- 受ける -----
function hurtP(d, src, o = {}) {
  if (P.inv > 0 || P.dash > 0 || P.dead || GM.state !== 'play') return false;
  d *= (1 - P.st.red) * rnd(0.9, 1.1); if (P.buff && P.buff.k === 'guard') d *= 0.6; if (S.bless && S.bless.k === 'guard') d *= 0.85; if (P.whirl > 0) d *= 0.6;
  P.hp -= d; P.inv = 0.38; P.flash = 0.16; GM.hurt = 1; text(P.x, P.y - 50, fmt(d), '#ff6a6a', 18); Snd.play('hurt'); shake(5); burst(P.x, P.y, 6, '#ff5a5a', 160);
  if (src && !src.dead && P.st.thorn) hurtMob(src, P.st.thorn * 1.5, {});
  if (src && src.af && src.af.includes('drain')) { src.hp = Math.min(src.max, src.hp + src.max * 0.06); beams.push({ x0: P.x, y0: P.y - 20, x1: src.x, y1: src.y - 20, c: '#ff5a9a', t: 0, life: 0.3 }); }
  if (o.slow || (src && src.af && src.af.includes('frost'))) P.slow = 1.4;
  if (P.st.leg.mukade) for (let i = 0; i < 12; i++) shoot({ x: P.x, y: P.y, a: i / 12 * TAU, v: 480, k: 'needle', mul: 0.8 * P.st.leg.mukade, life: 0.6, pierce: 2, skill: 1 });
  if (P.hp <= 0) {
    if (P.st.leg.hou && !GM.revived) { GM.revived = true; P.hp = P.max * 0.5; P.inv = 2; ring(P.x, P.y, 260, '#ffb84a', { life: 0.8 }); boom(P.x, P.y, 230, 4, 'fire'); UI.toast('鳳凰の羽織が燃え上がり、立ち上がった', '#ffb84a'); return true; }
    P.hp = 0; P.dead = 0.001; S.deaths++; const lost = Math.round(S.gold * 0.15); S.gold -= lost; GM.lost = lost; Snd.play('die'); shake(12); hitstop(0.3); save();
  }
  return true;
}
// ----- 攻撃の部品 -----
function cone(ang, range, arc, mul, o = {}) {
  let n = 0;
  for (const e of mobs) { if (e.dead) continue; const dx = e.x - P.x, dy = (e.y - P.y) * 1.12, d = Math.hypot(dx, dy); if (d > range + e.r) continue; if (d > e.r + 18 && Math.abs(adiff(Math.atan2(dy, dx), ang)) > arc / 2 + Math.asin(Math.min(1, e.r / d))) continue; const a = Math.atan2(dy, dx); dealt(e, mul, Object.assign({ kx: Math.cos(a) * (o.kb || 130), ky: Math.sin(a) * (o.kb || 130), ki: 5 }, o)); if (o.stun && !e.boss) e.stun = Math.max(e.stun, e.elite ? o.stun * 0.4 : o.stun); n++; }
  for (const p of props) if (p.brk && !p.dead) { const dx = p.x - P.x, dy = p.y - P.y, d = Math.hypot(dx, dy); if (d < range + 14 && (d < 34 || Math.abs(adiff(Math.atan2(dy, dx), ang)) < arc / 2 + 0.25)) smash(p); }
  return n;
}
function smash(p) { p.dead = 1; Snd.play('pot2'); burst(p.x, p.y, 10, p.k === 'pot' ? ['#9a5f3c', '#e8c890'] : ['#8a6238', '#c89a58'], 170); if (Math.random() < 0.55) dropGold(p.x, p.y, ri(1, 3)); if (Math.random() < 0.05) dropItem(p.x, p.y, rollItem(ilNow(), { mf: P.st.mf })); if (Math.random() < 0.05) loot.push({ k: 'heart', x: p.x, y: p.y, vx: 0, vy: 0, z: 10, vz: 180, t: 0 }); }
function boom(x, y, r, mul, el, o = {}) {
  r *= 1 + P.st.area / 200; Snd.play('boom'); shake(5); const c = el === 'ice' ? ['#dff6ff', '#8fd4ff'] : el === 'blood' ? ['#ff4a6a', '#a8203a'] : ['#fff0b0', '#ffa03c', '#ff5a2a'];
  ring(x, y, r, c[0], { life: 0.4 }); part({ k: 'flash', x, y, r: r * 1.3, c: c[1], life: 0.25 }); burst(x, y, 18, c, r * 2.6); if (el === 'fire') decal(x, y, '#120808', r * 0.5);
  for (const e of mobs) if (!e.dead && Math.hypot(e.x - x, e.y - y) < r + e.r) { const a = Math.atan2(e.y - y, e.x - x); dealt(e, mul, { skill: 1, el, kx: Math.cos(a) * 200, ky: Math.sin(a) * 200, ki: 0, ...o }); }
  for (const p of props) if (p.brk && !p.dead && Math.hypot(p.x - x, p.y - y) < r) smash(p);
}
let boltDepth = 0;
function bolt(from, n, dmg) {
  if (boltDepth > 1) return; boltDepth++; const hit = new Set([from]); let c = from; Snd.play('zap');
  for (let i = 0; i < n; i++) { let b = null, bd = 240; for (const e of mobs) if (!e.dead && !hit.has(e)) { const d = Math.hypot(e.x - c.x, e.y - c.y); if (d < bd) { bd = d; b = e; } } const t = i === 0 && !b ? from : b; if (!t) break; beams.push({ x0: c.x, y0: i || c !== t ? c.y - 16 : c.y - 260, x1: t.x, y1: t.y - 16, c: '#ffee7a', t: 0, life: 0.22, zig: 1 }); hurtMob(t, dmg * rnd(0.9, 1.1), { el: 'volt' }); hit.add(t); c = t; }
  boltDepth--;
}
function shoot(o) { shots.push(Object.assign({ own: 1, r: 9, t: 0, life: 1.1, pierce: 0, hit: new Set(), vx: Math.cos(o.a) * o.v, vy: Math.sin(o.a) * o.v }, o)); }
function near(x, y, r, vis) { let b = null, bd = r; for (const e of mobs) if (!e.dead && e.born <= 0) { const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < bd && (!vis || GM.fl.los(x, y, e.x, e.y))) { bd = d; b = e; } } return b; }

function swing() {
  const s = P.st, w = WT[s.w], c = P.combo, last = c === 2, ar = 1 + s.area / 100, a = P.aim;
  P.sl = { a, c, w: s.w, t: 0, ar, L: P.atkL || 0.4 };
  if (w.proj) {
    if (s.w === 'yumi') { Snd.play('bow'); const y = s.leg.yata, n = y ? 3 : 1; for (let i = 0; i < n; i++) shoot({ x: P.x, y: P.y, a: a + (i - (n - 1) / 2) * 0.16, v: 760, k: 'arrow', mul: (last ? 1.5 : 1) * (y ? 0.62 * y : 1), life: 0.8, pierce: (y ? 3 : 1) + (last ? 1 : 0), ki: 5 }); }
    else { Snd.play('card'); const n = last ? 3 : 1; for (let i = 0; i < n; i++) shoot({ x: P.x, y: P.y, a: a + (i - (n - 1) / 2) * 0.4, v: 430, k: 'card', mul: last ? 0.6 : 1, life: 1.2, home: 5.5, splash: 58 * ar, split: s.leg.senmai ? 3 : 0, ki: 5 }); }
    return;
  }
  Snd.play(s.w === 'odachi' ? 'heavy' : s.w === 'yari' ? 'stab' : 'slash');
  const m = last ? 1.5 : 1, R = w.range * ar * (last ? 1.15 : 1), n = cone(a, R, w.arc * (last && s.w !== 'yari' ? 1.25 : 1), m, { kb: s.w === 'odachi' ? 260 : last ? 260 : 120, stun: s.w === 'odachi' && last ? 0.9 : 0 });
  if (n) { hitstop(s.w === 'odachi' ? 0.05 : 0.022); shake(s.w === 'odachi' ? 4 : 1.4); }
  if (s.w === 'katana') for (const q of shots) if (!q.own && !q.dead && Math.hypot(q.x - P.x, q.y - P.y) < R + 12 && Math.abs(adiff(Math.atan2(q.y - P.y, q.x - P.x), a)) < w.arc / 2) { q.dead = 1; burst(q.x, q.y, 6, ['#fff', '#9fe8ff'], 160); P.ki = Math.min(100, P.ki + 4); }
  if (last && s.leg.homura) shoot({ x: P.x, y: P.y, a, v: 520, k: 'wave', mul: 1.5 * s.leg.homura, life: 0.6, pierce: 99, r: 38, el: 'fire', skill: 1 });
  if (last && s.leg.yama) for (let i = 1; i <= 5; i++) fires.push({ k: 'quake', x: P.x + Math.cos(a) * i * 62, y: P.y + Math.sin(a) * i * 62, dl: i * 0.06, life: i * 0.06 + 0.02, mul: 1.7 * s.leg.yama, r: 60 });
}
// ----- 技 -----
function cast(i) {
  const k = S.bar[i]; if (!k || !S.sk[k] || GM.d === 0) return; const K = SKILLS[k], l = S.sk[k], s = P.st;
  if (P.cds[i] > 0) return; if (P.ki < K.ki) { if (GM.t - (P.noT || 0) > 0.6) { P.noT = GM.t; Snd.play('no'); text(P.x, P.y - 56, '気が足りない', '#9fc8ff', 13); } return; }
  P.ki -= K.ki; P.cds[i] = P.cdM = K.cd * (1 - s.cdr / 100); P.cdMax = P.cdMax || []; P.cdMax[i] = P.cds[i]; const a = P.aim;
  if (k === 'whirl') { P.whirl = 1.2; P.whN = 0; }
  if (k === 'fire') { const n = s.leg.hinezu ? 3 : 1; for (let j = 0; j < n; j++) shoot({ x: P.x, y: P.y, a: a + (j - (n - 1) / 2) * 0.3, v: 430, k: 'wheel', life: 1.1, r: 18, boom: 100, mul: (2.3 + l * 0.38) * (n > 1 ? 0.6 * s.leg.hinezu : 1), el: 'fire', skill: 1 }); Snd.play('dash'); }
  if (k === 'frost') { const R = 175 * (1 + s.area / 100); Snd.play('ice'); ring(P.x, P.y, R, '#dff6ff', { life: 0.5 }); shake(4); for (let j = 0; j < 46; j++) { const g = rnd(TAU), v = rnd(R); part({ k: 'shardi', x: P.x + Math.cos(g) * v, y: P.y + Math.sin(g) * v * 0.9, r: rnd(5, 13), c: '#c8efff', life: rnd(0.5, 1) }); } for (const e of mobs) if (!e.dead && Math.hypot(e.x - P.x, e.y - P.y) < R + e.r) { dealt(e, 1.4 + l * 0.26, { skill: 1, el: 'ice', ki: 0 }); e.frz = Math.max(e.frz, (1.6 + l * 0.1) * (e.boss ? 0.25 : e.elite ? 0.6 : 1)); if (e.st === 'wind' && !e.boss) { e.st = 'chase'; e.cd = 0.8; zones = zones.filter(z => z.src !== e); } } for (const q of shots) if (!q.own && Math.hypot(q.x - P.x, q.y - P.y) < R) q.dead = 1; }
  if (k === 'volt') { let c = { x: P.x, y: P.y }, n = 4 + (l >> 1) + (s.leg.raiko ? Math.round(5 * s.leg.raiko) : 0), hit = new Set(); Snd.play('zap'); shake(3); for (let j = 0; j < n; j++) { let b = null, bd = j ? 260 : 440; for (const e of mobs) if (!e.dead && !hit.has(e)) { let d = Math.hypot(e.x - c.x, e.y - c.y); if (!j) d += Math.abs(adiff(Math.atan2(e.y - P.y, e.x - P.x), a)) * 160; if (d < bd) { bd = d; b = e; } } if (!b) { if (!j) beams.push({ x0: P.x, y0: P.y - 24, x1: P.x + Math.cos(a) * 260, y1: P.y + Math.sin(a) * 260, c: '#ffee7a', t: 0, life: 0.2, zig: 1 }); break; } beams.push({ x0: c.x, y0: c.y - 20, x1: b.x, y1: b.y - 18, c: '#ffee7a', t: 0, life: 0.3, zig: 1, w: 5 }); hit.add(b); dealt(b, 1.9 + l * 0.32, { skill: 1, el: 'volt', ki: 0 }); if (!b.boss) b.stun = Math.max(b.stun, 0.4); c = b; } }
  if (k === 'shadow') { const x0 = P.x, y0 = P.y; let L = 0; while (L < 270 && !GM.fl.move(P, Math.cos(a) * 10, Math.sin(a) * 10)) L += 10; P.inv = Math.max(P.inv, 0.35); Snd.play('dash'); Snd.play('heavy'); for (let j = 0; j < 8; j++) part({ k: 'ghost', x: lerp(x0, P.x, j / 8), y: lerp(y0, P.y, j / 8), face: P.face, life: 0.25 + j * 0.03 }); beams.push({ x0, y0: y0 - 18, x1: P.x, y1: P.y - 18, c: '#c79bff', t: 0, life: 0.35, w: 16 }); const dx = P.x - x0, dy = P.y - y0, D = Math.hypot(dx, dy) || 1; for (const e of mobs) if (!e.dead) { const t = clamp(((e.x - x0) * dx + (e.y - y0) * dy) / (D * D), 0, 1); if (Math.hypot(e.x - x0 - dx * t, e.y - y0 - dy * t) < 52 + e.r) dealt(e, 2.8 + l * 0.45, { skill: 1, ki: 0 }); } hitstop(0.05); }
  if (k === 'clone') { const n = 2 + (s.leg.futago ? Math.round(2 * s.leg.futago) : 0); for (let j = 0; j < n; j++) { clones.push({ x: P.x + Math.cos(j / n * TAU) * 40, y: P.y + Math.sin(j / n * TAU) * 40, r: 12, life: 9, cd: 0.2 + j * 0.1, ph: j / n, face: 1, l }); burst(P.x, P.y, 8, '#b0a4ff', 140); } Snd.play('dash'); }
  if (k === 'rain') { let x = inp.aimX, y = inp.aimY; const d = Math.hypot(x - P.x, y - P.y); if (d > 380) { x = P.x + (x - P.x) / d * 380; y = P.y + (y - P.y) / d * 380; } for (let j = 0; j < 14; j++) { const g = rnd(TAU), v = Math.sqrt(Math.random()) * 125 * (1 + s.area / 100); fires.push({ k: 'sword', x: x + Math.cos(g) * v, y: y + Math.sin(g) * v * 0.85, dl: 0.18 + j * 0.075, life: 0.6 + j * 0.075, mul: 1.3 + l * 0.21, r: 52 }); } }
  if (k === 'asura') { P.asura = 10; Snd.play('boss'); ring(P.x, P.y, 200, '#ff5a5a', { life: 0.6 }); burst(P.x, P.y, 40, ['#ff5a5a', '#ffb04a'], 320); shake(7); }
}
// ===== 更新 =====
function update(dt) {
  GM.t += dt; GM.floorT += dt; if (GM.fade > 0) GM.fade -= dt * 1.8; GM.shake *= Math.pow(0.002, dt); if (GM.hurt > 0) GM.hurt -= dt * 3; GM.streakT -= dt; if (GM.streakT <= 0) GM.streak = 0;
  if (P.dead) { P.dead += dt; if (P.dead > 1.4 && GM.state === 'play') { GM.state = 'dead'; UI.dead(); } fx(dt); return; }
  if (GM.leave) { GM.leave.t -= dt; P.inv = 1; if (GM.leave.t <= 0) { const { d, dg } = GM.leave; GM.leave = null; enter(d, dg || GM.dg); } fx(dt); return; }
  GM.flowT -= dt; if (GM.flowT <= 0) { GM.flowT = 0.25; GM.flow = GM.fl.flow(Math.floor(P.x / TS), Math.floor(P.y / TS), 26); if (GM.fl.reveal(P.x, P.y)) GM.mapDirty = true; }
  player(dt); const act = mobs.filter(e => Math.abs(e.x - P.x) < 1100 && Math.abs(e.y - P.y) < 900); for (const e of act) mob(e, dt, act); mobs = mobs.filter(e => !e.dead);
  proj(dt); zon(dt); lingering(dt); clon(dt); items(dt); fx(dt); usable();
}
function player(dt) {
  const s = P.st; let sp = 205 * (1 + s.ms / 100); if (P.buff) { P.buff.t -= dt; if (P.buff.k === 'swift') sp *= 1.3; if (P.buff.t <= 0) P.buff = null; } if (P.slow > 0) { P.slow -= dt; sp *= 0.6; }
  for (const k of ['inv', 'flash', 'asura', 'sure', 'comboT', 'dashCd']) if (P[k] > 0) P[k] -= dt; for (let i = 0; i < 4; i++) if (P.cds[i] > 0) P.cds[i] -= dt;
  if (P.dashCd <= 0) P.dashN = s.leg.kitsune ? 2 : 1;
  P.ki = Math.min(100, P.ki + dt * 4); if (s.regen) heal(s.regen * dt, 1);
  let ml = Math.hypot(inp.mx, inp.my), mx = inp.mx, my = inp.my; if (ml > 1) { mx /= ml; my /= ml; ml = 1; }
  // 狙い
  if (inp.mode === 'mouse') P.aim = Math.atan2(inp.aimY - P.y + 18, inp.aimX - P.x);
  else { const e = inp.stick ? null : near(P.x, P.y, WT[s.w].proj ? 480 : 330, 1); if (inp.stick) P.aim = inp.aim; else if (e) P.aim = Math.atan2(e.y - P.y, e.x - P.x); else if (ml > 0.2) P.aim = Math.atan2(my, mx); const r = e ? Math.hypot(e.x - P.x, e.y - P.y) : 200; inp.aimX = P.x + Math.cos(P.aim) * r; inp.aimY = P.y + Math.sin(P.aim) * r; }
  if (inp.dash > 0) { inp.dash = inp.dash === 1 ? 0.18 : inp.dash - dt; if (P.dashN > 0 && P.dash <= 0) { inp.dash = 0; P.dashN--; P.dash = 0.17; P.dashCd = 0.75; P.da = ml > 0.2 ? Math.atan2(my, mx) : P.aim; P.inv = Math.max(P.inv, 0.26); Snd.play('dash'); if (s.leg.kage) P.sure = 2 * s.leg.kage; for (const e of mobs) if (e.st === 'wind' && !e.dead && Math.hypot(e.x - P.x, e.y - P.y) < 130 && e.t < 0.16 && !P.jus) { P.jus = 1; } if (P.jus) { P.ki = Math.min(100, P.ki + 15); text(P.x, P.y - 62, '見切り', '#9fe8ff', 18); GM.slow = 0.35; P.jus = 0; } } }
  if (P.dash > 0) { P.dash -= dt; GM.fl.move(P, Math.cos(P.da) * 690 * dt, Math.sin(P.da) * 690 * dt); if (Math.random() < 0.7) part({ k: 'ghost', x: P.x, y: P.y, face: P.face, life: 0.22 }); if (s.leg.idaten && GM.d) { P.trail = (P.trail || 0) - dt; if (P.trail <= 0) { P.trail = 0.035; fires.push({ k: 'fire', x: P.x, y: P.y, dl: 0, life: 2.2, r: 34, mul: 0.35 * s.leg.idaten, tick: 0 }); } } }
  else { if (P.atk > 0 && !WT[s.w].proj) sp *= 0.62; else if (P.atk > 0) sp *= 0.78; if (P.whirl > 0) sp *= 1.1; P.vx = lerp(P.vx, mx * sp, 1 - Math.pow(0.00001, dt)); P.vy = lerp(P.vy, my * sp, 1 - Math.pow(0.00001, dt)); GM.fl.move(P, P.vx * dt, P.vy * dt); }
  P.run = ml > 0.15 || P.dash > 0; P.ph += dt * (P.run ? 2.1 * (sp / 205) : 0.5);
  if (Math.abs(Math.cos(P.aim)) > 0.12) P.face = Math.cos(P.aim) > 0 ? 1 : -1; P.back = Math.sin(P.aim) < -0.62;
  if (P.run && P.dash <= 0 && Math.random() < dt * 7) part({ x: P.x, y: P.y, vx: -P.vx * 0.1, vy: -8, r: rnd(3, 6), c: 'rgba(200,200,210,.35)', life: 0.4, k: 'puff' });
  // 技・薬
  for (let i = 0; i < 4; i++) { if (inp.sk[i] || inp.tap[i] > 0) { const b = P.cds[i]; cast(i); if (P.cds[i] > b) inp.tap[i] = 0; } if (inp.tap[i] > 0) inp.tap[i] -= dt; } if (inp.atkT > 0) inp.atkT -= dt; if (inp.pot) { inp.pot = 0; if (P.pot > 0 && P.hp < P.max) { P.pot--; heal(P.max * potPct()); Snd.play('pot'); burst(P.x, P.y, 16, ['#7dffb0', '#d8ffe8'], 130); } else Snd.play('no'); }
  if (P.whirl > 0) { P.whirl -= dt; const n = Math.floor((1.2 - P.whirl) / 0.15); if (n > P.whN) { P.whN = n; const L = S.sk.whirl, tt = s.leg.tatsu, R = 112 * (1 + s.area / 100) * (tt ? 1 + 0.4 * tt : 1); Snd.play('slash'); cone(0, R, 7, 0.6 + L * 0.09, { skill: 1, kb: tt ? -150 : 60, ki: 0 }); P.whR = R; for (const q of shots) if (!q.own && Math.hypot(q.x - P.x, q.y - P.y) < R) q.dead = 1; } P.atk = 0; return; }
  // 通常攻撃
  if (P.sl) { P.sl.t += dt; if (P.sl.t > 0.2) P.sl = null; }
  if (P.atk > 0) { P.atk -= dt; if (!P.done && P.atk < P.atkL * 0.72) { P.done = 1; swing(); P.sure = 0; P.combo = (P.combo + 1) % 3; P.comboT = 0.9; } }
  else if ((inp.atk || inp.atkT > 0 || (inp.mode === 'touch' && S.opt.aa && near(P.x, P.y, WT[s.w].proj ? 440 : WT[s.w].range, 1))) && P.dash <= 0 && GM.d) { if (P.comboT <= 0) P.combo = 0; P.atkL = P.atk = 1 / (s.spd * (P.asura > 0 ? 1.3 : 1)); P.done = 0; }
}
// ----- 敵 -----
function wake(e) { if (e.st !== 'idle') return; e.st = 'chase'; for (const o of mobs) if (o.room === e.room && o.st === 'idle' && Math.hypot(o.x - e.x, o.y - e.y) < 420) { o.st = 'chase'; o.cd = rnd(0.3, 1.2); } }
const WIND = { swipe: 0.42, shot3: 0.5, boom: 0.5, leap: 0.55, charge: 0.6, fire: 0.55, slam: 0.85, web: 0.5, fan: 0.6, ring: 0.8, summon: 0.8, blink: 0.35, rainE: 0.6 };
function begin(e, act) {
  const f = (e.boss && e.hp < e.max * 0.5 ? 0.78 : 1), w = WIND[act] * f, a = Math.atan2(P.y - e.y, P.x - e.x), B = e.sc; e.st = 'wind'; e.t = e.tw = w; e.act = act; e.a = a; if (Math.abs(Math.cos(a)) > 0.1) e.face = Math.cos(a) > 0 ? 1 : -1;
  const z = o => zones.push(Object.assign({ src: e, x: e.x, y: e.y, t: 0, dl: w, dmg: e.dmg }, o));
  if (act === 'swipe') z({ sh: 'cone', r: (e.boss ? 150 : 66) * B, a, arc: e.boss ? 2.2 : 1.7 });
  if (act === 'slam') z({ sh: 'circle', r: (e.boss ? 185 : 105) * B, dmg: e.dmg * 1.35, fx: 'slam' });
  if (act === 'boom') z({ sh: 'circle', r: 74 * B, dmg: e.dmg * 1.2, fx: 'blue', self: 1 });
  if (act === 'leap') { const d = Math.min(Math.hypot(P.x - e.x, P.y - e.y), e.boss ? 520 : 260); let tx = e.x + Math.cos(a) * d, ty = e.y + Math.sin(a) * d; if (GM.fl.solid(tx, ty)) { tx = P.x; ty = P.y; } e.jx = tx; e.jy = ty; z({ sh: 'circle', x: tx, y: ty, r: (e.boss ? 130 : 52) * B, dl: w + 0.42, dmg: e.dmg * 1.2, fx: 'slam' }); }
  if (act === 'charge') { const L = e.boss ? 460 : 250; e.L = L; z({ sh: 'line', a, len: L, wd: e.r * 2 + 10, dmg: 0 }); }
  if (e.boss) Snd.play('warn');
}
function fire(e) {
  const a = Math.atan2(P.y - e.y, P.x - e.x), hard = e.boss && e.hp < e.max * 0.5, es = (g, v, k, o = {}) => shots.push(Object.assign({ own: 0, src: e, x: e.x + Math.cos(g) * e.r, y: e.y + Math.sin(g) * e.r, vx: Math.cos(g) * v, vy: Math.sin(g) * v, k, r: 9, t: 0, life: 3, dmg: e.dmg * 0.85 }, o));
  e.st = 'rec'; e.t = 0.35; e.cd = e.T.cd * rnd(0.8, 1.25) * (hard ? 0.7 : 1);
  switch (e.act) {
    case 'shot3': for (const q of [-0.22, 0, 0.22]) es(a + q, 235, 'water'); break;
    case 'fire': es(a, 250, 'ember', { r: 12 }); if (GM.pw > 8) es(a + 0.3, 220, 'ember', { r: 10 }), es(a - 0.3, 220, 'ember', { r: 10 }); break;
    case 'web': es(a, 270, 'web', { r: 14, slow: 1 }); break;
    case 'fan': { const n = hard ? 11 : 7; for (let i = 0; i < n; i++) es(a + (i - (n - 1) / 2) * 0.17, 250, e.k === 'gama' ? 'water' : 'ember', { r: 11 }); break; }
    case 'ring': { const n = hard ? 22 : 15, o = rnd(1); for (let i = 0; i < n; i++) es(o + i / n * TAU, 175, 'ember', { r: 10, life: 4 }); if (hard) for (let i = 0; i < n; i++) es(o + (i + 0.5) / n * TAU, 125, 'ember', { r: 10, life: 4 }); break; }
    case 'summon': { const n = 3 + (hard ? 2 : 0); if (mobs.length < 14) for (let i = 0; i < n; i++) { const g = rnd(TAU), x = e.x + Math.cos(g) * 130, y = e.y + Math.sin(g) * 110; if (GM.fl.solid(x, y)) continue; const m = addMob(e.k === 'gama' ? 'kappa' : 'kooni', x, y, e.room); m.max = m.hp *= 0.6; m.st = 'chase'; m.born = 0.5; m.summoned = 1; } break; }
    case 'blink': { burst(e.x, e.y, 20, ['#fff0d4', '#ff8a4a'], 200); for (let i = 0; i < 20; i++) { const g = rnd(TAU), x = P.x + Math.cos(g) * 210, y = P.y + Math.sin(g) * 180; if (!GM.fl.solid(x, y) && !GM.fl.solid(x + 40, y) && !GM.fl.solid(x - 40, y) && !GM.fl.solid(x, y + 30) && !GM.fl.solid(x, y - 30)) { e.x = x; e.y = y; break; } } burst(e.x, e.y, 20, ['#fff0d4', '#ff8a4a'], 200); e.cd = 0.15; break; }
    case 'rainE': { const n = hard ? 11 : 7; for (let i = 0; i < n; i++) zones.push({ src: e, sh: 'circle', x: P.x + (i ? rnd(-220, 220) : 0), y: P.y + (i ? rnd(-180, 180) : 0), r: 62, t: -i * 0.13, dl: 0.85, dmg: e.dmg, fx: 'fire' }); break; }
    case 'leap': e.st = 'air'; e.t = 0.42; e.x0 = e.x; e.y0 = e.y; return;
    case 'charge': e.st = 'rush'; e.t = e.L / (e.boss ? 640 : 520); Snd.play('dash'); return;
    case 'boom': if (!e.dead) { e.summoned = 1; kill(e); } return;
  }
  if (['shot3', 'fire', 'web', 'fan', 'ring'].includes(e.act)) Snd.play('card');
}
function mob(e, dt, act) {
  if (e.dead) return; if (e.born > 0) { e.born -= dt; return; } if (e.flash > 0) e.flash -= dt;
  if (e.burn > 0) { e.burn -= dt; e.bt = (e.bt || 0) - dt; if (Math.random() < dt * 14) part({ x: e.x + rnd(-e.r, e.r), y: e.y, z: rnd(10, 30), vz: 50, r: rnd(2, 4), c: pick(['#ffb04a', '#ff6a2a']), life: 0.4, add: 1 }); if (e.bt <= 0) { e.bt = 0.5; hurtMob(e, e.burnD * 0.5, { dot: 1 }); if (e.dead) return; } } else e.burnD = 0;
  if (e.chill > 0) e.chill -= dt; e.kx *= Math.pow(0.0009, dt); e.ky *= Math.pow(0.0009, dt); if (Math.abs(e.kx) + Math.abs(e.ky) > 4) GM.fl.move(e, e.kx * dt, e.ky * dt);
  if (e.frz > 0) { e.frz -= dt; return; } if (e.stun > 0) { e.stun -= dt; if (e.st === 'wind' && !e.boss) { e.st = 'chase'; e.cd = 0.6; zones = zones.filter(z => z.src !== e); } if (e.st !== 'air' && e.st !== 'rush') return; }
  const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy), sl = e.chill > 0 ? 0.55 : 1, T = e.T; e.ph += dt * (e.st === 'chase' ? 1.7 * sl * e.spd / 105 : 0.7); e.cd -= dt * sl;
  switch (e.st) {
    case 'idle': if (d < 330 && GM.fl.los(e.x, e.y, P.x, P.y)) wake(e); break;
    case 'wind': e.t -= dt * (e.act === 'leap' || e.act === 'charge' || e.act === 'swipe' || e.act === 'slam' || e.act === 'boom' ? 1 : sl); if (e.t <= 0) fire(e); break;
    case 'air': { e.t -= dt; const k = clamp(1 - e.t / 0.42, 0, 1); e.x = lerp(e.x0, e.jx, k); e.y = lerp(e.y0, e.jy, k); e.z = Math.sin(k * Math.PI) * (e.boss ? 190 : 80); if (e.t <= 0) { e.z = 0; e.st = 'rec'; e.t = 0.4; if (e.boss && e.hp < e.max * 0.5 && !e.again) { e.again = 1; begin(e, 'leap'); } else e.again = 0; } break; }
    case 'rush': { e.t -= dt; const v = e.boss ? 640 : 520, w = GM.fl.move(e, Math.cos(e.a) * v * dt, Math.sin(e.a) * v * dt); if (d < e.r + 22) hurtP(e.dmg * 1.25, e); if (Math.random() < 0.5) part({ k: 'puff', x: e.x, y: e.y, r: 8, c: 'rgba(220,210,200,.4)', life: 0.35 }); if (e.t <= 0 || w) { e.st = 'rec'; e.t = 0.5; } break; }
    case 'rec': e.t -= dt; if (e.t <= 0) e.st = 'chase'; break;
    case 'chase': {
      const fl = GM.flow[Math.floor(e.y / TS) * GM.fl.w + Math.floor(e.x / TS)]; if (fl < 0 && d > 700) { e.st = 'idle'; break; }
      const los = d < 420 && GM.fl.los(e.x, e.y, P.x, P.y); if (Math.abs(dx) > 6) e.face = dx > 0 ? 1 : -1;
      if (e.cd <= 0 && (los || e.boss)) { const c = T.acts.filter(q => d < q[1] * (e.sc > 1 ? 1.2 : 1) + (q[0] === 'swipe' ? e.r * 0.4 : 0)); if (c.length) { let r = rnd(c.reduce((s, q) => s + q[2], 0)); for (const q of c) if ((r -= q[2]) <= 0) { begin(e, q[0]); break; } if (e.st === 'wind') break; } }
      let a; if (los) { a = Math.atan2(dy, dx); if (T.keep && d < T.keep * 0.75) a += Math.PI; else if (T.keep && d < T.keep * 1.15) a += Math.PI / 2 * (e.wob > 4.5 ? 1 : -1); } else a = GM.fl.step(GM.flow, e.x, e.y); if (a === null) a = Math.atan2(dy, dx);
      let vx = Math.cos(a), vy = Math.sin(a); if (!T.keep && d < e.r + 22) vx = vy = 0;
      for (const o of act) if (o !== e && !o.dead) { const x = e.x - o.x, y = e.y - o.y, q = x * x + y * y, m = (e.r + o.r) * 1.05; if (q < m * m && q > 0.01) { const l = Math.sqrt(q), f = (1 - l / m) * 1.7; vx += x / l * f; vy += y / l * f; } }
      if (T.fly) { vx += Math.cos(GM.t * 3 + e.wob) * 0.3; vy += Math.sin(GM.t * 2.6 + e.wob) * 0.3; } GM.fl.move(e, vx * e.spd * sl * dt, vy * e.spd * sl * dt);
    }
  }
}
function proj(dt) {
  for (const q of shots) {
    if (q.dead) continue; q.t += dt; if (q.t > q.life) { q.dead = 1; if (q.boom) boom(q.x, q.y, q.boom, q.mul, q.el); continue; }
    if (q.home) { const e = q.t > 0.06 && near(q.x, q.y, 260); if (e && !q.hit.has(e)) { const v = Math.hypot(q.vx, q.vy), a = Math.atan2(q.vy, q.vx), n = a + clamp(adiff(Math.atan2(e.y - q.y, e.x - q.x), a), -q.home * dt, q.home * dt); q.vx = Math.cos(n) * v; q.vy = Math.sin(n) * v; } }
    q.x += q.vx * dt; q.y += q.vy * dt;
    if (GM.fl.solid(q.x, q.y)) { q.dead = 1; if (q.boom) boom(q.x - q.vx * dt, q.y - q.vy * dt, q.boom, q.mul, q.el); else burst(q.x, q.y, 3, '#fff', 80); continue; }
    if (q.own) {
      for (const e of mobs) if (!e.dead && e.born <= 0 && !q.hit.has(e) && Math.hypot(e.x - q.x, e.y - q.y) < e.r + q.r) {
        q.hit.add(e); if (q.boom) { q.dead = 1; boom(q.x, q.y, q.boom, q.mul, q.el); break; }
        const a = Math.atan2(q.vy, q.vx); dealt(e, q.mul, { skill: q.skill, el: q.el, kx: Math.cos(a) * 120, ky: Math.sin(a) * 120, ki: q.ki || 0 });
        if (q.splash) { ring(q.x, q.y, q.splash, '#ffe9a0', { life: 0.25 }); for (const o of mobs) if (o !== e && !o.dead && Math.hypot(o.x - q.x, o.y - q.y) < q.splash + o.r) dealt(o, q.mul * 0.6, { skill: q.skill, ki: 1 }); if (q.split) for (let i = 0; i < 3; i++) shoot({ x: q.x, y: q.y, a: rnd(TAU), v: 380, k: 'card', mul: 0.45 * P.st.leg.senmai || 0.45, life: 0.8, home: 8, splash: 36, small: 1, hit: new Set([e]) }); }
        if (q.pierce-- <= 0) { q.dead = 1; break; }
      }
      if (!q.dead) for (const p of props) if (p.brk && !p.dead && Math.hypot(p.x - q.x, p.y - q.y) < 24) smash(p);
    } else if (Math.hypot(P.x - q.x, P.y - 6 - q.y) < q.r + 9 && P.dash <= 0) { if (hurtP(q.dmg, q.src, { slow: q.slow }) || P.inv > 0) q.dead = 1; burst(q.x, q.y, 5, '#fff', 90); }
  }
  shots = shots.filter(q => !q.dead);
}
function inZone(z, x, y, r) {
  const dx = x - z.x, dy = y - z.y, d = Math.hypot(dx, dy); if (z.sh === 'circle') return d < z.r + r * 0.4;
  if (z.sh === 'cone') return d < z.r + r * 0.4 && (d < 20 || Math.abs(adiff(Math.atan2(dy, dx), z.a)) < z.arc / 2 + 0.1); return false;
}
function zon(dt) {
  for (const z of zones) {
    z.t += dt; if (z.t < z.dl) continue; z.dead = 1; if (z.sh === 'line') continue; if (z.src && z.src.dead && !z.self) continue;
    if (inZone(z, P.x, P.y, P.r)) hurtP(z.dmg, z.src);
    if (z.fx === 'slam') { ring(z.x, z.y, z.r, '#ffe0b0', { life: 0.4 }); burst(z.x, z.y, 16, ['#c8b89a', '#8a7a68'], z.r * 2); shake(z.r > 120 ? 9 : 4); Snd.play('boom'); decal(z.x, z.y, '#120c10', z.r * 0.4); }
    else if (z.fx) { const c = z.fx === 'blue' ? ['#dff6ff', '#5ac8ff'] : ['#ffe0a0', '#ff7a2a']; part({ k: 'flash', x: z.x, y: z.y, r: z.r * 1.4, c: c[1], life: 0.25 }); ring(z.x, z.y, z.r, c[0]); burst(z.x, z.y, 14, c, z.r * 2.4); Snd.play('boom'); }
    else part({ k: 'claw', x: z.src.x, y: z.src.y, a: z.a, r: z.r, arc: z.arc, life: 0.16, c: '#ffd0c0' });
  }
  zones = zones.filter(z => !z.dead);
}
function lingering(dt) {
  for (const f of fires) {
    if (f.dl > 0) { f.dl -= dt; f.life -= dt; if (f.dl <= 0 && f.k !== 'fire') { if (f.k === 'sword') { Snd.play('stab'); burst(f.x, f.y, 6, ['#ffb0c8', '#fff'], 150); ring(f.x, f.y, f.r, '#ffb0c8', { life: 0.2 }); } else { burst(f.x, f.y, 12, ['#c8b89a', '#ffb04a'], 200); ring(f.x, f.y, f.r, '#ffc27a'); Snd.play('boom'); shake(4); decal(f.x, f.y, '#120c10', 24); } for (const e of mobs) if (!e.dead && Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) dealt(e, f.mul, { skill: 1, ki: 0 }); } continue; }
    f.life -= dt; if (f.k === 'fire') { f.tick -= dt; if (f.tick <= 0) { f.tick = 0.4; for (const e of mobs) if (!e.dead && Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) dealt(e, f.mul, { skill: 1, el: 'fire', ki: 0, noEl: 1 }); } if (Math.random() < dt * 9) part({ x: f.x + rnd(-14, 14), y: f.y + rnd(-6, 6), vz: 60, r: rnd(3, 6), c: pick(['#ffd06a', '#ff7a2a']), life: 0.45, add: 1 }); }
  }
  fires = fires.filter(f => f.life > 0);
}
function clon(dt) {
  for (const c of clones) { c.life -= dt; c.cd -= dt; c.ph += dt * 2; const e = near(c.x, c.y, 420, 1); let tx = P.x + Math.cos(c.ph) * 50, ty = P.y + Math.sin(c.ph) * 50; if (e) { tx = e.x; ty = e.y; } const d = Math.hypot(tx - c.x, ty - c.y), a = Math.atan2(ty - c.y, tx - c.x); if (d > (e ? e.r + 34 : 10)) GM.fl.move(c, Math.cos(a) * 290 * dt, Math.sin(a) * 290 * dt); c.face = Math.cos(a) > 0 ? 1 : -1; if (Math.hypot(c.x - P.x, c.y - P.y) > 620) { c.x = P.x; c.y = P.y; } if (e && d < e.r + 60 && c.cd <= 0) { c.cd = 0.38; dealt(e, 0.55 + c.l * 0.09, { skill: 1, kx: Math.cos(a) * 60, ky: Math.sin(a) * 60, ki: 1 }); part({ k: 'claw', x: c.x, y: c.y, a, r: 66, arc: 2, life: 0.15, c: '#cfc4ff' }); } }
  clones = clones.filter(c => c.life > 0);
}
function items(dt) {
  for (const l of loot) {
    l.t += dt; if (l.z > 0 || l.vz > 0) { l.vz -= 620 * dt; l.z += l.vz * dt; GM.fl.move(Object.assign(l, { r: 6 }), l.vx * dt, l.vy * dt); if (l.z <= 0) { l.z = 0; l.vz = l.vz < -90 ? -l.vz * 0.35 : 0; l.vx *= 0.4; l.vy *= 0.4; } }
    const d = Math.hypot(P.x - l.x, P.y - l.y); if (l.t > 0.45 && l.k !== 'item' && d < 130) { const v = 460 * dt; l.x += (P.x - l.x) / d * v; l.y += (P.y - l.y) / d * v; }
    if (l.t > 0.55 && d < (l.k === 'item' ? 64 : 30)) l.dead = take(l);
  }
  loot = loot.filter(l => !l.dead);
}
function fx(dt) {
  for (const p of parts) { p.t += dt; if (p.k === 'soul') { if (p.t > 0.35) { const d = Math.hypot(P.x - p.x, P.y - p.y) || 1; p.vx += (P.x - p.x) / d * 1500 * dt; p.vy += (P.y - p.y) / d * 1500 * dt; if (d < 18) p.t = 9; } } p.x += p.vx * dt; p.y += p.vy * dt; if (p.vz || p.g) { p.vz -= p.g * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.3; } } const q = Math.pow(p.dr, dt * 60); p.vx *= q; p.vy *= q; }
  parts = parts.filter(p => p.t < p.life); for (const t of texts) { t.t += dt; t.y -= 42 * dt * (1 - t.t / t.life * 0.6); t.x += t.vx * dt; } texts = texts.filter(t => t.t < t.life); for (const b of beams) b.t += dt; beams = beams.filter(b => b.t < b.life); for (const d of decals) d.t += dt;
}
function usable() {
  let b = null, bd = 96; for (const p of props) if (p.use && !p.dead && !p.used) { const d = Math.hypot(p.x - P.x, p.y + 10 - P.y) - (p.k === 'well' ? 14 : 0); if (d < bd) { bd = d; b = p; } } GM.near = b; if (inp.use) { inp.use = 0; if (b) use(b); }
}
function use(p) {
  switch (p.use) {
    case 'well': UI.dgTab = GM.dg === 'mayoi' ? 'well' : GM.dg; UI.open('depth'); break; case 'smith': UI.open('smith'); break;
    case 'jar': UI.jar = { p, base: null, mat: null }; UI.open('jar'); break; case 'shop': UI.shop = p; UI.open('shop'); break;
    case 'shoya': UI.open('shoya'); break; case 'kusushi': UI.open('kusushi'); break; case 'yashiro': UI.open('yashiro'); break;
    case 'up': if (!GM.leave) { if (GM.dg === 'mayoi') { endRun(true); break; } GM.leave = { t: 0.7, d: 0 }; Snd.play('down'); } break; case 'trader': UI.open('trader'); break; case 'box': UI.open('box'); break; case 'fuse': UI.open('fuse'); break;
    case 'down': if (!GM.leave) { GM.leave = { t: 0.7, d: GM.d + 1 }; Snd.play('down'); UI.fade(); } break;
    case 'chest': p.used = 1; p.k = 'chestO'; Snd.play('equip'); dropGold(p.x, p.y, 8, 2); for (let i = ri(1, 3); i > 0; i--) dropItem(p.x, p.y, rollItem(ilNow(), { mf: P.st.mf, bonus: 0.7 })); burst(p.x, p.y, 20, ['#ffd36b', '#fff'], 200); reqHit('chest'); break;
    case 'curse': { p.used = 1; Snd.play('boss'); shake(8); const n = 9 + Math.min(7, GM.d >> 1); GM.curse = { p, n: 0 }; for (let i = 0; i < n * 3 && GM.curse.n < n; i++) { const g = rnd(TAU), r = rnd(120, 260), x = p.x + Math.cos(g) * r, y = p.y + Math.sin(g) * r * 0.8; if (GM.fl.solid(x, y) || !GM.fl.los(p.x, p.y, x, y)) continue; const e = addMob(pick(GM.fl.z.mobs), x, y, -2); e.st = 'chase'; e.born = 0.5 + rnd(0.6); e.cursed = 1; GM.curse.n++; burst(x, y, 8, ['#8a4ac8', '#2a1040'], 140); } if (GM.curse.n) UI.toast(`妖怪が ${GM.curse.n} 体あらわれた。全部倒すと箱が開く`, '#c79bff'); else { p.used = 0; GM.curse = null; } break; }
    case 'shrine': { p.used = 1; const b = pick([{ k: 'might', n: '剛力の加護：与えるダメージ +50%' }, { k: 'guard', n: '守りの加護：受けるダメージ -40%' }, { k: 'swift', n: '韋駄天の加護：移動速度 +30%' }]); P.buff = { ...b, t: 60 }; heal(P.max * 0.3); Snd.play('level'); ring(P.x, P.y, 120, '#ffe9a0', { life: 0.6 }); UI.toast(b.n + '（60秒）', '#ffe08a'); break; }
    case 'onsen': p.used = 1; heal(P.max); P.pot = potMax(); P.ki = 100; Snd.play('pot'); burst(p.x, p.y, 30, ['#fff', '#c8efff'], 150); UI.toast('いい湯だった。体力・気・薬が全部戻った', '#a8e4ff'); break;
  }
}
