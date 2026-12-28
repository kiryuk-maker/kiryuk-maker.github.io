// 「橋はまだ落ちていない」の設定。本文は story.js、進行は ../novel/engine.js
window.GAME = (() => {
  const M = {
    plan: ['1:00', '上小黒 62世帯に避難指示。小黒橋を渡って高校の体育館へ。'], call: ['23:52', '「小黒橋が落ちた」と電話。名前は言わない。橋のカメラは映らず、未確認。'],
    Ax: ['録音', '電話は屋内から。雨も川も聞こえない。'], Ah: ['録音', '男は七十くらい。急いでいる。'], A: ['録音', 'うしろで、おくれのない自局の放送と硬貨の音。この建物の一階の公衆電話。'],
    Bx: ['書類', '去年の点検は「二」。その前は「三」。'], Bh: ['書類', '上小黒の東の高台に慈眼寺。岩盤の上。避難所の指定はない。'], B: ['書類', '三番橋脚の下が掘られている。志村耕平の赤線を、23:30に水位がこえた。東に慈眼寺。'],
    Cx: ['電話', '橋を見た人はいない。みんな放送で聞いたと言う。'], Ch: ['電話', '体育館の毛布の数が合った。くじらに四枚。'], C: ['電話', '大河内さんが上小黒の橋の手前にいる。橋は、まだある。鉄がうなっている。'],
    Dx: ['一階', '長靴のあとが公衆電話まで。人の姿はない。'], D: ['一階', '志村さん。落ちたと言えば渡らない、と思って電話した。'],
  };
  return {
    key: 'hashi.v1', arts: [{ name: '手描き風', dir: 'img' }, { name: 'AI風', dir: 'img_ai' }], memoName: '進行表', memoKeys: Object.keys(M), voiceAs: { B: 'W', D: 'S' },
    names: { W: '和久井', B: '和久井　放送中', E: '江尻', K: '木津', D: '電話の男', S: '志村', O: '大河内', M: '真鍋', T: '体育館の生徒', J: '小黒駅' },
    sprites: { E: 'ejiri', K: 'kizu', S: 'shimura', O: 'okochi' }, order: ['E', 'O', 'S', 'K'],
    ends: [
      ['和久井が言っています', '橋の無事と危うさを、両方つかむ'], ['五十二分', '落ちた、と読む'], ['合図', '役場の原稿を読む'], ['軽トラ', 'うそを、とがめる'],
      ['十七分四十秒', '席を立つ'], ['十七曲', '決めない'], ['点検の時間', '電話の主を見つけて、書類も読む'],
    ],
    memo: S => S.memo.length ? '<table>' + S.memo.map(k => `<tr><th>${M[k][0]}</th><td>${M[k][1]}</td></tr>`).join('') + '</table>' : '<p>まだ何も書いていない。</p>',
    preload: ['bg_booth', 'bg_control', 'bg_phone', 'ejiri_1', 'ejiri_2', 'kizu_1', 'kizu_2', 'kizu_3', 'bg_lobby', 'shimura_1', 'shimura_2', 'okochi_1', 'okochi_2', 'ejiri_3', 'shimura_3', 'bg_bridge', 'bg_booth_dark', 'cg_ed1', 'cg_ed2', 'cg_ed3', 'cg_ed4', 'cg_ed5', 'cg_ed6', 'cg_ed7'],
    songs: {
      title: { bpm: 60, st: 'low', inst: 'pluck', ch: 'A2E3G3C4 A2E3G3B3 F2C3E3A3 E2B2D3G#3', mel: 'A4:3 G4:1 E4:4 R:4 D4:2 E4:2 C4:6 R:2 B3:4 G#3:4' },
      night: { bpm: 58, st: 'low', inst: 'pluck', ch: 'D3A3C4F4 D3A3Bb3E4 G2D3F3Bb3 A2E3G3C#4', mel: 'R:4 D4:2 A4:2 R:2 G4:2 E4:4 F4:3 D4:1 Bb3:4 R:4 C#4:4' },
      walk: { bpm: 112, st: 'arp', inst: 'pluck', ch: 'A2E3A3C4 A2E3G3B3 F2C3F3A3 G2D3F3B3 A2E3A3C4 C3G3B3E4 D3F3A3C4 E3G#3B3D4', mel: 'R:8 E4:1 R:1 E4:1 G4:1 R:4 R:8 D4:1 R:1 F4:1 D4:1 R:4 R:8 G4:1 R:1 E4:1 G4:1 R:4 R:8 B4:2 G#4:2 E4:4' },
      day: { bpm: 96, sw: 0.12, st: 'stab', inst: 'ep', ch: 'F2C3E3A3 D3F3A3C4 G2D3F3Bb3 C3E3G3Bb3', mel: 'A4:2 C5:1 A4:1 F4:4 D5:2 C5:1 A4:1 F4:4 Bb4:2 D5:2 G4:4 E4:2 G4:2 C5:4' },
      ending: { bpm: 70, st: 'arp', inst: 'ep', ch: 'D3A3C4F4 Bb2F3A3D4 F2C3E3A3 C3G3Bb3E4 G2D3F3Bb3 D3A3C4F4 Bb2F3A3D4 A2E3G3C#4', mel: 'F4:4 A4:4 D5:6 C5:2 A4:8 G4:4 E4:4 D4:4 G4:4 F4:6 E4:2 D4:4 F4:4 E4:8' },
    },
  };
})();
