// 「この子は町にいません」の設定。本文は story.js、進行は ../novel/engine.js
window.GAME = (() => {
  const M = {
    poster: ['ポスター', 'AIで四十分。二百本。海の鳥居、桜、灯台、橋、太陽二つは、どれも町にない。'], radio: ['17:00', 'ラジオの生放送。ポスターの話をする。'], file: ['参考画像', '前任から六十枚。いちばん大きいのが『koho_h10_08』。'],
    Ax: ['書庫', '昔の観光ポスターは、若い町長。手描き。'], Ah: ['書庫', '町勢要覧には、人が写っていない。広報は見られなかった。'], P: ['書庫', '広報おぐろ、平成十年八月号の表紙。みちるさん（十九）。なぎさんの母。草履の鼻緒が、赤と青。'],
    Bx: ['美術室', '影は三方向、灯台にドアがない。女の子は、こっちを見ていない。'], Bh: ['美術室', '三好さんは湯気だけで半日。聞かれたら、全部言える。'], K: ['美術室', '左右ちがう草履は、海の家のもの。足だけ、誰かが見た本物。'],
    Cx: ['防波堤', '灯台は、ドアだけある。漁協の便所。'], Ch: ['防波堤', '蓬田さん。娘がひとり、東京。'], Y: ['防波堤', '梅干しは蓬田さんの家のもの。娘のみちるさんが、なぎさんの母。二十年、会っていない。'],
    Dx: ['小黒橋', '本物の橋脚は四本。五本目を、来年度の予定と言った。'], Dh: ['小黒橋', '橋脚は四本。平成十年の広報に、海開きの写真がある。'], Dq: ['小黒橋', '橋脚は四本。三番だけ、下が砂利。'],
  };
  return {
    key: 'konoko.v1', memoName: '手帳', memoKeys: Object.keys(M), voiceAs: { B: 'W' },
    names: { H: '日野', G: '町長', N: 'なぎ', R: '速水', M: '三好', Y: '蓬田', S: 'ヘルメットの老人', W: '和久井', B: '和久井　放送中', A: '電話の声' },
    sprites: { G: 'mayor', N: 'nagi', R: 'hayami', M: 'miyoshi', Y: 'yomogida', S: 'shimura', W: 'wakui' }, order: ['N', 'R', 'M', 'Y', 'S', 'W', 'G'],
    ends: [
      ['右の棚', '誰の足かを、つきとめる'], ['ないものめぐり', 'ありません、と言う'], ['わりと普通', '本人に頼む'], ['十二度', '町長の夢につきあう'],
      ['三十七枚目', '絵のかける人に頼む'], ['全員、来た', '別の子に差しかえる'], ['二千九百十四件', 'うそを重ねる'],
    ],
    memo: S => S.memo.length ? '<table>' + S.memo.map(k => `<tr><th>${M[k][0]}</th><td>${M[k][1]}</td></tr>`).join('') + '</table>' : '<p>まだ何も書いていない。</p>',
    preload: ['bg_office', 'cg_poster', 'mayor_1', 'mayor_2', 'bg_station', 'hayami_1', 'hayami_2', 'nagi_1', 'nagi_2', 'nagi_3', 'hayami_3', 'bg_archive', 'cg_photo', 'cg_feet', 'bg_art', 'miyoshi_1', 'miyoshi_2', 'bg_pier', 'yomogida_1', 'yomogida_2', 'bg_bridge', 'shimura_1', 'shimura_2', 'bg_studio', 'wakui_1', 'wakui_2', 'cg_ed1', 'cg_ed2', 'cg_ed3', 'cg_ed4', 'cg_ed5', 'cg_ed6', 'cg_ed7'],
    songs: {
      title: { bpm: 104, st: 'arp', inst: 'ep', ch: 'E3G#3B3D#4 C#3G#3B3E4 A2E3G#3C#4 B2F#3A3D#4', mel: 'B4:3 G#4:1 E5:4 D#5:2 C#5:2 B4:4 C#5:3 E5:1 G#4:4 F#4:6 R:2' },
      day: { bpm: 118, sw: 0.1, st: 'stab', inst: 'ep', ch: 'D3F#3A3C#4 B2F#3A3D4 E3G3B3D4 A2E3G3C#4 D3F#3A3C#4 G2D3F#3B3 E3G3B3D4 A2G3B3C#4', mel: 'F#4:1 R:1 A4:1 D5:1 C#5:2 A4:2 B4:3 A4:1 F#4:4 G4:1 R:1 B4:1 E5:1 D5:2 B4:2 C#5:4 R:4 F#5:2 E5:1 D5:1 C#5:2 A4:2 B4:2 D5:2 F#4:4 G4:2 B4:2 D5:2 E5:2 C#5:4 R:4' },
      walk: { bpm: 96, st: 'arp', inst: 'pluck', ch: 'G2D3G3B3 E3G3B3D4 C3E3G3B3 D3F#3A3C4 G2D3G3B3 B2F#3A3D4 C3E3G3B3 D3G3A3C4', mel: 'B4:2 D5:2 R:4 G4:2 B4:2 R:4 E5:3 D5:1 B4:4 A4:6 R:2 B4:2 D5:2 R:4 F#5:2 D5:2 R:4 E5:2 D5:2 B4:2 G4:2 A4:6 R:2' },
      night: { bpm: 66, st: 'low', inst: 'ep', ch: 'C#3G#3B3E4 A2E3G#3C#4 F#2C#3E3A3 G#2D#3F#3C4', mel: 'R:4 G#4:2 B4:2 C#5:4 R:4 A4:3 G#4:1 E4:4 D#4:4 R:4' },
      ending: { bpm: 80, st: 'arp', inst: 'reed', ch: 'A2E3G#3C#4 F#2C#3E3A3 D3F#3A3C#4 E3G#3B3D4 A2E3G#3C#4 C#3G#3B3E4 D3F#3A3C#4 E3A3B3D4', mel: 'C#5:4 E5:4 A4:6 B4:2 F#4:4 A4:4 G#4:6 R:2 C#5:4 E5:4 G#5:6 E5:2 F#5:4 D5:4 B4:8' },
    },
  };
})();
