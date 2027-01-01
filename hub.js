import { SITE, GROUPS, ITEMS, CAST } from './catalog.js?v=20270101a';

const cat = document.body.dataset.cat;
// 以前の分類ページ（各ゲームの「戻る」が指している）は、ホームの該当する側へ送る
if (cat) location.replace('../#' + (cat === 'browser-games' ? 'pc' : 'vr'));
else home();

function home() {
  const root = document.getElementById('app'), SIDES = { pc: ['スマホ・PC', '#ffc61a'], vr: ['VR', '#45c3f0'] };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
  const of = (side) => GROUPS.filter((g) => g.side === side).map((g) => [g, ITEMS.filter((i) => i.group === g.id)]).filter(([, l]) => l.length);

  // 1 段に 2〜4 作。何作あっても右端に穴があかないように分け、少ない段（絵が大きい段）を先に置く
  const rows = (n) => { if (n < 5) return [n]; const r = n % 4, a = r === 0 ? [] : r === 3 ? [3] : r === 2 ? [3, 3] : [2, 3]; while (a.reduce((x, y) => x + y, 0) < n) a.push(4); return a; };
  const spans = (n) => rows(n).flatMap((k) => Array(k).fill(12 / k));

  const rec = (it) => { // この端末に残っている自己ベストとランク
    const v = +(get(it.best) || 0), r = get(it.rank || (it.best || '').replace('vrmini.', 'vrmini.rank.')) || '';
    if (!it.best || !(v > 0)) return '';
    return `<b class="best">${it.time ? `最速 ${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, '0')}` : `ベスト ${v.toLocaleString()}`}${/^[SABCD]$/.test(r) ? `（${r}）` : ''}</b>`;
  };
  const link = (it) => `href="${esc(it.url)}" data-url="${esc(it.url)}"${it.heavy ? ` data-heavy="/high-load/${esc(it.heavy)}/"` : ''}`;
  const card = (it, span) => `<li style="--n:${span}"><div class="pic">${it.thumb ? `<img src="./thumbs/${esc(it.thumb)}.webp?v=20261228c" width="640" height="360" alt="" loading="lazy">` : `<div class="eye" style="--c:${it.color}"></div>`}${it.heavy ? '<span class="hv">高負荷版</span>' : ''}</div>
    <h3><a ${link(it)}>${esc(it.title)}</a></h3><p>${esc(it.desc)}</p><p class="meta">${esc(it.meta)}${rec(it)}</p></li>`;
  const star = (c) => { const it = ITEMS.find((i) => i.id === c.id); return it ? `<li${c.h < 60 ? ' class="front"' : ''} style="flex-grow:${c.w};--w:${c.w * 9.5}"><a ${link(it)}><img src="./cast/${esc(c.id)}.webp?v=20270101a" style="height:${c.h}%" alt="" loading="lazy"><span>${esc(it.title)}</span></a></li>` : ''; };

  document.title = SITE;
  root.innerHTML = `<header><div class="top"><h1>${esc(SITE)}</h1><nav aria-label="遊ぶ機器">${Object.keys(SIDES).map((s) => `<a href="#${s}" data-s="${s}">${SIDES[s][0]}<small>${of(s).reduce((n, [, l]) => n + l.length, 0)}作</small></a>`).join('')}</nav></div>
    ${Object.keys(SIDES).map((s) => `<ul class="cast" data-side="${s}" aria-label="登場する顔ぶれ">${CAST[s].map(star).join('')}</ul>`).join('')}</header>
    <div class="opt"><button id="heavy" type="button" role="switch"><i></i><span>高負荷版で開く<small>絵の細かい版。<span data-side="pc">性能の高いPC向け</span><span data-side="vr">PCにつないだVR向け</span></small></span></button></div>
    ${Object.keys(SIDES).map((s) => `<main data-side="${s}">${of(s).map(([g, l]) => { const sp = spans(l.length); return `<section><h2>${esc(g.title)}${g.note ? `<small>${esc(g.note)}</small>` : ''}${g.link ? `<a href="${esc(g.link[0])}">${esc(g.link[1])}</a>` : ''}</h2><ul class="shelf${l.length % 2 ? ' odd' : ''}">${l.map((it, i) => card(it, sp[i])).join('')}</ul></section>`; }).join('')}</main>`).join('')}
    <footer data-side="vr"><p>Meta Quest のブラウザで開いて遊びます。まわりに1.5mほど空間をあけてください。</p></footer>`;

  const show = () => {
    const h = location.hash.slice(1), s = SIDES[h] ? h : SIDES[get('hub.side')] ? get('hub.side') : /OculusBrowser|Quest/.test(navigator.userAgent) ? 'vr' : 'pc';
    set('hub.side', s); document.documentElement.dataset.now = s; document.querySelector('meta[name=theme-color]').content = SIDES[s][1];
    root.querySelectorAll('[data-side]').forEach((e) => { e.hidden = e.dataset.side !== s; });
    root.querySelectorAll('nav a').forEach((a) => (a.dataset.s === s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  };
  root.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', a.hash); show(); scrollTo(0, 0); }));
  addEventListener('hashchange', show); show();

  // 高負荷版：入れると、高負荷版がある作品の行き先が変わる
  const hv = document.getElementById('heavy'), heavy = (on) => {
    hv.setAttribute('aria-checked', on); root.classList.toggle('heavy', on);
    root.querySelectorAll('a[data-heavy]').forEach((a) => a.setAttribute('href', on ? a.dataset.heavy : a.dataset.url));
  };
  hv.addEventListener('click', () => { const on = hv.getAttribute('aria-checked') !== 'true'; set('hub.heavy', on ? '1' : '0'); heavy(on); }); heavy(get('hub.heavy') === '1');
}
