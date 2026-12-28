// 「骨壺は三両目」の設定。本文は story.js、進行は ../novel/engine.js
window.GAME = (() => {
  const M = {
    urn: '十八番　骨壺。山手駅の終点、九時五分。三両目の海側の座席。洋品店ヤマキの袋。五時までに警察へ。',
    ume: '十七番　品名なし（丸くて重い）。海岸口駅のベンチ、八時五十分。洋品店ヤマキの袋。',
    Sx: '沼田すみ。「連れ合い」。亡くなったのは楠善一。姓がちがう。', Sh: '沼田すみ。沼田食堂の先代。火曜と金曜の二時すぎ、奥のはしの席。', S: '沼田すみ。食堂の常連だった楠さんから、手紙と小包。八時二分に海岸口から乗せ、小黒で降りた。',
    Ix: '飯塚。八時三十一分の電車に「乗る予定」だった。', Ih: '飯塚。「父」は時間に厳しく、点呼をとる。', I: '飯塚。楠さんの弟子の運転士。八時三十一分から引きつぐはずが、寝坊。',
    Ax: '楠あかり。孫。生徒手帳あり。骨は入っていない、と言う。中身は言わない。', Ah: '楠あかり。孫。生徒手帳あり。六時間目をぬけて、どこかへ行ってから来た。', A: '楠あかり。孫。生徒手帳あり。山手十五時五十八分から海岸口まで乗る。十六時四十一分に、外を見る。',
  };
  return {
    key: 'kotsutsubo.v1', arts: [{ name: '手描き風', dir: 'img' }, { name: 'AI風', dir: 'img_ai' }], memoName: '台帳', memoKeys: Object.keys(M),
    names: { J: '庄司', K: '鴨下', S: 'すみ', I: '飯塚', A: 'あかり', Y: 'おじいさん', N: '沼田', P: '巡査' },
    sprites: { K: 'kamoshita', S: 'sumi', I: 'iizuka', A: 'akari', Y: 'yomogida' }, order: ['S', 'I', 'A', 'K', 'Y'],
    ends: [
      ['四十秒', '三通の手紙を、全部読む'], ['品名', '五時になったら、坂の上へ'], ['いつもの席', '最初に来た人へ'], ['脇見', '電車にくわしい人へ'],
      ['二回目', '書類のそろった人へ'], ['迷惑料', '台帳をよく見ないで渡す'], ['始末書', '規則のせいにする'],
    ],
    memo: S => S.memo.length ? '<ul class="tags">' + S.memo.map(k => `<li>${M[k]}</li>`).join('') + '</ul>' : '<p>まだ何も書いていない。</p>',
    preload: ['bg_office_day', 'cg_shelf', 'kamoshita_1', 'kamoshita_2', 'sumi_1', 'sumi_2', 'sumi_3', 'iizuka_1', 'iizuka_2', 'iizuka_3', 'yomogida_1', 'yomogida_2', 'akari_1', 'akari_2', 'akari_3', 'bg_office_eve', 'kamoshita_3', 'bg_car', 'bg_platform', 'cg_ed1', 'cg_ed2', 'cg_ed3', 'cg_ed4', 'cg_ed5', 'cg_ed6', 'cg_ed7'],
    songs: {
      title: { bpm: 100, bar: 6, st: 'waltz', inst: 'reed', ch: 'G2B3D4F#4 E3G3B3D4 C3G3B3E4 D3A3C4F#4 G2B3D4F#4 E3G3B3D4 A2G3C4E4 D3F#3A3C4', mel: 'B4:4 D5:2 G5:4 F#5:2 E5:4 D5:2 A4:6 B4:4 D5:2 G4:4 B4:2 C5:2 B4:2 A4:2 F#4:6' },
      day: { bpm: 132, bar: 6, st: 'waltz', inst: 'reed', ch: 'C3E3G3B3 A2E3G3C4 D3F3A3C4 G2F3A3B3 C3E3G3B3 A2E3G3C4 D3F3A3C4 G2F3A3B3 F2A3C4E4 E3G3B3D4 D3F3A3C4 G2F3A3B3', mel: 'G4:2 E5:1 R:1 D5:2 C5:4 A4:2 F4:2 A4:1 R:1 C5:2 B4:4 R:2 G4:2 E5:1 R:1 F5:2 E5:4 C5:2 D5:2 C5:1 R:1 A4:2 G4:4 R:2 A4:2 C5:2 F5:2 E5:4 B4:2 C5:2 A4:2 F4:2 G4:4 R:2' },
      walk: { bpm: 92, bar: 6, st: 'waltz', inst: 'ep', ch: 'A2E3G3C4 D3F3A3C4 G2F3A3B3 C3E3G3B3 F2A3C4E4 B2F3A3D4 E3G#3B3D4 A2E3G3C4', mel: 'E5:4 C5:2 A4:4 F4:2 D5:4 B4:2 G4:6 C5:4 A4:2 F4:4 D4:2 G#4:2 B4:2 D5:2 C5:6' },
      night: { bpm: 72, bar: 6, st: 'low', inst: 'reed', ch: 'E3G3B3D4 C3G3B3E4 A2E3G3C4 B2F#3A3D#4 E3G3B3D4 C3G3B3E4 F#2E3A3C4 B2F#3A3D#4', mel: 'R:2 B4:4 G4:6 R:2 A4:2 C5:2 B4:6 R:2 E5:4 D5:4 B4:2 C5:2 A4:4 B4:6' },
      ending: { bpm: 88, bar: 6, st: 'waltz', inst: 'reed', ch: 'G2D3G3B3 B2F#3A3D4 C3G3B3E4 G2D3G3B3 A2E3G3C4 B2F#3A3D4 C3E3G3B3 D3A3C4F#4', mel: 'D5:4 B4:2 A4:4 F#4:2 G4:2 B4:2 E5:2 D5:6 C5:4 E5:2 D5:4 B4:2 G4:2 A4:2 B4:2 A4:6' },
    },
  };
})();
