'use strict';
// ===== 数値と一覧 =====
const TAU = Math.PI * 2;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
// 種つき乱数：迷い路の階だけ、種から同じ形に作り直せるようにする
const srand = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function seeded(s, f) { const o = Math.random; Math.random = srand(s); try { return f(); } finally { Math.random = o; } }
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const adiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const fmt = n => n >= 1e8 ? (n / 1e8).toFixed(1) + '億' : n >= 1e4 ? (n / 1e4).toFixed(n < 1e5 ? 1 : 0) + '万' : String(Math.round(n));

const G = l => Math.pow(1.15, l - 1);                 // 装備の伸び
// 50 階より深い（黄泉の大穴）は伸びをゆるめる。d は「強さの深さ」（GM.pw）
const EHP = d => 46 * Math.pow(1.225, Math.min(d, 50) - 1) * (1 + Math.min(d - 1, 9) * 0.16) * Math.pow(1.17, Math.max(0, d - 50));  // 敵の体力
const EDMG = d => 17 * Math.pow(1.155, Math.min(d, 50) - 1) * Math.pow(1.12, Math.max(0, d - 50));  // 敵の攻撃
const EXP = d => 7 * Math.pow(1.17, d - 1);
const NEED = l => Math.round(190 * Math.pow(1.2, l - 1) + 90 * (l - 1));

const RAR = [
  { n: '並', c: '#c4bdb0', m: 1.0, a: 0 }, { n: '良', c: '#6db7ff', m: 1.08, a: 2 },
  { n: '稀', c: '#ffd95c', m: 1.18, a: 4 }, { n: '伝説', c: '#ff8b3d', m: 1.32, a: 4 },
  { n: '神話', c: '#ff4d73', m: 1.6, a: 5 }];

const SLOTS = { weapon: '武器', head: '頭', body: '胴', hands: '手', feet: '足', ring: '指輪', charm: '勾玉' };
const WT = {
  katana: { n: '刀', dmg: 1.0, spd: 2.7, range: 84, arc: 2.3, note: '振りで敵の弾を斬れる' },
  odachi: { n: '大太刀', dmg: 2.15, spd: 1.35, range: 112, arc: 2.9, note: '3段目で気絶させる' },
  yari: { n: '槍', dmg: 1.2, spd: 2.2, range: 142, arc: 0.62, note: '長い突き。会心が出やすい' },
  yumi: { n: '弓', dmg: 0.98, spd: 2.2, range: 520, proj: 1, note: '遠くから射る。1体貫通' },
  fuda: { n: '霊札', dmg: 0.86, spd: 2.0, range: 420, proj: 1, note: '敵を追い、当たると弾ける' },
};
const BASES = {
  katana: ['打刀', '野太刀風の刀', '白鞘', '乱れ刃'], odachi: ['大太刀', '斬馬刀', '長巻'], yari: ['素槍', '十文字槍', '片鎌槍'],
  yumi: ['半弓', '重籐の弓', '梓弓'], fuda: ['破魔札', '呪符の束', '御幣'],
  head: ['鉢金', '編笠', '烏帽子', '陣笠'], body: ['小袖', '胴丸', '陣羽織', '鎖帷子'], hands: ['手甲', '籠手', '弓懸'],
  feet: ['草鞋', '脛当', '足袋'], ring: ['銅の指輪', '銀の指輪', '骨の指輪'], charm: ['翡翠の勾玉', '瑪瑙の勾玉', '水晶の勾玉'],
};
// t: 'f' = 深さで伸びる値, 'p' = 割合
const AFF = {
  dmgF: { n: '攻撃力', t: 'f', v: [1.2, 2.4], s: ['ring', 'charm', 'hands'], pre: '鋭き' },
  dmgP: { n: '与えるダメージ', t: 'p', v: [6, 13], s: ['weapon', 'ring', 'charm', 'hands'], pre: '剛の' },
  critC: { n: '会心率', t: 'p', v: [3, 6], s: ['weapon', 'hands', 'ring', 'head'], pre: '見切りの', cap: 1 },
  critD: { n: '会心ダメージ', t: 'p', v: [14, 30], s: ['weapon', 'ring', 'charm'], pre: '必殺の' },
  aspd: { n: '攻撃速度', t: 'p', v: [4, 9], s: ['weapon', 'hands', 'ring'], pre: '早業の', cap: 1 },
  hp: { n: '体力', t: 'f', v: [11, 20], s: ['head', 'body', 'hands', 'feet', 'ring', 'charm'], pre: '頑健な' },
  arm: { n: '防御', t: 'f', v: [4, 8], s: ['head', 'body', 'hands', 'feet'], pre: '鉄壁の' },
  regen: { n: '毎秒回復', t: 'f', v: [0.2, 0.45], s: ['body', 'charm', 'head'], pre: '湯治の' },
  leech: { n: '与ダメージ吸収', t: 'p', v: [0.6, 1.4], s: ['weapon', 'ring'], pre: '吸血の', cap: 1 },
  ms: { n: '移動速度', t: 'p', v: [4, 8], s: ['feet', 'charm'], pre: '疾風の', cap: 1 },
  cdr: { n: '技の待ち時間短縮', t: 'p', v: [4, 8], s: ['head', 'charm', 'feet'], pre: '修験の', cap: 1 },
  skill: { n: '技ダメージ', t: 'p', v: [8, 18], s: ['weapon', 'head', 'charm', 'ring'], pre: '術者の' },
  area: { n: '攻撃範囲', t: 'p', v: [6, 12], s: ['weapon', 'hands', 'body'], pre: '薙ぎの', cap: 1 },
  fire: { n: '炎の追加ダメージ', t: 'p', v: [8, 16], s: ['weapon', 'hands', 'ring'], pre: '火の' },
  ice: { n: '氷の追加ダメージ', t: 'p', v: [7, 14], s: ['weapon', 'feet', 'ring'], pre: '霜の' },
  volt: { n: '雷の追加ダメージ', t: 'p', v: [7, 15], s: ['weapon', 'head', 'ring'], pre: '雷の' },
  thorn: { n: '受けた時の反撃', t: 'f', v: [5, 10], s: ['body', 'head'], pre: '茨の' },
  gf: { n: '銭の量', t: 'p', v: [12, 28], s: ['feet', 'charm', 'hands'], pre: '商人の' },
  mf: { n: '良い品の出やすさ', t: 'p', v: [8, 18], s: ['feet', 'charm', 'ring', 'head'], pre: '福の' },
};
const LEG = {
  homura: { n: '焔喰', slot: 'weapon', w: 'katana', d: '3段目で炎の刃を飛ばす' },
  yama: { n: '山崩し', slot: 'weapon', w: 'odachi', d: '3段目で地割れが前方に走る' },
  raiju: { n: '雷獣の爪', slot: 'weapon', w: 'yari', d: '会心が出ると雷が落ちる' },
  yata: { n: '八咫烏', slot: 'weapon', w: 'yumi', d: '矢を3本同時に放ち、貫通が2増える' },
  senmai: { n: '千枚符', slot: 'weapon', w: 'fuda', d: '札が弾けると小さな札3枚に分かれる' },
  oni: { n: '鬼の面', slot: 'head', d: '体力40%以下のとき、与えるダメージ +60%' },
  kitsune: { n: '狐の面', slot: 'head', d: '回避を続けて2回使える' },
  mukade: { n: '百足の鎧', slot: 'body', d: 'ダメージを受けると、まわりに針を12本飛ばす' },
  hou: { n: '鳳凰の羽織', slot: 'body', d: '倒れても階ごとに1度だけ、体力50%で起き上がる' },
  tatsu: { n: '竜巻の籠手', slot: 'hands', d: '旋風斬の範囲 +40%。敵を引き寄せる' },
  hinezu: { n: '火鼠の手袋', slot: 'hands', d: '火車を3発同時に放つ' },
  idaten: { n: '韋駄天の草鞋', slot: 'feet', d: '回避した跡に炎が残る' },
  kage: { n: '影踏み', slot: 'feet', d: '回避のあと2秒間、次の一撃が必ず会心になる' },
  futago: { n: '双子月', slot: 'ring', d: '影分身の数 +2' },
  raiko: { n: '雷公の指輪', slot: 'ring', d: '雷鎖の跳ねる回数 +5' },
  chizome: { n: '血染めの勾玉', slot: 'charm', d: '倒した敵が30%の確率で爆発する' },
  yuki: { n: '雪女の涙', slot: 'charm', d: '凍った敵へのダメージ +80%' },
};
const SKILLS = {
  whirl: { n: '旋風斬', k: '旋', lv: 1, ki: 28, cd: 3, c: '#9fe8ff', d: l => `1.2秒回りながら、まわりを8回斬る。1回 ${60 + l * 9}%` },
  fire: { n: '火車', k: '火', lv: 2, ki: 24, cd: 2.2, c: '#ff8a3c', d: l => `燃える車輪を放ち、当たると爆発する。${230 + l * 38}%` },
  frost: { n: '氷華', k: '氷', lv: 4, ki: 30, cd: 8, c: '#9fd8ff', d: l => `まわりの敵を${(1.6 + l * 0.1).toFixed(1)}秒凍らせる。${140 + l * 26}%` },
  volt: { n: '雷鎖', k: '雷', lv: 6, ki: 26, cd: 3.5, c: '#ffe45c', d: l => `雷が${4 + Math.floor(l / 2)}体の間を跳ねる。${190 + l * 32}%` },
  shadow: { n: '影走り', k: '影', lv: 8, ki: 20, cd: 5, c: '#c79bff', d: l => `一直線に駆け抜け、通り道の敵を斬る。${280 + l * 45}%` },
  clone: { n: '影分身', k: '分', lv: 10, ki: 40, cd: 16, c: '#b0a4ff', d: l => `分身2体が9秒戦う。攻撃1回 ${55 + l * 9}%` },
  rain: { n: '剣の雨', k: '雨', lv: 13, ki: 45, cd: 10, c: '#ffb0c8', d: l => `狙った場所に剣が14本降る。1本 ${130 + l * 21}%` },
  asura: { n: '鬼神化', k: '鬼', lv: 16, ki: 50, cd: 30, c: '#ff5a5a', d: l => `10秒間、与えるダメージ +${40 + l * 5}%、攻撃速度 +30%、吸収 +3%` },
};
// ===== 敵 =====
// act: [名前, 届く距離, 重み]
const ENEMY = {
  kooni: { n: '小鬼', hp: 1, dmg: 1, spd: 118, r: 15, xp: 1, acts: [['swipe', 54, 1]], cd: 1.1, ink: '#c8433a' },
  kappa: { n: '河童', hp: 0.9, dmg: 0.8, spd: 98, r: 15, xp: 1.2, acts: [['shot3', 330, 2], ['swipe', 50, 2]], keep: 190, cd: 2.0, ink: '#4fae7b' },
  onibi: { n: '鬼火', hp: 0.45, dmg: 1.4, spd: 158, r: 12, xp: 0.7, acts: [['boom', 46, 1]], cd: 0, fly: 1, ink: '#69d8ff', light: '#5ac8ff' },
  kasa: { n: 'からかさ', hp: 0.95, dmg: 1.15, spd: 92, r: 15, xp: 1.1, acts: [['leap', 250, 1]], cd: 1.7, ink: '#8d63c9' },
  hone: { n: '骸武者', hp: 1.5, dmg: 1.25, spd: 104, r: 16, xp: 1.5, acts: [['charge', 230, 1], ['swipe', 62, 3]], cd: 1.3, ink: '#e6dcc4' },
  chochin: { n: '提灯お化け', hp: 0.95, dmg: 0.95, spd: 82, r: 15, xp: 1.3, acts: [['fire', 370, 1]], keep: 230, cd: 1.9, fly: 1, ink: '#ff8b4a', light: '#ff9a4a' },
  nuri: { n: '塗壁', hp: 3.6, dmg: 1.8, spd: 56, r: 25, xp: 2.6, acts: [['slam', 84, 1]], cd: 1.7, heavy: 1, ink: '#8b8676' },
  kumo: { n: '女郎蜘蛛', hp: 1.35, dmg: 1.1, spd: 126, r: 18, xp: 1.6, acts: [['leap', 220, 1], ['web', 340, 2]], keep: 130, cd: 1.8, ink: '#7a3b63' },
  gama: { n: '大蝦蟇', boss: 1, hp: 50, dmg: 1.7, spd: 76, r: 46, xp: 34, acts: [['leap', 900, 4], ['fan', 900, 3], ['slam', 150, 3], ['summon', 900, 1]], cd: 0.95, heavy: 1, ink: '#7da04a' },
  kyubi: { n: '九尾の狐', boss: 1, hp: 47, dmg: 1.55, spd: 128, r: 36, xp: 34, acts: [['ring', 900, 3], ['fan', 900, 3], ['blink', 900, 3], ['charge', 420, 2], ['rainE', 900, 2]], cd: 0.8, heavy: 1, ink: '#ffd9a0', light: '#ffb45a' },
  shuten: { n: '酒呑童子', boss: 1, hp: 60, dmg: 1.9, spd: 104, r: 44, xp: 40, acts: [['swipe', 120, 3], ['slam', 170, 3], ['charge', 520, 3], ['rainE', 900, 2], ['ring', 900, 2], ['summon', 900, 1]], cd: 0.7, heavy: 1, ink: '#c23b3b' },
};
const EAFF = {
  swift: { n: '俊足', c: '#7dffb0' }, might: { n: '剛力', c: '#ff7a5a' }, blaze: { n: '爆炎', c: '#ffa03c' },
  frost: { n: '氷縛', c: '#8fd4ff' }, drain: { n: '吸命', c: '#ff5a9a' }, stone: { n: '岩肌', c: '#c8c0a0' },
};
const ZONES = [
  { n: '古井戸の水路', mobs: ['kooni', 'kooni', 'kappa', 'onibi'], boss: 'gama', amb: '#52677f', floor: ['#3d5560', '#465f69', '#354b57'], line: '#263843', cap: '#101a24', edge: '#3f6570', wall: ['#3a5059', '#2a3c46'], acc: '#5fb79a', lamp: '#ffc27a', music: 'well' },
  { n: '千本鳥居の回廊', mobs: ['kooni', 'kasa', 'chochin', 'hone', 'onibi'], boss: 'kyubi', amb: '#6b5468', floor: ['#5d4a4a', '#685252', '#524143'], line: '#38292f', cap: '#170f18', edge: '#a8483a', wall: ['#8f3a30', '#5e2627'], acc: '#e0b35a', lamp: '#ffb060', music: 'torii' },
  { n: '地獄の釜', mobs: ['hone', 'nuri', 'kumo', 'chochin', 'kooni', 'onibi'], boss: 'shuten', amb: '#6e4f4a', floor: ['#4a3a3c', '#524043', '#403234'], line: '#2a1d20', cap: '#120a0d', edge: '#7a4334', wall: ['#5a4040', '#382629'], acc: '#ff6a2a', lamp: '#ff7a3a', music: 'kama' },
];
const VILLAGE = { n: '湯けむり村', amb: '#7480b0', floor: ['#4b5d4a', '#516450', '#465745'], line: '#3f5040', cap: '#1a2a2a', edge: '#4d7058', wall: ['#31493c', '#22352e'], acc: '#8ac07a', lamp: '#ffc27a', music: 'village' };
ZONES.forEach((z, i) => z.art = i);  // 床と壁の絵の段
const YZONES = [
  { ...ZONES[0], n: '黄泉比良坂', mobs: ['hone', 'kappa', 'onibi', 'kumo', 'kooni'], boss: 'gama', amb: '#3c4766', lamp: '#9fc8ff' },
  { ...ZONES[1], n: '彼岸花の野', mobs: ['kasa', 'chochin', 'kumo', 'hone', 'onibi'], boss: 'kyubi', amb: '#5e3a4e', lamp: '#ff8aa0' },
  { ...ZONES[2], n: '無間の釜', mobs: ['nuri', 'hone', 'kumo', 'chochin', 'kappa', 'kooni'], boss: 'shuten', amb: '#4e3236', lamp: '#ff6a3a' },
];
// 迷宮。pw：階から敵と品の強さを決める深さ。last：最後の階の主（x は届いた絵の名前）
const DUNS = {
  well: { n: '古井戸', max: 50, pw: d => d, zones: ZONES, pre: '',
    last: { k: 'shuten', n: '百鬼の王 酒呑童子', hp: 2.2, sc: 1.18, tint: 'hue-rotate(-14deg) saturate(1.6) brightness(.8)', x: 'boss_well', scene: 'end1' } },
  yomi: { n: '黄泉の大穴', max: 100, pw: d => 50 + d * 0.7, zones: YZONES, pre: '黄泉の',
    last: { k: 'kyubi', n: '黄泉の姫 よもつひめ', hp: 2.6, sc: 1.22, tint: 'hue-rotate(200deg) saturate(1.2) brightness(.9)', x: 'boss_yomi', scene: 'end2' } },
  mayoi: { n: '迷い路', max: 99, pw: d => 1 + (d - 1) * 0.62, zones: null, pre: '迷い路の',
    last: { k: 'gama', n: '迷い路の主 鵺', hp: 2.4, sc: 1.3, tint: 'hue-rotate(240deg) saturate(1.3) brightness(.78)', x: 'boss_mayoi', scene: 'mclear' } },
};
const ALLZ = [...ZONES, ...YZONES];
// 迷い路は入るたびに並びが変わる（run.seed）
const zoneOf = (d, dg = GM.dg) => d <= 0 ? VILLAGE : d === DUNS[dg].max ? (DUNS[dg].zones || ALLZ).find(z => z.boss === DUNS[dg].last.k) : dg === 'mayoi' ? ALLZ[(d * 7 + (S.run ? S.run.seed : 0)) % 6] : DUNS[dg].zones[Math.floor((d - 1) / 5) % 3];

// ===== 装備の生成 =====
let itemSeq = Date.now() % 1e9;
function rollRarity(mf = 0, bonus = 0) {
  const m = 1 + mf / 100 + bonus, r = Math.random();
  const L = 0.022 * m, R = L + 0.13 * m, M = R + 0.42 * m;
  return r < L ? 3 : r < R ? 2 : r < M ? 1 : 0;
}
function affVal(k, il, mul = 1) {
  const a = AFF[k], b = rnd(a.v[0], a.v[1]) * mul;
  if (a.t === 'f') { const v = b * G(il); return v < 10 ? +v.toFixed(1) : Math.round(v); }
  return +(b * (1 + Math.min(il, 50) * (a.cap ? 0.004 : 0.018))).toFixed(1);
}
function rollItem(il, o = {}) {
  let rar = o.rar ?? rollRarity(o.mf, o.bonus), leg = null, slot = o.slot, w = o.w;
  if (rar === 3 && !o.fix && il >= 12 && Math.random() < 0.14) rar = 4;
  if (rar >= 3) {
    const pool = Object.keys(LEG).filter(k => (!slot || LEG[k].slot === slot) && (!w || LEG[k].w === w));
    leg = pick(pool); slot = LEG[leg].slot; w = LEG[leg].w;
  }
  if (!slot) slot = Math.random() < 0.28 ? 'weapon' : pick(Object.keys(SLOTS).slice(1));
  if (slot === 'weapon' && !w) w = pick(Object.keys(WT));
  const R = RAR[rar], it = { id: ++itemSeq, slot, rar, il, st: {}, up: 0 };
  if (w) it.w = w;
  if (leg) it.leg = leg;
  if (slot === 'weapon') it.dmg = +(10 * WT[w].dmg * G(il) * R.m * rnd(0.92, 1.08)).toFixed(1);
  else if (slot === 'ring' || slot === 'charm') it.st[slot === 'ring' ? 'dmgF' : 'hp'] = affVal(slot === 'ring' ? 'dmgF' : 'hp', il, 0.7 * R.m);
  else it.arm = Math.max(1, Math.round({ head: 5, body: 9, hands: 4, feet: 4 }[slot] * G(il) * R.m * rnd(0.9, 1.1)));
  rollAff(it);
  const b = pick(BASES[w || slot]);
  const top = it.main && AFF[it.main].pre;
  it.n = leg ? (rar === 4 ? '神・' : '') + LEG[leg].n : (rar && top ? top : '') + b;
  return it;
}
function rollAff(it) {
  const keep = it.slot === 'ring' ? 'dmgF' : it.slot === 'charm' ? 'hp' : null, st = {};
  if (keep) st[keep] = it.st[keep];
  const ks = Object.keys(AFF).filter(k => AFF[k].s.includes(it.slot) && k !== keep);
  let n = RAR[it.rar].a - (it.rar === 1 && Math.random() < 0.5 ? 1 : 0);
  it.main = null;
  while (n-- > 0 && ks.length) {
    const k = ks.splice(Math.floor(Math.random() * ks.length), 1)[0];
    st[k] = affVal(k, it.il, RAR[it.rar].m * 0.95);
    if (!it.main) it.main = k;
  }
  it.st = st;
}
const upMul = it => 1 + (it.up || 0) * 0.08;
const affText = (k, v, it) => { const x = v * (it ? upMul(it) : 1); return `${AFF[k].n} +${AFF[k].t === 'f' ? (x < 10 ? x.toFixed(1) : fmt(x)) : x.toFixed(1) + '%'}`; };
const salvage = it => ({ shard: [1, 3, 8, 30, 60][it.rar] + (it.up || 0) * 2, gold: Math.round([4, 9, 20, 60, 120][it.rar] * Math.pow(1.11, it.il)) });
