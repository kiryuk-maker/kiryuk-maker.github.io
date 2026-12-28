'use strict';
(() => {
  const $ = s => document.querySelector(s), KEY = 'kaikei.v1';
  const NAME = { T: '戸倉', K: '梶尾', N: '沼田', M: '三好', S: '真鍋' }, CH = { K: 'kajio', N: 'numata', M: 'miyoshi', S: 'manabe' };
  const PART = { N: 5320, M: 4100, K: 2980, J: 5000 };
  const ENDS = [
    ['三百円多い', '三人ぶんの理由を聞き出して、最後の五千円の置き場所を当てる'],
    ['無記名', '帳簿が埋まらないまま、自分でなんとかする'],
    ['俺でいいよ', '沼田の話を聞けないまま、七時に名前を出す'],
    ['四一二番', '数字のほうを合わせる'],
    ['棒金', 'わからないと正直に言う'],
  ];
  const MEMO = {
    base: '食券 412枚×300円 ＋ 準備金 20,000円 ＝ 143,600円。金庫は 126,200円。',
    coins: '金庫に50円玉が1枚、10円玉が5枚。店では300円の食券しか売っていない。',
    N: '沼田　追加の麺とキャベツ　5,320円（レシートあり。釣り680円は金庫へ）', Nx: '沼田は両替と言った。たぶんちがう。', Nh: '沼田の話：一時ごろ、梶尾が校門から走って出て、紙袋をさげて戻った。',
    M: '三好　朝割り 41枚×100円　4,100円', Mx: '三好が朝に売ったのは41枚（188〜228番）。「もらったぶんは」全部入れた。', Mh: '三好の話：昼すぎ、梶尾が看板の脚を見ていた。',
    K: '梶尾　子ども用トレーナー　2,980円（レシートあり。釣り20円は金庫へ）', Kx: '梶尾は十時半すぎに金庫のそばにいた。本部にいたはずなのに。', Kh: '梶尾は昼に外へ出ていた。どこへ行ったかは言わない。',
    J: '戸倉　両替した百円玉の棒　5,000円（ジャージの右ポケット）', fake: '17,400÷300＝58枚。',
  };
  // ---- 本文を行に分ける ----
  const L = [], AT = {};
  for (const raw of window.STORY.split('\n')) {
    let s = raw.trim(); if (!s) continue; let m, c = null;
    if (s[0] === '#') { AT[s.slice(1)] = L.length; L.push({ t: 'lab', n: s.slice(1) }); continue; }
    if (s === '?') { L.push({ t: 'ch', o: [] }); continue; }
    if (s.startsWith('- ')) { m = /^- (?:\{(.+?)\})?(.+?) => (\w+)$/.exec(s); L[L.length - 1].o.push({ c: m[1], s: m[2], to: m[3] }); continue; }
    while (m = /^\{(.+?)\}(.*)$/.exec(s)) { c = c ? c + '&' + m[1] : m[1]; s = m[2]; }
    if (s[0] === '@') { const [k, ...a] = s.slice(1).split(' '); L.push({ t: 'cmd', k, a, c }); continue; }
    if (m = /^([TKNMS])(\d?)「(.*)」$/.exec(s)) L.push({ t: 'say', w: m[1], f: m[2], s: '「' + m[3] + '」', c });
    else L.push({ t: 'say', s, c });
  }
  // ---- 記録 ----
  const store = Object.assign({ ends: [], read: {}, save: null, set: { sp: 2, m: 0.5, s: 0.7 } }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const put = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  // ---- 声：voice.js の一覧にある台詞だけ鳴らす ----
  const VO = window.VOICE || {}, vo = new Audio(); let voOn = false;
  vo.onended = vo.onerror = () => { voOn = false; };
  const hush = () => { voOn = false; vo.pause(); };
  function speak(w, s) { hush(); const f = w && VO[w + s.slice(1, -1)], v = store.set.v ?? 0.8; if (!f || skip || !v) return; vo.src = `voice/${f}.mp3`; vo.volume = v; voOn = true; const p = vo.play(); if (p) p.catch(() => { if (vo.src.endsWith(f + '.mp3')) voOn = false; }); }
  const arm = ms => { clearTimeout(timer); timer = setTimeout(() => voOn ? arm(300) : next(), ms); };
  let S, log = [], playing = false, typing = null, waiting = null, auto = false, skip = false, timer = 0, nowSay = null;
  const fresh = () => ({ pc: 0, f: {}, memo: [], bg: 'black', cg: '', on: {}, time: '17:20', bgm: 'none', amb: 'none', back: [] });
  const has = k => !!S.f[k], cnt = () => ['N', 'M', 'K'].filter(has).length, vis = () => ['vN', 'vM', 'vK'].filter(has).length;
  function cond(c) { if (!c) return true; if (c.includes('&')) return c.split('&').every(cond); if (c[0] === '!') return !cond(c.slice(1)); if (/^f\d$/.test(c)) return cnt() === +c[1]; if (/^v\d$/.test(c)) return vis() === +c[1]; if (c === 'fany') return cnt() > 0; return has(c); }
  const rem = () => 17400 - ['N', 'M', 'K'].reduce((a, k) => a + (has(k) ? PART[k] : 0), 0), KAN = '〇一二三四五六七八九';
  function kan(n) { let r = ''; const four = q => { let o = ''; [[1000, '千'], [100, '百'], [10, '十'], [1, '']].forEach(([u, s]) => { const d = (q / u | 0) % 10; if (d) o += (d === 1 && u > 1 ? '' : KAN[d]) + s; }); return o; }; if (n >= 10000) r = four(n / 10000 | 0) + '万'; return (r + four(n % 10000)) || '〇'; }
  const fill = s => s.replace(/\[(\w+)\]/g, (_, k) => k === 'rem' ? kan(rem()) : k === 'left' || k === 'envsum' ? kan(rem() - 5000) : k === 'envn' ? '〇一二三'[3 - cnt()] + '通' : _);
  // ---- 画面 ----
  const EL = {}; for (const k in CH) { const d = document.createElement('div'); d.className = 'chr'; d.innerHTML = '<img alt=""><img alt="">'; $('#chrs').append(d); EL[k] = d; }
  function stage(quick) {
    document.body.classList.toggle('quick', !!quick);
    const src = S.cg ? 'cg_' + S.cg : S.bg === 'black' ? '' : 'bg_' + S.bg, B = $('#bg'), top = B.lastElementChild;
    if (!top || top.dataset.s !== src) { const d = document.createElement('div'); d.dataset.s = src; if (src) d.style.backgroundImage = `url(img/${src}.webp)`; B.append(d); [...B.children].slice(0, -1).forEach(x => setTimeout(() => x.remove(), quick ? 0 : 900)); }
    const list = ['N', 'K', 'S', 'M'].filter(k => S.on[k]);
    document.body.classList.toggle('cg', !!S.cg);
    for (const k in CH) {
      const d = EL[k], i = list.indexOf(k), was = d.classList.contains('on'); d.classList.toggle('on', i >= 0 && !S.cg); if (i < 0) continue;
      const x = list.length === 1 ? (/^hall/.test(S.bg) ? 79 : 50) : list.length === 2 ? 28 + i * 44 : list.length === 3 ? 18 + i * 32 : 13 + i * 24.7; if (!was) d.style.transition = 'none'; d.style.setProperty('--x', x + '%'); if (!was) { d.classList.remove('on'); void d.offsetWidth; d.style.transition = ''; d.classList.add('on'); }
      const u = `img/${CH[k]}_${S.on[k]}.webp`, [a, b] = d.children, cur = d.dataset.u;
      if (cur !== u) { const nx = a.classList.contains('v') ? b : a, od = nx === a ? b : a; nx.src = u; nx.classList.add('v'); od.classList.remove('v'); d.dataset.u = u; }
    }
    $('#tm').textContent = S.time; Snd.bgm(S.bgm); Snd.amb(S.amb);
  }
  function speaker(w) { for (const k in EL) EL[k].classList.toggle('dim', !!w && w !== 'T' && w !== k && !!S.on[w]); }
  function memoAdd(k) { if (S.memo.includes(k)) return; S.memo.push(k); if (!skip) { const n = $('#note'); n.classList.remove('up'); void n.offsetWidth; n.classList.add('up'); } }
  // ---- 進行 ----
  function run() {
    clearTimeout(timer); waiting = null;
    for (;;) {
      const l = L[S.pc]; if (!l) return title();
      if (l.t === 'lab') { S.pc++; if (l.n === 'start' || !L[S.pc]) continue; continue; }
      if (l.c && !cond(l.c)) { S.pc++; continue; }
      if (l.t === 'cmd') { S.pc++; const r = cmd(l.k, l.a); if (r) return; continue; }
      if (l.t === 'ch') return choice(l);
      return say(l);
    }
  }
  const CHK = { kajio: 'K', numata: 'N', miyoshi: 'M', manabe: 'S' };
  function cmd(k, a) {
    if (k === 'bg') { S.bg = /^(tap|hall|office)$/.test(a[0]) ? a[0] + (vis() > 1 ? '_night' : '_dusk') : a[0]; S.cg = ''; S.on = {}; } else if (k === 'cg') { S.cg = a[0] === 'ed2' ? 'ed2' + ['N', 'M', 'K'].filter(x => !has(x)).join('') : a[0]; S.on = {}; }
    else if (k === 'show') S.on[CHK[a[0]]] = +a[1]; else if (k === 'hide') delete S.on[CHK[a[0]]]; else if (k === 'clear') S.on = {};
    else if (k === 'time') S.time = a.join(' '); else if (k === 'bgm') S.bgm = a[0]; else if (k === 'amb') S.amb = a[0];
    else if (k === 'se') { if (!skip) Snd.play(a[0]); } else if (k === 'set') S.f[a[0]] = 1; else if (k === 'memo') memoAdd(a[0]);
    else if (k === 'goto') S.pc = AT[a[0]]; else if (k === 'if') { if (cond(a[0])) S.pc = AT[a[1]]; }
    else if (k === 'slot') { S.time = ['17:40', '18:00', '18:20'][vis()] || S.time; S.bg = vis() ? 'room_night' : 'room_dusk'; S.on = {}; S.bgm = 'walk'; }
    else if (k === 'end') { ending(+a[0]); return true; }
  }
  function say(l) {
    if (l.f && S.on[l.w] && +l.f) S.on[l.w] = +l.f;
    stage(skip); speaker(l.w); const s = fill(l.s), id = hash(l.s), known = store.read[id];
    if (skip && !known && !skip.force) setSkip(false);
    $('#nm').textContent = l.w ? NAME[l.w] : ''; $('#box').className = l.w ? 'w' + l.w : 'nar'; $('#ch').innerHTML = '';
    log.push([l.w ? NAME[l.w] : '', s]); if (log.length > 300) log.shift();
    S.last = s; store.save = snap(); store.read[id] = 1; put();
    const T = $('#tx'); T.textContent = ''; const all = [...s].map(c => { const e = document.createElement('span'); e.textContent = c; T.append(e); return e; });
    $('#box').classList.remove('done'); nowSay = s; speak(l.w, s);
    const fin = () => { cancelAnimationFrame(typing); clearTimeout(tail); typing = null; all.forEach(e => e.className = 'v'); $('#box').classList.add('done'); waiting = () => { S.pc++; run(); }; if (skip) timer = setTimeout(next, 45); else if (auto) arm(900 + s.length * 75); };
    let tail = 0; if (skip || store.set.sp > 3) return fin();
    const cps = [18, 28, 42, 70][store.set.sp] || 42, times = []; let t = 0; for (const c of s) { times.push(t); t += /[。？！]/.test(c) ? 220 : c === '、' ? 110 : 1000 / cps; }
    const t0 = performance.now(); let i = 0; typing = 1; const f = n => { while (i < all.length && times[i] <= n - t0) all[i++].className = 'v'; if (i >= all.length) fin(); else typing = requestAnimationFrame(f); }; typing = requestAnimationFrame(f); tail = setTimeout(() => typing && fin(), t + 400);
    finish = fin;
  }
  let finish = null;
  function next() { if (!playing || open()) return; if (typing) return finish(); if (waiting) { const w = waiting; waiting = null; clearTimeout(timer); w(); } }
  const snap = () => JSON.parse(JSON.stringify({ ...S, back: S.back }));
  function choice(l) {
    hush(); setSkip(false); stage(); speaker(null); store.save = snap(); put();
    const o = l.o.filter(x => cond(x.c)); $('#ch').innerHTML = ''; $('#box').className = 'nar done ask'; $('#nm').textContent = ''; $('#tx').innerHTML = '<span class="v"></span>'; $('#tx').firstChild.textContent = S.last || '';
    o.forEach((x, i) => { const b = document.createElement('button'); b.innerHTML = `<i>${i + 1}</i><span>${x.s}</span>`; b.onclick = () => { Snd.play('pick'); const p = snap(); delete p.back; S.back.push(p); if (S.back.length > 12) S.back.shift(); log.push(['選択', x.s]); $('#ch').innerHTML = ''; S.pc = AT[x.to]; run(); }; $('#ch').append(b); });
    $('#undo').disabled = !S.back.length; if (matchMedia('(hover:hover)').matches) $('#ch button').focus({ preventScroll: true });
  }
  function undo() { if (!S.back.length) return; const b = S.back.slice(), p = b.pop(); stop(); S = { ...p, back: b }; playing = true; screen(''); run(); stage(true); }
  function stop() { hush(); cancelAnimationFrame(typing); typing = null; waiting = null; clearTimeout(timer); setSkip(false); }
  function setSkip(v) { skip = v; if (v) hush(); $('#skip').classList.toggle('act', !!v); if (v) { if (typing) finish(); else if (waiting) next(); } }
  function setAuto(v) { auto = v; $('#auto').classList.toggle('act', v); if (v && waiting) arm(700); else clearTimeout(timer); }
  // ---- 題字・結末 ----
  const screen = n => { ['title', 'end'].forEach(i => $('#' + i).classList.toggle('hide', i !== n)); $('#play').classList.toggle('hide', !!n); };
  function title() {
    stop(); setAuto(false); playing = false; screen('title'); Snd.bgm('title'); Snd.amb('none');
    $('#cont').classList.toggle('hide', !store.save); $('#el').innerHTML = ENDS.map((e, i) => { const g = store.ends.includes(i + 1); return `<li class="${g ? 'g' : ''}"><b>${i + 1}</b><span>${g ? e[0] : '　'}</span><small>${g ? '済' : store.ends.length ? e[1] : ''}</small></li>`; }).join('');
  }
  function start(s) { Snd.init(); log = []; S = s ? { ...fresh(), ...JSON.parse(JSON.stringify(s)) } : fresh(); playing = true; $('#bg').innerHTML = ''; screen(''); stage(true); run(); }
  function ending(n) {
    stop(); setAuto(false); playing = false; if (!store.ends.includes(n)) store.ends.push(n); store.save = null; put(); Snd.play('stamp');
    $('#end').style.backgroundImage = `url(img/cg_${S.cg || 'ed' + n}.webp)`; $('#en').textContent = '結末 ' + n; $('#et').textContent = ENDS[n - 1][0];
    const r = store.ends.length; $('#es').textContent = r === 5 ? '五つの結末をすべて見ました。' : `見た結末　${r} / 5`; screen('end');
  }
  // ---- 重ねて開く画面 ----
  const open = () => !$('#ov').classList.contains('hide');
  function over(h, html) { clearTimeout(timer); $('#ov h2').textContent = h; $('#oc').innerHTML = html; $('#ov').classList.remove('hide'); $('#ov .x').focus({ preventScroll: true }); Snd.play('paper'); }
  function close() { $('#ov').classList.add('hide'); if (playing && waiting && auto) arm(700); }
  const esc = s => s.replace(/</g, '&lt;');
  function memo() {
    const yen = n => n.toLocaleString(), rows = ['N', 'M', 'K', 'J'].filter(k => S.memo.includes(k)), base = S.memo.includes('base'), left = 17400 - rows.reduce((a, k) => a + PART[k], 0);
    const LAB = { N: ['沼田', '追加の麺とキャベツ'], M: ['三好', '朝割り 41枚×100円'], K: ['梶尾', '子ども用トレーナー'], J: ['戸倉', '両替した百円玉の棒'] };
    over('帳簿', !base ? '<p>まだ何も書いていない。</p>' : `<table><tr><td>食券 412枚×300円</td><td>123,600</td></tr><tr><td>釣り銭の準備金</td><td>20,000</td></tr><tr class="s"><td>あるはずの金</td><td>143,600</td></tr><tr><td>金庫の中</td><td>126,200</td></tr><tr class="r"><td>足りない</td><td>17,400</td></tr>${rows.map(k => `<tr class="k"><td>${LAB[k][0]}　${LAB[k][1]}</td><td>−${yen(PART[k])}</td></tr>`).join('')}${rows.length ? `<tr class="r"><td>残り</td><td>${yen(left)}</td></tr>` : ''}</table><h3>書きつけ</h3><ul>${S.memo.filter(k => k !== 'base' && !PART[k]).map(k => `<li>${MEMO[k]}</li>`).join('') || '<li>なし</li>'}</ul>`);
  }
  function backlog() { over('履歴', '<div class="log">' + log.map(([n, s]) => `<p class="${n ? '' : 'n'}">${n ? `<b>${n}</b>` : ''}<span>${esc(s)}</span></p>`).join('') + '</div>'); const c = $('#oc'); c.scrollTop = c.scrollHeight; }
  function config() {
    over('設定', `<label><span>文字の速さ</span><input id="s0" type="range" min="0" max="4" step="1" value="${store.set.sp}"></label><label><span>音楽</span><input id="s1" type="range" min="0" max="1" step=".05" value="${store.set.m}"></label><label><span>効果音</span><input id="s2" type="range" min="0" max="1" step=".05" value="${store.set.s}"></label>${Object.keys(VO).length ? `<label><span>声</span><input id="s3" type="range" min="0" max="1" step=".05" value="${store.set.v ?? 0.8}"></label>` : ''}
    <h3>操作</h3><dl><dt>クリック・Space・Enter</dt><dd>次へ</dd><dt>1〜4・↑↓</dt><dd>選択肢</dd><dt>A</dt><dd>自動で進める</dd><dt>S（Ctrl 長押し）</dt><dd>読んだ所をとばす</dd><dt>M</dt><dd>帳簿</dd><dt>L・上ホイール</dt><dd>履歴</dd><dt>B</dt><dd>前の選択肢へ戻る</dd></dl>${playing ? '<p><button id="gt">題名へ戻る</button>　続きは自動で残ります。</p>' : ''}`);
    ['sp', 'm', 's'].forEach((k, i) => $('#s' + i).oninput = e => { store.set[k] = +e.target.value; put(); Snd.setVol(store.set); if (i === 2) Snd.play('coin'); }); if ($('#s3')) $('#s3').oninput = e => { store.set.v = vo.volume = +e.target.value; put(); if (!store.set.v) hush(); }; if ($('#gt')) $('#gt').onclick = () => { close(); title(); };
  }
  // ---- 入力 ----
  $('#play').addEventListener('click', e => { if (!e.target.closest('button')) { if (skip) setSkip(false); else next(); } });
  $('#play').addEventListener('wheel', e => { if (e.deltaY < -20 && !open()) backlog(); }, { passive: true });
  const act = { new: () => start(), cont: () => start(store.save), conf: config, auto: () => setAuto(!auto), skip: () => setSkip(!skip), memo, log: backlog, undo, back: title, redo: undo };
  document.querySelectorAll('[data-a]').forEach(b => b.onclick = e => { e.stopPropagation(); Snd.init(); b.blur(); act[b.dataset.a](); });
  $('#ov').onclick = e => { if (e.target.id === 'ov' || e.target.closest('.x')) close(); };
  addEventListener('keydown', e => {
    if (e.altKey || e.metaKey) return; Snd.init();
    if (open()) { if (/^(Escape|m|l|M|L)$/.test(e.key)) { close(); e.preventDefault(); } return; }
    if (!playing) return; const k = e.key.toLowerCase(), bs = [...document.querySelectorAll('#ch button')];
    if (e.key === 'Control' && !e.repeat) return setSkip(true); if (e.ctrlKey) return;
    if (bs.length) { const i = bs.indexOf(document.activeElement); if (+k >= 1 && +k <= bs.length) return bs[k - 1].click(); if (k === 'arrowdown' || k === 'arrowup') { bs[(i + (k === 'arrowdown' ? 1 : bs.length - 1) + (i < 0 && k === 'arrowup' ? 1 : 0)) % bs.length].focus(); return e.preventDefault(); } if ((k === 'enter' || k === ' ') && i >= 0) { if (e.repeat) e.preventDefault(); return; } }
    if ((k === ' ' || k === 'enter') && !e.repeat) { e.preventDefault(); if (skip) setSkip(false); else next(); }
    else if (k === 'a') act.auto(); else if (k === 's') act.skip(); else if (k === 'm') memo(); else if (k === 'l') backlog(); else if (k === 'b') undo(); else if (k === 'escape') config();
  });
  addEventListener('keyup', e => { if (e.key === 'Control' && skip) setSkip(false); });
  addEventListener('pointerdown', () => Snd.init(), { passive: true }); document.addEventListener('visibilitychange', () => { Snd.pause(document.hidden); if (document.hidden) hush(); });
  Snd.setVol(store.set); title();
  // 先読み
  const pre = ['bg_room_dusk', 'bg_tap_dusk', 'bg_hall_dusk', 'bg_office_dusk', 'bg_room_night', 'bg_tap_night', 'bg_hall_night', 'bg_office_night']; for (const c of ['kajio', 'numata', 'miyoshi']) for (let i = 1; i < 5; i++) pre.push(c + '_' + i); pre.push('manabe_1', 'manabe_2', 'cg_ed1', 'cg_ed2NMK', 'cg_ed3', 'cg_ed4', 'cg_ed5');
  (function go() { const n = pre.shift(); if (n) { const i = new Image(); i.onload = i.onerror = go; i.src = `img/${n}.webp`; } })();
  if (/debug/.test(location.search)) window.__k = { L, AT, store, get S() { return S; }, start, undo, cond, act, ENDS, fill };
})();
