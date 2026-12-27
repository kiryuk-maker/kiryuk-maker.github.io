// ゲームごとの曲と演奏。譜面は「音名:長さ」（長さは 8 分音符いくつ分か、- は休み、1 小節 = 8）、ch は小節ごとの和音（/ で半分ずつ）
// lead 主旋律, dbl 盛り上がると重なる楽器 [名前, 音程のずらし], comp 伴奏 [名前, 弾き方], bass [名前, 弾き方], pad 長くのばす和音, drum 太鼓の型, calm 開始前と結果画面 { lead, comp, bpm }
import { loadBank } from './inst.js?v=20261228real1';

export const SONGS = {
  baseball: { lead: 'organ', dbl: ['brass', -12], comp: ['ep', 'oom'], bass: ['bass', 'root5'], drum: 'march', calm: { lead: 'ep', comp: 'gtr', bpm: 84 },
    A: ['e5:1 g5:1 e5:1 c5:1 g4:2 c5:2 | e5:1 f5:1 e5:1 d5:1 c5:4 | f5:1 a5:1 f5:1 c5:1 a4:2 c5:2 | g5:1 a5:1 g5:1 e5:1 c5:4 | f#5:1 a5:1 f#5:1 d5:1 a5:2 c6:2 | b5:1 a5:1 g5:1 f5:1 d5:2 g5:2 | e5:1 g5:1 c6:1 b5:1 a5:1 g5:1 e5:1 d5:1 | c5:2 g5:1 g5:1 c6:2 -:2', 'C C F C D7 G7 C C'],
    B: ['a5:3 g5:1 f5:2 a5:2 | g5:3 e5:1 c5:4 | b4:1 d5:1 f5:1 d5:1 b5:2 a5:2 | g5:6 -:2 | a5:3 c6:1 a5:2 f5:2 | g5:2 e5:2 c#5:2 e5:2 | f5:1 e5:1 d5:1 f5:1 b5:2 d6:2 | c6:5 -:3', 'F C G7 C F C/A7 Dm/G7 C'] },
  homerun: { lead: 'brass', sh: -12, dbl: ['organ', 0], comp: ['gtr', 'stab'], bass: ['bass', 'eighth'], drum: 'stadium', calm: { lead: 'organ', comp: 'gtr', bpm: 80 },
    A: ['c5:1.5 c5:.5 e5:1 g5:1 a5:2 g5:2 | e5:1 g5:1 a5:1 g5:1 e5:4 | f5:1.5 f5:.5 a5:1 c6:1 d6:2 c6:2 | g5:1 a5:1 g5:1 e5:1 c5:4 | c5:1.5 c5:.5 e5:1 g5:1 a5:2 c6:2 | a5:1 c6:1 d6:1 c6:1 a5:4 | b5:2 d6:2 g5:2 b5:2 | c6:2 -:1 c6:1 c6:2 -:2', 'C C F C C F G C'],
    B: ['a5:3 e5:1 a5:2 c6:2 | a5:3 g5:1 f5:4 | g5:3 e5:1 g5:2 c6:2 | b5:3 a5:1 g5:4 | a5:3 e5:1 a5:2 c6:2 | d6:2 c6:2 a5:2 f5:2 | g5:1 a5:1 b5:1 d6:1 b5:2 a5:2 | g5:1 g5:1 b5:1 b5:1 d6:2 -:2', 'Am F C G Am F G G'] },
  bow: { lead: 'fue', dbl: ['str', -12], comp: ['harp', 'arp'], bass: ['bass', 'long'], pad: 'str', drum: 'light', calm: { lead: 'harp', comp: 'harp', bpm: 76 },
    A: ['f#5:3 e5:1 d5:2 a5:2 | c#6:3 b5:1 a5:4 | b5:2 a5:1 f#5:1 d5:2 f#5:2 | g5:3 a5:1 b5:4 | a5:3 f#5:1 d6:2 a5:2 | c#6:2 d6:1 c#6:1 a5:2 e5:2 | g5:2 f#5:1 e5:1 d5:2 b4:2 | e5:5 -:3', 'D A Bm G D A G A'],
    B: ['d6:3 c#6:1 b5:2 f#5:2 | g5:2 b5:2 d6:4 | a5:3 b5:1 a5:2 f#5:2 | e5:6 -:2 | g5:2 b5:2 e6:3 d6:1 | b5:2 a5:1 g5:1 d6:4 | c#6:2 b5:1 a5:1 e5:2 c#6:2 | d6:6 -:2', 'Bm G D A Em G A D'] },
  echo: { lead: 'box', dbl: ['str', -12], comp: ['harp', 'arp'], bass: ['sbs', 'eighth'], pad: 'str', drum: 'tense', calm: { lead: 'box', comp: 'harp', bpm: 66 },
    A: ['b4:2 e5:1 f#5:1 g5:3 f#5:1 | e5:2 c5:2 g5:4 | a5:2 g5:1 e5:1 c5:2 e5:2 | d#5:3 f#5:1 b4:4 | b5:2 a5:1 g5:1 e5:3 f#5:1 | g5:2 e5:1 c5:1 e5:4 | a5:1 g5:1 e5:1 c5:1 b4:1 d#5:1 f#5:1 a5:1 | e5:5 -:3', 'Em C Am B7 Em C Am/B7 Em'],
    B: ['c6:3 b5:1 a5:2 e5:2 | b5:3 a5:1 g5:4 | a5:2 c6:1 a5:1 f#5:2 c5:2 | b4:2 d#5:2 f#5:4 | c6:3 b5:1 a5:2 c6:2 | b5:2 g5:1 e5:1 b5:4 | c6:2 b5:1 g5:1 e5:2 g5:2 | f#5:3 d#5:1 b4:2 -:2', 'Am Em F#dim B7 Am Em C B7'] },
  egg: { lead: 'banjo', dbl: ['fue', 0], comp: ['gtr', 'oom'], bass: ['bass', 'root5'], drum: 'country', calm: { lead: 'gtr', comp: 'gtr', bpm: 82 },
    A: ['d5:1 g5:1 g5:1 a5:1 b5:1 d6:1 b5:2 | a5:1 g5:1 e5:1 g5:1 d5:4 | e5:1 g5:1 c6:1 b5:1 a5:1 g5:1 e5:2 | d5:1 g5:1 b5:1 a5:1 g5:4 | d5:1 g5:1 g5:1 a5:1 b5:1 d6:1 b5:2 | e6:1 d6:1 b5:1 g5:1 e5:2 g5:2 | a5:1 a5:1 c#6:1 a5:1 d6:1 c6:1 a5:1 f#5:1 | g5:3 d5:1 g5:2 -:2', 'G G C G G Em A7/D7 G'],
    B: ['e6:2 c6:1 e6:1 d6:1 c6:1 g5:2 | d6:2 b5:1 d6:1 b5:1 a5:1 g5:2 | a5:1 b5:1 a5:1 f#5:1 d5:2 a5:2 | b5:1 a5:1 g5:1 a5:1 b5:4 | e6:2 c6:1 e6:1 d6:1 c6:1 g5:2 | d6:1 b5:1 g5:1 b5:1 d6:4 | c6:1 a5:1 f#5:1 d5:1 e5:1 f#5:1 a5:2 | g5:5 -:3', 'C G D G C G D7 G'] },
  gate: { lead: 'syn', dbl: ['sq', -12], comp: ['sq', 'arp16'], bass: ['sbs', 'octave'], pad: 'str', drum: 'dance', mix: { comp: 1.7 }, calm: { lead: 'ep', comp: 'ep', bpm: 84 },
    A: ['a5:.5 a5:.5 e5:1 a5:1 c6:1 e6:1.5 d6:1.5 c6:1 | a5:3 g5:1 f5:2 a5:2 | g5:.5 g5:.5 e5:1 g5:1 c6:1 d6:1.5 e6:1.5 c6:1 | b5:3 a5:1 g5:4 | a5:.5 a5:.5 e5:1 a5:1 c6:1 e6:1.5 d6:1.5 c6:1 | f6:2 e6:1 c6:1 a5:4 | b5:1.5 d6:1.5 g6:1 f6:1 d6:1 b5:2 | g#5:2 b5:2 e6:3 -:1', 'Am F C G Am F G E'],
    B: ['c6:3 a5:1 c6:2 f6:2 | d6:3 b5:1 g5:4 | e6:1.5 c6:1.5 a5:1 c6:1.5 e6:1.5 a5:1 | b5:1 c6:1 b5:1 a5:1 e5:4 | c6:3 a5:1 c6:2 f6:2 | g6:2 f6:1 d6:1 b5:4 | e6:1.5 g6:1.5 e6:1 c6:2 g5:2 | b5:2 g#5:2 e5:3 -:1', 'F G Am Am F G C E'] },
  hockey: { lead: 'dist', sh: -12, dbl: ['organ', 0], comp: ['dist', 'chug'], bass: ['bass', 'eighth'], drum: 'rock', calm: { lead: 'organ', comp: 'gtr', bpm: 88 },
    A: ['e5:1 e5:.5 g5:.5 e5:1 a5:1 g5:1 e5:1 d5:2 | e5:1 e5:.5 g5:.5 b5:1 a5:1 g5:4 | b5:1 b5:.5 d6:.5 b5:1 a5:1 g5:1 a5:1 b5:2 | a5:1 c#6:1 e6:1 c#6:1 a5:4 | e5:1 e5:.5 g5:.5 e5:1 a5:1 g5:1 e5:1 d5:2 | e5:1 g5:1 b5:1 d6:1 e6:4 | g5:1 g5:.5 g5:.5 e5:1 g5:1 c6:2 e6:2 | d6:1 d6:.5 d6:.5 a5:1 f#5:1 a5:2 -:2', 'Em Em G A Em Em C D'],
    B: ['e6:3 d6:1 c6:2 g5:2 | d6:3 c6:1 a5:4 | b5:1 g5:1 e5:1 g5:1 b5:2 e6:2 | b5:6 -:2 | e6:3 d6:1 c6:2 e6:2 | f#6:2 d6:2 a5:4 | b5:1 b5:.5 b5:.5 d#6:1 f#6:1 b5:2 d#6:2 | f#6:1 f#6:1 d#6:1 b5:1 a5:1 f#5:1 d#5:2', 'C D Em Em C D B7 B7'] },
  light: { lead: 'box', dbl: ['fue', 0], comp: ['harp', 'arp'], bass: ['bass', 'long'], pad: 'str', drum: 'soft', calm: { lead: 'box', comp: 'harp', bpm: 70 },
    A: ['c#6:3 b5:1 a5:2 e5:2 | g#5:2 b5:2 e6:4 | c#6:2 a5:1 c#6:1 f#5:4 | a5:2 f#5:2 d6:3 c#6:1 | c#6:3 b5:1 a5:2 c#6:2 | b5:2 g#5:1 b5:1 e5:4 | f#5:2 a5:2 d6:2 c#6:1 a5:1 | b5:6 -:2', 'A E F#m D A E D E'],
    B: ['a5:2 c#6:2 f#6:4 | e6:2 c#6:1 g#5:1 c#6:4 | d6:2 a5:1 d6:1 f#6:4 | e6:3 c#6:1 a5:4 | d6:2 b5:2 f#5:2 b5:2 | g#5:2 b5:2 d6:2 e6:2 | c#6:3 b5:1 a5:4 | a5:6 -:2', 'F#m C#m D A Bm E A A'] },
  parry: { lead: 'brass', sh: -12, dbl: ['str', 0], comp: ['str', 'gallop'], bass: ['sbs', 'eighth'], pad: 'organ', drum: 'epic', calm: { lead: 'str', comp: 'harp', bpm: 72 },
    A: ['d5:2.5 e5:.5 f5:1 a5:4 | bb5:2 a5:1 g5:1 f5:2 d5:2 | e5:2.5 f5:.5 g5:1 c6:4 | a5:6 -:2 | d5:2.5 e5:.5 f5:1 a5:2 d6:2 | f6:3 d6:1 bb5:4 | g5:2 bb5:2 d6:2 c6:1 bb5:1 | a5:3 c#6:1 e6:3 -:1', 'Dm Bb C Dm Dm Bb Gm A'],
    B: ['c6:3 a5:1 f5:2 c6:2 | g5:3 e5:1 c5:4 | d6:3 bb5:1 g5:2 bb5:2 | a5:3 f5:1 d5:4 | f6:3 d6:1 bb5:2 d6:2 | c6:3 a5:1 f5:4 | g5:1 a5:1 bb5:1 d6:1 g6:2 f6:2 | e6:3 c#6:1 a5:3 -:1', 'F C Gm Dm Bb F Gm A'] },
  pingpong: { lead: 'sha3', dbl: ['fue', 0], comp: ['koto', 'oom'], bass: ['bass', 'root5'], drum: 'wa', calm: { lead: 'koto', comp: 'koto', bpm: 80 },
    A: ['a5:1 -:1 a5:1 b5:1 a5:1 f#5:1 e5:1 d5:1 | e5:1 f#5:1 d5:1 b4:1 a4:4 | b4:1 -:1 b4:1 d5:1 e5:1 f#5:1 e5:1 d5:1 | f#5:1 a5:1 f#5:1 e5:1 f#5:4 | b5:1 -:1 b5:1 a5:1 f#5:1 e5:1 d5:1 b4:1 | e5:1 f#5:1 e5:1 d5:1 b4:4 | a4:1 b4:1 d5:1 e5:1 f#5:1 e5:1 a5:2 | d5:3 -:1 d5:1 -:3', 'D D G D Bm Em A D'],
    B: ['b5:2 d6:2 b5:2 d5:2 | e5:2 a5:2 e5:4 | f#5:1 a5:1 b5:1 a5:1 f#5:2 d5:2 | b4:1 d5:1 e5:1 d5:1 f#5:4 | b5:1 b5:1 d6:1 b5:1 a5:1 b5:1 d6:2 | e6:2 b5:1 a5:1 e5:4 | f#5:1 e5:1 d5:1 e5:1 f#5:1 a5:1 b5:1 a5:1 | d5:1 -:1 d5:1 -:1 d5:2 -:2', 'G A D Bm G A D D'] },
  pose: { lead: 'str', dbl: ['brass', -12], comp: ['clav', 'funk'], bass: ['bass', 'octave'], pad: 'ep', drum: 'disco', calm: { lead: 'ep', comp: 'ep', bpm: 80 },
    A: ['e5:1 a5:1 -:.5 a5:.5 b5:1 c6:1.5 b5:1.5 a5:1 | f5:1 a5:1 -:.5 a5:.5 g5:1 f5:1.5 e5:1.5 d5:1 | d5:1 g5:1 -:.5 g5:.5 a5:1 b5:1.5 a5:1.5 g5:1 | e5:3 g5:1 c6:4 | c6:1 a5:1 -:.5 a5:.5 g5:1 f5:1.5 g5:1.5 a5:1 | d6:1 a5:1 -:.5 a5:.5 b5:1 d6:1.5 c6:1.5 a5:1 | g#5:2 b5:2 d6:2 e6:2 | a5:5 -:3', 'Am Dm G C F Dm E7 Am'],
    B: ['a5:1.5 c6:1.5 f6:1 e6:2 c6:2 | b5:1.5 d6:1.5 g6:1 f6:2 d6:2 | e6:1.5 b5:1.5 g5:1 b5:2 e6:2 | c6:3 b5:1 a5:4 | a5:1.5 c6:1.5 f6:1 e6:2 c6:2 | d6:1.5 b5:1.5 g5:1 b5:2 d6:2 | c6:1 b5:1 a5:1 e5:1 a5:1 c6:1 e6:2 | a5:1 -:1 a5:1 -:1 a5:2 -:2', 'F G Em Am F G Am Am'] },
  prism: { lead: 'sq', dbl: ['syn', -12], comp: ['ep', 'pump'], bass: ['sbs', 'eighth'], pad: 'str', drum: 'retro', calm: { lead: 'ep', comp: 'ep', bpm: 78 },
    A: ['e6:3 d6:1 c6:2 a5:2 | g5:2 c6:2 e6:4 | f6:3 e6:1 c6:2 a5:2 | d6:2 b5:2 g5:4 | e6:3 d6:1 c6:2 e6:2 | g6:3 e6:1 c6:4 | a5:2 c6:2 f6:2 e6:1 c6:1 | b5:3 g#5:1 e5:3 -:1', 'Am C F G Am C F E'],
    B: ['a5:1 d6:1 f6:1 d6:1 a5:2 f5:2 | b5:1 d6:1 g6:1 d6:1 b5:4 | g5:1 c6:1 e6:1 c6:1 g5:2 e5:2 | a5:1 c6:1 e6:1 c6:1 a5:4 | a5:1 d6:1 f6:1 a6:1 f6:2 d6:2 | g6:2 f6:1 d6:1 b5:4 | e6:2 d6:1 b5:1 g#5:2 b5:2 | e6:6 -:2', 'Dm G C Am Dm G E E'] },
  punch: { lead: 'brass', sh: 0, dbl: ['organ', 0], comp: ['clav', 'funk'], bass: ['bass', 'synco'], drum: 'funk', calm: { lead: 'ep', comp: 'ep', bpm: 84 },
    A: ['g5:.5 -:.5 g5:.5 bb5:.5 -:.5 c6:.5 bb5:1 g5:1 f5:1 g5:2 | -:1 g5:.5 bb5:.5 c6:1 d6:1 bb5:2 g5:2 | c6:.5 -:.5 c6:.5 e6:.5 -:.5 c6:.5 bb5:1 g5:1 bb5:1 c6:2 | -:1 d6:.5 c6:.5 bb5:1 g5:1 g5:4 | g5:1.5 bb5:1.5 eb6:1 d6:1 bb5:1 g5:2 | a5:1.5 c6:1.5 f6:1 eb6:1 c6:1 a5:2 | d6:.5 d6:.5 -:.5 d6:.5 c6:1 bb5:1 g5:1 f5:1 g5:2 | f#5:1 a5:1 c6:1 d6:1 f#6:2 -:2', 'Gm Gm C7 Gm Eb F Gm D7'],
    B: ['eb6:3 d6:1 c6:2 g5:2 | a5:3 c6:1 f5:4 | d6:3 c6:1 bb5:2 f5:2 | g5:3 bb5:1 eb6:4 | c6:1 eb6:1 g6:1 eb6:1 c6:2 eb6:2 | d6:2 c6:1 a5:1 f#5:2 a5:2 | g5:.5 g5:.5 -:.5 bb5:.5 c6:1 d6:1 bb5:1 c6:1 d6:2 | g6:1 -:1 g5:1 -:1 g5:2 -:2', 'Cm F Bb Eb Cm D7 Gm Gm'] },
  star: { lead: 'ep', dbl: ['glock', 0], comp: ['harp', 'arp'], bass: ['bass', 'long'], pad: 'str', drum: 'soft', calm: { lead: 'glock', comp: 'harp', bpm: 64 },
    A: ['e5:2 a5:2 c#6:3 b5:1 | g#5:6 e5:2 | f#5:2 a5:2 d6:3 c#6:1 | a5:6 -:2 | a5:2 c#6:2 f#6:3 e6:1 | d6:3 c#6:1 b5:4 | b5:2 c#6:1 d6:1 e6:2 b5:2 | g#5:6 -:2', 'A C#m D A F#m Bm E E'],
    B: ['f#6:3 e6:1 d6:2 a5:2 | e6:3 d6:1 b5:4 | c#6:2 e6:2 g#5:2 c#6:2 | a5:6 -:2 | d6:2 f#6:2 a6:3 f#6:1 | g#6:2 e6:1 d6:1 b5:4 | c#6:2 b5:1 a5:1 e5:2 a5:2 | a5:6 -:2', 'D E C#m F#m D E A A'] },
  toss: { lead: 'fue', dbl: ['mar', 0], comp: ['sha3', 'oom'], bass: ['bass', 'root5'], drum: 'matsuri', calm: { lead: 'mar', comp: 'koto', bpm: 84 },
    A: ['g5:1 a5:.5 g5:.5 e5:1 g5:1 c6:2 a5:1 g5:1 | e5:1 g5:.5 e5:.5 d5:1 c5:1 a4:4 | c5:1 d5:1 f5:1 a5:1 c6:2 a5:2 | g5:1 a5:1 g5:1 d5:1 g5:4 | g5:1 a5:.5 g5:.5 e5:1 g5:1 c6:2 d6:1 c6:1 | a5:1 c6:.5 a5:.5 g5:1 e5:1 a5:4 | d5:1 f5:1 a5:1 f5:1 g5:1 b5:1 d6:2 | c6:3 g5:1 c6:2 -:2', 'C Am F G C Am Dm/G C'],
    B: ['a5:2 c6:1 a5:1 f5:2 a5:2 | b5:2 d6:1 b5:1 g5:4 | e5:1 g5:1 b5:1 g5:1 e5:2 b5:2 | c6:2 a5:1 e5:1 a5:4 | a5:1 c6:1 a5:1 f5:1 c6:2 a5:2 | b5:1 d6:1 b5:1 g5:1 d6:2 f6:2 | e6:1 d6:1 c6:1 g5:1 e5:1 g5:1 c6:2 | c6:1 -:1 c6:1 -:1 c6:2 -:2', 'F G Em Am F G C C'] },
};

// 太鼓の型：盛り上がり 0 / 1 / 2〜3 / FEVER の 4 段階。1 文字 = 16 分音符
const DR = {
  march: ['kick x.......x....... hat ....x.......x...', 'kick x.......x....... snare ....x.......x.xx hat x...x...x...x...', 'kick x.......x.x..... snare ....x..x....x.xx hat x.x.x.x.x.x.x.x. tamb ....x.......x...', 'kick x...x...x...x... snare ..x.x..x..x.x.xx tamb x.x.x.x.x.x.x.x. clap ....x.......x...'],
  stadium: ['kick x.....x.x....... clap ....x.......x...', 'kick x.x.....x.x..... clap ....x.......x... hat x...x...x...x...', 'kick x.x.....x.x...x. snare ....x.......x... clap ....x.......x... hat x.x.x.x.x.x.x.x.', 'kick x.x...x.x.x...x. snare ....x.......x..x clap ....x.......x... ohat ..x...x...x...x. tamb x.x.x.x.x.x.x.x.'],
  light: ['sha x...x...x...x...', 'kick x.........x..... sha x.x.x.x.x.x.x.x. conga ......x.......x.', 'kick x.....x...x..... conga ....x..x....x.xx sha x.x.x.x.x.x.x.x. clap ............x...', 'kick x...x...x...x... conga ..xx..x...xx..x. tamb ..x...x...x...x. clap ....x.......x...'],
  tense: ['hat x...x...x...x...', 'kick x.......x....... hat x.x.x.x.x.x.x.x.', 'kick x.....x.x.....x. tom ....x.......x.x. hat xxx.xxx.xxx.xxx.', 'kick x..x..x.x..x..x. snare ....x.......x... hat xxxxxxxxxxxxxxxx'],
  country: ['tamb ....x.......x...', 'kick x.......x....... snare ..x...x...x...x.', 'kick x.......x....... snare ..x.x.x...x.x.xx tamb ....x.......x...', 'kick x...x...x...x... snare ..x.x.x...x.x.xx clap ....x.......x... tamb x.x.x.x.x.x.x.x.'],
  dance: ['kick x.......x....... hat ..x...x...x...x.', 'kick x...x...x...x... hat ..x...x...x...x.', 'kick x...x...x...x... clap ....x.......x... ohat ..x...x...x...x. hat x..xx..xx..xx..x', 'kick x...x...x...x... clap ....x.......x..x ohat ..x...x...x...x. hat xxxxxxxxxxxxxxxx snare ....x.......x.xx'],
  rock: ['kick x.......x....... snare ....x.......x...', 'kick x.......x.x..... snare ....x.......x... hat x.x.x.x.x.x.x.x.', 'kick x..x....x.x...x. snare ....x.......x... hat x.x.x.x.x.x.x.x. clap ....x.......x...', 'kick x..x..x.x.x...x. snare ....x..x....x.xx ohat x.x.x.x.x.x.x.x.'],
  soft: ['suzu x...............', 'kick x............... sha ....x.......x... suzu x...............', 'kick x.........x..... sha ..x.x.x...x.x.x. suzu x.......x....... conga ............x.x.', 'kick x...x...x...x... sha x.x.x.x.x.x.x.x. clap ....x.......x... tamb ..x...x...x...x.'],
  epic: ['timp x...............', 'timp x.......x..x.... snare ..............xx', 'timp x.......x..x.... tom ....x..x....x.xx snare x..xx..xx..xx.xx', 'timp x...x...x...x... kick x..x..x.x..x..x. snare x..xx..xx..xx.xx tom ....x.......x...'],
  wa: ['ka ....x.......x...', 'don x.........x..... ka ....x.......x... shime ......x.......x.', 'don x.....x...x..... shime ....x.......x.xx ka ..x.......x.....', 'don x..x..x.x..x..x. shime ..x.x.xx..x.x.xx chi x.xxx.xxx.xxx.xx'],
  disco: ['kick x...x...x...x...', 'kick x...x...x...x... ohat ..x...x...x...x.', 'kick x...x...x...x... ohat ..x...x...x...x. clap ....x.......x... hat x..xx..xx..xx..x', 'kick x...x...x...x... ohat ..x...x...x...x. clap ....x.......x... snare ....x.......x.xx cow x..x..x...x.x...'],
  retro: ['kick x.......x....... snare ....x.......x...', 'kick x.......x.x..... snare ....x.......x... hat x.x.x.x.x.x.x.x.', 'kick x...x...x...x... snare ....x.......x... hat x.xxx.xxx.xxx.xx tom ..............xx', 'kick x...x...x...x... snare ....x.......x... clap ....x.......x... ohat ..x...x...x...x. tom ......x.......xx'],
  funk: ['kick x.........x..... clap ....x.......x...', 'kick x..x......x..... snare ....x.......x... hat x.x.x.x.x.x.x.x.', 'kick x..x......x..x.. snare ....x..x.x..x... hat xxxxxxxxxxxxxxxx clap ....x.......x...', 'kick x..x..x...x..x.. snare ....x..x.x..x..x hat xxxxxxxxxxxxxxxx clap ....x.......x... cow x...x...x...x...'],
  matsuri: ['don x.....x...x..... ka ....x.......x...', 'don x.....x...x..... shime ....x.......x... chi ..x...x...x...x.', 'don x.....x...x...x. shime ....x..x....x.xx chi x.xxx.xxx.xxx.xx', 'don x..xx...x.xxx.x. shime ..x...x...x...xx chan x...x...x...x... chi ..xx..xx..xx..xx'],
};
const FILL = { wa: 'don ....x.x.x.x.xxxx', matsuri: 'don ....x.x.x.x.xxxx', epic: 'tom ....x.x.x.xxxxxx', soft: 'suzu ........x...x...', light: 'conga ....x.x.x.xxxxxx' };
// それぞれの大きさ（楽器ごとの差は loadBank の倍率でそろえてある）
export const LV = { lead: 1, dbl: 0.42, comp: 0.36, bass: 0.62, pad: 0.13, kick: 0.72, snare: 0.36, hat: 0.13, ohat: 0.14, clap: 0.30, crash: 0.24, tom: 0.45, timp: 0.6, tamb: 0.15, cow: 0.12, conga: 0.3, sha: 0.16, suzu: 0.14, don: 0.72, ka: 0.22, shime: 0.3, chan: 0.2, chi: 0.15 };
const SUS = new Set(['str', 'organ', 'brass', 'acc', 'fue', 'syn', 'sq', 'dist']);
const PAN = { lead: 0, dbl: -0.28, comp: 0.36, bass: 0, pad: 0, hat: 0.3, ohat: 0.3, tamb: -0.4, sha: -0.4, conga: -0.3, cow: 0.35, chi: 0.35, chan: 0.35, ka: -0.3, suzu: -0.35, tom: -0.2, shime: 0.2 };

// ===== 譜面の読み取り =====
const NM = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, midi = (s) => NM[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12 * (+s.at(-1) + 1);
const line = (s) => { let t = 0; const o = {}; for (const w of s.trim().split(/[\s|]+/)) { const [n, d] = w.split(':'); if (n !== '-') o[t * 2] = [midi(n), +d]; t += +d; } return { at: o, bars: t / 8 }; };
const QU = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], dim: [0, 3, 6] };
const chord = (c) => { const m = /^([A-G])([#b]?)(.*)$/.exec(c), r = (NM[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12, q = QU[m[3]]; const v = q.map((x) => 55 + ((r + x - 55) % 12 + 12) % 12).sort((a, b) => a - b); return { r, q, v, bass: 33 + ((r - 33) % 12 + 12) % 12 }; };
const drums = (s) => { const w = s.split(' '), o = []; for (let i = 0; i < w.length; i += 2) o.push([w[i], w[i + 1]]); return o; };
export function parse(name) { const s = SONGS[name], o = { ...s, S: {}, dr: DR[s.drum].map(drums), fill: drums(FILL[s.drum] || 'tom ....x.x.x.x.x.xx snare ........x.xxxxxx') }; for (const k of ['A', 'B']) { const l = line(s[k][0]); o.S[k] = { ...l, ch: s[k][1].split(' ').map((c) => c.split('/').map(chord)) }; } return o; }
const COMP = { // 伴奏の弾き方：16 分の位置 → [和音の何番目か, 長さ（16 分）, 強さ]
  arp: (i) => i % 2 ? null : [[[0], [1], [2], [3], [2], [1], [2], [1]][i / 2], 4, i % 8 ? 0.8 : 1], arp16: (i, lv) => lv < 1 && i % 2 ? null : [[[0, 2, 1, 3][i % 4]], 1.4, i % 4 ? 0.7 : 1], oom: (i) => i % 4 === 2 ? [[0, 1, 2], 1.4, 0.75] : null, pump: (i) => i % 4 === 2 ? [[0, 1, 2], 2.4, 0.7] : null,
  stab: (i) => [0, 3, 6, 10].includes(i) ? [[0, 1, 2], 1.6, 0.7] : null, funk: (i, lv) => [2, 5, 7, 10, 13].includes(i) || (lv > 1 && i === 15) ? [[0, 1, 2], 0.8, 0.65] : null, chug: (i) => i % 2 ? null : [['P'], i === 6 || i === 14 ? 1.8 : 1.2, i % 8 ? 0.6 : 0.85], gallop: (i) => [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15].includes(i) ? [[0, 2], 0.9, i % 4 ? 0.55 : 0.8] : null,
};
const BASS = { root5: (i) => ({ 0: [0, 5], 8: [7, 5] })[i], eighth: (i) => i % 2 ? null : [i === 14 ? 7 : 0, 1.7], octave: (i) => i % 2 ? null : [i % 4 ? 12 : 0, 1.5], synco: (i) => ({ 0: [0, 2.5], 3: [0, 1.5], 6: [12, 1.5], 8: [7, 1.5], 10: [10, 1.5], 12: [0, 1.5], 14: [7, 1.5] })[i], long: (i) => ({ 0: [0, 9], 10: [7, 5] })[i] };

// ===== 演奏 =====
export function needs(P) { // 必要な楽器と音の高さ（3 半音おきに作り、間は速さを変えて鳴らす）
  const N = {}, want = (k, lo, hi) => { const q = N[k] ||= [lo, hi]; q[0] = Math.min(q[0], lo); q[1] = Math.max(q[1], hi); }; let a = 127, b = 0; for (const k of ['A', 'B']) for (const p in P.S[k].at) { a = Math.min(a, P.S[k].at[p][0]); b = Math.max(b, P.S[k].at[p][0]); }
  want(P.lead, a + (P.sh || 0), b + (P.sh || 0)); want(P.dbl[0], a + P.dbl[1], b + P.dbl[1]); want(P.comp[0], P.comp[1] === 'chug' ? 40 : 55, P.comp[1] === 'chug' ? 58 : 78); if (P.pad) want(P.pad, 55, 67); want(P.bass[0], 33, 56); want(P.calm.lead, a, b); want(P.calm.comp, 55, 78); want('bass', 33, 56);
  const l = []; for (const k in N) for (let n = N[k][0]; n < N[k][1] + 2; n += 3) l.push([k, n]); const d = new Set(['crash']); for (const t of [...P.dr, P.fill]) for (const [k] of t) d.add(k); for (const k of d) l.push([k, 0]); return l;
}
export function makeSong(name) {
  const P = parse(name); let ac = null, dest = null, bank = null, buses = {}, calm = null; const M = { log: null, P, get ready() { return !!bank; }, get calming() { return !!calm; } };
  M.load = () => M.loading ||= loadBank(needs(P)).then((b) => (bank = b)); M.attach = (a, d) => { ac = a; dest = d; buses = {}; }; M.bus = (k) => bus('play', k);
  const bus = (g, k) => { const B = buses[g] ||= { out: (() => { const o = ac.createGain(); o.gain.value = g === 'calm' ? 0.8 : 0.85; o.connect(dest); return o; })() }; return B[k] ||= (() => { const n = ac.createGain(), p = ac.createStereoPanner?.(); n.gain.value = LV[k] * (P.mix?.[k] ?? 1); if (p) { p.pan.value = PAN[k] || 0; n.connect(p).connect(B.out); } else n.connect(B.out); return n; })(); };
  function play(g, role, k, n, t, dur, v) {
    const b = bank[k]; if (!b) return; let e = b[0]; if (n) for (const q of b) if (Math.abs(q[0] - n) < Math.abs(e[0] - n)) e = q; const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = e[1]; if (n) s.playbackRate.value = 2 ** ((n - e[0]) / 12); v *= e[2] * (role === 'lead' && (SUS.has(k) || k === 'ep') ? 0.62 : 1); // のびる音は大きく聞こえるので控えめに
    a.gain.setValueAtTime(v, t); if (n) { const d = Math.max(0.05, dur), r = SUS.has(k) ? 0.07 : 0.16; a.gain.setValueAtTime(v, t + d); a.gain.exponentialRampToValueAtTime(0.0005, t + d + r); s.start(t); s.stop(t + d + r + 0.02); } else s.start(t); s.connect(a).connect(bus(g, role)); if (M.log) M.log.push([t, role, k, n, v]);
  }
  const V = (c, i) => i === 3 ? c.v[0] + 12 : c.v[i];
  function six(g, S, bar, i, t, d, lv, last) { // 16 分音符ひとつぶん
    const cs = S.ch[bar], c = cs[i >= 8 && cs[1] ? 1 : 0], m = S.at[bar * 16 + i], chg = i === 0 || (i === 8 && cs[1]);
    if (g === 'calm') { if (m) play(g, 'lead', P.calm.lead, m[0], t, m[1] * d * 2 + 0.25, 0.9); if (i % 4 === 0) play(g, 'comp', P.calm.comp, V(c, [0, 2, 1, 3][i / 4]), t, d * 6, 1); if (chg) { play(g, 'bass', 'bass', c.bass, t, d * (cs[1] ? 7 : 13), 0.6); if (P.pad) for (const n of c.v.slice(0, 3)) play(g, 'pad', P.pad, n, t, d * (cs[1] ? 7.5 : 15.5), 1); } return; }
    if (m) { const L = m[1] * d * 2; play(g, 'lead', P.lead, m[0] + (P.sh || 0), t, L * 0.92, 1); if (lv >= 2) play(g, 'dbl', P.dbl[0], m[0] + P.dbl[1], t, L * 0.9, lv >= 4 ? 1.25 : 1); }
    const q = COMP[P.comp[1]](i, lv); if (q) for (const x of q[0]) { if (x === 'P') { const r = 40 + ((c.r - 40) % 12 + 12) % 12; play(g, 'comp', P.comp[0], r, t, q[1] * d, q[2]); play(g, 'comp', P.comp[0], r + 7, t, q[1] * d, q[2] * 0.7); } else play(g, 'comp', P.comp[0], V(c, x), t, q[1] * d, q[2]); }
    const b = BASS[P.bass[1]](i); if (b) { const x = b[0] === 7 && c.q[2] === 6 ? 6 : b[0] === 10 && !c.q[3] ? 7 : b[0]; play(g, 'bass', P.bass[0], c.bass + x - (c.bass + x > 52 ? 12 : 0), t, b[1] * d, i ? 0.85 : 1); }
    if (chg && P.pad) for (const n of c.v.slice(0, 3)) play(g, 'pad', P.pad, n, t, d * (cs[1] ? 7.8 : 15.8), 1);
    const T = lv >= 4 ? 3 : lv >= 2 ? 2 : lv >= 1 ? 1 : 0, fill = last && T > 0 && i >= 4; for (const [k, p] of P.dr[T]) if (p[i] === 'x' && !(fill && i >= 8 && k !== 'kick' && k !== 'hat')) play(g, k, k, 0, t, 0, i % 4 ? 0.8 : 1); if (fill) for (const [k, p] of P.fill) if (p[i] === 'x') play(g, k, k, 0, t, 0, 0.6 + i * 0.025); if (i === 0 && bar === 0 && T > 1) play(g, 'crash', 'crash', 0, t, 0, 1);
  }
  const at = (n) => { const b = Math.floor(n / 16) % 32, k = b >= 16 && b < 24 ? 'B' : 'A'; return [P.S[k], b % 8, n % 16, b % 8 === 7]; }; // A A B A
  // ゲーム中：8 分音符ごとに呼ばれる。i 通し番号, t 鳴らす時刻, step 8 分の長さ, lv 盛り上がり 0〜4
  M.beat = (i, t, step, lv) => { for (const k of [0, 1]) { const [S, b, s, last] = at(i * 2 + k); six('play', S, b, s, t + k * step / 2, step / 2, lv, last); } };
  // 開始前と結果画面：同じ旋律をゆっくり。on のあいだ毎フレーム呼ぶ
  M.calm = (on) => {
    if (!ac || !bank) return; const now = ac.currentTime; if (!on) { if (calm) { const o = buses.calm?.out; if (o) { o.gain.setTargetAtTime(0, now, 0.12); setTimeout(() => o.disconnect(), 1200); } delete buses.calm; calm = null; } return; }
    if (!calm) calm = { n: 0, next: now + 0.25 }; if (calm.next < now) calm.next = now + 0.05; const d = 15 / P.calm.bpm; while (calm.next < now + 0.3) { const [S, b, s] = at(calm.n++); six('calm', S, b, s, calm.next, d, 0, false); calm.next += d; }
  };
  return M;
}
