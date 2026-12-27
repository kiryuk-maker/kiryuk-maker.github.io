// 曲の一覧と、旋律から譜面を作る部分。音の高さの動きがそのままレーンの動きになる
import { parse } from '../kit/songs.js?v=20261228real1';
export const LIST = [ // 曲名・速さ・背景の時刻（1 夕焼け〜2 夜〜3 明け方）
  { id: 'pingpong', name: 'ゆのまち小唄', kind: '三味線と笛', bpm: 116, sky: 2 }, { id: 'toss', name: '投げ縁日', kind: '祭囃子', bpm: 134, sky: 2 }, { id: 'light', name: 'あかりをなぞって', kind: 'オルゴール', bpm: 96, sky: 2 }, { id: 'baseball', name: '外野席マーチ', kind: 'オルガン', bpm: 132, sky: 1 }, { id: 'pose', name: '決めポーズ・ディスコ', kind: 'ストリングス', bpm: 118, sky: 2 },
  { id: 'egg', name: 'たまご運びのうた', kind: 'バンジョー', bpm: 132, sky: 1 }, { id: 'bow', name: '風をよむ弓', kind: '篠笛とハープ', bpm: 112, sky: 3 }, { id: 'star', name: '星をむすぶ', kind: 'エレピ', bpm: 92, sky: 2 }, { id: 'prism', name: 'プリズムの階段', kind: 'レトロゲーム風', bpm: 132, sky: 2 }, { id: 'homerun', name: '柵越えファンファーレ', kind: 'ブラス', bpm: 126, sky: 1 },
  { id: 'gate', name: '光の門', kind: 'シンセ', bpm: 128, sky: 2 }, { id: 'echo', name: '虫の音さがし', kind: 'オルゴール', bpm: 108, sky: 2 }, { id: 'parry', name: '円陣の盾', kind: 'オーケストラ', bpm: 132, sky: 1 }, { id: 'punch', name: '拳のファンク', kind: 'ブラスとクラビ', bpm: 112, sky: 2 }, { id: 'hockey', name: '氷上ロック', kind: 'ギター', bpm: 140, sky: 3 },
];
export const DIFF = [{ id: 'easy', name: 'やさしい', gap: 0.42, hold: 4, near: 1.75 }, { id: 'normal', name: 'ふつう', gap: 0.205, hold: 3, near: 1.35 }, { id: 'hard', name: 'むずかしい', gap: 0.095, hold: 3, near: 1.05 }];
export const BARS = 32, sect = (bar) => bar < 8 ? 0 : bar < 16 ? 1 : bar < 24 ? 2 : 3, LEVEL = [1, 2, 3, 4]; // 節ごとの盛り上がり
const RY = { 0: 3, 8: 2, 4: 1.5, 12: 1.5 }; // 拍の重さ：間引くときに残す順

export function chart(id, d) { // → [{ t 秒, lane 0〜3, len 長押しの秒, sec }]
  const { bpm } = LIST.find((s) => s.id === id), P = parse(id), D = DIFF[d], u = 15 / bpm, ev = [];
  for (let b = 0; b < BARS; b++) { const S = P.S[sect(b) === 2 ? 'B' : 'A']; for (let i = 0; i < 16; i++) { const m = S.at[(b % 8) * 16 + i]; if (m) ev.push({ k: b * 16 + i, n: m[0], l: m[1] * 2, w: (RY[i] || (i % 2 ? 0 : 1)) + Math.min(1.5, m[1] * 0.4) }); } }
  // 近すぎる音は、軽いほうから間引く
  for (let go = true; go;) { go = false; for (let i = 1; i < ev.length; i++) if ((ev[i].k - ev[i - 1].k) * u < D.gap - 1e-6) { const x = ev[i].w > ev[i - 1].w ? i - 1 : i; ev.splice(x, 1); go = true; break; } }
  // 2 小節ごとに、その中の音の高さの順位でレーンを決める。高さが動いたらレーンも動かす
  let pl = 1, pn = 0, pk = -99; const out = [];
  for (let b = 0; b < BARS; b += 2) {
    const g = ev.filter((e) => e.k >= b * 16 && e.k < (b + 2) * 16), hs = [...new Set(g.map((e) => e.n))].sort((a, c) => a - c);
    for (const e of g) {
      const r = hs.length < 2 ? 0.5 : hs.indexOf(e.n) / (hs.length - 1); let l = Math.min(3, Math.floor(r * 3.999)); const near = (e.k - pk) * u;
      if (e.n !== pn && l === pl) { const s = e.n > pn ? 1 : -1; l = pl + s < 0 || pl + s > 3 ? pl - s : pl + s; } if (e.n === pn && near < 0.6) l = pl; if (l === pl && near < 0.17) l = pl < 2 ? pl + 1 : pl - 1; if (d === 0 && near < 0.6 && Math.abs(l - pl) > 2) l = pl + Math.sign(l - pl) * 2;
      out.push({ k: e.k, lane: l, l: e.l, hold: 0 }); pl = l; pn = e.n; pk = e.k;
    }
  }
  const N = out.length; for (let i = 0; i < N; i++) { const e = out[i], nx = i + 1 < N ? out[i + 1].k : BARS * 16; if (e.l >= D.hold * 2) { const h = Math.min(e.l - 1, nx - e.k - 2); if (h * u > 0.34) e.hold = h; } }
  const add = []; const busy = (k, l) => out.concat(add).some((o) => o.lane === l && k >= o.k - 1 && k <= o.k + o.hold + 1);
  if (d >= 1) for (let i = 0; i < N; i++) { // 節の頭や強い拍は両手で押す
    const e = out[i], s = sect(Math.floor(e.k / 16)), q = e.k % 32; const on = d === 2 ? (e.k % 8 === 0 && (s >= 1 || q === 0)) || (s === 3 && e.k % 4 === 0 && e.l >= 4) : s >= 1 && q === 0; if (!on) continue; const o = (e.lane + 2) % 4; if (!busy(e.k, o)) add.push({ k: e.k, lane: o, l: e.l, hold: d === 2 ? e.hold : 0 });
  }
  if (d === 2) for (const e of out.slice()) if (e.hold >= 4 && !add.some((a) => a.k === e.k && a.hold)) for (let k = e.k + 4; k <= e.k + e.hold - 1; k += 4) { const l = e.lane < 2 ? 2 + (k / 4 + e.lane) % 2 : (k / 4 + e.lane) % 2; if (!out.concat(add).some((o) => Math.abs(o.k - k) < 2 && o.lane === l)) add.push({ k, lane: l, l: 1, hold: 0 }); } // 長押しの間、反対の手で拍を打つ
  const all = out.concat(add).sort((a, b) => a.k - b.k || a.lane - b.lane).map((e) => ({ t: e.k * u, lane: e.lane, len: e.hold * u, sec: sect(Math.floor(e.k / 16)) })); all.forEach((e, i) => { e.pair = all.some((o, j) => j !== i && Math.abs(o.t - e.t) < 1e-6); }); return all;
}
export const songLen = (id) => BARS * 240 / LIST.find((s) => s.id === id).bpm;
export const stars = (id, d) => { const c = chart(id, d), n = c.length + c.filter((e) => e.len).length * 0.4; return Math.max(1, Math.min(10, Math.round(n / songLen(id) * 2.05 - 0.6))); };
