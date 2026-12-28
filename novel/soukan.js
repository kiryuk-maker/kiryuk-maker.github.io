// 相関図の共通の動き。人・関係・飾りは各作品の soukan.html の window.SOUKAN に書く
// P[id] = { n:名, r:肩書き, img:[絵, 左, 上, 幅], w:[x, y, 幅, 高さ, 絵の高さ] 横長, s:同じ 縦長, t:紹介, x:結末のあとにたす紹介, n2/r2/img2:結末のあとの名・肩書き・絵, c:クラス, h:中身のHTML }
// L = [から, へ, 札, 説明, 0いつも 1結末のあと 2結末の前だけ, 矢印, 横長{…}, 縦長{…}]
//   矢印は「〜した・〜している」だけにつける。間柄（親子・師弟・上司と部下）は 0 でただの線
//   {b:[曲げ], x:両端を横へずらす, y:縦へずらす, from/to:[端の点], at:札を線のどちら側へ置くか r l t b（なければ線の上）, o:[札のずれ], t:札をほかの言いかたにする, also:ほかにも関わる人, grp:先が人でなく枠, far:1押したときだけ出す 2札もつけない 3線は引かず一覧だけ, via:画面のはしを通るときの x}
//   9つめ = 線の種類（全作品の図で、どの作品の話か。クラス k0〜）
// 六作の結末の数。全部見ると ../soukan/ の全作品の図が開く
window.MACHI = [['kaikei', '一万七千四百円、足りない', 5], ['kotsutsubo', '骨壺は三両目', 7], ['konoko', 'この子は町にいません', 7], ['hashi', '橋はまだ落ちていない', 7], ['rokkan', '六巻目を見ましたか', 6], ['juubyou', '十秒だけ、あいています', 13]].map(([id, name, n]) => { let e = []; try { e = JSON.parse(localStorage.getItem(id + '.v1')).ends || []; } catch (x) {} return { id, name, n, seen: [...Array(n)].map((_, i) => e.includes(i + 1)) }; });
window.soukan = C => {
  const P = C.P, L = C.L, $ = s => document.querySelector(s), ID = Object.keys(P);
  let st = {}; try { st = JSON.parse(localStorage.getItem(C.key)) || {}; } catch (e) {}
  const seen = C.seen || /debug/.test(location.search) || (st.ends || []).some(n => C.open.includes(n)), dir = C.alt && st.set && st.set.art ? C.alt : 'img';
  let full = seen, sel = null; if (dir !== 'img') document.body.classList.add('alt');
  document.body.insertAdjacentHTML('afterbegin', `<header><div><h1><small>相関図</small>${C.title}</h1><div class="mn">${C.nav || '<button id="sw"></button><a href="./">題名へ</a>'}</div></div></header><p class="lead" id="ld"></p>${C.legend || ''}<div id="wrap"><div id="map"></div></div>
<section class="sec"><h2>関係の一覧</h2><ul id="ls"></ul></section><section class="sec"><h2>${C.otherName || 'ほかの作品にも出ている人'}</h2><ul id="ot">${(C.other.call ? C.other(seen) : C.other).map(o => `<li><a href="../${o[0]}/soukan.html">『${o[1]}』の相関図</a>${o[2]}</li>`).join('')}${C.seen ? '' : `<li><a href="../soukan/">町ぜんぶの相関図</a>六作の結末を全部見ると開きます。いま ${MACHI.reduce((a, m) => a + m.seen.filter(Boolean).length, 0)}／${MACHI.reduce((a, m) => a + m.n, 0)}</li>`}</ul></section><footer></footer>
<div id="info" role="region" aria-live="polite" hidden><h2 id="dn"></h2><button id="x">閉じる</button><div id="sc"><p id="dt"></p><ul id="dl"></ul></div></div>`);
  document.documentElement.style.setProperty('--title', `url("${new URL(dir + '/' + (C.head || 'title') + '.webp', location.href)}")`);
  const sw = $('#sw'), GAP = C.gap === undefined ? 3 : C.gap, kind = l => l[8] === undefined ? '' : ' k' + l[8]; // GAP = 線の端と箱のすきま
  const map = $('#map'), wrap = $('#wrap'), one = s => s.replace(/\n/g, '');
  const nm = n => full && P[n].n2 || P[n].n, sub = n => full && P[n].r2 || P[n].r, img = n => full && P[n].img2 || P[n].img;
  const show = l => l[4] === 0 || (full ? l[4] === 1 : l[4] === 2), touch = (l, n) => l[0] === n || l[1] === n || (l[6].also || '').includes(n);
  // 絵の [ファイル, 左, 上, 幅] を、箱の大きさに合わせた背景にする。立ち絵は 800x1200、ほかは 1536x1024
  const pic = (a, w, h) => { const tall = !/^(cg|bg|title)/.test(a[0]), W = tall ? 800 : 1536, H = tall ? 1200 : 1024, ch = a[3] * h / w, pc = (v, m) => m ? v / m * 100 : 0; return `background-image:url(${dir}/${a[0]}.webp);background-size:${W / a[3] * 100}% auto;background-position:${pc(a[1], W - a[3])}% ${pc(a[2], H - ch)}%;`; };
  const HD = C.hd || 15; // 矢じりの長さ。太い線の作品は大きくする
  function draw() {
    const vw = document.documentElement.clientWidth, nar = vw < (C.bp || 900), [W, H, mx] = (C.size.call ? C.size(full) : C.size)[nar ? 1 : 0], k = Math.min((vw - (nar ? 8 : 24)) / W, mx), at = n => P[n][nar ? 's' : 'w'];
    wrap.style.width = W * k + 'px'; wrap.style.height = H * k + 'px'; map.style.width = W + 'px'; map.style.height = H + 'px'; map.style.transform = `scale(${k})`; map.className = (nar ? 'nar' : 'wid') + (full ? ' full' : '');
    const vis = L.filter(show), near = sel && new Set([sel, ...vis.filter(l => touch(l, sel)).flatMap(l => [l[0], l[1], ...(l[6].also || '')])]), box = (n, o) => { const [x, y, w, h] = at(n); return [x + (o.x || 0), y + (o.y || 0), w / 2 + GAP, h / 2 + GAP, o.x || 0, o.y || 0]; };
    let s = '', h = '', lab = '';
    // 画面のはしを通る長い線（スマホ用）　o.via = 通る x
    const side = (a, b, o) => { const v = o.via, g = v > a[0] ? 1 : -1, x1 = a[0] + g * (a[2] / 2 + GAP), up = b[1] < a[1] ? -1 : 1, e = o.to || [b[0] + g * (b[2] / 2 + GAP), b[1]]; return `M${x1} ${a[1]}Q${v} ${a[1]} ${v} ${a[1] + up * 24}` + (o.to ? `L${e[0]} ${e[1] - up * (HD - 3)}` : `L${v} ${e[1] - up * 24}Q${v} ${e[1]} ${e[0] + g * Math.min(HD - 3, Math.abs(v - e[0]) - 2)} ${e[1]}`); };
    for (const l of vis) {
      const o = l[nar ? 7 : 6] || {}, hi = sel && touch(l, sel); if (o.far && !hi || o.far === 3) continue;
      const a = o.from ? [...o.from, 0, 0] : box(l[0], o), b = o.to ? [...o.to, 0, 0] : box(l[1], o), bend = o.b || [0, 0], Q = [(a[0] + b[0]) / 2 + bend[0] * 2, (a[1] + b[1]) / 2 + bend[1] * 2];
      // 箱のふちから、曲げた先へむけて出す
      const cut = (p, q) => { if (!p[2]) return [p[0], p[1]]; const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.min((p[2] - Math.sign(dx) * p[4]) / (Math.abs(dx) || 1e-6), (p[3] - Math.sign(dy) * p[5]) / (Math.abs(dy) || 1e-6), 1); return [p[0] + dx * t, p[1] + dy * t]; };
      const A = cut(a, Q), tip = cut(b, Q), t = l[4] === 1 ? ' t' : '', dim = sel && !hi;
      Q[0] = (A[0] + tip[0]) / 2 + bend[0] * 2; Q[1] = (A[1] + tip[1]) / 2 + bend[1] * 2; // 端が決まってから取りなおす。箱が大きいと、曲げの点が線の先を追いこして矢じりが裏返る
      let B = tip; if (l[5]) { const dx = tip[0] - Q[0], dy = tip[1] - Q[1], d = Math.hypot(dx, dy) || 1, e = Math.hypot(tip[0] - A[0], tip[1] - A[1]); B = d > HD ? [tip[0] - dx / d * (HD - 3), tip[1] - dy / d * (HD - 3)] : [tip[0] - (tip[0] - A[0]) / e * (HD - 3), tip[1] - (tip[1] - A[1]) / e * (HD - 3)]; } // 線は矢じりの根もとで止める
      const m = [(A[0] + 2 * Q[0] + tip[0]) / 4 + (o.o ? o.o[0] : 0), (A[1] + 2 * Q[1] + tip[1]) / 4 + (o.o ? o.o[1] : 0)], d = o.via ? side(at(l[0]), at(l[1]), o) : C.path ? C.path(A, Q, B, l, nar) : `M${A}Q${Q} ${B}`;
      if (C.clear && !o.o && !o.via && /[rl]/.test(o.at)) m[0] += (o.at === 'r' ? 1 : -1) * Math.min((o.t || l[2]).split('\n').length * 9.5 * Math.abs((tip[0] - A[0]) / (tip[1] - A[1] || 1e-6)), 44); // ななめの線では、札の角が線にかからないところまで離す
      s += `<g class="lk${t}${kind(l)}" data-l="${l[0] + l[1]}" data-tip="${o.via && !o.to ? [at(l[1])[0] + (o.via > at(l[1])[0] ? 1 : -1) * (at(l[1])[2] / 2 + GAP), at(l[1])[1]] : tip}" data-ar="${l[5]}"${o.grp ? ' data-grp="1"' : ''}${dim ? ' opacity=".14"' : ''}><path class="lu" d="${d}"/><path class="ln${t}${hi ? ' hi' : ''}" d="${d}"${l[5] ? ` marker-end="url(#${l[8] !== undefined ? 'm' + l[8] : t ? 'mr' : 'ma'})"` : ''}/></g>`;
      if (!dim && o.far !== 2) lab += `<div class="lb${t}${kind(l)}${o.at ? ' a' + o.at : ''}" data-l="${l[0] + l[1]}" style="left:${m[0]}px;top:${m[1]}px">${o.t || l[2]}</div>`;
    }
    ID.forEach((n, i) => {
      const p = P[n], [x, y, w, bh, ih] = at(n), c = (p.c ? ' ' + p.c : '') + (n === sel ? ' on' : near && !near.has(n) ? ' off' : ''), T = C.tilt || [0];
      h += `<button class="p${c}" data-n="${n}" aria-pressed="${n === sel}" style="left:${x}px;top:${y}px;width:${w}px;height:${bh}px;--r:${T[i % T.length]}deg"><span>${p.h ? p.h({ nar, full, w, ih, pic }) : `<i style="${pic(img(n), w - (C.pad || 0), ih)}height:${ih}px"></i>`}<u><b>${nm(n)}</b><small>${sub(n)}</small></u></span></button>`;
    });
    const D = C.deco ? C.deco({ nar, full, W, H, dir, pic, at }) : {};
    map.innerHTML = `${D.back || ''}<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>${['ma', 'mr', ...[...Array(C.kinds || 0)].map((_, i) => 'm' + i)].map((c, i) => `<marker id="${c}" viewBox="0 0 15 14" refX="${45 / HD}" refY="7" markerWidth="${HD}" markerHeight="${HD * 14 / 15}" overflow="visible" markerUnits="userSpaceOnUse" orient="auto"><path class="mk${i === 1 ? ' t' : i ? ' k' + (i - 2) : ''}" d="M0 0L15 7L0 14L3 7z"/></marker>`).join('')}${D.defs || ''}</defs>${D.svg || ''}<g${C.rough ? ` filter="url(#${C.rough})"` : ''}>${s}</g></svg>${h}${lab}${D.over || ''}`;
    if (sw) sw.disabled = !seen, sw.textContent = !seen ? C.lock : full ? '結末の前の図にする' : '結末のあとの図にする';
    $('#ld').innerHTML = C.lead(full, seen);
    const cls = l => l[8] !== undefined ? ` class="${kind(l).trim()}"` : l[4] === 1 ? ' class="r"' : '';
    $('#ls').innerHTML = vis.map(l => `<li><b${cls(l)}>${nm(l[0])}${l[5] ? ' → ' : '・'}${nm(l[1])}</b>${one(l[2])}。${l[3]}</li>`).join('');
    $('#info').hidden = !sel; document.body.classList.toggle('sel', !!sel);
    if (sel) {
      $('#dn').innerHTML = `${nm(sel)}<small>${sub(sel)}</small>`; $('#dt').innerHTML = P[sel].t + (full && P[sel].x ? `<em>${P[sel].x}</em>` : '');
      $('#dl').innerHTML = vis.filter(l => touch(l, sel)).map(l => { const to = l[1] === sel ? l[0] : l[1]; return `<li><button data-go="${to}"><b${cls(l)}>${l[5] ? (l[1] === sel ? '← ' : '→ ') : ''}${nm(to)}</b>${one(l[2])}。${l[3]}</button></li>`; }).join(''); $('#sc').scrollTop = 0;
    }
  }
  const pick = (n, move) => { sel = n; draw(); const b = n && map.querySelector(`[data-n="${n}"]`); if (!b) return; b.focus({ preventScroll: true }); const r = b.getBoundingClientRect(), free = innerHeight - $('#info').offsetHeight - 30; if (move || r.top < 8 || r.bottom > free) scrollBy({ top: r.top + Math.min(r.height, 220) / 2 - free / 2, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
  map.onclick = e => { const b = e.target.closest('.p'); pick(b && b.dataset.n !== sel ? b.dataset.n : null); };
  $('#dl').onclick = e => { const b = e.target.closest('[data-go]'); if (b) pick(b.dataset.go, true); };
  $('#x').onclick = () => { const o = sel; pick(null); map.querySelector(`[data-n="${o}"]`).focus({ preventScroll: true }); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sel) $('#x').click(); });
  if (sw) sw.onclick = () => { full = !full; draw(); };
  let lw = 0; new ResizeObserver(() => { const w = document.documentElement.clientWidth; if (w !== lw) { lw = w; setTimeout(draw); } }).observe(document.documentElement); draw();
};
if (window.SOUKAN) window.soukan(window.SOUKAN);
