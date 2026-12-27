// 対戦相手・選手の人形：頭・胴・ひじとひざのある手足を 1 つのメッシュにまとめ、骨で動かす（1 人 = 1 ドローコール）
// 使い方：const f = makeFigure({ kind: 'ball', c1, c2 }); 位置は f.g、姿勢は f.P を書き換えて f.solve()
import * as THREE from './vendor/three.module.js';
import { Model, vmat, roundBox, lathe, joint } from './gfx.js?v=20261228real1';

const V3 = THREE.Vector3, UP = new V3(0, 1, 0), S = Math.sin, C = Math.cos;
const B = { torso: 0, head: 1, uaL: 2, uaR: 3, faL: 4, faR: 5, thL: 6, thR: 7, shL: 8, shR: 9, ftL: 10, ftR: 11, prop: 12, hip: 13 }, NB = 14;
const LEN = { ua: 0.28, fa: 0.27, th: 0.44, sh: 0.43 };
export const FIG = { B, LEN };

// 骨ごとの部品を集めて、骨の番号つきの 1 つの形にする
class Rig {
  constructor() { this.parts = Array.from({ length: NB }, () => new Model()); }
  add(b, geo, o) { this.parts[B[b]].add(geo, o); return this; }
  both(b, fn) { for (const s of [-1, 1]) fn(b + (s < 0 ? 'L' : 'R'), s); }
  build() {
    const M = new Model(), ix = [];
    this.parts.forEach((p, b) => { if (!p.n) return; for (const k of ['pos', 'nor', 'col', 'rme', 'uv']) for (const v of p[k]) M[k].push(v); for (const i of p.idx) M.idx.push(i + M.n); for (let i = 0; i < p.n; i++) ix.push(b, 0, 0, 0); M.n += p.n; });
    const g = M.build(), w = new Float32Array(M.n * 4); for (let i = 0; i < M.n; i++) w[i * 4] = 1;
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(ix), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); return g;
  }
}
const cap = (r, l, k = 0.85) => new THREE.CylinderGeometry(r * k, r, l, 14, 1).translate(0, l / 2, 0), ball = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);

function face(R, skin, hair) {
  R.add('head', ball(0.108, 24, 18), { c: skin, r: 0.6, s: [0.9, 1.12, 1], p: [0, 0.12, 0] }); R.add('head', cap(0.05, 0.12, 1), { c: skin, r: 0.65, p: [0, -0.05, 0.01] });
  for (const s of [-1, 1]) { R.add('head', ball(0.0135, 10, 8), { c: 0x15110f, r: 0.2, p: [s * 0.038, 0.128, -0.1], s: [1, 1.35, 0.6] }); R.add('head', ball(0.024, 10, 8), { c: skin, r: 0.6, p: [s * 0.098, 0.115, 0.005], s: [0.5, 1, 0.8] }); R.add('head', roundBox(0.034, 0.008, 0.01, 0.003, 1), { c: hair, r: 0.8, p: [s * 0.039, 0.16, -0.098], rot: [0, 0, -s * 0.12] }); }
  R.add('head', ball(0.016, 10, 8), { c: skin, r: 0.6, p: [0, 0.098, -0.108], s: [0.8, 1, 0.9] });
  R.add('head', new THREE.TorusGeometry(0.022, 0.0035, 6, 14, Math.PI), { c: 0x9a4a3e, r: 0.6, p: [0, 0.072, -0.096], rot: [0.2, 0, Math.PI] });
}
const KINDS = {
  // 野球：帽子（batter はヘルメット、catcher は面と胸当て）
  ball(R, o) {
    const { c1, c2, c3, skin, hair, role } = o, j = { c: c1, r: 0.85 }, p = { c: c2, r: 0.85 };
    face(R, skin, hair); R.add('head', new THREE.SphereGeometry(0.114, 22, 10, 0, 6.2832, 0, 1.75), { c: hair, r: 0.9, s: [0.92, 1.1, 1.02], p: [0, 0.122, 0.012], rot: [0.35, 0, 0] });
    if (role === 'catcher') { R.add('head', new THREE.SphereGeometry(0.128, 22, 12, 0, 6.2832, 0, 1.7), { c: c3, r: 0.35, p: [0, 0.135, 0.01] }); for (let i = 0; i < 4; i++) R.add('head', new THREE.TorusGeometry(0.1, 0.006, 6, 18, Math.PI), { c: 0x39425c, r: 0.4, m: 0.6, p: [0, 0.04 + i * 0.04, -0.05], rot: [-Math.PI / 2, 0, 0] }); R.add('torso', roundBox(0.36, 0.42, 0.1, 0.045, 3), { c: c3, r: 0.6, p: [0, 0.3, -0.12] }); }
    else { R.add('head', new THREE.SphereGeometry(role === 'batter' ? 0.128 : 0.119, 24, 12, 0, 6.2832, 0, 1.5), { c: c3, r: role === 'batter' ? 0.2 : 0.75, s: [0.94, 1.08, 1.03], p: [0, 0.137, 0] }); R.add('head', new THREE.CylinderGeometry(0.1, 0.105, 0.012, 24, 1, false, Math.PI / 2, Math.PI), { c: c3, r: 0.6, p: [0, 0.158, -0.07], rot: [0.14, 0, 0], s: [0.92, 1, 1.05] }); }
    R.add('torso', lathe([[0.02, 0], [0.142, 0.0], [0.15, 0.12], [0.172, 0.3], [0.182, 0.42], [0.15, 0.5], [0.06, 0.535], [0, 0.535]], 22), { ...j, s: [1.12, 1, 0.78] }); R.add('torso', roundBox(0.012, 0.42, 0.01, 0.004, 1), { c: c3, r: 0.8, p: [0, 0.24, -0.137], rot: [-0.05, 0, 0] });
    R.add('torso', roundBox(0.17, 0.05, 0.012, 0.005, 1), { c: c3, r: 0.8, p: [0, 0.37, -0.139], rot: [-0.02, 0, 0] });
    R.add('hip', lathe([[0, -0.1], [0.12, -0.1], [0.16, -0.02], [0.152, 0.05], [0, 0.05]], 20), { ...p, s: [1.1, 1, 0.82] }); R.add('torso', new THREE.CylinderGeometry(0.153, 0.156, 0.045, 28), { c: 0x1a1c26, r: 0.5, p: [0, 0.012, 0], s: [1.14, 1, 0.83] });
    R.both('ua', (b, s) => { R.add(b, ball(0.074), { ...j }); R.add(b, cap(0.068, 0.2, 0.96), j); R.add(b, cap(0.047, LEN.ua), { c: skin, r: 0.65 }); R.add(b, new THREE.TorusGeometry(0.066, 0.007, 6, 18), { c: c3, r: 0.8, p: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0] }); void s; });
    R.both('fa', (b, s) => {
      R.add(b, ball(0.045), { c: skin, r: 0.65 }); R.add(b, cap(0.045, LEN.fa, 0.74), { c: skin, r: 0.65 });
      if (s < 0 && role !== 'batter') { R.add(b, ball(0.1, 18, 12), { c: 0x8a4a22, top: 0xb56a34, r: 0.6, s: [1, 1.2, 0.5], p: [0, LEN.fa + 0.07, 0] }); R.add(b, new THREE.TorusGeometry(0.085, 0.018, 8, 22), { c: 0x6a3416, r: 0.6, p: [0, LEN.fa + 0.08, -0.035], s: [1, 1.2, 1] }); }
      else R.add(b, ball(0.045), { c: role === 'batter' ? c3 : skin, r: 0.65, s: [0.85, 1.15, 0.85], p: [0, LEN.fa + 0.03, 0] });
    });
    R.both('th', (b) => { R.add(b, ball(0.088), p); R.add(b, cap(0.088, LEN.th, 0.76), p); }); R.both('sh', (b) => { R.add(b, ball(0.068), p); R.add(b, cap(0.068, 0.22, 0.85), p); R.add(b, cap(0.056, LEN.sh, 0.72), { c: c3, r: 0.85 }); if (role === 'catcher') R.add(b, roundBox(0.11, 0.4, 0.05, 0.022, 2), { c: c3, r: 0.4, p: [0, 0.2, -0.055] }); });
    R.both('ft', (b) => { R.add(b, roundBox(0.085, 0.075, 0.25, 0.034, 3), { c: 0x1a1c26, r: 0.4, p: [0, 0.04, -0.05] }); R.add(b, roundBox(0.088, 0.018, 0.255, 0.008, 1), { c: 0xf2f4f8, r: 0.6, p: [0, 0.009, -0.05] }); });
    if (role === 'batter') R.add('prop', lathe([[0, 0], [0.026, 0.002], [0.029, 0.012], [0.0155, 0.036], [0.015, 0.26], [0.026, 0.54], [0.0345, 0.76], [0.026, 0.855], [0, 0.85]], 18), { c: 0xd9a55e, r: 0.4, p: [0, -0.06, 0] });
  },
  // アイスホッケー：防具でふくらんだ体と、氷に届く棒
  hockey(R, o) {
    const { c1, c2, c3, skin, hair, role } = o, j = { c: c1, r: 0.8 }, p = { c: c2, r: 0.7 }, G = role === 'goalie';
    face(R, skin, hair);
    R.add('head', new THREE.SphereGeometry(0.128, 24, 14, 0, 6.2832, 0, G ? 2.1 : 1.62), { c: c3, r: 0.25, s: [0.95, 1.06, 1.06], p: [0, 0.13, 0.012], rot: [G ? 0.35 : 0.2, 0, 0] });
    if (G) { for (let i = 0; i < 5; i++) R.add('head', new THREE.TorusGeometry(0.108, 0.0055, 6, 20, Math.PI), { c: 0xdfe6f6, r: 0.25, m: 0.8, p: [0, 0.045 + i * 0.032, -0.03], rot: [-Math.PI / 2, 0, 0] }); for (let i = -2; i < 3; i++) R.add('head', new THREE.CylinderGeometry(0.004, 0.004, 0.15, 6), { c: 0xdfe6f6, r: 0.25, m: 0.8, p: [i * 0.034, 0.105, -0.133 + Math.abs(i) * 0.012] }); }
    else R.add('head', new THREE.CylinderGeometry(0.118, 0.122, 0.07, 26, 1, true, Math.PI * 0.62, Math.PI * 0.76), { c: 0x9fd4ff, r: 0.08, m: 0.4, p: [0, 0.125, -0.012] });
    const k = G ? 1.18 : 1; R.add('torso', lathe([[0.02, -0.04], [0.19, -0.05], [0.198, 0.1], [0.215, 0.28], [0.222, 0.42], [0.18, 0.52], [0.07, 0.56], [0, 0.56]], 24), { ...j, s: [1.12 * k, 1, 0.86 * k] });
    for (const [y, w, c] of [[0.0, 0.045, c3], [0.06, 0.02, 0xf4f6fb]]) R.add('torso', new THREE.CylinderGeometry(0.2 + y * 0.08, 0.199 + y * 0.08, w, 26, 1, true), { c, r: 0.8, p: [0, y, 0], s: [1.13 * k, 1, 0.87 * k] });
    R.add('torso', ball(0.075, 18, 12), { c: c3, r: 0.8, s: [1, 1, 0.18], p: [0, 0.3, -0.183 * k] }); R.add('torso', ball(0.05, 18, 12), { c: 0xf4f6fb, r: 0.8, s: [1, 1, 0.24], p: [0, 0.3, -0.188 * k] });
    R.add('hip', lathe([[0, -0.2], [0.17, -0.2], [0.195, -0.06], [0.18, 0.05], [0, 0.05]], 22), { ...p, s: [1.12 * k, 1, 0.92 * k] });
    R.both('ua', (b) => { R.add(b, ball(0.1), { ...j, s: [1, 1, 1] }); R.add(b, cap(0.088 * k, LEN.ua, 0.86), j); R.add(b, new THREE.CylinderGeometry(0.083 * k, 0.085 * k, 0.05, 16, 1, true), { c: c3, r: 0.8, p: [0, 0.18, 0] }); });
    R.both('fa', (b, s) => {
      R.add(b, ball(0.078 * k), j); R.add(b, cap(0.077 * k, LEN.fa * 0.85, 0.85), j); R.add(b, new THREE.CylinderGeometry(0.073 * k, 0.075 * k, 0.04, 16, 1, true), { c: 0xf4f6fb, r: 0.8, p: [0, 0.13, 0] });
      if (G && s < 0) { R.add(b, ball(0.15, 20, 14), { c: c3, r: 0.55, s: [1, 1.15, 0.42], p: [0, LEN.fa + 0.1, 0] }); R.add(b, new THREE.TorusGeometry(0.13, 0.028, 8, 26), { c: 0xf4f6fb, r: 0.55, p: [0, LEN.fa + 0.1, -0.04], s: [1, 1.15, 1] }); }
      else if (G) { R.add(b, roundBox(0.24, 0.36, 0.06, 0.025, 2), { c: 0xf4f6fb, r: 0.5, p: [0, LEN.fa + 0.02, -0.07] }); R.add(b, roundBox(0.2, 0.05, 0.07, 0.015, 1), { c: c3, r: 0.5, p: [0, LEN.fa + 0.1, -0.07] }); }
      else { R.add(b, roundBox(0.1, 0.14, 0.12, 0.04, 3), { c: c3, r: 0.6, p: [0, LEN.fa, 0] }); R.add(b, roundBox(0.108, 0.02, 0.128, 0.008, 1), { c: 0xf4f6fb, r: 0.6, p: [0, LEN.fa - 0.05, 0] }); }
    });
    R.both('th', (b) => { R.add(b, ball(0.112), p); R.add(b, cap(0.118, 0.3, 0.92), p); R.add(b, cap(0.09, LEN.th, 0.85), { c: c1, r: 0.85 }); });
    R.both('sh', (b) => { R.add(b, ball(0.088), { c: c1, r: 0.85 }); if (G) { R.add(b, roundBox(0.28, 0.66, 0.13, 0.05, 3), { c: 0xf4f6fb, r: 0.5, p: [0, 0.2, -0.09] }); for (const y of [0.02, 0.2, 0.38]) R.add(b, roundBox(0.285, 0.05, 0.135, 0.02, 1), { c: c3, r: 0.5, p: [0, y, -0.093] }); } R.add(b, cap(0.09, LEN.sh, 0.7), { c: c1, r: 0.85 }); for (const [y, c] of [[0.16, c3], [0.22, 0xf4f6fb]]) R.add(b, new THREE.CylinderGeometry(0.083, 0.086, 0.045, 16, 1, true), { c, r: 0.85, p: [0, y, 0] }); });
    R.both('ft', (b) => { R.add(b, roundBox(0.095, 0.12, 0.27, 0.04, 3), { c: 0x14161f, r: 0.3, p: [0, 0.12, -0.05] }); R.add(b, roundBox(0.02, 0.05, 0.27, 0.008, 1), { c: 0xf4f6fb, r: 0.5, p: [0, 0.045, -0.05] }); R.add(b, roundBox(0.006, 0.025, 0.3, 0.002, 1), { c: 0xdfe6f6, r: 0.1, m: 1, p: [0, 0.012, -0.05] }); });
    // 棒：付け根（上の手）が原点、+Y へ伸びて先にブレード
    const L = o.stick || 1.42; R.add('prop', roundBox(0.022, L, 0.032, 0.006, 1), { c: 0x22252f, r: 0.35, p: [0, L / 2 - 0.05, 0] }); R.add('prop', roundBox(0.026, 0.14, 0.036, 0.006, 1), { c: 0xf4f6fb, r: 0.9, p: [0, 0.02, 0] });
    if (G) R.add('prop', roundBox(0.024, 0.6, 0.09, 0.008, 1), { c: 0xf4f6fb, r: 0.5, p: [0, L - 0.36, 0] }); R.add('prop', roundBox(0.018, 0.075, G ? 0.36 : 0.3, 0.008, 1), { c: c3, r: 0.6, p: [0, L - 0.06, -0.13], rot: [0.62, 0, 0] });
  },
  // 浴衣：すそは腰の骨につき、足は下駄だけ見える
  yukata(R, o) {
    const { c1, c2, c3, skin, hair, style } = o, w = { c: c1, r: 0.85 };
    face(R, skin, hair);
    if (style !== 'bald') R.add('head', new THREE.SphereGeometry(0.115, 24, 12, 0, 6.2832, 0, 1.72), { c: hair, r: 0.7, s: [0.95, 1.1, 1.02], p: [0, 0.127, 0.012], rot: [0.62, 0, 0] });
    if (style === 'bun') R.add('head', ball(0.05), { c: hair, r: 0.7, p: [0, 0.25, 0.05] }); if (style === 'band' || style === 'bald') { R.add('head', new THREE.TorusGeometry(0.106, 0.013, 8, 30), { c: 0xf4f6fb, r: 0.8, rot: [Math.PI / 2 - 0.12, 0, 0], p: [0, 0.178, 0], s: [0.94, 1.03, 1] }); for (const s of [-1, 1]) R.add('head', roundBox(0.02, 0.09, 0.012, 0.004, 1), { c: 0xf4f6fb, r: 0.8, p: [s * 0.022, 0.15, 0.118], rot: [0.3, 0, s * 0.35] }); }
    if (style === 'bald') { for (const s of [-1, 1]) R.add('head', ball(0.02, 8, 6), { c: 0xf4f6fb, r: 0.9, s: [2, 0.6, 0.6], p: [s * 0.045, 0.165, -0.1], rot: [0, 0, -s * 0.3] }); R.add('head', new THREE.ConeGeometry(0.05, 0.2, 14), { c: 0xf4f6fb, r: 0.9, p: [0, -0.02, -0.085], rot: [Math.PI + 0.15, 0, 0], s: [1, 1, 0.6] }); }
    R.add('torso', lathe([[0.02, 0], [0.15, 0], [0.155, 0.14], [0.172, 0.3], [0.178, 0.42], [0.14, 0.5], [0.06, 0.535], [0, 0.535]], 22), { ...w, s: [1.12, 1, 0.8] }); for (const s of [-1, 1]) R.add('torso', roundBox(0.03, 0.3, 0.03, 0.008, 1), { c: 0xf4f6fb, r: 0.8, p: [s * 0.045, 0.375, -0.128], rot: [-0.05, 0, s * 0.32] });
    R.add('torso', new THREE.CylinderGeometry(0.163, 0.163, 0.13, 24), { c: c3, r: 0.75, p: [0, 0.075, 0], s: [1.12, 1, 0.84] }); R.add('torso', roundBox(0.2, 0.14, 0.08, 0.03, 2), { c: c3, r: 0.75, p: [0, 0.1, 0.15] });
    R.add('hip', lathe([[0, -0.86], [0.2, -0.86], [0.195, -0.5], [0.175, -0.15], [0.16, 0.02], [0, 0.02]], 26), { c: c1, r: 0.85, s: [1.08, 1, 0.95] }); R.add('hip', roundBox(0.012, 0.84, 0.02, 0.005, 1), { c: c2, r: 0.85, p: [0.05, -0.43, -0.172], rot: [-0.04, 0, 0.02] }); for (let i = 0; i < 5; i++) R.add('hip', new THREE.CylinderGeometry(0.201 - i * 0.004, 0.202 - i * 0.004, 0.018, 26, 1, true), { c: c2, r: 0.85, p: [0, -0.82 + i * 0.09, 0], s: [1.08, 1, 0.95] });
    R.both('ua', (b) => { R.add(b, ball(0.078), w); R.add(b, cap(0.078, LEN.ua, 1.12), w); }); R.both('fa', (b) => { R.add(b, new THREE.CylinderGeometry(0.1, 0.082, 0.15, 14, 1, true).translate(0, 0.06, 0), w); R.add(b, new THREE.TorusGeometry(0.1, 0.007, 6, 18), { c: c2, r: 0.8, rot: [Math.PI / 2, 0, 0], p: [0, 0.135, 0] }); R.add(b, cap(0.045, LEN.fa, 0.72), { c: skin, r: 0.65 }); R.add(b, ball(0.045), { c: skin, r: 0.65, s: [0.85, 1.15, 0.85], p: [0, LEN.fa + 0.03, 0] }); });
    R.both('ft', (b) => { R.add(b, roundBox(0.095, 0.02, 0.24, 0.008, 1), { c: 0x9a6a3c, r: 0.7, p: [0, 0.055, -0.03] }); for (const z of [-0.09, 0.04]) R.add(b, roundBox(0.085, 0.045, 0.02, 0.005, 1), { c: 0x7a4f2a, r: 0.7, p: [0, 0.022, z] }); R.add(b, roundBox(0.08, 0.06, 0.2, 0.03, 2), { c: 0xf4f6fb, r: 0.8, p: [0, 0.09, -0.02] }); });
    racketParts((g, q) => R.add('prop', g, q));
  },
};
// 卓球のラケット：握りの中心が原点、+Y が先、面は ±X（-X が赤）
export function racketParts(add) {
  const disc = (r, h) => new THREE.CylinderGeometry(r, r, h, 36).rotateZ(Math.PI / 2);
  add(disc(0.079, 0.007), { c: 0xd8a866, r: 0.55, p: [0, 0.135, 0], s: [1, 1.04, 0.97] }); add(disc(0.0765, 0.0035), { c: 0xc8202c, r: 0.55, p: [-0.0048, 0.1375, 0], s: [1, 1.04, 0.97] }); add(disc(0.0765, 0.0035), { c: 0x17181e, r: 0.5, p: [0.0048, 0.1375, 0], s: [1, 1.04, 0.97] });
  add(roundBox(0.022, 0.105, 0.03, 0.009, 2), { c: 0x7a3f1e, top: 0xb87a44, r: 0.5, p: [0, 0.005, 0] }); add(roundBox(0.0235, 0.1, 0.006, 0.003, 1), { c: 0xe8c890, r: 0.5, p: [0, 0.003, 0] }); add(roundBox(0.018, 0.035, 0.05, 0.008, 1), { c: 0xd8a866, r: 0.55, p: [0, 0.062, 0] });
}

const _hm = new THREE.Matrix4(), cache = {}, _a = new V3(), _b = new V3(), _d = new V3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), ONE = new V3(1, 1, 1);
export function makeFigure(o = {}) {
  o = { kind: 'ball', c1: 0xf2f4f8, c2: 0xf2f4f8, c3: 0x1c4f97, skin: 0xe0b08c, hair: 0x2a201c, role: '', style: '', ...o };
  const key = JSON.stringify(o); let geo = cache[key]; if (!geo) { const R = new Rig(); KINDS[o.kind](R, o); geo = cache[key] = R.build(); }
  const g = new THREE.Group(), mesh = new THREE.SkinnedMesh(geo, o.mat || (makeFigure.mat ||= vmat({ matte: true }))), bones = Array.from({ length: NB }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; g.add(b); return b; });
  g.add(mesh); mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = o.shadow !== false; mesh.receiveShadow = false;
  // 姿勢（人形の座標：正面が -Z、床が y=0）。hip 腰の位置, lean 前かがみ, twist 上体のひねり, roll 横への傾き
  const P = { hip: new V3(0, 0.9, 0), hipYaw: 0, lean: 0, twist: 0, roll: 0, headYaw: 0, headPitch: 0, L: new V3(-0.25, 0.85, -0.1), R: new V3(0.25, 0.85, -0.1), fL: new V3(-0.12, 0, 0), fR: new V3(0.12, 0, 0), yL: 0.12, yR: -0.12, tL: 0, tR: 0, elbow: new V3(0, -1, 0.5), knee: new V3(0, 0.1, -1), prop: new V3(), propQ: new THREE.Quaternion() };
  const set = (i, p, q) => { bones[i].matrix.compose(p, q, ONE); bones[i].matrixWorldNeedsUpdate = true; };
  const limb = (i, a, b) => { _d.subVectors(b, a).normalize(); _q.setFromUnitVectors(UP, _d); set(i, a, _q); };
  const tq = new THREE.Quaternion(), sh = new V3(), el = new V3(), wr = new V3(), pole = new V3();
  const arm = (s, T, u, f) => {
    sh.set(s * 0.19, 0.47, 0).applyQuaternion(tq).add(P.hip); wr.copy(T); _b.subVectors(wr, sh); const m = (LEN.ua + LEN.fa) * 0.995; if (_b.length() > m) wr.copy(sh).addScaledVector(_b, m / _b.length());
    pole.set(P.elbow.x + s * 0.5, P.elbow.y, P.elbow.z).applyQuaternion(tq); joint(sh, wr, LEN.ua, LEN.fa, pole, el); limb(u, sh, el); limb(f, el, wr); (s < 0 ? F.wL : F.wR).copy(wr);
  };
  const leg = (s, T, yaw, tilt, t, k, f) => {
    sh.set(s * 0.095, -0.05, 0).applyAxisAngle(UP, P.hipYaw).add(P.hip); wr.copy(T); wr.y += 0.09; _b.subVectors(wr, sh); const m = (LEN.th + LEN.sh) * 0.998; if (_b.length() > m) wr.copy(sh).addScaledVector(_b, m / _b.length());
    pole.copy(P.knee).applyAxisAngle(UP, P.hipYaw + yaw * 0.6); joint(sh, wr, LEN.th, LEN.sh, pole, el); limb(t, sh, el); limb(k, el, wr); _a.copy(wr); _a.y -= 0.09; _q.setFromEuler(_e.set(tilt, P.hipYaw + yaw, 0, 'YXZ')); set(f, _a, _q);
  };
  const F = { g, mesh, P, bones, wL: new V3(), wR: new V3(),
    solve() {
      tq.setFromEuler(_e.set(-P.lean, P.hipYaw + P.twist, P.roll, 'YXZ')); _q.setFromAxisAngle(UP, P.hipYaw); set(B.hip, P.hip, _q); set(B.torso, P.hip, tq);
      _a.set(0, 0.56, 0).applyQuaternion(tq).add(P.hip); _q.setFromEuler(_e.set(P.headPitch, P.hipYaw + P.twist * 0.4 + P.headYaw, 0, 'YXZ')); set(B.head, _a, _q);
      arm(-1, P.L, B.uaL, B.faL); arm(1, P.R, B.uaR, B.faR); leg(-1, P.fL, P.yL, P.tL, B.thL, B.shL, B.ftL); leg(1, P.fR, P.yR, P.tR, B.thR, B.shR, B.ftR); set(B.prop, P.prop, P.propQ); return F;
    },
    // 立ち姿・走り・滑り（ph: 位相, k: 大きさ 0〜1）
    stand(t = 0) { const b = S(t * 2) * 0.008; P.hip.set(0, 0.9 + b, 0); P.hipYaw = P.twist = P.roll = P.headYaw = P.headPitch = 0; P.lean = 0.05; P.L.set(-0.27, 0.9 + b, -0.06); P.R.set(0.27, 0.9 + b, -0.06); P.fL.set(-0.13, 0, 0); P.fR.set(0.13, 0, 0); P.tL = P.tR = 0; return F; },
    crouch(d = 0.2, w = 0.24, t = 0) { F.stand(t); P.hip.y = 0.9 - d; P.hip.z = 0.08; P.lean = 0.35 + d; P.fL.x = -w; P.fR.x = w; P.L.set(-0.2, 0.62 - d * 0.4, -0.42); P.R.set(0.2, 0.62 - d * 0.4, -0.42); return F; },
    run(ph, k = 1) { const a = S(ph), c = C(ph); P.hip.set(0, 0.87 + Math.abs(c) * 0.05 * k, 0); P.hipYaw = 0; P.twist = a * 0.25 * k; P.roll = 0; P.lean = 0.18 * k + 0.04; P.headYaw = -P.twist * 0.4; P.headPitch = 0; P.fL.set(-0.09, Math.max(0, c) * 0.3 * k, a * 0.42 * k); P.fR.set(0.09, Math.max(0, -c) * 0.3 * k, -a * 0.42 * k); P.tL = -Math.max(0, a) * 0.6 * k; P.tR = -Math.max(0, -a) * 0.6 * k; P.L.set(-0.24, 1.08 + a * -0.1 * k, -0.12 - a * -0.3 * k * -1); P.R.set(0.24, 1.08 + a * 0.1 * k, -0.12 - a * 0.3 * k); return F; },
    skate(ph, k = 1) { const a = S(ph), l = Math.max(0, a), r = Math.max(0, -a); P.hip.set(a * -0.05 * k, 0.8, 0.02); P.hipYaw = 0; P.twist = a * 0.12 * k; P.roll = a * 0.06 * k; P.lean = 0.5; P.headPitch = 0.25; P.headYaw = 0; P.fL.set(-0.14 - l * 0.26 * k, l * 0.1 * k, 0.06 + l * 0.42 * k); P.fR.set(0.14 + r * 0.26 * k, r * 0.1 * k, 0.06 + r * 0.42 * k); P.yL = 0.15 + l * 0.6 * k; P.yR = -0.15 - r * 0.6 * k; P.tL = -l * 0.35 * k; P.tR = -r * 0.35 * k; return F; },
    // 棒やバットを持たせる：根元 a から b の方向へ
    hold(a, b, roll = 0) { P.prop.copy(a); _d.subVectors(b, a).normalize(); P.propQ.setFromUnitVectors(UP, _d); if (roll.isVector3) { _a.copy(roll).addScaledVector(_d, -roll.dot(_d)).normalize().negate(); P.propQ.setFromRotationMatrix(_hm.makeBasis(_b.crossVectors(_d, _a), _d, _a)); } else if (roll) P.propQ.multiply(_q.setFromAxisAngle(UP, roll)); return F; } };
  F.stand().solve(); return F;
}
