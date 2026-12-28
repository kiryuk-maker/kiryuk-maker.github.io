import { SITE, GROUPS, ITEMS } from './catalog.js?v=20261228d';

const cat = document.body.dataset.cat;
// 以前の分類ページ（各ゲームの「戻る」が指している）は、ホームの該当する側へ送る
if (cat) location.replace('../#' + (cat === 'browser-games' ? 'pc' : 'vr'));
else home();

function home() {
  const root = document.getElementById('app'), SIDES = { pc: 'スマホ・PC', vr: 'VR（Meta Quest）' };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
  const of = (side) => GROUPS.filter((g) => g.side === side).map((g) => [g, ITEMS.filter((i) => i.group === g.id)]);

  const rec = (it) => { // この端末に残っている自己ベストとランク
    const v = +(get(it.best) || 0), r = get(it.rank || (it.best || '').replace('vrmini.', 'vrmini.rank.')) || '';
    if (!it.best || !(v > 0)) return '';
    return `<span class="best">${it.time ? `最速 ${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, '0')}` : `ベスト ${v.toLocaleString()}`}${/^[SABCD]$/.test(r) ? ` <b class="r${r}">${r}</b>` : ''}</span>`;
  };
  const card = (it) => `<li class="card" style="--c:${it.color}">
    ${it.thumb ? `<img src="./thumbs/${esc(it.thumb)}.webp?v=20261228c" width="640" height="360" alt="" loading="lazy">` : '<div class="noimg"></div>'}
    <div class="txt"><h3><a href="${esc(it.url)}">${esc(it.title)}</a></h3>
    <p>${esc(it.desc)}</p><div class="meta"><span>${esc(it.meta)}</span>${rec(it)}</div></div>
    ${it.heavy ? `<a class="heavy" href="/high-load/${esc(it.heavy)}/" aria-label="${esc(it.title)} 高負荷版">高負荷版</a>` : ''}</li>`;

  document.title = SITE;
  root.innerHTML = `<header><h1>${esc(SITE)}</h1><nav aria-label="遊ぶ機器">${Object.keys(SIDES).map((s) => `<a href="#${s}" data-s="${s}">${SIDES[s]}<small>${of(s).reduce((n, [, l]) => n + l.length, 0)}</small></a>`).join('')}</nav></header>
    ${Object.keys(SIDES).map((s) => `<main id="side-${s}">${of(s).map(([g, l]) => `<section><h2>${esc(g.title)}${g.note ? `<small>${esc(g.note)}</small>` : ''}</h2><ul>${l.map(card).join('')}</ul></section>`).join('')}
    <footer>${s === 'vr' ? 'まわりに1.5mほど空間をあけて遊んでください。' : ''}「高負荷版」は絵の細かい版で、${s === 'vr' ? 'PCにつないだVR' : '性能の高いPC'}向けです。</footer></main>`).join('')}`;

  const show = () => {
    const h = location.hash.slice(1), s = SIDES[h] ? h : SIDES[get('hub.side')] ? get('hub.side') : /OculusBrowser|Quest/.test(navigator.userAgent) ? 'vr' : 'pc';
    try { localStorage.setItem('hub.side', s); } catch (_) {}
    for (const k in SIDES) document.getElementById('side-' + k).hidden = k !== s;
    root.querySelectorAll('nav a').forEach((a) => (a.dataset.s === s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  };
  root.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', a.hash); show(); scrollTo(0, 0); }));
  addEventListener('hashchange', show); show();
}
