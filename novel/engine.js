'use strict';
// ノベルゲームの共通エンジン。各ゲームの config.js の window.GAME と story.js の window.STORY を読んで動く
// 声：voice.js の window.VOICE = { '話者の文字＋台詞': 'ファイル名' } にある台詞だけ voice/ファイル名.mp3 を鳴らす
(() => {
  const $ = s => document.querySelector(s), G = window.GAME, KEY = G.key, NAME = G.names, CH = G.sprites, ENDS = G.ends;
  // ---- 本文を行に分ける ----
  const L = [], AT = {};
  for (const raw of window.STORY.split('\n')) {
    let s = raw.trim(); if (!s) continue; let m, c = null;
    if (s[0] === '#') { AT[s.slice(1)] = L.length; L.push({ t: 'lab', n: s.slice(1) }); continue; }
    if (s === '?') { L.push({ t: 'ch', o: [] }); continue; }
    if (s.startsWith('- ')) { m = /^- (?:\{(.+?)\})?(.+?) => (\w+)$/.exec(s); L[L.length - 1].o.push({ c: m[1], s: m[2], to: m[3] }); continue; }
    while (m = /^\{(.+?)\}(.*)$/.exec(s)) { c = c ? c + '&' + m[1] : m[1]; s = m[2]; }
    if (s[0] === '@') { const [k, ...a] = s.slice(1).split(' '); L.push({ t: 'cmd', k, a, c }); continue; }
    if (m = /^([A-Za-z])(\d?)「(.*)」$/.exec(s)) L.push({ t: 'say', w: m[1], f: m[2], s: '「' + m[3] + '」', c });
    else L.push({ t: 'say', s, c });
  }
  // ---- 記録 ----（bads＝途中で終わった所。config.js に bads がある作品だけ使う）
  const store = Object.assign({ ends: [], bads: [], read: {}, save: null, set: { sp: 2, m: 0.5, s: 0.7 } }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  // 絵柄の鍵。artLock がある作品は、結末をひとつ見るまで2つめを選べない。
  // of がある絵柄は、この作品の結末 artEnd と、of の作品（記録の鍵）の結末 all 個をぜんぶ見ると、それぞれ選べる
  const SEEN = {}, seen = k => { if (!(k in SEEN)) try { SEEN[k] = new Set(JSON.parse(localStorage.getItem(k)).ends).size; } catch (e) { SEEN[k] = 0; } return SEEN[k]; };
  const artCan = i => { const a = G.arts[i]; return !i || (a.of ? store.ends.includes(G.artEnd) && seen(a.of) >= a.all : !G.artLock || store.ends.length > 0); };
  const artList = () => (G.arts || []).map((a, i) => i).filter(artCan), artOpen = () => artList().length > 1;
  const artIs = () => { const i = store.set.art || 0; return G.arts && G.arts[i] && artCan(i) ? i : 0; }, dir = () => G.arts ? G.arts[artIs()].dir : 'img';
  const put = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  // ---- 声：voice.js の一覧にある台詞だけ鳴らす ----
  const VO = window.VOICE || {}, vo = new Audio(); let voOn = false;
  vo.onended = vo.onerror = () => { voOn = false; };
  const hush = () => { voOn = false; vo.pause(); };
  function speak(w, s) { hush(); const f = w && VO[w + s.slice(1, -1)], v = store.set.v ?? 0.8; if (!f || skip || !v) return; vo.src = `voice/${f}.mp3`; vo.volume = v; voOn = true; const p = vo.play(); if (p) p.catch(() => { if (vo.src.endsWith(f + '.mp3')) voOn = false; }); }
  const arm = ms => { clearTimeout(timer); timer = setTimeout(() => voOn ? arm(300) : next(), ms); };
  let S, log = [], playing = false, typing = null, waiting = null, auto = false, skip = false, timer = 0, nowSay = null;
  const fresh = () => ({ pc: 0, f: {}, memo: [], bg: 'black', cg: '', on: {}, time: '', bgm: 'none', amb: 'none', back: [] });
  const has = k => !!S.f[k];
  // 条件：旗の名前 / !旗 / 旗=数 / & でつなぐ
  function cond(c) { if (!c) return true; if (c.includes('&')) return c.split('&').every(cond); if (c[0] === '!') return !cond(c.slice(1)); const m = /^(\w+)=(\d+)$/.exec(c); return m ? (S.f[m[1]] || 0) === +m[2] : has(c); }
  const fill = s => G.fill ? G.fill(s, S) : s;
  // ---- 画面 ----
  const EL = {}; for (const k in CH) { const d = document.createElement('div'); d.className = 'chr'; d.innerHTML = '<img alt=""><img alt="">'; $('#chrs').append(d); EL[k] = d; }
  function stage(quick) {
    document.body.classList.toggle('quick', !!quick);
    const src = S.cg ? 'cg_' + S.cg : S.bg === 'black' ? '' : 'bg_' + S.bg, B = $('#bg'), top = B.lastElementChild;
    if (!top || top.dataset.s !== src) { const d = document.createElement('div'); d.dataset.s = src; if (src) d.style.backgroundImage = `url(${dir()}/${src}.webp)`; B.append(d); [...B.children].slice(0, -1).forEach(x => setTimeout(() => x.remove(), quick ? 0 : 900)); }
    const list = G.order.filter(k => S.on[k]);
    document.body.classList.toggle('cg', !!S.cg);
    for (const k in CH) {
      const d = EL[k], i = list.indexOf(k), was = d.classList.contains('on'); d.classList.toggle('on', i >= 0 && !S.cg); if (i < 0) continue;
      const x = list.length === 1 ? 50 : list.length === 2 ? 28 + i * 44 : list.length === 3 ? 18 + i * 32 : 13 + i * 24.7; if (!was) d.style.transition = 'none'; d.style.setProperty('--x', x + '%'); if (!was) { d.classList.remove('on'); void d.offsetWidth; d.style.transition = ''; d.classList.add('on'); }
      const u = `${dir()}/${CH[k]}_${S.on[k]}.webp`, [a, b] = d.children, cur = d.dataset.u;
      if (cur !== u) { const nx = a.classList.contains('v') ? b : a, od = nx === a ? b : a; nx.src = u; nx.classList.add('v'); od.classList.remove('v'); d.dataset.u = u; }
    }
    $('#tm').textContent = S.time; $('#tm').classList.toggle('hide', !S.time); Snd.bgm(S.bgm); Snd.amb(S.amb);
  }
  function speaker(w) { for (const k in EL) EL[k].classList.toggle('dim', !!w && w !== k && !!S.on[w]); }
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
  function cmd(k, a) {
    if (k === 'bg') { S.bg = a[0]; S.cg = ''; S.on = {}; } else if (k === 'cg') { S.cg = a[0]; S.on = {}; }
    else if (k === 'show') S.on[a[0]] = +a[1]; else if (k === 'hide') delete S.on[a[0]]; else if (k === 'clear') S.on = {};
    else if (k === 'time') S.time = a.join(' '); else if (k === 'bgm') S.bgm = a[0]; else if (k === 'amb') S.amb = a[0];
    else if (k === 'se') { if (!skip) Snd.play(a[0]); } else if (k === 'set') S.f[a[0]] = 1; else if (k === 'add') S.f[a[0]] = (S.f[a[0]] || 0) + 1; else if (k === 'memo') memoAdd(a[0]);
    else if (k === 'goto') S.pc = AT[a[0]]; else if (k === 'if') { if (cond(a[0])) S.pc = AT[a[1]]; }
    else if (k === 'end' || k === 'bad') { ending(+a[0], k === 'bad'); return true; }
  }
  function say(l) {
    if (l.f && S.on[l.w] && +l.f) S.on[l.w] = +l.f;
    stage(skip); speaker(l.w); const s = fill(l.s), id = hash(l.s), known = store.read[id];
    if (skip && !known && !skip.force) setSkip(false);
    $('#nm').textContent = l.w ? NAME[l.w] : ''; $('#box').className = l.w ? 'w' + l.w : 'nar'; $('#ch').innerHTML = '';
    log.push([l.w ? NAME[l.w] : '', s]); if (log.length > 300) log.shift();
    S.last = s; store.save = snap(); store.read[id] = 1; put();
    const T = $('#tx'); T.textContent = ''; const all = [...s].map(c => { const e = document.createElement('span'); e.textContent = c; T.append(e); return e; });
    $('#box').classList.remove('done'); nowSay = s; speak((G.voiceAs || {})[l.w] || l.w, s);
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
    $('#cont').classList.toggle('hide', !store.save); $('#el').innerHTML = ENDS.map((e, i) => { const g = store.ends.includes(i + 1); return `<li class="${g ? 'g' : ''}"><b>${i + 1}</b><span>${g ? e[0] : '　'}</span><small>${g ? '済' : store.ends.length ? e[1] : ''}</small></li>`; }).join('')
      + (G.bads || []).map((e, i) => { const g = store.bads.includes(i + 1); return `<li class="bad ${g ? 'g' : ''}"><b>×</b><span>${g ? e[0] : '　'}</span><small>${g ? '途中で終わり' : store.ends.length ? e[1] : ''}</small></li>`; }).join('');
    artBtn();
  }
  function start(s) { Snd.init(); log = []; S = s ? { ...fresh(), ...JSON.parse(JSON.stringify(s)) } : fresh(); playing = true; $('#bg').innerHTML = ''; screen(''); stage(true); run(); }
  function ending(n, bad) {
    const was = artList(), got = bad ? store.bads : store.ends, first = !got.includes(n);
    stop(); setAuto(false); playing = false; if (!got.includes(n)) got.push(n); store.save = null; put(); Snd.play('stamp'); document.body.classList.toggle('badend', !!bad);
    $('#end').style.backgroundImage = `url(${dir()}/cg_${S.cg || (bad ? 'bad' : 'ed') + n}.webp)`; $('#en').textContent = bad ? '途中で終わり' : '結末 ' + n; $('#et').textContent = (bad ? G.bads : ENDS)[n - 1][0];
    const r = store.ends.length; $('#es').textContent = r === ENDS.length ? 'すべての結末を見ました。' : `見た結末　${r} / ${ENDS.length}`; const add = artList().filter(i => !was.includes(i)).map(i => G.arts[i].name);
    if (add.length) $('#es').textContent += '　' + (G.artLock || `絵柄「${add.join('」「')}」が選べるようになりました。`); else if (first && !bad && n === G.artEnd) $('#es').textContent += '　' + G.artHint; artBtn(); screen('end');
  }
  // ---- 重ねて開く画面 ----
  const open = () => !$('#ov').classList.contains('hide');
  function over(h, html) { clearTimeout(timer); $('#ov h2').textContent = h; $('#oc').innerHTML = html; $('#ov').classList.remove('hide'); $('#ov .x').focus({ preventScroll: true }); Snd.play('paper'); }
  function close() { $('#ov').classList.add('hide'); if (playing && waiting && auto) arm(700); }
  const esc = s => s.replace(/</g, '&lt;');
  function memo() { over(G.memoName, G.memo(S)); }
  function backlog() { over('履歴', '<div class="log">' + log.map(([n, s]) => `<p class="${n ? '' : 'n'}">${n ? `<b>${n}</b>` : ''}<span>${esc(s)}</span></p>`).join('') + '</div>'); const c = $('#oc'); c.scrollTop = c.scrollHeight; }
  function config() {
    over('設定', `<label><span>文字の速さ</span><input id="s0" type="range" min="0" max="4" step="1" value="${store.set.sp}"></label><label><span>音楽</span><input id="s1" type="range" min="0" max="1" step=".05" value="${store.set.m}"></label><label><span>効果音</span><input id="s2" type="range" min="0" max="1" step=".05" value="${store.set.s}"></label>${Object.keys(VO).length ? `<label><span>声</span><input id="s3" type="range" min="0" max="1" step=".05" value="${store.set.v ?? 0.8}"></label>` : ''}
    ${artSet()}
    <h3>操作</h3><dl><dt>クリック・Space・Enter</dt><dd>次へ</dd><dt>1〜4・↑↓</dt><dd>選択肢</dd><dt>A</dt><dd>自動で進める</dd><dt>S（Ctrl 長押し）</dt><dd>読んだ所をとばす</dd><dt>M</dt><dd>${G.memoName}</dd><dt>L・上ホイール</dt><dd>履歴</dd><dt>B</dt><dd>前の選択肢へ戻る</dd></dl>${playing ? '<p><button id="gt">題名へ戻る</button>　続きは自動で残ります。</p>' : ''}`);
    $('#oc').querySelectorAll('.art button').forEach(b => b.onclick = () => { store.set.art = +b.dataset.i; put(); art(); artBtn(); $('#oc').querySelectorAll('.art button').forEach(x => x.classList.toggle('act', x === b)); });
    ['sp', 'm', 's'].forEach((k, i) => $('#s' + i).oninput = e => { store.set[k] = +e.target.value; put(); Snd.setVol(store.set); if (i === 2) Snd.play('pick'); }); if ($('#s3')) $('#s3').oninput = e => { store.set.v = vo.volume = +e.target.value; put(); if (!store.set.v) hush(); }; if ($('#gt')) $('#gt').onclick = () => { close(); title(); };
  }
  // ---- 入力 ----
  $('#play').addEventListener('click', e => { if (!e.target.closest('button')) { if (skip) setSkip(false); else next(); } });
  $('#play').addEventListener('wheel', e => { if (e.deltaY < -20 && !open()) backlog(); }, { passive: true });
  const act = { new: () => start(), cont: () => start(store.save), conf: config, auto: () => setAuto(!auto), skip: () => setSkip(!skip), memo, log: backlog, undo, back: title, redo: undo, art: () => artNext() };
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
  let preN = 0;
  function preload() { const id = ++preN, q = G.preload.slice(); (function go() { const n = id === preN && q.shift(); if (n) { const i = new Image(); i.onload = i.onerror = go; i.src = `${dir()}/${n}.webp`; } })(); }
  // 題名・結末の画面に絵柄の切り替えボタン（data-a="art"）を置いた作品用
  function artBtn() { document.querySelectorAll('[data-a=art]').forEach(b => { b.classList.toggle('hide', !artOpen()); b.textContent = '絵柄：' + G.arts[artIs()].name + (G.artEnd && artList().length > (store.arts || 1) ? '（新着あり）' : ''); }); }
  function artNext() { const l = artList(); store.arts = l.length; store.set.art = l[(l.indexOf(artIs()) + 1) % l.length]; put(); art(); artBtn(); }
  function art() {
    const d = dir(), e = $('#end'); $('#title').style.backgroundImage = `url(${d}/title.webp)`; e.style.backgroundImage = e.style.backgroundImage.replace(/(\("?)[^\/("]+\//, `$1${d}/`);
    document.body.classList.toggle('alt', d !== 'img'); document.body.dataset.art = d; if (playing) { $('#bg').innerHTML = ''; stage(true); } preload();
  }
  // 設定の中の絵柄えらび。of がある作品では、まだ選べない絵柄も、あといくつかと一緒にならべる。新しく選べるようになった絵柄は、ここを開くか切り替えるまでボタンに「新着あり」と出す
  function artSet() {
    if (!G.arts) return ''; if (G.artEnd) { store.arts = artList().length; put(); artBtn(); } const on = i => artIs() === i ? 'act' : '';
    if (!G.artEnd) return `<div class="art"><span>絵柄</span>${artOpen() ? G.arts.map((a, i) => `<button data-i="${i}" class="${on(i)}">${a.name}</button>`).join('') : '<small>結末をひとつ見ると、もうひとつ選べます。</small>'}</div>`;
    return `<h3>絵柄</h3><p class="ah">${G.artHint}</p><div class="art many">${G.arts.map((a, i) => { const ok = artCan(i), n = a.of ? Math.min(seen(a.of), a.all) : 0; return `<button data-i="${i}" class="${on(i)}" ${ok ? '' : 'disabled'}><img src="${a.dir}/f_art.webp" alt=""><b>${a.name}</b><small>${a.by}${ok ? '' : `<br>結末 ${n}／${a.all}`}</small></button>`; }).join('')}</div>`;
  }
  art();
  if (/debug/.test(location.search)) window.__k = { L, AT, store, get S() { return S; }, start, undo, cond, act, ENDS, fill };
})();
