import { SITE, CATEGORIES, ITEMS } from './catalog.js?v=20261228c';

// <body data-cat="..."> があればカテゴリーのページ、なければホーム
const root = document.getElementById('app');
const catId = document.body.dataset.cat;
const base = catId ? '../' : './';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const rec = (it) => { // この端末に残っている自己ベストとランク
  try { const v = +(localStorage.getItem(it.best) || 0), r = localStorage.getItem(it.rank || (it.best || '').replace('vrmini.', 'vrmini.rank.')); return v > 0 ? `<div class="best">${it.time ? 'いちばん速い周' : '自己ベスト'} <b>${it.time ? `${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, '0')}` : v.toLocaleString()}</b>${/^[SABCD]$/.test(r || '') ? `<span class="rank r${r}">${r}</span>` : ''}</div>` : ''; } catch (_) { return ''; }
};
const HIGH_LOAD = new Set(['baseball','sky-archer','demae','echo-hunt','egg-catch','gate-rush','home-run','ice-hockey','light-trace','parry','ping-pong','pose','prism-rally','punch-pop','star-link','toss','touge','yozakura']);
function itemCard(it) {
  const img = it.thumb ? `<img class="thumb" src="${base}thumbs/${esc(it.thumb)}.webp?v=20261228c" width="640" height="360" alt="" loading="lazy">` : '';
  const normal = `<a class="item${img ? ' has-thumb' : ''}" href="${esc(it.url)}" style="--c:${it.color}">${img}
    <div class="item-title">${esc(it.title)}</div>
    <p>${esc(it.desc)}</p>
    <div class="tags">${it.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
    ${it.best ? rec(it) : ''}<div class="play">あそぶ →</div>
  </a>`;
  if (!HIGH_LOAD.has(it.id)) return normal;
  return `<div class="edition-card" style="--c:${it.color}">
    ${normal.replace('あそぶ →', '通常版で遊ぶ →')}
    <a class="edition-heavy" href="/high-load/${esc(it.id === "sky-archer" ? "bow" : it.id)}/" aria-label="${esc(it.title)} 高負荷版">
      <span class="edition-label">高負荷版</span>
      <span class="edition-detail">高精細3D・PC GPU推奨</span>
      <span class="edition-arrow" aria-hidden="true">→</span>
    </a>
  </div>`;
}

if (!catId) {
  document.title = SITE;
  const latest = [...ITEMS].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 3);
  root.innerHTML = `
    <header><h1>${esc(SITE)}</h1><p class="lead">スマホ・PC・Meta Quest のブラウザで遊べる作品の置き場</p></header>
    <h2>カテゴリー</h2>
    <div class="cats">${CATEGORIES.map((c) => {
      const n = ITEMS.filter((i) => i.category === c.id).length;
      return `<a class="cat" href="${base}${c.id}/" style="--c:${c.color}">
        <div class="icon">${c.icon}</div><div class="cat-title">${esc(c.title)}</div>
        <p>${esc(c.lead)}</p><div class="count">${n} 作品</div></a>`;
    }).join('')}</div>
    <h2>新着</h2>
    <div class="items">${latest.map(itemCard).join('')}</div>
    <footer>VR で遊ぶときは、まわりに 1.5m ほど空間をあけてください。</footer>`;
} else {
  const c = CATEGORIES.find((x) => x.id === catId) || { title: catId, icon: '', color: '#9aa3b8', lead: '' };
  document.title = `${c.title} | ${SITE}`;
  root.innerHTML = `
    <nav class="crumbs"><a href="${base}">ホーム</a> › <span>${esc(c.title)}</span></nav>
    <header style="--c:${c.color}"><h1>${c.icon} ${esc(c.title)}</h1><p class="lead">${esc(c.lead)}</p></header>
    <div class="items">${ITEMS.filter((i) => i.category === catId).map(itemCard).join('')}</div>
    <footer><a href="${base}">← ホームへ</a></footer>`;
}
