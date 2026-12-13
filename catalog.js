// ホームの中身。作品を足すときはここに 1 行ずつ追加する。
// url はサイトの root からのパス（別リポジトリの GitHub Pages も /リポジトリ名/ で同じドメインに並ぶ）
export const SITE = 'VR あそび場';

export const CATEGORIES = [
  { id: 'vr-games', title: 'VR ゲーム', icon: '🎮', color: '#ff4fd8',
    lead: 'コントローラーを振って遊ぶゲーム' },
  { id: 'vr-mini', title: 'VR ミニゲーム', icon: '⚡', color: '#5dff8a',
    lead: '1 回 1〜1 分半。体を傾ける・投げる・振り向いて音を探す・殴る' },
  { id: 'vr-training', title: 'VR トレーニング', icon: '👁', color: '#34dcff',
    lead: '目を動かす練習など、からだ向けのもの' },
];

export const ITEMS = [
  { id: 'prism-rally', category: 'vr-games', url: '/prism-rally/', added: '2026-12-13',
    title: 'PRISM RALLY', color: '#ffa43a',
    desc: '両手のパドルでボールを打ち、壁のパネルを割る。同じ色は塊ごと割れ、違う色は塗り替わる。FEVER と JACKPOT あり。',
    tags: ['Quest', 'PC でも試せる', '立って遊ぶ'] },
  { id: 'gate-rush', category: 'vr-mini', url: '/gate-rush/', added: '2026-12-14',
    title: 'GATE RUSH', color: '#5dff8a',
    desc: '迫ってくる壁の穴に頭を通す。体を傾け、しゃがみ、金の玉は手を伸ばして取る。',
    tags: ['Quest', '体を動かす', '立って遊ぶ'] },
  { id: 'toss', category: 'vr-mini', url: '/toss/', added: '2026-12-14',
    title: 'TOSS', color: '#34dcff',
    desc: '球を握って投げ、3m〜15m に浮かぶ的に当てる。腕の振りがそのまま球筋になる。',
    tags: ['Quest', '投げる', 'PC でも試せる'] },
  { id: 'echo-hunt', category: 'vr-mini', url: '/echo-hunt/', added: '2026-12-14',
    title: 'ECHO HUNT', color: '#5dffc8',
    desc: '暗闇の前後左右・頭上で鳴く光の虫を、立体音響を頼りに探してライトで捕まえる。',
    tags: ['Quest', '音で探す', 'ヘッドホン推奨'] },
  { id: 'punch-pop', category: 'vr-mini', url: '/punch-pop/', added: '2026-12-14',
    title: 'PUNCH POP', color: '#ffa43a',
    desc: '拍に合わせて飛んでくる玉を、色の合う手で殴って割る。速いパンチは POWER で 2 倍。',
    tags: ['Quest', '殴る', 'リズム'] },
  { id: 'eye-training-vr', category: 'vr-training', url: '/eye-training-vr/', added: '2026-12-11',
    title: '目のトレーニング VR', color: '#34dcff',
    desc: '目の動き・寄り目・ピント合わせを練習するゲーム集。医療用の検査ではありません。',
    tags: ['Quest', '座って遊べる'] },
];
