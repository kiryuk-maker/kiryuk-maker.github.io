// 「十秒だけ、あいています」の設定。本文は story.js、この作品だけの音と雪は fx.js、進行は ../novel/engine.js
window.GAME = (() => {
  const KAN = '〇一二三四五六七八九', kan = n => n < 10 ? KAN[n] : (n >= 20 ? KAN[(n / 10) | 0] : '') + '十' + (n % 10 ? KAN[n % 10] : '');
  // 帳面の二十七行 [判の鍵, 名前, 荷札の字]
  const ROW = [
    ['P', '巡査', '品名を、まちがえない'], ['I', '飯塚', '寝坊を、しない'], ['A', 'あかり', 'じいじの、わあ'], ['C', '鴨下', '椅子が、足りる'],
    ['K', '梶尾', 'すわりたい'], ['N', '沼田', '落とさない'], ['M', '三好', 'はじめから、三本'], ['O', '大河内', '演歌が、へらない'], ['s', '志村', '三番の橋脚、直せ'], ['T', '戸倉', '三百円'],
    ['E', '江尻', 'ひげが、似合う'], ['k', '木津', 'ねる'], ['G', '町長', '海の、大鳥居'], ['Z', '真鍋', '合わない帳簿'], ['W', '和久井', '聞いている人の、顔'],
    ['n', 'なぎ', 'ポスターじゃないほうで、呼ばれる'], ['H', '日野', '町のいいところを、つまらずに言う'], ['m', 'みちる', '海を、きらいにならない'], ['Y', '蓬田', '梅干しを、手でわたす'],
    ['F', 'フミ', '初日を、もういっぺん'], ['U', '宇津木', '見てから、押す'], ['R', '速水', '二つめの、太陽'], ['S', 'すみ', '火曜と金曜の、二時すぎ'], ['Q', '国枝', '（缶がひとつ）'], ['V', '牧', '最後まで、うつす'],
    ['J', '庄司', '傘が、一本でも帰る'],
  ];
  const CLUE = {
    c27: ['二十七番', '『うみが　みたい』。ひらがなで、青い絵の具。名前も、棚の品物もない。'],
    cW: ['毛布のうら', 'くじらは、左がわしか、ぬっていない。目も、左だけ。'],
    cR: ['十六倍の音', '低い音を早回しにしたら、『うみが　みたい』と言っていた。'],
    cM: ['蓬田さんの話', '沖で聞いた、くじらの声と、おなじ音だ。誰かを、呼んでいる。'],
    cV: ['スクリーンの画', '台風の夜の体育館を、舞台の上から、片目で見ている。右半分は、まっ白。'],
    cK: ['十秒のわけ', '四十年まえ、楠さんの奥さんが、十秒おくれて、電車に乗れなかった。つぎの日から、時計は、すすんでいる。'],
  };
  const TAIL = '<svg class="tail" viewBox="0 0 60 44" aria-label="尾びれの判"><path d="M30 43C28 33 27 27 21 21C14 15 5 15 1 3C12 4 22 6 30 14C38 6 48 4 59 3C55 15 46 15 39 21C33 27 32 33 30 43Z"/></svg>';
  const SP = { X: 'tsunashi', y: 'futago', J: 'shoji', C: 'kamoshita', P: 'junsa', I: 'iizuka', A: 'akari', T: 'tokura', K: 'kajio', N: 'numata', M: 'miyoshi', s: 'shimura', O: 'okochi', W: 'wakui', E: 'ejiri', k: 'kizu', G: 'mayor', Z: 'manabe', H: 'hino', n: 'nagi', m: 'michiru', Y: 'yomogida', V: 'maki', F: 'fumi', Q: 'kunieda', U: 'utsugi', R: 'hayami', S: 'sumi' };
  return {
    key: 'juubyou.v1', memoName: '帳面', memoKeys: [...ROW.map(r => r[0]), 'L', ...Object.keys(CLUE)],
    names: { X: 'つなし', y: 'ゆき', e: 'かえり', L: 'くじら', a: '？？？', z: '楠', B: '和久井（放送中）', J: '庄司', C: '鴨下', P: '巡査', I: '飯塚', A: 'あかり', T: '戸倉', K: '梶尾', N: '沼田', M: '三好', s: '志村', O: '大河内', W: '和久井', E: '江尻', k: '木津', G: '町長', Z: '真鍋', H: '日野', n: 'なぎ', m: 'みちる', Y: '蓬田', V: '牧', F: 'フミ', Q: '国枝', U: '宇津木', R: '速水', S: 'すみ' },
    sprites: SP, order: [...'yXCJIAPKNTMOsEWkGZHnmYVSFQUR'],
    // 絵柄。この作品の結末 artEnd と、of の作品の結末を全部見ると、その作品の画風で描きなおした絵を選べる
    arts: [
      { name: 'もとの絵', dir: 'img', by: '十秒だけ、あいています' }, { name: 'アニメ', dir: 'img_kaikei', by: '一万七千四百円、足りない', of: 'kaikei.v1', all: 5 },
      { name: '絵本', dir: 'img_kotsutsubo', by: '骨壺は三両目', of: 'kotsutsubo.v1', all: 7 }, { name: 'ポスター', dir: 'img_konoko', by: 'この子は町にいません', of: 'konoko.v1', all: 7 },
      { name: '劇画', dir: 'img_hashi', by: '橋はまだ落ちていない', of: 'hashi.v1', all: 7 }, { name: '切り絵', dir: 'img_rokkan', by: '六巻目を見ましたか', of: 'rokkan.v1', all: 6 },
    ],
    artEnd: 1, artHint: 'この作品の結末1を見て、前の作品の結末を全部そろえると、その作品の絵柄で遊べます。',
    // 1 トゥルー　2〜9 ノーマル　10〜13 バッド（札は fx.js でつける）
    ends: [
      ['二十七番', '持ち主をあてる。時計のわけも聞いておく'], ['くらい海', '持ち主をあてて、戸をあける'], ['白黒の海', '持ち主をあてる。だれの画か考えておく'], ['三年かかる', '持ち主をあてる。毛布を数えておく'], ['この子は町にいます', '持ち主をあてる。音のことを聞いておく'],
      ['皿洗い', '二十七番は、店の人だと言う'], ['おつかい', '二十七番は、海のきらいな人だと言う'], ['靴ひも', 'わからないまま、時計を直す'], ['繰り越し', 'わからないまま、来年に送る'],
      ['奥のはしの席', '二十七番は、もういない人だと言う'], ['きれいな帳面', 'わからないまま、消す'], ['焼けなかった町', '小黒座で、缶をあける'], ['まだ、あけていない', 'わからないまま、待つ'],
    ],
    // [判] を、いままでに押した判の数にする
    fill: (s, S) => s.includes('[判]') ? s.replace('[判]', kan(ROW.filter(r => S.memo.includes(r[0])).length)) : s,
    memo: S => {
      const has = k => S.memo.includes(k), c = Object.keys(CLUE).filter(has);
      return '<table class="led">' + ROW.map((r, i) => `<tr><td>${kan(i + 1)}</td><th>${r[1]}</th><td>${has(r[0]) ? r[2] : ''}</td><td>${has(r[0]) ? '<b class="st">済</b>' : ''}</td></tr>`).join('')
        + `<tr class="l27"><td>二十七</td><th></th><td>${has('c27') ? 'うみが　みたい' : ''}</td><td>${has('L') ? TAIL : ''}</td></tr></table>` + (c.length ? '<h3>二十七番の手がかり</h3><dl class="clu">' + c.map(k => `<dt>${CLUE[k][0]}</dt><dd>${CLUE[k][1]}</dd>`).join('') + '</dl>' : '');
    },
    // 本文に出てくる順に先読みする
    get preload() { const q = new Set(); for (const m of window.STORY.matchAll(/^(?:\{[^}]*\})*(?:@(bg|cg) (\w+)|@show (\w) (\d)|([A-Za-z])(\d)「)/gm)) { const n = m[1] ? m[2] !== 'black' && m[1] + '_' + m[2] : SP[m[3] || m[5]] + '_' + (m[4] || m[6]); if (n) q.add(n); } return [...q]; },
    // 「つなし」の節は音が九つで切れる。十こめの音は、トゥルーエンドの曲（true）にだけある
    songs: {
      title: { bpm: 66, st: 'waltz', inst: 'ep', bar: 6, ch: 'D3F3A3D4 Bb2D3F3Bb3 G2D3G3Bb3 A2E3G3C#4 Bb2F3Bb3D4 F2C3F3A3 G2Bb3D4E4 A2E3G3C#4', mel: 'D5:2 C5:2 A4:2 F4:2 G4:2 A4:2 C5:2 A4:2 G4:2 R:6 F5:3 E5:3 C5:4 A4:2 D5:2 Bb4:2 G4:2 R:6' },
      tsunashi: { bpm: 84, st: 'waltz', inst: 'ep', bar: 6, ch: 'D3F3A3D4 Bb2D3F3Bb3 G2D3G3Bb3 A2E3G3C#4 D3F3A3D4 F2C3F3A3 Bb2F3Bb3D4 A2E3G3C#4', mel: 'D5:2 C5:2 A4:2 F4:2 G4:2 A4:2 C5:2 A4:2 G4:2 R:6 D5:2 E5:2 F5:2 C5:2 A4:2 F4:2 D5:2 Bb4:2 G4:2 R:6' },
      night: { bpm: 58, st: 'low', inst: 'ep', ch: 'D3A3D4F4 G2D3G3Bb3 C3G3C4E4 F2C3F3A3 Bb2F3Bb3D4 G2D3G3Bb3 A2E3A3C#4 A2E3G3C#4', mel: 'R:2 A4:2 D5:4 R:4 Bb4:2 A4:2 G4:6 R:2 A4:4 C5:4 D5:4 F5:2 D5:2 R:4 G4:2 Bb4:2 A4:8 R:8' },
      walk: { bpm: 100, st: 'arp', inst: 'pluck', ch: 'F2C3F3A3 G2D3G3Bb3 C3G3Bb3E4 F2C3F3A3 D3A3D4F4 Bb2F3Bb3D4 C3G3Bb3E4 F2C3F3A3', mel: 'C5:2 A4:1 C5:1 F5:2 E5:2 D5:2 Bb4:1 D5:1 G4:4 E4:2 G4:1 Bb4:1 E5:2 D5:2 C5:6 R:2 F5:2 D5:1 F5:1 A5:2 G5:2 F5:1 D5:1 Bb4:2 D5:4 C5:2 Bb4:2 G4:2 E4:2 F4:6 R:2' },
      pay: { bpm: 92, st: 'stab', inst: 'pluck', ch: 'D3F3A3C4 G2F3Bb3D4 C3E3G3Bb3 F2E3A3C4 Bb2D3F3A3 G2Bb3D4F4 A2C#4E4G4 D3F3A3D4', mel: 'D5:1 R:1 D5:1 R:1 F5:1 R:1 E5:1 R:1 D5:2 Bb4:2 G4:2 R:2 C5:1 R:1 C5:1 R:1 E5:1 R:1 D5:1 R:1 C5:2 A4:2 F4:2 R:2 D5:1 R:1 D5:1 R:1 F5:1 R:1 A5:1 R:1 G5:2 F5:2 D5:2 R:2 E5:2 C#5:2 A4:2 G4:2 A4:6 R:2' },
      umi: { bpm: 63, st: 'waltz', inst: 'ep', bar: 6, ch: 'D3A3D4F#4 G2D3G3B3 D3A3D4F#4 A2E3A3C#4 B2F#3B3D4 G2D3G3B3 E3G3B3D4 A2E3A3C#4', mel: 'A4:4 D5:2 B4:6 F#4:4 A4:2 E4:6 D5:4 F#5:2 E5:4 D5:2 B4:4 G4:2 A4:6' },
      true: { bpm: 72, st: 'waltz', inst: 'ep', bar: 6, ch: 'F2C3F3A3 D3F3A3D4 C3G3Bb3E4 F2C3F3A3 Bb2F3Bb3D4 A2E3A3C4 C3G3Bb3E4 F2C3F3A3', mel: 'D5:2 C5:2 A4:2 F4:2 G4:2 A4:2 C5:2 A4:2 G4:2 F4:6 D5:2 E5:2 F5:2 E5:2 C5:2 A4:2 Bb4:2 A4:2 G4:2 F4:6' },
      ending: { bpm: 70, st: 'waltz', inst: 'ep', bar: 6, ch: 'G2D3G3B3 E3G3B3D4 C3G3C4E4 D3A3C4F#4 B2F#3B3D4 E3G3B3D4 A2E3G3C4 D3A3C4F#4', mel: 'D5:3 B4:3 G4:4 A4:2 E5:3 C5:3 A4:6 F#5:3 D5:3 B4:4 G4:2 C5:3 B4:3 A4:6' },
      bad: { bpm: 52, st: 'low', inst: 'ep', ch: 'D3F3A3D4 C#3E3G3Bb3 C3Eb3G3A3 Bb2D3F3G#3 A2E3G3C#4 Bb2F3G3D4 G2D3Eb3Bb3 A2E3G3C#4', mel: 'D5:6 R:2 Bb4:6 R:2 A4:6 R:2 G#4:6 R:2 G4:4 E4:4 F4:6 R:2 Eb4:4 G4:4 A4:6 R:2' },
    },
  };
})();
