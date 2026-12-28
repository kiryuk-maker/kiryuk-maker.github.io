'use strict';
// ===== 倉庫・まとめて分解・合成屋・記録 =====
const store = it => S.bag.includes(it) ? S.bag : S.box.includes(it) ? S.box : null;
const room = () => S.bag.length < BAG || S.box.length < BOX;
const putIn = it => { (S.bag.length < BAG ? S.bag : S.box).push(it); };
const weak = i => gain(i).sc <= 0.5;
const sortL = L => { const k = Object.keys(SLOTS); L.sort((p, q) => k.indexOf(p.slot) - k.indexOf(q.slot) || q.rar - p.rar || q.il - p.il); };
// 消える操作は、伝説以上のときだけ同じボタンを 2 回押させる
const sure = k => { if (UI.sureK === k) { UI.sureK = null; return true; } UI.sureK = k; Snd.play('ui'); return false; };

// ----- 分解 -----
const undoL = [];
function scrap(f, L = S.bag) {
  let g = 0, s = 0; const out = L.filter(i => !i.lk && f(i)); if (!out.length) { Snd.play('no'); UI.toast('分解できる品がない', '#ff9a8a'); return 0; }
  for (const i of out) { const v = salvage(i); g += v.gold; s += v.shard; L.splice(L.indexOf(i), 1); }
  S.gold += g; S.shard += s; undoL.push({ out, g, s }); if (undoL.length > 10) undoL.shift(); if (out.includes(UI.sel)) UI.sel = null;
  Snd.play('forge'); UI.toast(`${out.length} 個を分解：玉鋼 +${s}、銭 +${fmt(g)}`, '#a8e4ff'); return out.length;
}
function undo() {
  const u = undoL[undoL.length - 1]; if (!u) return;
  if (S.gold < u.g || S.shard < u.s) { Snd.play('no'); UI.toast('分解で得た玉鋼か銭を使ったので、戻せない', '#ff9a8a'); return; }
  if (BAG - S.bag.length + BOX - S.box.length < u.out.length) { Snd.play('no'); UI.toast('持ち物も倉庫もいっぱいで、戻せない', '#ff9a8a'); return; }
  undoL.pop(); S.gold -= u.g; S.shard -= u.s; for (const i of u.out) putIn(i); Snd.play('equip'); UI.toast(`${u.out.length} 個を元に戻した`, '#7dffb0');
}
const undoB = () => undoL.length ? `<button data-a="undo">分解を取り消す（${undoL[undoL.length - 1].out.length} 個）</button>` : '';
function scrapOne() {  // 1 つ分解して、続けて押せるように隣の品を選ぶ
  const it = UI.sel, L = it && store(it); if (!L) return; if (it.lk) { Snd.play('no'); UI.toast('錠がかかっている', '#ff9a8a'); return; } if (it.rar > 2 && !sure('scrap1')) return;
  const n = L.indexOf(it); scrap(i => i === it, L); UI.sel = L[n] || L[n - 1] || null; UI.foc = UI.sel;
}
const scrapB = it => { const v = salvage(it); return `<button data-a="scrap1" ${it.lk ? 'disabled' : ''}>${UI.sureK === 'scrap1' ? `${RAR[it.rar].n}の品。もう一度押すと分解` : `分解（玉鋼 ${v.shard}・銭 ${fmt(v.gold)}）`}</button>`; };
// 選んで分解する画面
function multiV() {
  const free = S.bag.filter(i => !i.lk), pk = free.filter(i => UI.mark.has(i.id)); let g = 0, s = 0; for (const i of pk) { const v = salvage(i); g += v.gold; s += v.shard; }
  const all = r => { const L = free.filter(i => i.rar === r && weak(i)); return `<button data-a="mk:${r}" style="border-color:${RAR[r].c}" class="${L.length && L.every(i => UI.mark.has(i.id)) ? 'on' : ''}" ${L.length ? '' : 'disabled'}>${RAR[r].n} ${L.length}</button>`; };
  return `<div class="det" style="min-height:0"><h3>分解する品を選ぶ</h3><p class="mu">品を押すと印が付く。下のボタンはその格をまとめて選ぶ（▲ の強い品と錠の品は入らない）。</p><div class="row">${RAR.map((_, r) => all(r)).join('')}<button data-a="mk:x" ${pk.length ? '' : 'disabled'}>印を消す</button></div><div class="row"><button class="go" data-a="mkgo" ${pk.length ? '' : 'disabled'}>${UI.sureK === 'mkgo' ? '伝説以上を含む。もう一度押すと分解' : `${pk.length} 個を分解（玉鋼 +${s}・銭 +${fmt(g)}）`}</button><button data-a="multi">やめる</button></div></div>`;
}
function bagTools() {
  const n = r => S.bag.filter(i => !i.lk && i.rar <= r && weak(i)).length, b = (r, t) => `<button data-a="sc:${r}" ${n(r) ? '' : 'disabled'}>${t}（${n(r)}）</button>`;
  return `<div class="row" style="margin:0 0 6px"><span class="mu">${S.bag.length} / ${BAG}</span><button data-a="sort">並べ替え</button><button data-a="multi">選んで分解</button>${undoB()}</div><div class="row" style="margin:0 0 8px"><span class="mu">弱い品を分解</span>${b(0, '並')}${b(1, '良まで')}${b(2, '稀まで')}<label class="mu">拾ったら自動で <select data-o="auto">${AUTO.map((x, i) => `<option value="${i}" ${S.opt.auto === i ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>`;
}
const AUTO = ['しない', '並を分解', '良まで分解', '稀まで分解'];

// 横持ちのスマホ：左に説明とボタン、右に品（別々に動く）
const short = () => innerHeight <= 480 && innerWidth > innerHeight;
const pane = (a, b) => `<div class="sp"><div class="L">${a}</div><div class="R">${b}</div></div>`;
// 全画面（使える端末だけ）
const canFull = () => inp.mode === 'touch' && !!document.documentElement.requestFullscreen;
async function full() { try { if (document.fullscreenElement) { await document.exitFullscreen(); return; } await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { } }

// ----- 倉庫 -----
function boxV() {
  const it = UI.sel, inB = it && S.box.includes(it), L = it && store(it);
  return pane(`${detail(it, L ? `<div class="row"><button class="go" data-a="mv">${inB ? '持ち物へ出す' : '倉庫へ預ける'}</button><button data-a="eq">着ける</button>${scrapB(it)}<button data-a="lock">${it.lk ? '錠を外す' : '錠をかける'}</button></div>` : '')}`, `<div class="two"><div><div class="row" style="margin:0 0 8px"><b>持ち物</b><span class="mu">${S.bag.length} / ${BAG}</span><button data-a="mvall:0">全部預ける</button><button data-a="mvall:2">稀以上を預ける</button></div><div class="bag">${S.bag.map(i => cell(i)).join('')}</div></div><div><div class="row" style="margin:0 0 8px"><b>倉庫</b><span class="mu">${S.box.length} / ${BOX}</span><button data-a="sortb">並べ替え</button>${undoB()}</div><div class="bag">${S.box.map(i => cell(i)).join('') || '<p class="mu" style="grid-column:1/-1">まだ何も預けていない。</p>'}</div></div></div>`);
}
function move(it) {
  const a = store(it); if (!a) return; const b = a === S.bag ? S.box : S.bag; if (b.length >= (b === S.bag ? BAG : BOX)) { Snd.play('no'); UI.toast(b === S.bag ? '持ち物がいっぱい' : '倉庫がいっぱい', '#ff9a8a'); return; }
  const n = a.indexOf(it); a.splice(n, 1); delete it.nw; b.push(it); UI.sel = UI.foc = a[n] || a[n - 1] || null; Snd.play('equip');
}

// ----- 合成屋：同じ格の品 9 個 → 1 つ上の格（まれにさらに上） -----
const FUSE = [[[3, 0.01], [2, 0.10]], [[4, 0.005], [3, 0.08]], [[4, 0.06]], []];
const fuseRar = r => { let x = Math.random(); for (const [q, p] of FUSE[r]) if ((x -= p) < 0) return q; return r + 1; };
const fuseL = r => S.bag.concat(S.box).filter(i => i.rar === r && !i.lk);
const spare = r => fuseL(r).filter(i => !i.up && weak(i)).sort((a, b) => a.il - b.il);  // 自動で使ってよい品
function fuse(L) {
  const same = k => L.every(i => i[k] === L[0][k]) ? L[0][k] : undefined, il = Math.max(1, Math.round(L.reduce((a, i) => a + i.il, 0) / 9)), slot = same('slot');
  const n = rollItem(il, { rar: fuseRar(L[0].rar), fix: 1, slot, w: slot === 'weapon' ? same('w') : undefined });
  for (const i of L) { const A = store(i); A.splice(A.indexOf(i), 1); } n.nw = 1; putIn(n); return n;
}
function fuseV() {
  const r = UI.fr, L = fuseL(r), pk = L.filter(i => UI.fz.has(i.id)), sp = spare(r).length, o = FUSE[r], rest = 100 - o.reduce((a, q) => a + q[1] * 100, 0), one = pk.length === 9 && pk.every(i => i.slot === pk[0].slot), last = UI.sel && UI.sel === UI.made && store(UI.sel);
  const odds = [[r + 1, rest], ...o.slice().reverse().map(q => [q[0], q[1] * 100])].map(([q, p]) => `<b style="color:${RAR[q].c}">${RAR[q].n} ${+p.toFixed(1)}%</b>`).join('　');
  const tabs = `<div class="row" style="margin:0 0 8px">${[0, 1, 2, 3].map(q => `<button data-a="fr:${q}" class="${q === r ? 'on' : ''}" style="border-color:${RAR[q].c}">${RAR[q].n} ${fuseL(q).length}</button>`).join('')}</div>`;
  return pane(`<p class="mu fl" style="margin-bottom:8px">「同じ格の品を九つ、釜へ入れな。必ず一つ上の格になって出てくる。運が良けりゃ、もっと上だ」</p>${last ? detail(UI.sel, '<div class="row"><button class="go" data-a="eq">着ける</button><button data-a="lock">' + (UI.sel.lk ? '錠を外す' : '錠をかける') + '</button></div>') : ''}${short() ? '' : tabs}
<div class="det" style="min-height:0;--c:${RAR[r].c}"><p>${RAR[r].n} 9 個 → ${odds}</p><p class="mu">位は 9 個の平均。9 個とも同じ部位なら、その部位の品になる（武器は種類もそろえると同じ種類）。持ち物と倉庫の両方から使える。錠の品と装備中の品は出ない。</p><div class="row"><b>${pk.length} / 9</b>${one ? `<span class="up2">${SLOTS[pk[0].slot]}で確定</span>` : ''}<button data-a="fauto" ${sp ? '' : 'disabled'}>弱い順に選ぶ</button><button data-a="fclr" ${pk.length ? '' : 'disabled'}>印を消す</button><button class="go" data-a="fuse" ${pk.length === 9 ? '' : 'disabled'}>${UI.sureK === 'fuse' ? '伝説 9 個を使う。もう一度押すと合成' : '合成する'}</button>${r < 2 ? `<button data-a="fall" ${sp >= 9 ? '' : 'disabled'}>余りを全部合成（${Math.floor(sp / 9)} 回）</button>` : ''}</div></div>`, `${short() ? tabs : ''}<div class="bag">${L.map(i => cell(i, 0, S.box.includes(i) ? '倉庫' : '')).join('') || `<p class="mu" style="grid-column:1/-1">${RAR[r].n}の品がない。</p>`}</div>`);
}

// ----- 記録 -----
const when = t => { if (!t) return 'まだない'; const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
function saveV() {
  return `<div class="det" style="--c:var(--gold);min-height:0"><h3>記録</h3><p>自動で保存している。　<b>最後の保存 ${when(S.savedAt)}</b></p><p class="mu">階を移るとき、画面を閉じるとき、30 秒ごとに保存する。続きから始めると村に出る（段位・装備・倉庫・行ける階はそのまま）。記録はこの端末のこのブラウザの中にある。別の端末へ移すときや、ブラウザの履歴を消す前は、書き出しておく。</p><div class="row"><button class="go" data-a="save">今すぐ保存</button><button data-a="exp">ファイルに書き出す</button><button data-a="imp">ファイルから読み込む</button></div></div>`;
}
function exportSave() {
  save(); const d = new Date(), a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
  a.href = u; a.download = `hyakki_dan${S.lvl}_${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000);
}
// 読み込んだ中身は、知っている項目だけを取り出して作り直す
function cleanSave(j) {
  if (!j || j.v !== 1) return null; if (j.run && j.run.home) j = Object.assign({}, j, j.run.home, { run: null }); const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), num = (v, lo, hi, d = lo) => Number.isFinite(v) ? clamp(v, lo, hi) : d, int = (v, lo, hi, d) => Math.floor(num(v, lo, hi, d)), n = newSave();
  const item = i => {
    if (!i || !has(SLOTS, i.slot) || (i.slot === 'weapon' && !(has(WT, i.w) && i.dmg > 0))) return null;
    const o = { id: ++itemSeq, slot: i.slot, rar: int(i.rar, 0, 4), il: int(i.il, 1, 9999), st: {}, up: int(i.up, 0, 15), n: String(i.n || '名なし').replace(/[<>&"'`]/g, '').slice(0, 40) };
    if (i.slot === 'weapon') { o.w = i.w; o.dmg = num(i.dmg, 0, 1e15); } if (i.arm) o.arm = num(i.arm, 0, 1e15); if (has(LEG, i.leg)) o.leg = i.leg; if (has(AFF, i.main)) o.main = i.main; if (i.lk) o.lk = 1; if (i.re) o.re = int(i.re, 0, 9999); if (i.meiN) o.meiN = int(i.meiN, 0, 3); if (Array.isArray(i.mei)) o.mei = i.mei.filter(k => has(AFF, k)).slice(0, 3);
    for (const k in i.st || {}) if (has(AFF, k)) o.st[k] = num(i.st[k], 0, 1e15); return o;
  }, list = (a, m) => (Array.isArray(a) ? a : []).map(item).filter(Boolean).slice(0, m);
  for (const k of ['xp', 'gold', 'shard', 'sp', 'kills', 'deaths', 'best', 'savedAt']) n[k] = num(j[k], 0, 1e15); n.lvl = int(j.lvl, 1, 9999); n.maxD = int(j.maxD, 1, DUNS.well.max); n.maxY = int(j.maxY, 0, DUNS.yomi.max); n.mbest = int(j.mbest, 0, DUNS.mayoi.max); n.potLv = int(j.potLv, 0, POTC.length); n.potHp = int(j.potHp, 0, HEALC.length);
  for (const k in j.clr || {}) if (has(DUNS, k)) n.clr[k] = int(j.clr[k], 0, 9999); for (const k in j.seen || {}) if (has(SCENES, k)) n.seen[k] = 1; if (j.bless && has(BLESS, j.bless.k)) n.bless = { k: j.bless.k };
  n.bag = list(j.bag, BAG); n.box = list(j.box, BOX); for (const k in SLOTS) { const i = item(j.eq && j.eq[k]); if (i && i.slot === k) n.eq[k] = i; }
  for (const k in j.sk || {}) if (has(SKILLS, k)) n.sk[k] = int(j.sk[k], 0, 20); n.bar = [0, 1, 2, 3].map(i => j.bar && has(n.sk, j.bar[i]) ? j.bar[i] : null); for (const k in j.bosses || {}) if (/^[ym]?\d+$/.test(k)) n.bosses[k] = 1;
  for (const k in n.opt) if (j.opt && Number.isFinite(j.opt[k])) n.opt[k] = j.opt[k]; n.opt.auto = int(n.opt.auto, 0, 3); return n;
}
function importSave() {
  const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json';
  f.onchange = async () => { let n = null; try { n = cleanSave(JSON.parse(await f.files[0].text())); } catch (e) { } UI.imp = n; UI.cur = 'imp'; UI.render(); $('dlg').classList.remove('hide'); }; f.click();
}
const sumS = s => `段位 ${s.lvl}・地下 ${s.maxD} 階・装備 ${Object.keys(s.eq).length + s.bag.length + s.box.length} 個（保存 ${when(s.savedAt)}）`;
function impV() {
  const n = UI.imp; let h = false; try { h = !!localStorage.getItem(SAVE); } catch (e) { }
  return n ? `<p>読み込む記録：<b>${sumS(n)}</b></p><p>${h ? `今の記録：<b>${sumS(S)}</b><br><span class="dn2">入れ替えると今の記録は消える。</span>` : '今の記録はない。'}</p><div class="row"><button class="go" data-a="impgo">${h ? '入れ替えて始める' : 'この記録で始める'}</button>${h ? '<button data-a="exp">今の記録を書き出しておく</button>' : ''}<button data-a="close">やめる</button></div>` : '<p>このファイルは読めなかった。「ファイルに書き出す」で作った .json を選ぶ。今の記録は変わっていない。</p>';
}

// ----- ボタン -----
function actK(c, x) {
  const it = UI.sel;
  switch (c) {
    case 'scrap1': scrapOne(); break; case 'undo': undo(); break;
    case 'sc': scrap(i => i.rar <= +x && weak(i)); break;
    case 'multi': UI.multi = !UI.multi; UI.mark.clear(); UI.sel = null; Snd.play('ui'); break;
    case 'mk': { if (x === 'x') { UI.mark.clear(); break; } const L = S.bag.filter(i => !i.lk && i.rar === +x && weak(i)), on = L.every(i => UI.mark.has(i.id)); for (const i of L) on ? UI.mark.delete(i.id) : UI.mark.add(i.id); Snd.play('ui'); break; }
    case 'mkgo': { const f = i => UI.mark.has(i.id); if (S.bag.some(i => !i.lk && f(i) && i.rar > 2) && !sure('mkgo')) break; scrap(f); UI.mark.clear(); UI.multi = false; break; }
    case 'mv': if (it) move(it); break; case 'sortb': sortL(S.box); break;
    case 'mvall': { let n = 0; for (const i of S.bag.slice()) if (!i.lk && i.rar >= +x && S.box.length < BOX) { S.bag.splice(S.bag.indexOf(i), 1); delete i.nw; S.box.push(i); n++; } UI.sel = null; Snd.play(n ? 'equip' : 'no'); UI.toast(n ? `${n} 個を倉庫へ預けた` : S.box.length >= BOX ? '倉庫がいっぱい' : '預ける品がない', n ? '#7dffb0' : '#ff9a8a'); break; }
    case 'fr': UI.fr = +x; UI.fz.clear(); UI.sel = null; Snd.play('ui'); break; case 'fclr': UI.fz.clear(); break;
    case 'fauto': UI.fz = new Set(spare(UI.fr).slice(0, 9).map(i => i.id)); Snd.play('ui'); break;
    case 'fuse': { const L = fuseL(UI.fr).filter(i => UI.fz.has(i.id)); if (L.length !== 9 || (UI.fr > 2 && !sure('fuse'))) break; UI.fz.clear(); const n = UI.sel = UI.made = fuse(L); Snd.play('drop' + Math.min(3, n.rar)); UI.toast(`${RAR[n.rar].n}「${n.n}」ができた`, RAR[n.rar].c); break; }
    case 'fall': { if (UI.fr > 1) break; const got = [0, 0, 0, 0, 0]; let best = null, L; UI.fz.clear(); while ((L = spare(UI.fr)).length >= 9) { const n = fuse(L.slice(0, 9)); got[n.rar]++; if (!best || n.rar > best.rar) best = n; } if (!best) break; UI.sel = UI.made = best; Snd.play('drop' + Math.min(3, best.rar)); UI.toast('合成：' + got.map((n, r) => n ? `${RAR[r].n} ${n}` : '').filter(Boolean).join('・'), RAR[best.rar].c); break; }
    case 'save': if (save()) { Snd.play('equip'); UI.toast('保存した', '#7dffb0'); } break; case 'exp': exportSave(); break;
    case 'imp': importSave(); return true; case 'full': full(); return true;
    case 'impgo': if (!UI.imp) break; S = UI.imp; UI.imp = null; undoL.length = 0; UI.sel = null; start(false); return true;
    default: return false;
  }
  return false;
}
