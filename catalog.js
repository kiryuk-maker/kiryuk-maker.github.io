// ホームの中身。作品を足すときは ITEMS に 1 つ追加する（並び順はこのとおりに出る）。
// url はサイトの root からのパス。heavy は /high-load/ の下のフォルダ名（高負荷版があるものだけ）
export const SITE = 'あそび場';

export const GROUPS = [
  { id: 'novel', side: 'pc', title: 'ノベル', note: '同じ町の話。どれから読んでもよい' },
  { id: 'action', side: 'pc', title: 'アクション・レース' },
  { id: 'think', side: 'pc', title: 'RPG・パズル・リズム' },
  { id: 'match', side: 'vr', title: '試合・打ち合い' },
  { id: 'body', side: 'vr', title: '体を動かす', note: '1回1分ほど' },
  { id: 'aim', side: 'vr', title: 'ねらう', note: '1回1分ほど' },
  { id: 'calm', side: 'vr', title: '静かに遊ぶ' },
];

// 見出しに並ぶ顔ぶれ（左から順）。id は ITEMS の作品、絵は cast/<id>.webp、h は舞台に対する高さ（%）、w は横の取り分。
// 作品を足しても、ここは足さなくてよい
export const CAST = {
  pc: [
    { id: 'kaikei', h: 84, w: 10 }, { id: 'touge', h: 38, w: 11 }, { id: 'demae', h: 100, w: 11 }, { id: 'hashi', h: 84, w: 11 }, { id: 'yuyado', h: 42, w: 11 },
    { id: 'konoko', h: 82, w: 10 }, { id: 'rokkan', h: 86, w: 11 }, { id: 'hyakki', h: 52, w: 10 }, { id: 'yozakura', h: 86, w: 11 }, { id: 'kotsutsubo', h: 78, w: 11 },
  ],
  vr: [
    { id: 'punch-pop', h: 70, w: 15 }, { id: 'baseball', h: 100, w: 10 }, { id: 'egg-catch', h: 70, w: 9 }, { id: 'ping-pong', h: 88, w: 15 },
    { id: 'pose', h: 66, w: 18 }, { id: 'ice-hockey', h: 90, w: 11 }, { id: 'sky-archer', h: 84, w: 13 },
  ],
};

export const ITEMS = [
  { id: 'kaikei', group: 'novel', url: '/kaikei/', thumb: 'kaikei', added: '2026-12-28',
    title: '一万七千四百円、足りない', color: '#e0705c', desc: '文化祭の売り上げが合わない。七時までに金の行方を探す', meta: '10〜15分・結末5' },
  { id: 'kotsutsubo', group: 'novel', url: '/kotsutsubo/', thumb: 'kotsutsubo', added: '2026-12-28',
    title: '骨壺は三両目', color: '#6aa3a0', desc: '駅に届いた骨壺。持ち主だと言う人が三人来る', meta: '10〜15分・結末7' },
  { id: 'hashi', group: 'novel', url: '/hashi/', thumb: 'hashi', added: '2026-12-28',
    title: '橋はまだ落ちていない', color: '#e4321b', desc: '台風の夜のラジオ局に「橋が落ちた」と電話が来る', meta: '10〜15分・結末7' },
  { id: 'konoko', group: 'novel', url: '/konoko/', thumb: 'konoko', added: '2026-12-28',
    title: 'この子は町にいません', color: '#0b86c4', desc: 'AIで作った観光ポスターの女の子が、電車で来た', meta: '10〜15分・結末7' },
  { id: 'rokkan', group: 'novel', url: '/rokkan/', thumb: 'rokkan', added: '2026-12-28',
    title: '六巻目を見ましたか', color: '#a5321f', desc: '今夜で閉まる映画館。上映中に、最後の巻がないと気づく', meta: '15〜25分・結末6' },
  { id: 'hyakki', group: 'action', url: '/hyakki/', thumb: 'hyakki', added: '2026-12-27',
    title: '百鬼くだり', color: '#d8392f', desc: '古井戸を下りて妖怪を斬る。装備を集めて強くなる', meta: '続きから遊べる' },
  { id: 'touge', group: 'action', url: '/touge/', thumb: 'touge', best: 'vrmini.touge', time: true, heavy: 'touge', added: '2026-12-27',
    title: '湯けむり峠グランプリ', color: '#ff6a4a', desc: '紅葉の峠を6台で競う。ドリフトで加速をためる', meta: '1回2分' },
  { id: 'demae', group: 'action', url: '/demae/', thumb: 'demae', best: 'vrmini.demae', rank: 'vrmini.rank.demae', heavy: 'demae', added: '2026-12-27',
    title: '湯けむり出前ダッシュ', color: '#ff9a4a', desc: 'せいろを積んで温泉街を走り、客に届ける', meta: '1回1〜3分' },
  { id: 'resonance-grid', group: 'think', url: '/resonance-grid/', thumb: 'resonance-grid', added: '2026-12-20',
    title: 'RESONANCE GRID', color: '#63e2d6', desc: '仲間を集め、マス目の盤面で戦うRPG', meta: '続きから遊べる' },
  { id: 'yuyado', group: 'think', url: '/yuyado/', thumb: 'yuyado', best: 'vrmini.yuyado', rank: 'vrmini.rank.yuyado', added: '2026-12-28',
    title: '妖怪湯宿 ゆけむり大繁盛', color: '#6fe3dc', desc: '湯船の温度を合わせて、妖怪たちを満足させるパズル', meta: '1回6分' },
  { id: 'yozakura', group: 'think', url: '/yozakura/', thumb: 'yozakura', best: 'vrmini.yozakura', rank: 'vrmini.rank.yozakura', heavy: 'yozakura', added: '2026-12-27',
    title: '夜桜ステージ', color: '#ff7fb0', desc: '流れてくる花を曲に合わせて押すリズムゲーム。15曲', meta: '1曲1分' },
  { id: 'prism-rally', group: 'match', url: '/prism-rally/', thumb: 'prism-rally', best: 'prismRallyBest', rank: 'vrmini.rank.prism', heavy: 'prism-rally', added: '2026-12-13',
    title: 'PRISM RALLY', color: '#ffa43a', desc: '両手のパドルで球を打ち、壁のパネルを割る', meta: '立って' },
  { id: 'baseball', group: 'match', url: '/baseball/', thumb: 'baseball', best: 'vrmini.baseball', heavy: 'baseball', added: '2026-12-26',
    title: 'BASEBALL', color: '#5dff8a', desc: '投手と打者を交代しながら3回まで戦う', meta: '相手5段階' },
  { id: 'ping-pong', group: 'match', url: '/ping-pong/', thumb: 'ping-pong', best: 'vrmini.pingpong', heavy: 'ping-pong', added: '2026-12-26',
    title: 'PING PONG', color: '#ffa43a', desc: '温泉旅館で11点勝負。回転もかかる', meta: '相手5段階' },
  { id: 'ice-hockey', group: 'match', url: '/ice-hockey/', thumb: 'ice-hockey', best: 'vrmini.icehockey', heavy: 'ice-hockey', added: '2026-12-26',
    title: 'ICE HOCKEY', color: '#34dcff', desc: 'シュートとゴールキーパーを交代して3ピリオド', meta: '相手5段階' },
  { id: 'gate-rush', group: 'body', url: '/gate-rush/', thumb: 'gate-rush', best: 'vrmini.gate-rush', heavy: 'gate-rush', added: '2026-12-14',
    title: 'GATE RUSH', color: '#5dff8a', desc: '迫ってくる壁の穴に、体を傾けて頭を通す', meta: '立って' },
  { id: 'punch-pop', group: 'body', url: '/punch-pop/', thumb: 'punch-pop', best: 'vrmini.punch-pop', heavy: 'punch-pop', added: '2026-12-14',
    title: 'PUNCH POP', color: '#ffa43a', desc: '飛んでくる玉を、拍に合わせて殴って割る', meta: '立って' },
  { id: 'parry', group: 'body', url: '/parry/', thumb: 'parry', best: 'vrmini.parry', heavy: 'parry', added: '2026-12-14',
    title: 'PARRY 360', color: '#9b6bff', desc: 'まわりから来る光の弾を、両手の盾で弾き返す', meta: 'ヘッドホン推奨' },
  { id: 'pose', group: 'body', url: '/pose/', thumb: 'pose', best: 'vrmini.pose', heavy: 'pose', added: '2026-12-14',
    title: 'POSE MIRROR', color: '#34dcff', desc: '鏡に映る自分を、お手本のポーズに重ねる', meta: '全身' },
  { id: 'toss', group: 'aim', url: '/toss/', thumb: 'toss', best: 'vrmini.toss', heavy: 'toss', added: '2026-12-14',
    title: 'TOSS', color: '#34dcff', desc: '球を握って投げ、浮かぶ的に当てる', meta: '投げる' },
  { id: 'home-run', group: 'aim', url: '/home-run/', thumb: 'home-run', best: 'vrmini.homerun', heavy: 'home-run', added: '2026-12-14',
    title: 'HOME RUN', color: '#5dff8a', desc: '投球を打ち返して、35m先の柵を越える', meta: '打つ' },
  { id: 'sky-archer', group: 'aim', url: '/bow/', thumb: 'bow', best: 'vrmini.archer', heavy: 'bow', added: '2026-12-14',
    title: 'SKY ARCHER', color: '#34dcff', desc: '弓を引いて、風船や横切るUFOを射る', meta: '両手' },
  { id: 'echo-hunt', group: 'calm', url: '/echo-hunt/', thumb: 'echo-hunt', best: 'vrmini.echo-hunt', heavy: 'echo-hunt', added: '2026-12-14',
    title: 'ECHO HUNT', color: '#5dffc8', desc: '暗闇で鳴く虫を、音を頼りに探して捕まえる', meta: 'ヘッドホン推奨' },
  { id: 'star-link', group: 'calm', url: '/star-link/', thumb: 'star-link', best: 'vrmini.starlink', heavy: 'star-link', added: '2026-12-14',
    title: 'STAR LINK', color: '#ffd23a', desc: '番号の星を視線だけでつないで、星座を作る', meta: '座ってもよい' },
  { id: 'egg-catch', group: 'calm', url: '/egg-catch/', thumb: 'egg-catch', best: 'vrmini.eggcatch', heavy: 'egg-catch', added: '2026-12-14',
    title: 'EGG CATCH', color: '#ffd23a', desc: 'ゆっくり落ちてくる卵を、割らずに受け止める', meta: 'ボタン不要' },
  { id: 'light-trace', group: 'calm', url: '/light-trace/', thumb: 'light-trace', best: 'vrmini.lighttrace', heavy: 'light-trace', added: '2026-12-14',
    title: 'LIGHT TRACE', color: '#9b6bff', desc: '空中に浮かぶ光の線を、手でなぞる', meta: '座ってもよい' },
  { id: 'eye-training-vr', group: 'calm', url: '/eye-training-vr/', added: '2026-12-11',
    title: '目のトレーニング VR', color: '#34dcff', desc: '目の動き・寄り目・ピント合わせの練習。医療用の検査ではない', meta: '座って' },
];
