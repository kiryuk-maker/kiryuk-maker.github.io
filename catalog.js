// ホームの中身。作品を足すときはここに 1 行ずつ追加する。
// url はサイトの root からのパス（別リポジトリの GitHub Pages も /リポジトリ名/ で同じドメインに並ぶ）
export const SITE = 'VR あそび場';

export const CATEGORIES = [
  { id: 'vr-games', title: 'VR ゲーム', icon: '🎮', color: '#ff4fd8',
    lead: 'コントローラーを振って遊ぶゲーム' },
  { id: 'vr-training', title: 'VR トレーニング', icon: '👁', color: '#34dcff',
    lead: '目を動かす練習など、からだ向けのもの' },
];

export const ITEMS = [
  { id: 'prism-rally', category: 'vr-games', url: '/prism-rally/', added: '2026-12-13',
    title: 'PRISM RALLY', color: '#ffa43a',
    desc: '両手のパドルでボールを打ち、壁のパネルを割る。同じ色は塊ごと割れ、違う色は塗り替わる。FEVER と JACKPOT あり。',
    tags: ['Quest', 'PC でも試せる', '立って遊ぶ'] },
  { id: 'eye-training-vr', category: 'vr-training', url: '/eye-training-vr/', added: '2026-12-11',
    title: '目のトレーニング VR', color: '#34dcff',
    desc: '目の動き・寄り目・ピント合わせを練習するゲーム集。医療用の検査ではありません。',
    tags: ['Quest', '座って遊べる'] },
];
