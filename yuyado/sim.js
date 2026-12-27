'use strict';
// ===== 湯宿のルール（画面から切り離してあるので node でも動く） =====
const EDGES = [[0, 1], [0, 2], [1, 2]]; // 湯船 0=左 1=奥 2=右 をつなぐ樋
const BATHS = ['左の湯', '奥の湯', '右の湯'];
const TMIN = 25, TMAX = 60;
const YOKAI = {
  tanuki: { n: '豆狸', lo: 36, hi: 46, c: '#d9a066', d: 'たいていの湯で満足する。' },
  kappa: { n: '河童', lo: 32, hi: 37, c: '#7fd07a', d: '適温で入っている間、薪と氷が早くたまる。' },
  oni: { n: '赤鬼', lo: 45, hi: 52, c: '#ff6a5a', heat: 0.6, d: '入っている湯が、だんだん熱くなる。' },
  yuki: { n: '雪女', lo: 28, hi: 34, c: '#9fdcff', heat: -0.6, d: '入っている湯が、だんだん冷たくなる。' },
  zashiki: { n: '座敷童', lo: 38, hi: 42, c: '#ff9ab0', d: '一緒に入った客が 1.5 倍早く満足する。' },
  hitotsu: { n: '一つ目小僧', lo: 40, hi: 44, c: '#e8d27a', d: '湯の温度が変わらなければ 2 倍早く満足する。' },
  nyudo: { n: '大入道', lo: 41, hi: 48, c: '#b48ae0', pay: 300, big: 1, d: '2 席ぶんの広さが必要。そのかわり料金は 3 倍。' },
  kitsune: { n: '化け狐', lo: 35, hi: 39, lo2: 43, hi2: 47, c: '#ffa64a', d: '半分満足すると、熱い湯（43〜47℃）が好きになる。' },
  rokuro: { n: 'ろくろ首', lo: 37, hi: 43, c: '#e88ad0', d: '栓が開いていれば首を伸ばし、隣の湯が適温でも満足する。' },
  nurari: { n: 'ぬらりひょん', lo: 39, hi: 43, c: '#b8c4a0', pay: 0, d: '料金は払わない。いる間、ほかの客の料金が 4 割増える。' },
};
const NIGHTS = [
  { n: '夕暮れ', every: 6.5, add: ['tanuki', 'kappa', 'oni'] },
  { n: '宵の口', every: 5.6, add: ['yuki', 'zashiki'] },
  { n: '月夜', every: 4.8, add: ['hitotsu', 'nyudo'] },
  { n: '丑三つ時', every: 4.2, add: ['kitsune', 'rokuro'] },
  { n: '百鬼夜行', every: 3.7, add: ['nurari'] },
];
const NIGHT_LEN = 60;
const UPS = [
  ['oke', '大桶', '薪と氷をためられる数が 3 増える'],
  ['waki', '湧き水', '薪と氷が 1.5 倍の早さでたまる'],
  ['maki', '極上の薪', '「熱く」1 回で 6℃ 上がる'],
  ['koori', '万年氷', '「冷ます」1 回で 6℃ 下がる'],
  ['toi', '太い木樋', '栓を開けたとき、湯が早く混ざる'],
  ['hinoki', '檜風呂', '客の適温が上下に 1℃ ずつ広がる'],
  ['yumomi', '湯もみ名人', '客が 25% 早く満足する'],
  ['gyunyu', '湯上がり牛乳', '満足した客が 10 秒長く待ってくれる'],
  ['chaka', 'お茶菓子', '順番待ちの客が 12 秒長く待ってくれる'],
  ['maneki', '招き猫', '料金が 25% 増える'],
  ['tenugui', '仲良し手拭い', '2 人で入っている湯では、がまんの減りが半分'],
  ['yakuto', '薬草湯', '適温の湯で、がまんが回復する'],
  ['kin', '黄金の栓', '3 つの栓が全部閉まっている間、20% 早く満足する'],
  ['fuda', '常連札', '5 人帰すたびに評判が 1 回復する（最大 7）'],
  ['matsuri', '祭り囃子', '続けて帰したと数える間隔が 3 秒から 6 秒になる'],
];
const LEVELS = [
  { n: 'のんびり', every: 1.35, pat: 0.6, wait: 1.5, pay: 0.8 },
  { n: 'ふつう', every: 1, pat: 1, wait: 1, pay: 1 },
  { n: '大忙し', every: 0.8, pat: 1.25, wait: 0.85, pay: 1.35 },
];
const Sim = (() => {
  let uid = 1;
  function create(level = 1, rnd = Math.random) {
    const S = { L: LEVELS[level], level, rnd, night: 0, t: 0, time: 0, phase: 'play', baths: [38, 46, 42].map(T => ({ T, s: [null, null], h: [], ht: 0 })), valve: [false, false, false],
      wait: [], next: [], spawnT: 1.2, last: '', power: 5, rep: 5, score: 0, served: 0, lost: 0, up: {}, combo: { n: 0, t: 0, b: {}, sum: 0 }, bestCombo: 0, goku: 0, seen: {}, ev: [], hold: false, fresh: [] };
    startNight(S, 0); return S;
  }
  const pmax = S => 5 + (S.up.oke ? 3 : 0);
  const repMax = S => S.up.fuda ? 7 : 5;
  const nightInfo = S => NIGHTS[Math.min(S.night, 4)];
  const nightName = S => S.night < 5 ? NIGHTS[S.night].n : `${S.night + 1} 日目の夜`;
  const everyOf = S => nightInfo(S).every * S.L.every * Math.pow(0.93, Math.max(0, S.night - 4));
  function startNight(S, n) {
    S.night = n; S.t = 0; S.phase = 'play'; S.power = pmax(S); S.spawnT = Math.min(S.spawnT, 1.2);
    S.fresh = n < 5 ? NIGHTS[n].add.slice() : []; if (n === 0) S.next = []; S.next.length = Math.min(S.next.length, 2); while (S.next.length < 3) S.next.push(roll(S));
    S.ev.push({ e: 'night' });
  }
  function pool(S) { const r = []; for (let i = 0; i <= Math.min(4, S.night); i++) r.push(...NIGHTS[i].add); return r; }
  function roll(S) {
    if (S.fresh.length) return S.last = S.fresh.shift();
    const p = pool(S), here = {}; for (const g of all(S)) here[g.k] = (here[g.k] || 0) + 1; for (const k of S.next) here[k] = (here[k] || 0) + 1;
    let tot = 0; const w = p.map(k => { let v = k === 'tanuki' ? 1.5 : 1; if (k === S.last) v *= 0.15; if (k === 'nurari') v = here[k] ? 0 : 0.6; if (k === 'nyudo') v *= here[k] ? 0.1 : 0.8; v /= 1 + (here[k] || 0); tot += v; return v; });
    let x = S.rnd() * tot; for (let i = 0; i < p.length; i++) if ((x -= w[i]) <= 0) return S.last = p[i];
    return S.last = 'tanuki';
  }
  const seated = S => { const r = []; for (const b of S.baths) for (const g of b.s) if (g && !r.includes(g)) r.push(g); return r; };
  const all = S => [...S.wait, ...seated(S)];
  const find = (S, id) => all(S).find(g => g.id === id);
  const waitMax = S => (25 + (S.up.chaka ? 12 : 0)) * S.L.wait;
  const stayMax = S => 12 + (S.up.gyunyu ? 10 : 0);
  function arrive(S, k) { const g = { id: uid++, k, sat: 0, pat: 100, wait: waitMax(S), b: -1, st: 'ok', done: false, stay: 0, age: 0 }; S.wait.push(g); S.seen[k] = 1; S.ev.push({ e: 'come', g }); return g; }
  function range(S, g) { const y = YOKAI[g.k], two = y.lo2 && g.sat >= 50, w = S.up.hinoki ? 1 : 0; return [(two ? y.lo2 : y.lo) - w, (two ? y.hi2 : y.hi) + w]; }
  function linked(S, b) { const r = []; EDGES.forEach((e, i) => { if (S.valve[i]) { if (e[0] === b) r.push(e[1]); if (e[1] === b) r.push(e[0]); } }); return r; }
  /* 適温からのずれ。0 なら適温、正なら熱すぎ、負なら冷たすぎ */
  function off(S, g, b, temps) {
    const [lo, hi] = range(S, g), f = T => T > hi ? T - hi : T < lo ? T - lo : 0, t = i => temps ? temps[i] : S.baths[i].T; let v = f(t(b));
    if (v && g.k === 'rokuro') for (const n of linked(S, b)) if (!f(t(n))) return 0;
    return v;
  }
  function room(S, g, b) { const s = S.baths[b].s; return YOKAI[g.k].big ? s.every(x => !x || x === g) : s.some(x => !x); }
  function seat(S, id, b) {
    const g = find(S, id); if (!g || g.done || g.b === b) return false;
    if (!room(S, g, b)) { S.ev.push({ e: 'full', b }); return false; }
    if (g.b >= 0) { const s = S.baths[g.b].s; for (let i = 0; i < 2; i++) if (s[i] === g) s[i] = null; g.pat = Math.max(1, g.pat - 10); } else S.wait.splice(S.wait.indexOf(g), 1);
    const s = S.baths[b].s; if (YOKAI[g.k].big) s[0] = s[1] = g; else s[s[0] ? 1 : 0] = g;
    g.b = b; g.age = 0; S.ev.push({ e: 'seat', g, b }); return true;
  }
  function toggle(S, i) { S.valve[i] = !S.valve[i]; S.ev.push({ e: 'valve', i, on: S.valve[i] }); }
  function heat(S, b, dir) {
    if (S.power < 1) { S.ev.push({ e: 'nopower' }); return false; }
    S.power -= 1; const d = dir > 0 ? (S.up.maki ? 6 : 4) : -(S.up.koori ? 6 : 4); S.baths[b].T = Math.max(TMIN, Math.min(TMAX, S.baths[b].T + d)); S.ev.push({ e: 'heat', b, dir }); return true;
  }
  function leave(S, g) { if (g.b >= 0) { const s = S.baths[g.b].s; for (let i = 0; i < 2; i++) if (s[i] === g) s[i] = null; } else S.wait.splice(S.wait.indexOf(g), 1); }
  function pay(S, g, boss) {
    const y = YOKAI[g.k], c = S.combo, m = Math.min(3, 1 + 0.5 * c.n);
    const v = Math.round((y.pay ?? 100) * (1 + 0.5 * g.pat / 100) * (S.up.maneki ? 1.25 : 1) * (boss && g.k !== 'nurari' ? 1.4 : 1) * m * S.L.pay / 10) * 10;
    c.n++; c.t = S.up.matsuri ? 6 : 3; c.b[g.b] = 1; c.sum += v; S.score += v; S.served++; S.bestCombo = Math.max(S.bestCombo, c.n);
    S.ev.push({ e: 'pay', g, b: g.b, v, n: c.n, m }); leave(S, g);
    if (S.up.fuda && S.served % 5 === 0 && S.rep < 7) { S.rep++; S.ev.push({ e: 'rep', d: 1 }); }
    if (!c.done && c.b[0] && c.b[1] && c.b[2]) { c.done = true; S.goku++; const b = Math.round((500 + 100 * Math.min(10, S.goku - 1)) * S.L.pay / 10) * 10; S.score += b; c.sum += b; S.ev.push({ e: 'goku', v: b }); }
  }
  function cash(S, id) {
    const boss = seated(S).some(g => g.k === 'nurari'), l = seated(S).filter(g => g.done && (id == null || g.id === id)).sort((a, b) => (YOKAI[a.k].pay ?? 100) - (YOKAI[b.k].pay ?? 100));
    for (const g of l) pay(S, g, boss); return l.length;
  }
  function angry(S, g, why) { S.rep--; S.lost++; S.ev.push({ e: 'angry', g, b: g.b, why }); leave(S, g); if (S.rep <= 0) { S.phase = 'lose'; S.ev.push({ e: 'lose' }); } }
  function flow(S, T, dt) {
    const k = S.up.toi ? 0.25 : 0.15, d = [0, 0, 0];
    EDGES.forEach(([a, b], i) => { if (S.valve[i]) { const f = k * (T[a] - T[b]) * dt; d[a] -= f; d[b] += f; } });
    for (const g of seated(S)) if (YOKAI[g.k].heat) d[g.b] += YOKAI[g.k].heat * dt;
    for (let i = 0; i < 3; i++) T[i] = Math.max(TMIN, Math.min(TMAX, T[i] + d[i])); return T;
  }
  function predict(S, sec, valve) { const keep = S.valve; if (valve) S.valve = valve; const T = S.baths.map(b => b.T); for (let i = 0; i < sec * 4; i++) flow(S, T, 0.25); S.valve = keep; return T; }
  const regen = S => (S.up.waki ? 1.5 : 1) * (seated(S).some(g => g.k === 'kappa' && !off(S, g, g.b)) ? 1.5 : 1) / 4.2;
  function step(S, dt) {
    if (S.phase !== 'play') return;
    S.time += dt; const T = flow(S, S.baths.map(b => b.T), dt);
    S.baths.forEach((b, i) => { b.T = T[i]; b.ht += dt; if (b.ht > 0.25) { b.ht = 0; b.h.push(b.T); if (b.h.length > 12) b.h.shift(); } b.steady = b.h.length > 8 && Math.max(...b.h, b.T) - Math.min(...b.h, b.T) <= 1; });
    S.power = Math.min(pmax(S), S.power + regen(S) * dt);
    const c = S.combo; if (c.t > 0 && (c.t -= dt) <= 0) S.combo = { n: 0, t: 0, b: {}, sum: 0 };
    const closed = !S.valve.some(v => v);
    for (const g of seated(S)) {
      g.age += dt; if (g.done) { g.stay -= dt; if (g.stay <= 0) cash(S, g.id); continue; }
      const o = off(S, g, g.b), mate = S.baths[g.b].s.find(x => x && x !== g); g.st = o > 0 ? 'hot' : o < 0 ? 'cold' : 'ok';
      if (!o) {
        let r = 12 * (S.up.yumomi ? 1.25 : 1); if (mate && mate.k === 'zashiki') r *= 1.5; if (g.k === 'hitotsu' && S.baths[g.b].steady) r *= 2; if (S.up.kin && closed) r *= 1.2;
        const old = g.sat; g.sat += r * dt; if (S.up.yakuto) g.pat = Math.min(100, g.pat + 5 * dt);
        if (YOKAI[g.k].lo2 && old < 50 && g.sat >= 50) S.ev.push({ e: 'shift', g });
        if (g.sat >= 100) { g.sat = 100; g.done = true; g.st = 'ok'; g.stay = stayMax(S); S.ev.push({ e: 'done', g }); }
      } else {
        if (!(YOKAI[g.k].lo2 && g.sat >= 50 && g.sat < 56)) g.sat = Math.max(0, g.sat - 3 * dt);
        g.pat -= (Math.abs(o) > 5 ? 12 : 5) * S.L.pat * (S.up.tenugui && mate ? 0.5 : 1) * dt; if (g.pat <= 0) angry(S, g, g.st);
      }
      if (S.phase !== 'play') return;
    }
    if (S.hold) return; /* 練習中は客も時間も進めない */
    for (const g of S.wait.slice()) { g.age += dt; g.wait -= dt; if (g.wait <= 0) { angry(S, g, 'wait'); if (S.phase !== 'play') return; } }
    S.t += dt; const last = S.night === 4, closing = S.t >= NIGHT_LEN;
    if (!closing || !last) { S.spawnT -= dt; if (S.spawnT <= 0 && S.wait.length < 4) { arrive(S, S.next.shift()); S.next.push(roll(S)); S.spawnT = everyOf(S) * (0.85 + 0.3 * S.rnd()); } }
    if (closing && (!last || !all(S).length || S.t >= NIGHT_LEN + 15)) {
      if (last) { cash(S); S.bonus = S.rep * 300; S.score += S.bonus; S.phase = 'win'; S.ev.push({ e: 'win' }); } else { S.phase = 'pick'; S.picks = offer(S); S.ev.push({ e: 'pick' }); }
    }
  }
  function offer(S) { const l = UPS.filter(u => !S.up[u[0]]), r = []; while (l.length && r.length < 3) r.push(l.splice(Math.floor(S.rnd() * l.length), 1)[0]); return r; }
  function pick(S, id) { if (id) S.up[id] = 1; startNight(S, S.night + 1); }
  const rank = s => s >= RANK[0] ? 'S' : s >= RANK[1] ? 'A' : s >= RANK[2] ? 'B' : s >= RANK[3] ? 'C' : 'D';
  const RANK = [26000, 19000, 13000, 7000];

  /* 自動プレイ。skill 1=上手、0=栓も使わず 1 人ずつ帰す */
  function bot(S, m, skill = 1) {
    if (S.phase === 'pick') { pick(S, S.picks[0] && S.picks[0][0]); return; } if (S.phase !== 'play') return;
    const g0 = seated(S), done = g0.filter(g => g.done), free = S.baths.reduce((a, b) => a + b.s.filter(x => !x).length, 0);
    if (done.length && (skill < 0.5 || done.length >= 4 || done.some(g => g.stay < 1.5) || new Set(done.map(g => g.b)).size === 3 || (!free && S.wait.length > 1))) { cash(S); return; }
    const cost = (g, b, T) => { const o = Math.abs(off(S, g, b, T)); return o; };
    let best = null; const T3 = skill < 0.5 ? null : predict(S, 2);
    for (const g of S.wait) for (let b = 0; b < 3; b++) if (room(S, g, b)) { let c = cost(g, b, T3) * 1.0; for (const x of S.baths[b].s) if (x && !x.done) { const [l, h] = range(S, x), [l2, h2] = range(S, g); if (Math.min(h, h2) < Math.max(l, l2)) c += 6; } c += g.wait * 0.08; if (!best || c < best.c) best = { c, g, b }; }
    if (best && (best.c < 7 || best.g.wait < 8)) { seat(S, best.g.id, best.b); return; }
    const need = T => { let v = 0; for (const g of g0) if (!g.done) { const o = cost(g, g.b, T); v += o ? 1 + o * 0.3 : 0; } return v; };
    if (skill >= 0.5) { let bv = need(predict(S, 2.5)) + need(predict(S, 5)) * 0.5, bi = -1; for (let i = 0; i < 3; i++) { const v = S.valve.slice(); v[i] = !v[i]; const n = need(predict(S, 2.5, v)) + need(predict(S, 5, v)) * 0.5 + 0.3; if (n < bv) { bv = n; bi = i; } } if (bi >= 0) { toggle(S, bi); return; } }
    if (S.power >= 1) { let bv = need(null) - 0.4, bb = null; for (let b = 0; b < 3; b++) for (const d of [1, -1]) { const T = S.baths.map(x => x.T); T[b] += d * 4; const n = need(T); if (n < bv) { bv = n; bb = [b, d]; } } if (bb) { heat(S, ...bb); return; } }
    if (skill >= 0.5) for (const g of g0) if (!g.done && cost(g, g.b, T3) > 2) for (let b = 0; b < 3; b++) if (b !== g.b && room(S, g, b) && !cost(g, b, T3)) { seat(S, g.id, b); return; }
  }
  return { create, step, seat, toggle, heat, cash, pick, bot, range, off, room, predict, all, seated, find, pmax, repMax, regen, waitMax, stayMax, nightName, arrive, rank, RANK, linked };
})();
if (typeof module !== 'undefined') module.exports = { Sim, YOKAI, UPS, LEVELS, NIGHTS };
