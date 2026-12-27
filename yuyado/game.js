'use strict';
// ===== 画面・入力・演出 =====
const $ = s => document.querySelector(s), cv = $('#c'), X = cv.getContext('2d');
const Q = new URLSearchParams(location.search), TAU = Math.PI * 2;
const KEYS = Object.keys(YOKAI), ROW = Object.fromEntries(KEYS.map((k, i) => [k, i]));
const save = Object.assign({ best: [0, 0, 0], seen: {}, s: 0.7, m: 0.5, tut: 0, level: 1 }, (() => { try { return JSON.parse(localStorage.getItem('yuyado.v1')) || {}; } catch (e) { return {}; } })());
const store = () => { try { localStorage.setItem('yuyado.v1', JSON.stringify(save)); } catch (e) { /* 保存できなくても遊べる */ } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const img = {}; for (const n of ['bg', 'bath', 'yokai']) { const i = new Image(); i.onload = () => { img[n] = i; }; i.src = `img/${n}.webp`; }
/* 湯船の絵の中で、湯の部分がどこにあるか（絵の幅・高さに対する割合。.dev/yuyado_art/make.py が測る） */
const HOLE = { ar: 0.549, x: 0.491, y: 0.482, rx: 0.389, ry: 0.288 };
let S = null, W = 0, H = 0, D = 1, L = null, paused = true, sel = null, drag = null, tut = -1, tutT = 0, shown = 0, shake = 0, now = 0, warnT = 0, autop = Q.has('bot'), botT = 0;
const fl = [], pt = [], steam = [], leaf = []; const wob = [0, 0, 0], ease = new Map();

// ----- 配置 -----
function layout() {
  D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D;
  const port = H > W * 1.02, small = H < 480, top = small ? 48 : 60, bs = small ? 40 : W < 500 ? 44 : 50; let x0 = 0, y0 = top, w = W, h = H - top; const q = [];
  if (port) { const ch = Math.min(150, H * 0.17), cw = (W - 16) / 4; for (let i = 0; i < 4; i++) q.push({ x: 8 + i * cw, y: top + 4, w: cw - 6, h: ch }); y0 = top + ch + 30; h = H - y0 - 78; }
  else { const cw = Math.min(210, Math.max(132, W * 0.17)), ch = Math.min(130, (H - top - 34) / 4); for (let i = 0; i < 4; i++) q.push({ x: 10, y: top + 4 + i * ch, w: cw, h: ch - 8 }); x0 = cw + 14; w = W - x0 - 6; }
  const c = bs + 12, bw = Math.min(w * (port ? 0.49 : 0.37), (h / 2 - c) / (HOLE.ar * 1.2)), bh = bw * HOLE.ar, up = bh * 0.2;
  const slack = Math.max(0, h - 2 * (bh + up + c)), g = Math.min(slack / 3, port ? 90 : 60), cx = x0 + w / 2, y1 = y0 + (slack - g) / 2 + up + bh / 2, y2 = y1 + bh + c + up + g, sx = port ? Math.min(w * 0.25, bw * 0.55) : Math.max(bw * 0.86, Math.min(w * 0.31, bw * (small ? 1.3 : 0.95)));
  const b = [{ x: cx - sx, y: y2 }, { x: cx, y: y1 }, { x: cx + sx, y: y2 }];
  const ex = port ? Math.min(bw * 0.12, 30) : bw * 0.12;
  const v = [{ x: b[0].x - ex, y: y1 + (port ? bh * 0.1 : 0) }, { x: cx, y: port ? y2 - bh * 0.5 : y2 - bh * 0.12 }, { x: b[2].x + ex, y: y1 + (port ? bh * 0.1 : 0) }];
  L = { port, small, top, bs, q, b, v, bw, bh, c, cx, x0, w, gh: bh * 0.74, cash: port ? { x: W / 2, y: H - 34, w: Math.min(W - 24, 420), h: 52 } : { x: cx, y: Math.min(H - 34, y2 + bh * 0.5 + c * 0.55), w: Math.max(110, Math.min(230, sx * 2 - bw - 12)), h: small ? 44 : 58 } };
  L.pw = port ? { x: W / 2, y: H - 72 } : { x: cx, y: L.cash.y - L.cash.h / 2 - 14 };
  const ctl = $('#ctl'); if (!ctl.children.length) {
    for (let i = 0; i < 3; i++) { mk('k', '冷ます', 'ZXC'[i], () => act.heat(i, -1), `${BATHS[i]}を冷ます`); mk('h', '熱く', 'ASD'[i], () => act.heat(i, 1), `${BATHS[i]}を熱くする`); }
    for (let i = 0; i < 3; i++) mk('v', '栓', 'QWE'[i], () => act.valve(i), `${BATHS[EDGES[i][0]]}と${BATHS[EDGES[i][1]]}の間の栓`);
    mk('', '湯上がり', 'Space', () => act.cash(), '満足した客を帰す').id = 'cash';
  }
  const e = [...ctl.children], put = (el, x, y, w, h) => { el.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;min-height:0;font-size:${el.id ? '' : (w < 46 ? 12 : 14) + 'px'}`; };
  for (let i = 0; i < 3; i++) { const p = L.b[i], y = p.y + bh / 2 + bs / 2 + 4; put(e[i * 2], p.x - bw / 2 + bs / 2, y, bs, bs); put(e[i * 2 + 1], p.x + bw / 2 - bs / 2, y, bs, bs); const vs = small ? 44 : port ? 48 : 58; put(e[6 + i], L.v[i].x, L.v[i].y, vs, vs); p.th = { x: p.x, y, w: bw - bs * 2 - 16 }; }
  put(e[9], L.cash.x, L.cash.y, L.cash.w, L.cash.h); $('#pw').style.cssText = `left:${L.pw.x}px;top:${L.pw.y}px`; $('#tip').style.top = (port ? L.q[0].y + L.q[0].h + 4 : top) + 'px';
}
function mk(c, t, k, f, a) { const b = document.createElement('button'); b.className = c; b.innerHTML = `<span>${t}</span><kbd>${k}</kbd>`; b.setAttribute('aria-label', a); b.onclick = () => { f(); b.blur(); }; $('#ctl').append(b); return b; }

// ----- 操作 -----
const live = () => S && !paused && S.phase === 'play';
const act = {
  heat: (b, d) => live() && Sim.heat(S, b, d), valve: i => live() && Sim.toggle(S, i),
  cash: id => { if (live() && !Sim.cash(S, id)) Snd.play('no'); },
  seat: b => { if (!live()) return; const g = sel && Sim.find(S, sel) || S.wait[0]; if (g && Sim.seat(S, g.id, b)) { sel = null; drag = null; } },
  cycle: d => { if (!live()) return; const l = Sim.all(S).filter(g => !g.done); if (!l.length) return; const i = l.findIndex(g => g.id === sel); sel = l[i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length].id; Snd.play('ui'); },
};
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; document.body.classList.add('pc'); const k = e.key.toLowerCase(), pick = $('#dlg .cards');
  if (pick && '123'.includes(k)) { if (e.repeat) return; const b = pick.children[+k - 1]; if (b) b.click(); return; }
  if ((k === 'p' || k === 'escape') && S && !e.repeat) { if (!paused) menu(); else if ($('#dlg').dataset.k === 'menu') close(); return; }
  if (!live() || e.repeat) return; Snd.init(); let i;
  if ((i = '123'.indexOf(k)) >= 0) act.seat(i); else if ((i = 'qwe'.indexOf(k)) >= 0) act.valve(i); else if ((i = 'asd'.indexOf(k)) >= 0) act.heat(i, 1); else if ((i = 'zxc'.indexOf(k)) >= 0) act.heat(i, -1);
  else if (k === ' ') act.cash(); else if (k === 'arrowdown' || k === 'arrowright') act.cycle(1); else if (k === 'arrowup' || k === 'arrowleft') act.cycle(-1); else return;
  e.preventDefault();
});
const bathAt = (x, y) => L.b.findIndex(b => Math.abs(x - b.x) < L.bw * 0.5 && y > b.y - L.bh * 0.75 && y < b.y + L.bh * 0.52);
function guestAt(x, y) {
  for (let i = 0; i < S.wait.length; i++) { const q = L.q[i]; if (x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h) return S.wait[i]; }
  let r = null, m = 1e9; for (const g of Sim.seated(S)) { const p = spot(g), s = YOKAI[g.k].big ? 1.35 : 1, d = Math.abs(x - p.x); if (d < L.gh * 0.55 * s && y < p.y + 24 && y > p.y - L.gh * s && d < m) { m = d; r = g; } } return r;
}
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') document.body.classList.add('pc'); Snd.init(); if (!live()) return; const x = e.clientX, y = e.clientY, g = guestAt(x, y), b = bathAt(x, y), s = sel && Sim.find(S, sel);
  if (g && g.done) { act.cash(g.id); return; }
  if (s && b >= 0 && s.b !== b) { act.seat(b); return; }
  if (g) { drag = { id: g.id, x, y, x0: x, y0: y, mv: false, was: sel === g.id }; sel = g.id; Snd.play('pick'); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* なくても動く */ } } else sel = null;
});
cv.addEventListener('pointermove', e => { if (drag) { drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) > 10) drag.mv = true; } });
const drop = e => { if (!drag) return; const d = drag; drag = null; if (e.type === 'pointercancel') return; if (d.mv) { const b = bathAt(d.x, d.y); if (b >= 0 && live()) { sel = d.id; if (Sim.find(S, d.id)) act.seat(b); } sel = null; } else if (d.was) sel = null; };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
addEventListener('resize', layout); document.addEventListener('visibilitychange', () => { if (document.hidden && live() && !autop) menu(); });

// ----- できごと → 音と演出 -----
const FACE = { ok: 0, hot: 1, cold: 2 };
function spot(g) { const b = L.b[g.b], s = S.baths[g.b].s, i = s.indexOf(g), big = YOKAI[g.k].big; return { x: b.x + (HOLE.x - 0.5) * L.bw + (big ? 0 : (i ? 1 : -1) * L.bw * 0.165), y: b.y + (HOLE.y - 0.5) * L.bh + L.bh * (big ? 0.15 : 0.12) }; }
function say(x, y, t, c = '#fff', s = 20, life = 1.2) { fl.push({ x, y, t, c, s: L.small ? s * 0.8 : s, a: 0, life }); if (fl.length > 30) fl.shift(); }
function burst(x, y, n, c, v = 160, g = 260) { for (let i = 0; i < n && pt.length < 260; i++) { const a = Math.random() * TAU, s = v * (0.3 + Math.random()); pt.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.6, g, a: 0, life: 0.5 + Math.random() * 0.6, c: Array.isArray(c) ? c[i % c.length] : c, r: 2 + Math.random() * 3 }); } }
function banner(t, sub = '', g = false) { const b = $('#ban'); b.className = g ? 'g' : ''; b.innerHTML = t + (sub ? `<small>${sub}</small>` : ''); void b.offsetWidth; b.classList.add('on'); }
function events() {
  for (const v of S.ev) {
    const p = v.b >= 0 ? L.b[v.b] : null;
    switch (v.e) {
      case 'come': Snd.play('come'); break;
      case 'seat': Snd.play('seat'); wob[v.b] = 1; { const q = spot(v.g); burst(q.x, q.y, 16, ['#dffcff', '#9fe8ee'], 150, 420); } break;
      case 'full': Snd.play('no'); say(p.x, p.y - L.bh * 0.3, '席が足りない', '#ffd0c0', 18); break;
      case 'valve': Snd.play(v.on ? 'open' : 'close'); break;
      case 'heat': Snd.play(v.dir > 0 ? 'hot' : 'cold'); wob[v.b] = 0.7; burst(p.x, p.y, 14, v.dir > 0 ? ['#ff8a4a', '#ffd06a'] : ['#bfeaff', '#ffffff'], 130, -40); break;
      case 'nopower': Snd.play('no'); say(L.pw.x, L.pw.y - 16, '薪と氷がたまるのを待とう', '#ffd0c0', 15); break;
      case 'done': { const q = spot(v.g); Snd.play('done'); say(q.x, q.y - L.gh, '満足！', '#ffe08a', 20); burst(q.x, q.y - L.gh * 0.5, 14, ['#ffe08a', '#fff']); break; }
      case 'shift': { const q = spot(v.g); Snd.play('shift'); say(q.x, q.y - L.gh, '熱い湯がいい！', '#ffb072', 18, 1.8); break; }
      case 'pay': Snd.play('pay', v.n); say(p.x, p.y - L.bh * 0.2 - ((v.n - 1) % 6) * (L.small ? 17 : 24), `+${v.v}` + (v.m > 1 ? ` ×${v.m}` : ''), '#ffd96a', 20 + Math.min(4, v.n) * 3); burst(p.x, p.y - L.bh * 0.2, 12, ['#ffd06a', '#fff3c0'], 200); save.seen[v.g.k] = (save.seen[v.g.k] || 0) + 1; break;
      case 'goku': Snd.play('goku'); banner('極楽連鎖', `+${v.v}`, true); shake = calm ? 0 : 0.35; for (const b of L.b) burst(b.x, b.y, 40, ['#ffb0c8', '#ffe08a', '#fff', '#ff7a5a'], 330, 160); break;
      case 'angry': { Snd.play('angry'); const w = v.why === 'wait', q = w ? L.q[0] : null, x = w ? q.x + q.w / 2 : p.x, y = w ? q.y + q.h / 2 : p.y - L.bh * 0.4; say(x, y, { wait: '待ちくたびれた', hot: '熱すぎる！', cold: '寒すぎる！' }[v.why], '#ff9a8a', 19, 1.8); say(x, y + 24, '評判 -1', '#ff9a8a', 16, 1.8); shake = calm ? 0 : 0.25; break; }
      case 'rep': say(W / 2, L.top + 30, '評判 +1', '#ffc08a', 20); break;
      case 'night': banner(Sim.nightName(S), S.night < 5 ? `${S.night + 1} / 5 日目` : `あと何日続くか`); Snd.play('night'); Snd.music(S.night >= 4 ? 'hyakki' : 'yoi'); break;
      case 'pick': pickDlg(); break; case 'win': case 'lose': result(v.e === 'win'); break;
    }
    if (v.e === 'angry' || v.e === 'pay') { if (sel === v.g.id) sel = null; }
  }
  S.ev.length = 0; if (sel && !Sim.find(S, sel)) sel = null;
}

// ----- はじめての練習 -----
const TUT = [
  ['豆狸が来ました。つかんで湯船まで運びましょう（押して選び、湯船を押しても入れます）。', () => Sim.seated(S).length > 0],
  ['河童の適温は 32〜37℃。「左の湯」に入れて、「冷ます」を押しましょう。', () => { const k = Sim.find(S, S.kid); return !k || k.b >= 0 && !Sim.off(S, k, k.b); }, () => { S.kid = Sim.arrive(S, S.next.shift()).id; }],
  ['丸い栓を押して開けると、2 つの湯が混ざって温度が近づきます。どれか開けてみましょう。', () => S.valve.some(v => v)],
  ['開けたままだと温度が変わり続けます。もう一度押して閉めましょう。', () => !S.valve.some(v => v)],
  ['満足した客は光ります。「湯上がり」で帰すと、お代がもらえます。', () => S.served > 0],
  ['まとめて帰すほどお代が増え、3 つの湯から続けて帰すと「極楽連鎖」。ただし待たせすぎると、ひとりで帰ります。', () => tutT > 7],
];
function tutorial(dt) {
  tutT += dt; for (const g of Sim.seated(S)) g.pat = Math.max(40, g.pat);
  if (TUT[tut][1]()) { tut++; tutT = 0; if (tut >= TUT.length) return endTut(); if (TUT[tut][2]) TUT[tut][2](); } $('#tip p').textContent = TUT[tut][0];
}
function endTut() { tut = -1; S.hold = false; S.spawnT = 0.5; save.tut = 1; store(); $('#tip').classList.add('hide'); while (S.next.length < 3) S.next.push('tanuki'); banner('開店！'); Snd.play('night'); }
$('#tip button').onclick = endTut;

// ----- 小窓 -----
function dlg(html, k = '') { const d = $('#dlg'); d.innerHTML = `<div class="win" role="dialog" aria-modal="true">${html}</div>`; d.dataset.k = k; d.classList.remove('hide'); paused = true; drag = null; d.scrollTop = 0; const b = d.querySelector('.go') || d.querySelector('button'); if (b) b.focus({ preventScroll: true }); return d; }
function close() { $('#dlg').classList.add('hide'); $('#dlg').dataset.k = ''; $('#dlg').innerHTML = ''; if (S && $('#title').classList.contains('hide')) paused = false; }
const icon = id => { const i = UPS.findIndex(u => u[0] === id); return `<div class="ic" style="background-position:${i % 5 * 25}% ${Math.floor(i / 5) * 50}%"></div>`; };
const face = (k, c = 0) => `<div class="fc" style="background-position:${c * 100 / 3}% ${ROW[k] * 100 / 9}%"></div>`;
const temp = k => { const y = YOKAI[k]; return `${y.lo}〜${y.hi}℃` + (y.lo2 ? ` → ${y.lo2}〜${y.hi2}℃` : ''); };
function pickDlg() {
  if (!S.picks.length) { Sim.pick(S); return; }
  const nx = S.night + 1 < 5 ? NIGHTS[S.night + 1] : null;
  const d = dlg(`<h2>宿に加えるものを 1 つ選ぶ</h2><div class="cards">${S.picks.map((u, i) => `<button data-u="${u[0]}">${icon(u[0])}<span><b>${u[1]}</b><br>${u[2]}</span></button>`).join('')}</div>${nx ? `<h3>次の夜「${nx.n}」から来る客</h3><div class="gl">${nx.add.map(k => `<div>${face(k)}<span><b>${YOKAI[k].n}</b><u>${temp(k)}</u><br>${YOKAI[k].d}</span></div>`).join('')}</div>` : ''}`, 'pick');
  const t0 = performance.now(); d.querySelectorAll('[data-u]').forEach(b => b.onclick = () => { if (performance.now() - t0 < 350) return; Snd.play('done'); Sim.pick(S, b.dataset.u); close(); });
}
function result(win) {
  store(); const old = save.best[S.level], nw = !autop && S.score > old; if (nw) { save.best[S.level] = S.score; if (S.score >= Math.max(...save.best)) try { localStorage.setItem('vrmini.yuyado', S.score); localStorage.setItem('vrmini.rank.yuyado', Sim.rank(S.score)); } catch (e) { /* 保存できなくても遊べる */ } } store(); Snd.play(win ? 'win' : 'lose'); Snd.music('yado');
  const inf = S.night > 4, d = dlg(`<h2>${win ? '朝が来ました。宿は大繁盛です' : inf ? `${S.night + 1} 日目の夜に閉店` : '評判がなくなり、閉店しました'}</h2><div class="res"><div class="rk">${Sim.rank(S.score)}</div><div><div class="big">${S.score.toLocaleString()} 文</div>${nw ? '新記録！' : `最高 ${old.toLocaleString()} 文`}</div><dl><dt>帰した客</dt><dd>${S.served} 人</dd><dt>怒らせた客</dt><dd>${S.lost} 人</dd><dt>極楽連鎖</dt><dd>${S.goku} 回</dd><dt>一番長い連続</dt><dd>${S.bestCombo} 人</dd>${win ? `<dt>評判のご祝儀</dt><dd>${S.bonus} 文</dd>` : ''}</dl></div><div class="row"><button class="go" id="ag">もう一度</button>${win ? '<button id="ct">このまま宿を続ける</button>' : ''}<button id="tt">タイトルへ</button></div>`, 'res');
  $('#ag').onclick = () => start(); $('#tt').onclick = title; if (win) $('#ct').onclick = () => { S.phase = 'pick'; S.ev.push({ e: 'pick' }); S.picks = UPS.filter(u => !S.up[u[0]]).sort(() => Math.random() - 0.5).slice(0, 3); close(); };
  void d;
}
const vols = () => `<label><span>効果音</span><input type="range" id="vs" min="0" max="1" step=".05" value="${save.s}"></label><label><span>音楽</span><input type="range" id="vm" min="0" max="1" step=".05" value="${save.m}"></label>`;
const bindVol = () => { const f = () => { save.s = +$('#vs').value; save.m = +$('#vm').value; Snd.setVol(save.s, save.m); store(); }; $('#vs').oninput = $('#vm').oninput = f; };
function menu() { const up = UPS.filter(u => S.up[u[0]]); dlg(`<h2>一時停止</h2>${vols()}${up.length ? `<h3>宿に加えたもの</h3><ul>${up.map(u => `<li>${u[1]}：${u[2]}</li>`).join('')}</ul>` : ''}<h3>来ている客</h3>${roster(KEYS.filter(k => S.seen[k]))}<div class="row" style="margin-top:14px"><button class="go" id="rs">続ける</button><button id="tt">やめてタイトルへ</button></div>`, 'menu'); bindVol(); $('#rs').onclick = close; $('#tt').onclick = title; }
const roster = l => `<div class="gl">${l.map(k => `<div>${face(k, save.seen[k] ? 3 : 0)}<span><b>${YOKAI[k].n}</b><u>${temp(k)}</u><br>${YOKAI[k].d}</span></div>`).join('')}</div>`;
function book() { dlg(`<h2>客の名簿</h2><div class="gl">${KEYS.map(k => save.seen[k] ? `<div>${face(k, 3)}<span><b>${YOKAI[k].n}</b><u>${save.seen[k]} 回</u><br>適温 ${temp(k)}<br>${YOKAI[k].d}</span></div>` : `<div style="opacity:.55"><div class="fc" style="background-position:0 ${ROW[k] * 100 / 9}%;filter:brightness(0) opacity(.6)"></div><span><b>まだ来ていない客</b></span></div>`).join('')}</div><div class="row" style="margin-top:14px"><button class="go" id="ok">閉じる</button></div>`, 'info'); $('#ok').onclick = close; }
function help() {
  dlg(`<h2>遊び方</h2><ul><li>客を湯船に入れ、適温に保つと満足します。適温は客ごとに違います。</li><li>栓を開けると、2 つの湯の温度が近づきます。何度でもただで使えます。</li><li>「熱く」「冷ます」は薪と氷を 1 つ使います。時間でたまります。</li><li>満足した客は「湯上がり」で帰します。まとめて帰すほどお代が増え、3 つの湯から続けて帰すと「極楽連鎖」です。</li><li>客を怒らせると評判が 1 減り、なくなると閉店。5 日目の夜を越えると成功です。</li></ul><h3>キーボード</h3><div class="keys"><kbd>1 2 3</kbd><span>先頭（または選んだ）客を、左・奥・右の湯に入れる</span><kbd>矢印</kbd><span>客を選ぶ。入浴中の客も選んで移せます</span><kbd>Q W E</kbd><span>栓（左と奥・左と右・奥と右）</span><kbd>A S D</kbd><span>左・奥・右の湯を熱くする</span><kbd>Z X C</kbd><span>左・奥・右の湯を冷ます</span><kbd>Space</kbd><span>湯上がり</span><kbd>P</kbd><span>一時停止</span></div><h3>音</h3>${vols()}<div class="row" style="margin-top:10px"><button class="go" id="ok">閉じる</button><button id="rt">練習からやり直す</button></div>`, 'info');
  bindVol(); $('#ok').onclick = close; $('#rt').onclick = () => { save.tut = 0; store(); start(); };
}
function title() { store(); S = null; paused = true; close(); $('#game').classList.add('hide'); $('#title').classList.remove('hide'); Snd.music('yado'); lv(); }
function lv() { $('.lv').innerHTML = LEVELS.map((l, i) => `<button class="${i === save.level ? 'on' : ''}" aria-pressed="${i === save.level}">${l.n}</button>`).join(''); [...$('.lv').children].forEach((b, i) => b.onclick = () => { save.level = i; store(); Snd.init(); Snd.play('ui'); lv(); }); $('#bs').textContent = save.best[save.level] ? `最高 ${save.best[save.level].toLocaleString()} 文（${Sim.rank(save.best[save.level])}）` : ''; }
function start() {
  Snd.init(); S = Sim.create(save.level); sel = null; shown = 0; fl.length = pt.length = 0; ease.clear(); $('#title').classList.add('hide'); $('#game').classList.remove('hide'); close(); paused = false; layout(); tut = -1; $('#tip').classList.add('hide');
  if (!save.tut && !autop) { tut = 0; tutT = 0; S.hold = true; Sim.arrive(S, S.next.shift()); $('#tip').classList.remove('hide'); }
}
$('#st').onclick = start; $('#bk').onclick = () => { Snd.init(); book(); }; $('#hp').onclick = () => { Snd.init(); help(); }; $('#pz').onclick = () => live() && menu();
addEventListener('pointerdown', () => { Snd.init(); if (!S) Snd.music('yado'); }, { once: true });

// ----- 描画 -----
const COL = [[25, 70, 130, 215], [33, 60, 178, 222], [39, 60, 200, 185], [44, 236, 168, 92], [50, 236, 96, 66], [60, 205, 40, 40]];
function water(T, k = 1, a = 1) { let i = 0; while (i < COL.length - 2 && T > COL[i + 1][0]) i++; const A = COL[i], B = COL[i + 1], f = Math.max(0, Math.min(1, (T - A[0]) / (B[0] - A[0]))); return `rgba(${[1, 2, 3].map(j => Math.min(255, (A[j] + (B[j] - A[j]) * f) * k) | 0)},${a})`; }
function rr(x, y, w, h, r) { X.beginPath(); X.roundRect(x, y, w, h, r); }
function text(t, x, y, s, c = '#fff', al = 'center', o = 3) { X.font = `700 ${s}px "Yu Gothic UI","Hiragino Sans","Noto Sans JP",sans-serif`; X.textAlign = al; X.textBaseline = 'middle'; if (o) { X.lineWidth = o; X.lineJoin = 'round'; X.strokeStyle = '#10142c'; X.strokeText(t, x, y); } X.fillStyle = c; X.fillText(t, x, y); }
function portrait(k, col, x, y, h) { /* y は胸の下端 */
  if (img.yokai) { const cw = img.yokai.width / 4, ch = img.yokai.height / 10, w = h * cw / ch; X.drawImage(img.yokai, col * cw, ROW[k] * ch, cw, ch, x - w / 2, y - h, w, h); }
  else { X.fillStyle = YOKAI[k].c; X.beginPath(); X.arc(x, y - h * 0.45, h * 0.42, 0, TAU); X.fill(); text(YOKAI[k].n, x, y - h * 0.45, 13); }
}
function bar(x, y, w, h, f, c) { X.fillStyle = '#0c1024d0'; rr(x - 1, y - 1, w + 2, h + 2, h); X.fill(); if (f > 0.01) { X.fillStyle = c; rr(x, y, Math.max(h, w * f), h, h); X.fill(); } }
const pcol = f => f > 0.5 ? '#8fe08a' : f > 0.25 ? '#ffc04a' : '#ff5a4a';
function pipe(i) {
  const a = L.b[EDGES[i][0]], b = L.b[EDGES[i][1]], v = L.v[i], on = S.valve[i], s = Math.max(9, L.bw * 0.05); X.lineCap = 'round'; X.lineJoin = 'round';
  const path = () => { X.beginPath(); if (i === 1) { X.moveTo(a.x + L.bw * 0.3, v.y); X.lineTo(b.x - L.bw * 0.3, v.y); } else { const f = i ? b : a, t = i ? a : b, d = i ? 1 : -1; X.moveTo(f.x + (v.x - f.x), f.y - L.bh * 0.35); X.lineTo(v.x, v.y); X.lineTo(t.x + d * L.bw * 0.4, v.y); } };
  path(); X.strokeStyle = '#2a1c14'; X.lineWidth = s + 6; X.stroke(); path(); X.strokeStyle = on ? '#8a6a3a' : '#6e5234'; X.lineWidth = s + 2; X.stroke(); path(); X.strokeStyle = on ? water((S.baths[EDGES[i][0]].T + S.baths[EDGES[i][1]].T) / 2) : '#3a2a1c'; X.lineWidth = s * 0.6; X.stroke();
  if (on) { let d = S.baths[EDGES[i][0]].T - S.baths[EDGES[i][1]].T; if (i === 2) d = -d; path(); X.strokeStyle = '#ffffffc0'; X.lineWidth = s * 0.3; X.setLineDash([s * 0.7, s * 1.8]); pipe.o = pipe.o || [0, 0, 0]; pipe.o[i] -= Math.sign(d) * Math.min(3, 0.3 + Math.abs(d) * 0.25); X.lineDashOffset = pipe.o[i]; X.stroke(); X.setLineDash([]); }
}
function bath(i) {
  const p = L.b[i], B = S.baths[i], bw = L.bw, bh = L.bh, hx = p.x + (HOLE.x - 0.5) * bw, hy = p.y + (HOLE.y - 0.5) * bh, rx = HOLE.rx * bw * 1.04, ry = HOLE.ry * bh * 1.05, s = sel && Sim.find(S, sel);
  X.fillStyle = '#05071480'; X.beginPath(); X.ellipse(p.x, p.y + bh * 0.09, bw * 0.5, bh * 0.46, 0, 0, TAU); X.fill();
  const gr = X.createRadialGradient(hx, hy - ry * 0.3, ry * 0.1, hx, hy, rx); gr.addColorStop(0, water(B.T, 1.18)); gr.addColorStop(1, water(B.T, 0.62)); X.fillStyle = gr; X.beginPath(); X.ellipse(hx, hy, rx, ry, 0, 0, TAU); X.fill();
  X.save(); X.clip(); X.lineWidth = 1.6; for (let k = 0; k < 4; k++) { const f = ((now * 0.16 + k / 4 + i * 0.13) % 1); X.strokeStyle = `rgba(255,255,255,${0.3 * (1 - f)})`; X.beginPath(); X.ellipse(hx, hy + ry * 0.12, rx * f * 1.1, ry * f * 1.1, 0, 0, TAU); X.stroke(); }
  if (B.T > 47) for (let k = 0; k < 9; k++) { const f = (now * 1.3 + k * 0.37) % 1; X.fillStyle = `rgba(255,240,220,${0.6 * (1 - f)})`; X.beginPath(); X.arc(hx + Math.sin(k * 7.1) * rx * 0.8, hy + Math.cos(k * 4.3) * ry * 0.7, 2 + f * 4, 0, TAU); X.fill(); }
  X.restore();
  if (img.bath) X.drawImage(img.bath, p.x - bw / 2, p.y - bh / 2, bw, bh); else { X.strokeStyle = '#6a7488'; X.lineWidth = bw * 0.1; X.beginPath(); X.ellipse(hx, hy, rx, ry, 0, 0, TAU); X.stroke(); }
  if (s && s.b !== i) { const ok = Sim.room(S, s, i), o = Sim.off(S, s, i); X.strokeStyle = !ok ? '#8088a8' : !o ? '#8dffb0' : o > 0 ? '#ff8a6a' : '#7fc8ff'; X.lineWidth = 4; X.setLineDash([12, 8]); X.lineDashOffset = -now * 30; X.beginPath(); X.ellipse(p.x, p.y, bw * 0.51, bh * 0.52, 0, 0, TAU); X.stroke(); X.setLineDash([]); }
}
function guests(i) {
  const B = S.baths[i], hx = L.b[i].x; void hx;
  for (const g of new Set(B.s)) {
    if (!g || drag && drag.mv && drag.id === g.id) continue; const p = spot(g), big = YOKAI[g.k].big, h = L.gh * (big ? 1.3 : 1) * (g.age < 0.25 ? 0.6 + g.age * 1.6 : 1); let x = p.x, y = p.y + (calm ? 0 : Math.sin(now * 1.7 + g.id) * 2) + wob[i] * Math.sin(now * 22 + g.id) * 4;
    if (g.st === 'cold' && !calm) x += Math.sin(now * 42) * 1.6; if (g.st === 'hot' && !calm) y += Math.sin(now * 13) * 1.6;
    if (g.done) { const r = h * 0.62, q = X.createRadialGradient(x, y - h * 0.5, 4, x, y - h * 0.5, r); q.addColorStop(0, '#ffe58acc'); q.addColorStop(1, '#ffe58a00'); X.fillStyle = q; X.fillRect(x - r, y - h * 0.5 - r, r * 2, r * 2); }
    const w = h * 0.5, e = h * 0.13; X.save(); X.beginPath(); X.rect(x - w * 2, y - h * 1.5, w * 4, h * 1.5 - e); X.ellipse(x, y - e, w * 1.05, e, 0, 0, Math.PI); X.clip();
    if (g.k === 'rokuro' && g.st === 'ok' && !g.done && Sim.linked(S, i).length) portrait(g.k, 0, x, y - h * 0.08, h); else portrait(g.k, g.done ? 3 : FACE[g.st], x, y, h); X.restore();
    X.fillStyle = water(B.T, 1.05, 0.5); X.beginPath(); X.ellipse(x, y - e * 0.35, w * 0.95, e * 0.75, 0, 0, TAU); X.fill(); X.strokeStyle = '#ffffff90'; X.lineWidth = 1.5; X.beginPath(); X.ellipse(x, y - e * 0.35, w * (1.0 + 0.06 * Math.sin(now * 2 + g.id)), e * 0.85, 0, 0, Math.PI); X.stroke();
    if (sel === g.id) { X.strokeStyle = '#fff'; X.lineWidth = 3; X.beginPath(); X.ellipse(x, y - e * 0.3, w * 1.1, e, 0, 0, TAU); X.stroke(); }
    const bw = L.bw * (big ? 0.42 : 0.27), bx = p.x - bw / 2, by = p.y + 5, bh = L.small || L.bw < 220 ? 5 : 8;
    if (g.done) { bar(bx, by, bw, bh, g.stay / Sim.stayMax(S), g.stay < 4 ? '#ff8a5a' : '#fff0b0'); if (L.bw > 200) text('帰せます', p.x, by + bh + 9, 12, '#fff0b0'); }
    else { bar(bx, by, bw, bh, g.sat / 100, '#ffd06a'); bar(bx, by + bh + 3, bw, bh * 0.7, g.pat / 100, pcol(g.pat / 100)); if (g.st !== 'ok') text(g.st === 'hot' ? '熱い！' : '寒い！', p.x, p.y - h - 4, L.small ? 12 : 15, g.st === 'hot' ? '#ffb09a' : '#b5e4ff'); }
  }
}
function thermo(i) {
  const t = L.b[i].th, B = S.baths[i], X0 = t.x - t.w / 2, px = T => X0 + (T - TMIN) / (TMAX - TMIN) * t.w, y = t.y + 9, s = sel && Sim.find(S, sel), P = Sim.predict(S, 3)[i], c = water(B.T, 1.35);
  X.fillStyle = '#10142ce0'; rr(X0 - 6, t.y - 25, t.w + 12, 50, 9); X.fill(); text(B.T.toFixed(B.T % 1 < 0.05 || L.small ? 0 : 1) + '℃', t.x, t.y - 11, L.small || t.w < 90 ? 17 : 22, c, 'center', 0);
  if (Math.abs(P - B.T) > 0.4) text(P > B.T ? '▲' : '▼', X0 + t.w - 3, t.y - 11, 11, P > B.T ? '#ff9a7a' : '#8fd0ff', 'center', 0);
  X.fillStyle = '#39406c'; rr(X0, y - 5, t.w, 10, 5); X.fill(); const l = [...new Set(B.s)].filter(g => g && !g.done); if (s && s.b !== i) l.push(s);
  const h = 10 / Math.max(1, l.length); l.forEach((g, k) => { const [a, b] = Sim.range(S, g); X.fillStyle = YOKAI[g.k].c; X.fillRect(px(a), y - 5 + k * h, px(b) - px(a), h); });
  X.fillStyle = '#ffffff70'; X.beginPath(); X.arc(px(P), y, 4, 0, TAU); X.fill(); X.fillStyle = '#fff'; X.strokeStyle = '#10142c'; X.lineWidth = 2; rr(px(B.T) - 2.5, y - 9, 5, 18, 2.5); X.stroke(); X.fill();
}
function queue() {
  S.wait.forEach((g, i) => {
    if (drag && drag.mv && drag.id === g.id) return; const q = L.q[i]; let e = ease.get(g.id); if (e == null) e = L.port ? W : -q.w * 1.3; const to = L.port ? q.x : q.y; if (L.port) { e += (to - e) * 0.18; ease.set(g.id, e); } else { let o = ease.get('x' + g.id) ?? -q.w * 1.2; o += (0 - o) * 0.18; ease.set('x' + g.id, o); e = q.x + o; }
    const x = e, y = q.y, f = g.wait / Sim.waitMax(S), on = sel === g.id, low = f < 0.28; X.fillStyle = low ? '#5a1f2ae8' : '#1c2146e8'; rr(x, y, q.w, q.h, 10); X.fill(); X.lineWidth = on ? 3.5 : 1.5; X.strokeStyle = on ? '#fff' : low ? '#ff7a5a' : '#5a64a0'; X.stroke();
    const Y = YOKAI[g.k], r = `${Sim.range(S, g).join('〜')}℃`; X.save(); rr(x, y, q.w, q.h, 10); X.clip();
    if (L.port) { const h = q.h - 50; portrait(g.k, low ? 1 : 0, x + q.w / 2, y + h + 2, Math.min(h, q.w * 0.92)); X.fillStyle = '#10142cd0'; X.fillRect(x, y + h + 2, q.w, 50); text(Y.n, x + q.w / 2, y + h + 13, Y.n.length > 5 ? 11 : 13, '#fff', 'center', 0); text(r, x + q.w / 2, y + h + 29, 13, Y.c, 'center', 0); bar(x + 8, y + q.h - 9, q.w - 16, 5, f, pcol(f)); }
    else { const h = Math.min(q.h - 6, q.w * 0.5), tx = x + h * 1.02; portrait(g.k, low ? 1 : 0, x + h * 0.52, y + q.h, h); const z = q.w < 160 ? 12 : 15; text(Y.n, tx, y + q.h * 0.25, Y.n.length > 5 ? z - 2 : z, '#fff', 'left', 0); text(r, tx, y + q.h * 0.5, z, Y.c, 'left', 0); bar(tx, y + q.h * 0.72, q.w - h * 1.02 - 10, 7, f, pcol(f)); }
    X.restore();
  });
  const n = S.next.slice(0, 2); if (L.port) { const y = L.q[0].y + L.q[0].h + 16; text('次の客', 12, y, 12, '#cfd4f0', 'left'); n.forEach((k, i) => portrait(k, 0, 74 + i * 34, y + 13, 28)); } else if (H > 560) { const q = L.q[3], y = q.y + q.h + 14; text('次の客', 14, Math.min(H - 14, y), 12, '#cfd4f0', 'left'); n.forEach((k, i) => portrait(k, 0, 78 + i * 38, Math.min(H - 2, y + 14), 32)); }
}
for (let i = 0; i < 18; i++) leaf.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), a: Math.random() * TAU });
const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
function draw(dt) {
  X.setTransform(D, 0, 0, D, 0, 0); X.fillStyle = '#141a38'; X.fillRect(0, 0, W, H); if (shake > 0) { shake -= dt; X.translate(Math.sin(now * 70) * shake * 16, Math.cos(now * 61) * shake * 12); }
  if (img.bg) { const s = Math.max(W / img.bg.width, H / img.bg.height) * 1.03, w = img.bg.width * s, h = img.bg.height * s; X.drawImage(img.bg, (W - w) / 2, (H - h) / 2, w, h); }
  X.fillStyle = '#0a0d2440'; X.fillRect(-20, -20, W + 40, H + 40); if (!S) return;
  for (let i = 0; i < 3; i++) pipe(i); for (const i of [1, 0, 2]) { bath(i); guests(i); wob[i] = Math.max(0, wob[i] - dt * 2); }
  if (!calm) for (let i = 0; i < 3; i++) if (steam.length < 60 && Math.random() < dt * (S.baths[i].T - 24) * 0.12) steam.push({ x: L.b[i].x + (Math.random() - 0.5) * L.bw * 0.7, y: L.b[i].y, a: 0, r: 0.6 + Math.random() * 0.7 });
  for (let i = steam.length; i--;) { const p = steam[i]; p.a += dt / 3.2; if (p.a >= 1) { steam.splice(i, 1); continue; } const r = L.bw * 0.2 * p.r * (0.6 + p.a); X.globalAlpha = Math.sin(p.a * Math.PI) * 0.42; X.drawImage(puff, p.x - r + Math.sin(p.a * 5 + p.x) * 8, p.y - p.a * L.bh * 0.95 - r, r * 2, r * 2); } X.globalAlpha = 1;
  for (let i = 0; i < 3; i++) thermo(i); queue();
  if (!calm) for (const f of leaf) { f.y += dt * 0.035 * f.s; f.x += Math.sin(now * 0.7 + f.a) * dt * 0.02; if (f.y > 1.03) { f.y = -0.03; f.x = Math.random(); } X.save(); X.translate(f.x * W, f.y * H); X.rotate(now * f.s + f.a); X.fillStyle = f.s > 1 ? '#e8583acc' : '#f0a04acc'; X.beginPath(); X.ellipse(0, 0, 5 * f.s + 1, 2.4 * f.s + 1, 0, 0, TAU); X.fill(); X.restore(); }
  for (let i = pt.length; i--;) { const p = pt[i]; p.a += dt; if (p.a > p.life) { pt.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; X.globalAlpha = 1 - p.a / p.life; X.fillStyle = p.c; X.beginPath(); X.arc(p.x, p.y, p.r, 0, TAU); X.fill(); } X.globalAlpha = 1;
  if (drag && drag.mv) { const g = Sim.find(S, drag.id); if (g) { portrait(g.k, 0, drag.x, drag.y + L.gh * 0.55, L.gh * (YOKAI[g.k].big ? 1.3 : 1.05)); const b = bathAt(drag.x, drag.y); if (b >= 0 && b !== g.b) { const o = Sim.off(S, g, b); text(!Sim.room(S, g, b) ? '席が足りない' : !o ? '適温' : o > 0 ? `${o.toFixed(0)}℃ 熱い` : `${(-o).toFixed(0)}℃ 冷たい`, drag.x, drag.y - L.gh * 0.6, 18, !o ? '#8dffb0' : o > 0 ? '#ff9a7a' : '#9fdcff', 'center', 4); } } else drag = null; }
  for (let i = fl.length; i--;) { const f = fl[i]; f.a += dt; if (f.a > f.life) { fl.splice(i, 1); continue; } X.globalAlpha = Math.min(1, (f.life - f.a) * 3); text(f.t, Math.max(70, Math.min(W - 70, f.x)), f.y - f.a * 34, f.s * (f.a < 0.12 ? 1.4 - f.a * 3.3 : 1), f.c, 'center', 4); } X.globalAlpha = 1;
}
const set = (el, k, v) => { if (el['_' + k] !== v) { el['_' + k] = v; if (k === 'cls') el.className = v; else el[k] = v; } };
function hud(dt) {
  shown += (S.score - shown) * Math.min(1, dt * 9); if (Math.abs(S.score - shown) < 6) shown = S.score; set($('#sc'), 'innerHTML', `${Math.round(shown).toLocaleString()} <small>文</small>`);
  set($('#nt span'), 'textContent', Sim.nightName(S)); $('#nt i b').style.transform = `scaleX(${Math.max(0, 1 - S.t / 60)})`;
  const m = Math.max(Sim.repMax(S), S.rep); set($('#rep'), 'innerHTML', `<small>評判</small>${'♥'.repeat(Math.max(0, S.rep))}<s>${'♥'.repeat(m - Math.max(0, S.rep))}</s>`); $('#rep').setAttribute('aria-label', `評判 ${S.rep}`);
  const e = $('#ctl').children, dn = Sim.seated(S).filter(g => g.done), nb = new Set(dn.map(g => g.b)).size; for (let i = 0; i < 6; i++) e[i].classList.toggle('no', S.power < 1); for (let i = 0; i < 3; i++) { e[6 + i].classList.toggle('on', S.valve[i]); set(e[6 + i].firstChild, 'textContent', S.valve[i] ? '開' : '閉'); e[6 + i].setAttribute('aria-pressed', S.valve[i]); }
  e[9].classList.toggle('on', dn.length > 0); e[9].classList.toggle('three', nb === 3); set(e[9].firstChild, 'textContent', nb === 3 ? '極楽連鎖！' : dn.length ? `湯上がり ${dn.length} 人` : '湯上がり');
  const pm = Sim.pmax(S); if ($('#pw').children.length !== pm + 1) $('#pw').innerHTML = '<span>薪と氷</span>' + '<i><b></b></i>'.repeat(pm); [...$('#pw').children].slice(1).forEach((n, i) => { n.firstChild.style.transform = `scaleX(${Math.max(0, Math.min(1, S.power - i))})`; });
  if (live() && (warnT -= dt) < 0 && (S.wait.some(g => g.wait < 5) || Sim.seated(S).some(g => !g.done && g.pat < 25))) { warnT = 0.8; Snd.play('warn'); }
}
function advance(dt) { /* 早送りの確認でも使う */
  let left = dt; while (left > 1e-6 && S.phase === 'play') { const s = Math.min(1 / 30, left); left -= s; Sim.step(S, s); if (autop && (botT += s) > 0.6) { botT = 0; Sim.bot(S, 0, 1); } } if (tut >= 0) tutorial(dt); events();
}
let prev = 0;
function frame(t) { requestAnimationFrame(frame); const dt = Math.min(0.1, (t - prev) / 1000 || 0); prev = t; if (S && !paused) { now += dt; advance(dt); } else if (!S) now += dt; if (!L) layout(); draw(paused ? 0 : dt); if (S) hud(dt); }
Snd.setVol(save.s, save.m); if (matchMedia('(hover:hover) and (pointer:fine)').matches) document.body.classList.add('pc'); layout(); lv(); requestAnimationFrame(frame);
if (Q.has('debug')) window.__y = { get S() { return S; }, get L() { return L; }, start, act, img, run(sec) { for (let i = 0; i < sec * 10 && S.phase === 'play'; i++) { now += 0.1; advance(0.1); } draw(0.016); hud(1); return { night: S.night, t: S.t, score: S.score, rep: S.rep, phase: S.phase }; } };
