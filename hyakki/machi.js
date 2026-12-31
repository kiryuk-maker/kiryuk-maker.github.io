'use strict';
// ===== 物語・村の建物・迷宮の壺と店・鍛冶の強化・迷い路 =====

// ----- 物語 -----
// 話し手の名前。立ち絵は img/x/t_<キー>.webp（無ければ名前だけ出す）
const WHO = { shoya: '庄屋 弥兵衛', miko: '巫女 さよ', gen: '鍛冶屋 源さん', otsuru: '行商人 おつる', kyube: '合成屋 九兵衛', kusushi: '薬師 おせん', kyubi: '九尾の狐', shuten: '酒呑童子', yomo: 'よもつひめ', nue: '鵺' };
// 場面：[話し手, 文]。話し手が空なら地の文。キーは「迷宮 + 階」か「end1」など
const SCENES = {
  wellin: [['', '湯けむり村の湯が、ひと晩で冷たくなった。'], ['shoya', 'よう来てくれた。村の湯は、広場の古井戸の底から湧いておる。その井戸から、夜ごと妖怪が這い出してくるのじゃ。'], ['shoya', '言い伝えでは、井戸の底に百鬼を封じた要石がある。地下五十階。おそらく、それが割れた。'], ['miko', '要石の気配は、まだ下にあります。五階ごとに主（ぬし）が道をふさいでいるはずです。'], ['shoya', '危なくなったら、いつでも村へ戻りなされ。湯はなくとも、飯と寝床はある。']],
  well5: [['', '大蝦蟇が崩れると、水路の奥で水の音がした。'], ['miko', '水が動き出しました。でも、まだ冷たい。……蝦蟇の腹に、要石の欠片がありました。'], ['miko', '割れた要石が、主たちに分け与えられている。下の主を倒すほど、封じの力は戻ります。']],
  well10: [['kyubi', 'ふふ。わらわを斬っても、鳥居は千本続くぞえ。'], ['otsuru', '九尾の毛皮、高く売れると思ったのに消えちゃった。……あ、これからは下の階でも店を開くからね。見かけたら寄ってって。']],
  well15: [['shuten', '小娘。よう来た。だが、わしは影よ。'], ['shuten', '本当のわしは、五十の底で要石を抱いて眠っておる。百の鬼を呼ぶ夢を見ながらな。'], ['', '影は笑いながら、釜の火に溶けた。'], ['miko', '……五十階。そこで本体を討てば、井戸は閉じます。']],
  well25: [['gen', 'いい刃こぼれだ。下の妖怪は硬いだろう。'], ['gen', '玉鋼を多めに持ってきな。+10 を越える打ち方も教えてやる。運が要るがな。']],
  well35: [['kyube', '合成の壺を見たかい。あれは昔、わしが井戸に落とした釜の兄弟でな。'], ['kyube', '印（しるし）を一つずつ移せる。気に入った刀に、拾った品の力を足していけ。']],
  well45: [['miko', '下から、地鳴りのような寝息が聞こえます。'], ['miko', 'あと五階。支度ができたら、鳥居の社で加護を受けていってください。']],
  end1: [['shuten', 'ぐ……百の鬼を、まだ、呼びきって……おらぬ……'], ['', '酒呑童子の胸から、割れた要石の芯がこぼれ落ちた。芯を台座に戻すと、井戸の底から湯気が昇りはじめた。'], ['shoya', '湯じゃ！ 湯が戻ったぞ！'], ['miko', '……待ってください。要石の下に、もう一つ穴があります。冷たい風が吹き上げてくる。'], ['miko', '黄泉の大穴。百の階を下りた先に、百鬼を呼んだ者がいる。酒呑童子は門番にすぎなかった。'], ['', '第一部　古井戸　完\n古井戸から「黄泉の大穴」へ下りられるようになった。']],
  yomiin: [['', '要石の台座の下、黄泉比良坂。灯りが青い。'], ['miko', 'ここから先は、死んだ者の国です。村の湯の熱は、黄泉の火から来ていた。'], ['miko', '百の底に、姫がひとりいると聞きます。百鬼を呼んだのは、たぶんその人。']],
  yomi25: [['otsuru', 'こんな所まで品を運ぶ商人、あたしくらいだよ。値段はちょっと上がるけどね。']],
  yomi50: [['', '彼岸花の野の主が倒れると、花の下から古い鈴が出てきた。'], ['miko', 'これは……社の鈴です。百年前に失くしたと伝わる。'], ['miko', '昔、この村にも巫女がいました。井戸に百鬼を封じた人。その人は、封じたあと戻らなかった。']],
  yomi75: [['shoya', '古い帳面を見つけた。百年前の巫女の名は「よもつ」。百鬼を井戸に封じ、要石の番をするため、自ら下へ下りたとある。'], ['shoya', '……下にいるのが、その人だとしたら。']],
  end2: [['yomo', '……鈴の音。社の鈴。'], ['yomo', 'わたしは百年、ここで鬼の番をしていた。番をするうちに、わたしが鬼を呼ぶようになっていた。'], ['yomo', '止めてくれて、ありがとう。上の湯は、まだ温かいかしら。'], ['miko', '温かいです。毎晩、湯けむりで村が見えなくなるくらい。'], ['', '姫は鈴を受け取り、青い灯りといっしょに消えた。大穴の底から、乾いた温かい風が吹き上げた。百鬼はもう、上ってこない。'], ['', '第二部　黄泉の大穴　完\n百鬼くだり　おしまい'], ['kyube', '……ところで。井戸の脇に、見たことのない横穴が開いておる。入るたびに形が変わるらしい。'], ['kyube', '持ち込みはできん。段位も一からじゃ。それでも行くなら、古井戸で「迷い路」を選べ。']],
  mayoiin: [['kyube', '迷い路へようこそ。ここでは村の装備も技も使えん。拾った物と、壺と、店だけが頼りだ。'], ['kyube', '倒れたら、中で拾った物はすべて消える。九十九階の底に、主がいる。']],
  mclear: [['nue', '……ひょう、ひょう。'], ['', '鵺は鳴き声だけを残して消えた。迷い路の壁が、ゆっくり閉じていく。'], ['kyube', '踏破したか。たいしたもんだ。ほれ、土産だ。']],
};
const STORY = ['wellin', 'well5', 'well10', 'well15', 'well25', 'well35', 'well45', 'end1', 'yomiin', 'yomi25', 'yomi50', 'yomi75', 'end2', 'mayoiin', 'mclear'];
const STITLE = { wellin: '古井戸へ', well5: '水の音', well10: '千本鳥居', well15: '影', well25: '刃こぼれ', well35: '壺の話', well45: '寝息', end1: '第一部 完', yomiin: '黄泉比良坂', yomi25: '出張の店', yomi50: '社の鈴', yomi75: '古い帳面', end2: '第二部 完', mayoiin: '迷い路', mclear: '迷い路 踏破' };
function talk(id, cb) { const L = SCENES[id]; if (!L || GM.state !== 'play') { if (cb) cb(); return; } S.seen[id] = 1; UI.tk = { id, L, i: 0, cb }; UI.open('talk'); }
function talkV() {
  const t = UI.tk, [w, s] = t.L[t.i], last = t.i >= t.L.length - 1;
  return `<div class="tk">${w ? `<img src="img/x/t_${w}.webp?v=1229" alt="" onerror="this.remove()">` : ''}<div><b class="who">${w ? WHO[w] : '&nbsp;'}</b><p>${s.split('\n').map(x => x.replace(/[<>&]/g, '')).join('<br>')}</p></div></div><div class="row" style="justify-content:flex-end"><span class="mu" style="margin-right:auto">${t.i + 1} / ${t.L.length}</span>${last ? '' : '<button data-a="tkx">飛ばす</button>'}<button class="go" data-a="tk">${last ? '閉じる' : '次へ'}</button></div>`;
}
function cleared(L) {
  S.clr[GM.dg] = (S.clr[GM.dg] || 0) + 1; const id = L.scene, my = GM.dg === 'mayoi';
  setTimeout(() => talk(id, my ? () => endRun(true) : null), 1800);
}

// ----- 迷い路（持ち込みなし・段位 1 から） -----
const RUNK = ['lvl', 'xp', 'sp', 'sk', 'bar', 'eq', 'bag', 'gold', 'shard'];
// 種の文字（36進）を数に。?mayoi=種 を付けて開くと、次の迷い路はその種で始まる
const parseCode = c => typeof c === 'string' && /^[0-9a-z]{1,7}$/i.test(c) && parseInt(c, 36) < 4294967296 ? parseInt(c, 36) : null;
function startRun(code = Q.get('mayoi')) {
  const home = {}; for (const k of RUNK) home[k] = S[k]; const c = parseCode(code), rs = c === null ? Math.floor(Math.random() * 4294967296) : c;
  S.run = { d: 1, seed: rs % 6, rs, home }; Object.assign(S, { lvl: 1, xp: 0, sp: 0, sk: { whirl: 1 }, bar: ['whirl', null, null, null], eq: {}, bag: [], gold: 0, shard: 0 });
  S.eq.weapon = Object.assign(rollItem(1, { slot: 'weapon', w: 'katana', rar: 0 }), { n: '打刀' }); P.max = 0; P.hp = 1;
  UI.close(); GM.leave = { t: 0.7, d: 1, dg: 'mayoi' }; Snd.play('down');
}
// 不具合の出た階を作り直す（開発用。コンソールで mayoiGo('種', 階)）
function mayoiGo(code, d = 1) { if (parseCode(String(code)) === null) return '種が読めない'; if (S.run) return 'いまの迷い路を終えてから使う'; if (GM.d || GM.state !== 'play') return '村にいるときに使う'; startRun(String(code)); GM.leave.d = clamp(Math.floor(d) || 1, 1, DUNS.mayoi.max); return `迷い路 種 ${code} 地下 ${GM.leave.d} 階へ`; }
function endRun(win) {
  const r = S.run; if (!r) return; const d = r.d;
  for (const k of RUNK) S[k] = r.home[k]; S.run = null; const sh = Math.round(d * 1.5) + (win ? 80 : 0); S.shard += sh;
  if (UI.cur) { UI.cur = null; GM.paused = false; $('dlg').classList.add('hide'); }
  P.max = 0; P.hp = 1; GM.state = 'play'; enter(0, 'well');
  if (win) { const it = rollItem(Math.round(bestPw()) + 2, { rar: 4 }); putIn(it); UI.toast(`土産：神話「${it.n}」。玉鋼 +${sh}`, RAR[4].c); }
  else UI.toast(`迷い路 地下 ${d} 階で戻った。持ち帰れたのは玉鋼 ${sh} だけ`, '#a8e4ff');
  save();
}
const bestPw = () => Math.max(S.maxD, S.maxY ? DUNS.yomi.pw(S.maxY) : 0);

// ----- 古井戸：どの迷宮に下りるか -----
function depthV() {
  const T = UI.dgTab = UI.dgTab && (UI.dgTab === 'well' || S.clr[UI.dgTab === 'yomi' ? 'well' : 'yomi']) ? UI.dgTab : 'well', tabs = ['well', S.clr.well && 'yomi', S.clr.yomi && 'mayoi'].filter(Boolean);
  const tb = tabs.length > 1 ? `<div class="row" style="margin:0 0 8px">${tabs.map(k => `<button data-a="dg:${k}" class="${k === T ? 'on' : ''}">${DUNS[k].n}</button>`).join('')}</div>` : '';
  if (T === 'mayoi') return tb + `<div class="det" style="min-height:0;--c:#c79bff"><h3>迷い路</h3><p>入るたびに形が変わる横穴。九十九階の底に主がいる。</p><ul style="columns:1"><li>段位 1、打刀ひと振りから始まる。村の装備・技・お金は持ち込めない</li><li>合成の壺と店が多い。拾った品だけで強くなる</li><li>倒れたら中で得た物はすべて消える。下りた階に応じて玉鋼を持ち帰る</li><li>踏破すると神話の品を一つ持ち帰る</li></ul><p class="mu">いちばん深く行けた階 ${S.mbest || 0}・踏破 ${S.clr.mayoi || 0} 回</p><div class="row"><button class="go" data-a="mayoi">迷い路に入る</button></div></div>`;
  const D = DUNS[T], top = T === 'well' ? S.maxD : Math.max(1, S.maxY), a = []; for (let d = top; d >= 1; d--) a.push(d);
  const lab = d => d === D.max ? D.last.n : d % 5 ? zoneOf(d, T).n : D.pre + ENEMY[zoneOf(d, T).boss].n;
  const msg = T === 'well' ? (S.clr.well ? '要石は戻った。湯は村に戻っている。' : `地下 ${D.max} 階に割れた要石がある。`) : (S.clr.yomi ? '黄泉の姫は眠った。' : `百の底に、百鬼を呼んだ者がいる。`);
  return `${tb}<p class="mu" style="margin-bottom:8px">${msg}行ったことのある階なら、どこからでも始められる。5 階ごとに主がいる。</p><div class="dep">${a.map(d => `<button data-a="go:${d}" class="${d === top ? 'go' : d % 5 && d !== D.max ? '' : 'b'}">地下 ${d}<small ${d === top ? 'style="color:#fff"' : ''}>${lab(d)}</small></button>`).join('')}</div>`;
}

// ----- 庄屋の屋敷：話と依頼 -----
function mkReq() {
  const dg = S.clr.well && Math.random() < 0.5 ? 'yomi' : 'well', D = DUNS[dg], top = Math.max(1, dg === 'well' ? S.maxD : S.maxY), pw = D.pw(top);
  const ts = ['kill', 'kill', 'elite', 'chest', 'boss']; if (top < D.max) ts.push('floor', 'floor'); const t = pick(ts), r = { t, dg, got: 0 };
  if (t === 'kill') { r.m = pick(zoneOf(ri(Math.max(1, top - 10), top), dg).mobs.filter(k => k !== 'onibi')); r.n = ri(5, 9) * 5; }
  if (t === 'elite') r.n = ri(4, 8); if (t === 'chest') r.n = ri(3, 6); if (t === 'boss') r.n = ri(1, 2);
  if (t === 'floor') { r.n = Math.min(D.max, top + ri(2, 5)); r.got = 0; }
  const k = { kill: 1, elite: 1.3, chest: 1, boss: 1.5, floor: 1.4 }[t];
  r.g = Math.round(70 * Math.pow(1.115, pw) * k * (t === 'kill' ? r.n / 30 : 1)); r.s = Math.round((4 + pw / 6) * k); r.it = Math.random() < 0.4; return r;
}
const reqTxt = r => `${r.t === 'kill' ? `${ENEMY[r.m].n}を ${r.n} 体倒す` : r.t === 'elite' ? `名のある妖怪（光る敵）を ${r.n} 体倒す` : r.t === 'chest' ? `宝箱を ${r.n} 個開ける` : r.t === 'boss' ? `主を ${r.n} 体倒す` : `地下 ${r.n} 階に着く`}（${DUNS[r.dg].n}）`;
function reqHit(kind, e) {
  if (S.run || !GM.d) return;
  for (const r of S.req) {
    if (r.dg !== GM.dg || r.got >= r.n) continue; const b = r.got;
    if (kind === 'kill' && ((r.t === 'kill' && e.k === r.m) || (r.t === 'elite' && e.elite))) r.got++;
    if (kind === r.t && (kind === 'chest' || kind === 'boss')) r.got++;
    if (kind === 'floor' && r.t === 'floor' && GM.d >= r.n) r.got = r.n;
    if (b < r.n && r.got >= r.n) UI.toast('依頼を果たした。村の庄屋に知らせよう', '#ffd36b');
  }
}
const fillReq = () => { while (S.req.length < 3) S.req.push(mkReq()); };
const shoyaAlert = () => S.req.some(r => r.got >= r.n);
function shoyaV() {
  fillReq(); const hint = !S.clr.well ? `要石は古井戸の地下 ${DUNS.well.max} 階。いまは地下 ${S.maxD} 階まで行けておる。` : !S.clr.yomi ? `湯は戻った。あとは黄泉の大穴、百の階。いまは地下 ${S.maxY} 階まで。` : '湯も百鬼も、もう心配いらん。迷い路のことは九兵衛に聞くとよい。';
  const sw = Math.round(30 * Math.pow(1.1, bestPw()));
  const rq = S.req.map((r, i) => { const done = r.got >= r.n; return `<div class="det" style="min-height:0;--c:${done ? '#7dffb0' : 'var(--ln)'};margin-bottom:6px"><b>${reqTxt(r)}</b><div class="row" style="margin-top:4px"><span>${r.t === 'floor' ? (done ? '着いた' : 'まだ') : `${Math.min(r.got, r.n)} / ${r.n}`}</span><span class="mu">お礼：銭 ${fmt(r.g)}・玉鋼 ${r.s}${r.it ? '・品' : ''}</span>${done ? `<button class="go" data-a="rqok:${i}">報告する</button>` : `<button data-a="rqsw:${i}" ${S.gold < sw ? 'disabled' : ''}>別の依頼に替える（銭 ${fmt(sw)}）</button>`}</div></div>`; }).join('');
  const st = STORY.filter(k => S.seen[k]);
  return `<p style="margin-bottom:8px"><b>庄屋 弥兵衛</b>「${hint}」</p><h3 style="font:700 16px var(--min);margin:6px 0">依頼</h3>${rq}<h3 style="font:700 16px var(--min);margin:12px 0 6px">これまでの話</h3><div class="row">${st.map(k => `<button data-a="tkre:${k}">${STITLE[k]}</button>`).join('') || '<span class="mu">まだない。</span>'}</div>`;
}

// ----- 薬師の家：薬を強くする -----
const POTC = [400, 2500, 12000, 50000], HEALC = [500, 3000, 14000, 60000, 200000];
function kusushiV() {
  const a = S.potLv || 0, b = S.potHp || 0, c1 = POTC[a], c2 = HEALC[b];
  return `<p class="mu" style="margin-bottom:8px">「薬は持てる数と効き目、どちらも鍛えられるよ。迷い路の中だけは、もとの薬に戻るからね」</p><div class="det" style="min-height:0;--c:#7dffb0"><h3>持てる数　${potMax()} 個</h3><p class="mu">迷宮に入るたび、満たして持たせる。12 体倒すごとに 1 つ戻る。</p><div class="row"><button class="go" data-a="pot1" ${c1 === undefined || S.gold < c1 ? 'disabled' : ''}>${c1 === undefined ? 'これ以上は持てない' : `1 個ふやす（銭 ${fmt(c1)}）`}</button></div></div><div class="det" style="min-height:0;--c:#7dffb0"><h3>効き目　体力の ${Math.round(potPct() * 100)}%</h3><div class="row"><button class="go" data-a="pot2" ${c2 === undefined || S.gold < c2 ? 'disabled' : ''}>${c2 === undefined ? 'これ以上は効かない' : `5% 強くする（銭 ${fmt(c2)}）`}</button></div></div>`;
}

// ----- 鳥居の社：出立の加護（次に村へ戻るまで） -----
const BLESS = { atk: { n: '武運', d: '与えるダメージ +20%' }, guard: { n: '守護', d: '受けるダメージ -15%' }, luck: { n: '福徳', d: '良い品の出やすさ +40%' }, gold: { n: '商売繁盛', d: '銭の量 +50%' } };
const blessCost = () => Math.round(60 * Math.pow(1.11, bestPw()));
function yashiroV() {
  const c = blessCost(), b = S.bless;
  return `<p class="mu" style="margin-bottom:8px">巫女 さよ「お賽銭を入れて、ひとつ願ってください。次に村へ戻るまで守ってくれます」</p>${b ? `<div class="det" style="min-height:0;--c:var(--gold)"><b>いまの加護：${BLESS[b.k].n}</b>　${BLESS[b.k].d}</div>` : ''}<div class="skl">${Object.keys(BLESS).map(k => `<div class="skc"><div class="k" style="color:var(--gold)">${BLESS[k].n[0]}</div><div><b>${BLESS[k].n}</b><p>${BLESS[k].d}</p><div class="row"><button data-a="bless:${k}" ${S.gold < c || (b && b.k === k) ? 'disabled' : ''}>${b && b.k === k ? '受けている' : `願う（銭 ${fmt(c)}）`}</button></div></div></div>`).join('')}</div>`;
}

// ----- 迷宮の店（行商人 おつる） -----
function stock() {
  const il = ilNow(), c = m => Math.max(1, Math.round(m * 30 * Math.pow(1.11, il))), L = [];
  for (let i = 0; i < 3; i++) { const it = rollItem(il + 1, { mf: P.st.mf, bonus: 0.9, rar: Math.random() < 0.12 ? 3 : Math.random() < 0.55 ? 2 : 1 }); L.push({ t: 'item', it, g: c([1, 2, 4.8, 10, 24][it.rar]) }); }
  L.push({ t: 'pot', g: c(1.5) }, { t: 'uchi', g: c(7) }, { t: 'shard', n: 5 + Math.round(il / 8), g: c(3) });
  return L;
}
function shopV() {
  const p = UI.shop, w = S.eq.weapon, row = (i, ic, name, sub, g, ok) => `<div class="skc" style="align-items:center">${ic}<div style="flex:1"><b>${name}</b><p>${sub}</p></div><button class="go" data-a="buy:${i}" ${S.gold < g || !ok ? 'disabled' : ''}>銭 ${fmt(g)}</button></div>`;
  const L = p.stock.map((s, i) => {
    if (s.t === 'item') { const g = gain(s.it); return row(i, `<img src="${Art.icon(s.it)}" alt="" style="width:48px;border:2px solid ${RAR[s.it.rar].c};border-radius:6px;background:#140c1c">`, `<span style="color:${RAR[s.it.rar].c}">${s.it.n}</span>`, `${RAR[s.it.rar].n}・${s.it.w ? WT[s.it.w].n : SLOTS[s.it.slot]}・<span class="${g.sc > 0.5 ? 'up2' : 'mu'}">${g.txt}</span>${s.it.leg ? `<br><span style="color:#ffb072">${LEG[s.it.leg].d}</span>` : ''}`, s.g, room()); }
    if (s.t === 'pot') return row(i, '<div class="k" style="color:#7dffb0">薬</div>', '薬', `1 つ足す（いま ${P.pot} / ${potMax()}）`, s.g, P.pot < potMax());
    if (s.t === 'uchi') return row(i, '<div class="k" style="color:var(--gold)">打</div>', '打ち粉', w ? `いまの武器「${w.n}」を +1 にする（+10 まで）` : '武器がない', s.g, w && (w.up || 0) < 10);
    return row(i, '<div class="k" style="color:#a8e4ff">鋼</div>', `玉鋼 ${s.n} 個`, '鍛冶や合成に使う', s.g, true);
  }).join('');
  return `<p class="mu" style="margin-bottom:8px">おつる「いらっしゃい！ 下まで担いできたんだから、ちょっと高いよ」</p><div class="skl">${L || '<p class="mu">売り切れ。</p>'}</div>`;
}
function buy(i) {
  const p = UI.shop, s = p && p.stock[i]; if (!s || S.gold < s.g) return; const w = S.eq.weapon;
  if (s.t === 'item') { if (!room()) return; putIn(s.it); s.it.nw = 1; UI.toast(`${s.it.n} を買った`, RAR[s.it.rar].c); }
  else if (s.t === 'pot') { if (P.pot >= potMax()) return; P.pot++; }
  else if (s.t === 'uchi') { if (!w || (w.up || 0) >= 10) return; upOne(w); UI.toast(`${w.n} が +${w.up} になった`, '#ffd36b'); }
  else S.shard += s.n;
  S.gold -= s.g; p.stock.splice(i, 1); Snd.play('coin');
}

// ----- 合成の壺：材料の印（付いた力）を一つ移す -----
const capOf = it => Math.max(1, RAR[it.rar].a) + 2 + (it.meiN || 0);
const scaleV = (k, v, from, to) => { if (AFF[k].t !== 'f') return +v.toFixed(1); const x = v * G(to) / G(from); return x < 10 ? +x.toFixed(1) : Math.round(x); };
function jarPick(it) {
  const J = UI.jar; if (!J) return;
  if (!J.base || it === J.base) { J.base = it === J.base ? null : it; J.mat = null; return; }
  if (it.slot !== J.base.slot) { UI.toast('同じ部位の品しか材料にできない', '#ff9a8a'); return; }
  if (isOn(it) || it.lk) { UI.toast('装備中の品と錠の品は材料にできない', '#ff9a8a'); return; }
  J.mat = it === J.mat ? null : it;
}
function jarV() {
  const J = UI.jar, p = J.p, b = J.base, m = J.mat, list = L => `<div class="bag">${L.map(i => cell(i, isOn(i), isOn(i) ? '装備' : '')).join('') || '<p class="mu" style="grid-column:1/-1">品がない。</p>'}</div>`;
  const head = `<p class="mu" style="margin-bottom:8px">紫の札が貼られた大きな壺。材料の品を入れると、その力が一つ、移したい品に移る。材料は消える。　<b>壺はあと ${p.n} 回</b></p>`;
  if (!b) return head + '<p><b>1. 力を移したい品を選ぶ</b></p>' + list(Object.values(S.eq).filter(Boolean).concat(S.bag));
  const n = Object.keys(b.st).length, cap = capOf(b), mats = S.bag.filter(i => i !== b && i.slot === b.slot && !i.lk);
  let ops = '';
  if (m) {
    const bt = [];
    for (const k in m.st) { const v = scaleV(k, m.st[k], m.il, b.il), has = k in b.st, nv = has ? Math.max(b.st[k], v) + Math.min(b.st[k], v) * 0.3 : v; bt.push(`<button data-a="jgo:${k}" ${!has && n >= cap ? 'disabled' : ''}>${has ? '重ねる' : '移す'}：${affText(k, nv, b)}${has ? `（いま ${affText(k, b.st[k], b).replace(AFF[k].n + ' ', '')}）` : ''}</button>`); }
    if (b.dmg && m.dmg) bt.push(`<button data-a="jgo:dmg">刃を重ねる：一撃 +${fmt(m.dmg * G(b.il) / G(m.il) * 0.15 * upMul(b))}</button>`);
    if (m.leg && !b.leg && (b.slot !== 'weapon' || b.w === m.w)) bt.push(`<button class="go" data-a="jgo:leg" ${p.n < 3 ? 'disabled' : ''}>伝説の力「${LEG[m.leg].n}」を移す（壺を使い切る）</button>`);
    ops = `<div class="det" style="min-height:0;--c:#c79bff"><h3>材料：${m.n}</h3><p class="mu">印 ${n} / ${cap}。いっぱいのときは、同じ力を重ねることだけできる。${m.leg && !b.leg ? '伝説の力は、まだ一度も使っていない壺でだけ移せる。' : ''}</p><div class="row">${bt.join('') || '<span class="mu">移せる力がない。</span>'}</div></div>`;
  }
  return head + detail(b, `<div class="row"><button data-a="jb">選び直す</button><span class="mu">印 ${n} / ${cap}</span></div>`) + ops + `<p><b>2. 材料を選ぶ（${SLOTS[b.slot]}）</b></p>` + list(mats);
}
function jarGo(k) {
  const J = UI.jar, b = J && J.base, m = J && J.mat, p = J && J.p; if (!b || !m || !p || p.n <= 0) return; const A = store(m); if (!A) return;
  if (k === 'leg') { if (!m.leg || b.leg || p.n < 3) return; b.leg = m.leg; b.rar = Math.max(b.rar, 3); b.n = LEG[m.leg].n + 'の' + b.n.replace(/^.*の(?=[^の]+$)/, ''); p.n = 0; }
  else if (k === 'dmg') { if (!b.dmg || !m.dmg) return; b.dmg = +(b.dmg + m.dmg * G(b.il) / G(m.il) * 0.15).toFixed(1); p.n--; }
  else { if (!(k in m.st)) return; const v = scaleV(k, m.st[k], m.il, b.il), has = k in b.st; if (!has && Object.keys(b.st).length >= capOf(b)) return; const nv = has ? Math.max(b.st[k], v) + Math.min(b.st[k], v) * 0.3 : v; b.st[k] = AFF[k].t === 'f' && nv >= 10 ? Math.round(nv) : +nv.toFixed(1); p.n--; }
  A.splice(A.indexOf(m), 1); J.mat = null; if (p.n <= 0) { p.used = 1; UI.toast('壺は役目を終えて、静かに割れた', '#c79bff'); }
  refresh(); Snd.play('forge'); burst(p.x, p.y, 24, ['#c79bff', '#fff'], 200); UI.toast(`${b.n} に力が移った`, '#c79bff');
}

// ----- 鍛冶屋：+15 まで・銘・一つずつ打ち直す・強化を移す -----
const UPMAX = 15, upRate = u => u < 10 ? 1 : [0.8, 0.65, 0.5, 0.4, 0.3][u - 10];
function addMei(it) {
  const ks = Object.keys(AFF).filter(k => AFF[k].s.includes(it.slot) && !(k in it.st));
  if (!ks.length) { const k = Object.keys(it.st)[0]; if (k) it.st[k] = +(it.st[k] * 1.25).toFixed(1); return; }
  const k = pick(ks); it.st[k] = affVal(k, it.il, RAR[it.rar].m); (it.mei = it.mei || []).push(k); UI.toast(`銘が入った：${affText(k, it.st[k], it)}`, '#ffd36b');
}
const meiUp = it => { const m = Math.floor((it.up || 0) / 5); while ((it.meiN || 0) < m) { it.meiN = (it.meiN || 0) + 1; addMei(it); } };
function upOne(it) { it.up = (it.up || 0) + 1; meiUp(it); refresh(); }
const re1Cost = it => { const r = reCost(it); return { s: r.s + 3, g: Math.round(r.g * 1.5) }; };
function smithV() {
  let it = UI.smith; if (!it || !find(it.id)) it = UI.smith = S.eq.weapon || null; UI.sel = it; if (UI.reo && UI.reo.it !== it) UI.reo = null;
  const can = c => S.shard >= c.s && S.gold >= c.g; let act = '';
  if (it) {
    const u = upCost(it), n = it.up || 0, r = reCost(it), r1 = re1Cost(it), rate = upRate(n), O = UI.reo;
    const srcs = [S.eq[it.slot], ...S.bag, ...S.box].filter(i => i && i !== it && i.slot === it.slot && (i.up || 0) > n).sort((a, b) => b.up - a.up).slice(0, 4), ic = Math.round(upCost(it).g * 2);
    act = `<div class="row"><button class="go" data-a="up" ${n >= UPMAX || !can(u) ? 'disabled' : ''}>${n >= UPMAX ? 'これ以上は打てない' : `+${n + 1} に強化（玉鋼 ${u.s}・銭 ${fmt(u.g)}）${rate < 1 ? `　成功 ${Math.round(rate * 100)}%` : ''}`}</button></div><p class="mu" style="margin-top:4px">強化 1 回ですべての数値 +8%。+5・+10・+15 で「銘」が入り、力が一つ増える。+10 から先は打ち損じることがある（段は下がらない）。</p>`;
    if (O) act += `<div class="det" style="min-height:0;--c:var(--gold);margin-top:8px"><b>どれにする？</b><div class="row">${O.opts.map((q, i) => `<button data-a="reo:${i}" class="${i ? '' : 'go'}">${i ? '' : 'そのまま：'}${affText(q[0], q[1], it)}</button>`).join('')}</div></div>`;
    else if (it.rar) act += `<div class="row"><button data-a="re" ${!can(r) ? 'disabled' : ''}>力を全部打ち直す（玉鋼 ${r.s}・銭 ${fmt(r.g)}）</button></div><div class="row"><span class="mu">一つだけ打ち直す（玉鋼 ${r1.s}・銭 ${fmt(r1.g)}）</span>${Object.keys(it.st).filter(k => !(it.slot === 'ring' && k === 'dmgF') && !(it.slot === 'charm' && k === 'hp')).map(k => `<button data-a="re1:${k}" ${!can(r1) ? 'disabled' : ''}>${AFF[k].n}</button>`).join('')}</div>`;
    if (srcs.length) act += `<div class="row"><span class="mu">強化を移す（元の品は +0 に戻る）</span>${srcs.map(i => `<button data-a="inh:${i.id}" ${S.gold < ic ? 'disabled' : ''}>${i.n} +${i.up} から（銭 ${fmt(ic)}）</button>`).join('')}</div>`;
  }
  const L = Object.values(S.eq).filter(Boolean).concat(S.bag, S.box), pk = `<p class="mu" style="margin:0 0 6px"><b>鍛える品を選ぶ</b>（装備・持ち物・倉庫）</p><div class="bag">${L.map(i => cell(i, isOn(i), isOn(i) ? '装備' : S.box.includes(i) ? '倉庫' : '')).join('')}</div>`, say = '<p class="mu fl" style="margin-bottom:8px">「玉鋼を持ってきな。+15 まで打ってやる。付いた力が気に入らなきゃ、全部でも一つだけでも打ち直しだ」</p>';
  return short() ? pane(say + detail(it, act), pk) : say + detail(it, act) + pk;
}

// ----- ボタン -----
function actM(c, x) {
  const it = UI.sel;
  switch (c) {
    case 'tk': { const t = UI.tk; if (!t) break; if (t.i < t.L.length - 1) { t.i++; Snd.play('ui'); break; } UI.close(); return true; }
    case 'tkx': if (UI.tk) { UI.tk.i = UI.tk.L.length - 1; } break;
    case 'tkre': { UI.close(); setTimeout(() => talk(x, () => UI.open('shoya')), 60); return true; }
    case 'dg': UI.dgTab = x; Snd.play('ui'); break;
    case 'mayoi': startRun(); return true;
    case 'runend': UI.close(); endRun(false); return true;
    case 'rqok': { const r = S.req[+x]; if (!r || r.got < r.n) break; S.gold += r.g; S.shard += r.s; let t = `お礼：銭 ${fmt(r.g)}・玉鋼 ${r.s}`; if (r.it) { const n = rollItem(Math.round(DUNS[r.dg].pw(Math.max(1, r.dg === 'well' ? S.maxD : S.maxY))) + 1, { rar: Math.random() < 0.25 ? 3 : 2 }); putIn(n); n.nw = 1; t += `・${n.n}`; } S.req.splice(+x, 1); fillReq(); Snd.play('level'); UI.toast(t, '#ffd36b'); break; }
    case 'rqsw': { const g = Math.round(30 * Math.pow(1.1, bestPw())); if (S.gold < g) break; S.gold -= g; S.req[+x] = mkReq(); Snd.play('ui'); break; }
    case 'pot1': { const g = POTC[S.potLv || 0]; if (g === undefined || S.gold < g) break; S.gold -= g; S.potLv = (S.potLv || 0) + 1; P.pot = potMax(); Snd.play('pot'); break; }
    case 'pot2': { const g = HEALC[S.potHp || 0]; if (g === undefined || S.gold < g) break; S.gold -= g; S.potHp = (S.potHp || 0) + 1; Snd.play('pot'); break; }
    case 'bless': { const g = blessCost(); if (S.gold < g || !BLESS[x]) break; S.gold -= g; S.bless = { k: x }; refresh(); Snd.play('level'); UI.toast(`${BLESS[x].n}の加護：${BLESS[x].d}（次に村へ戻るまで）`, '#ffe08a'); break; }
    case 'buy': buy(+x); break;
    case 'jb': if (UI.jar) { UI.jar.base = UI.jar.mat = null; } break;
    case 'jgo': jarGo(x); break;
    case 'up': { const u = upCost(it), n = it.up || 0; if (S.shard < u.s || S.gold < u.g || n >= UPMAX) break; S.shard -= u.s; S.gold -= u.g; if (Math.random() < upRate(n)) { upOne(it); Snd.play('forge'); } else { Snd.play('no'); UI.toast(`打ち損じた。+${n} のまま（玉鋼と銭は使った）`, '#ff9a8a'); } break; }
    case 're': { const u = reCost(it); if (S.shard < u.s || S.gold < u.g) break; S.shard -= u.s; S.gold -= u.g; it.re = (it.re || 0) + 1; rollAff(it); for (const k of it.mei || []) if (!(k in it.st)) it.st[k] = affVal(k, it.il, RAR[it.rar].m); refresh(); Snd.play('forge'); break; }
    case 're1': { const u = re1Cost(it); if (!it || !(x in it.st) || S.shard < u.s || S.gold < u.g) break; S.shard -= u.s; S.gold -= u.g; it.re = (it.re || 0) + 1; const ks = Object.keys(AFF).filter(k => AFF[k].s.includes(it.slot) && !(k in it.st)).sort(() => Math.random() - 0.5).slice(0, 2); UI.reo = { it, k: x, opts: [[x, it.st[x]], [x, affVal(x, it.il, RAR[it.rar].m * 0.95)], ...ks.map(k => [k, affVal(k, it.il, RAR[it.rar].m * 0.95)])] }; Snd.play('forge'); break; }
    case 'reo': { const O = UI.reo, q = O && O.opts[+x]; if (!q) break; UI.reo = null; const t = O.it; if (+x) { const v = t.st[O.k]; delete t.st[O.k]; t.st[q[0]] = q[1]; if (t.main === O.k) t.main = q[0]; if (t.mei) t.mei = t.mei.map(k => k === O.k ? q[0] : k); void v; refresh(); Snd.play('equip'); } break; }
    case 'inh': { const src = find(+x), g = Math.round(upCost(it).g * 2); if (!src || !it || src.slot !== it.slot || (src.up || 0) <= (it.up || 0) || S.gold < g) break; S.gold -= g; it.up = src.up; src.up = 0; meiUp(it); refresh(); Snd.play('forge'); UI.toast(`${it.n} が +${it.up} になった`, '#ffd36b'); break; }
    default: return false;
  }
  return false;
}
