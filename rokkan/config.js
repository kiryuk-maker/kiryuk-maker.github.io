// 「六巻目を見ましたか」の設定。本文は story.js、進行は ../novel/engine.js
window.GAME = (() => {
  const M = {
    print: ['引き取り', '『汽笛は二度』全六巻。残っているのはこの一本だけ。明日の朝、宇津木さんが引き取って廃棄する。'], can: ['六巻目の缶', '浪曲のレコードが九枚。フィルムが入っていない。'], weight: ['缶の重さ', '五巻目の缶と同じ。誰かが量って入れたらしい。'], time: ['かけかえ', '黒丸が出て、七秒後にもう一回。それまでに映写室にもどる。空けられるのは十五分。'],
    S1: ['すみさん', '三日めに見た。二人で東京へ行って、食堂をはじめる。'], S2: ['志村さん', '五日めに見た。女が小黒橋を歩いて渡る。'], S3: ['蓬田さん', '初日に見た（二歳）。海を平泳ぎで帰る。'], cut: ['四巻目', 'フィルムが切れて、三コマ捨てた。見物の女の子が映っていた。切れ端は国枝さんが持っていった。'],
    J: ['倉庫の日誌', '六巻目は初日に国枝さん（十七）が焼いた。残りは先代が、毎日ちがう話をしゃべってつないだ。'], L: ['倉庫', '透明なフィルムがひと缶。'], Ah: ['国枝さんの上着', '昭和三十六年の、初日の切符の半分。い列七番。'],
    F: ['三好さんの話', 'フミさんが四時半ごろ、アイスのケースをのぞいていた。アイスはもう売っていない。'], K: ['三好さんの話', '三時すぎに国枝さんが、丸くて重そうな物を持ってロビーへ行った。'], Bh: ['三好さん', '右下を白いまま出すのは、いやだそうだ。'],
    U: ['宇津木さんの話', '五巻しかないと廃棄できない。保留になる。'], Uc: ['黒いケース', '上着と白い花。五巻しかないと廃棄できず、保留になる。'], Fc: ['もぎり台', 'フミさんの座布団が二枚になっている。下の一枚は丸くて平たい。'],
    Kd: ['国枝さんの話', '六巻目の最後は、駅で誰かが四十秒突っ立っているだけ。切ればいい、と言っていた。'], Dh: ['国枝さんの話', '親指の傷は、十七のときにこの映画のフィルムを焼いたもの。'], Dx: ['国枝さん', '映画よりロビーの戸のほうを気にしている。'],
    R: ['六巻目', 'フミさんの座布団の下にあった。'],
  };
  return {
    key: 'rokkan.v1', arts: [{ name: '切り絵', dir: 'img' }, { name: 'AI風', dir: 'img_ai' }], artLock: '絵柄「AI風」が選べるようになりました。', memoName: '控え', memoKeys: Object.keys(M),
    names: { A: '牧', F: 'フミ', K: '国枝', U: '宇津木', M: '三好', S: 'すみ', J: '志村', Y: '蓬田', N: '沼田', C: '映画の女', D: '映画の男' },
    sprites: { K: 'kunieda', F: 'fumi', U: 'utsugi', M: 'miyoshi', S: 'sumi', J: 'shimura', Y: 'yomogida', N: 'numata' }, order: ['K', 'N', 'S', 'U', 'J', 'M', 'Y', 'F'],
    ends: [
      ['よそ見', '六巻目を見つけて、かける'], ['八十一とおり', '明かりをつけて、お客さんに話す'], ['九秒', '透明なフィルムを三好さんに渡す'],
      ['八回目', '一巻目にもどる'], ['八日目', '日誌を読んで、舞台に上がる'], ['五巻', '五巻のまま宇津木さんに返す'],
    ],
    bads: [['白い終わり', '国枝さんの昔話を聞きつづける'], ['黒いケース', '人の鞄を勝手にあける'], ['壁のむこう', '倉庫の戸に石をはさまない']],
    memo: S => S.memo.length ? '<table>' + S.memo.map(k => `<tr><th>${M[k][0]}</th><td>${M[k][1]}</td></tr>`).join('') + '</table>' : '<p>まだ何も書いていない。</p>',
    preload: ['bg_street', 'miyoshi_1', 'miyoshi_2', 'bg_lobby', 'fumi_1', 'fumi_2', 'utsugi_1', 'utsugi_2', 'bg_booth', 'kunieda_1', 'kunieda_2', 'bg_seats', 'cg_can', 'sumi_1', 'shimura_1', 'yomogida_1', 'numata_1', 'fumi_3', 'miyoshi_3', 'utsugi_3', 'kunieda_3', 'bg_store', 'cg_diary', 'cg_sketch', 'cg_bad1', 'cg_bad2', 'cg_bad3', 'cg_ed1', 'cg_ed2', 'cg_ed3', 'cg_ed4', 'cg_ed5', 'cg_ed6'],
    songs: {
      title: { bpm: 76, st: 'waltz', inst: 'reed', bar: 6, ch: 'D3F3A3C4 G2D3F3Bb3 C3E3G3Bb3 F2C3E3A3 Bb2D3F3A3 E3G3Bb3D4 A2E3G3C#4 D3F3A3D4', mel: 'A4:3 D5:3 Bb4:4 A4:2 G4:3 C5:3 A4:6 F4:3 Bb4:3 G4:4 F4:2 E4:3 C#4:3 D4:6' },
      day: { bpm: 104, sw: 0.14, st: 'stab', inst: 'reed', ch: 'F2A3C4E4 D3F3A3C4 G2Bb3D4F4 C3G3Bb3E4 A2G3C4E4 D3F#3A3C4 G2F3Bb3D4 C3E3Bb3D4', mel: 'C5:2 A4:1 C5:1 F5:2 E5:2 D5:1 R:1 C5:1 A4:1 F4:4 Bb4:2 D5:1 Bb4:1 G4:4 A4:2 G4:2 E4:4 G4:1 R:1 C5:1 E5:1 D5:4 C5:2 A4:2 F#4:4 G4:2 Bb4:2 D5:2 F5:2 E5:4 R:4' },
      walk: { bpm: 92, st: 'arp', inst: 'pluck', ch: 'D3A3C4F4 Bb2F3A3D4 G2D3F3Bb3 A2E3G3C#4 D3A3C4F4 F2C3E3A3 E3G3Bb3D4 A2E3G3C#4', mel: 'F4:2 A4:2 R:4 D5:2 C5:2 A4:4 Bb4:3 A4:1 G4:4 E4:6 R:2 F4:2 A4:2 R:4 C5:2 E5:2 C5:4 D5:2 Bb4:2 G4:4 A4:6 R:2' },
      night: { bpm: 60, st: 'low', inst: 'ep', ch: 'D3A3C4F4 G2D3F3Bb3 Bb2F3A3D4 A2E3G3C#4', mel: 'R:4 A4:2 F4:2 D5:4 R:4 C5:3 Bb4:1 F4:4 E4:4 R:4' },
      ending: { bpm: 72, st: 'waltz', inst: 'ep', bar: 6, ch: 'F2C3E3A3 C3G3Bb3E4 D3A3C4F4 A2E3G3C4 Bb2F3A3D4 F2C3F3A3 G2D3F3Bb3 C3G3Bb3E4', mel: 'A4:3 C5:3 E5:4 D5:2 C5:3 A4:3 G4:6 F4:3 D5:3 C5:4 A4:2 Bb4:3 G4:3 C5:6' },
    },
  };
})();
