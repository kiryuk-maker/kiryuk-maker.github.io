# あそび場

GitHub Pages のホーム（https://kiryuk-maker.github.io/）。スマホ・PC・Quest のブラウザで開いて遊ぶ作品を、ホーム 1 ページに並べる。「スマホ・PC」と「VR」で切り替え、種類ごとの棚に分ける。

- `catalog.js` … 棚（GROUPS）と作品（ITEMS）の一覧。作品を足すときはここに追記する。並び順はこのファイルの順
- `cast/` … ホームの見出しに並ぶ顔ぶれ（白フチ付きの透過 WebP）。各作品の立ち絵・絵の切り抜きと、`kit/human.js`・`kit/demo.js`・`touge/car.js` のモデルにポーズを付けて描き出したもの。だれをどの大きさで並べるかは `catalog.js` の CAST。作品を足すときは、ITEMS に加えたあと、絵があればここにも足す
- `hub-logo.woff2` … 題字「あそび場」の 4 字だけの書体（Dela Gothic One、SIL OFL 1.1）。サイト名を変えるときは作り直す
- `hub.js` / `hub.css` … ホームを描く。棚は作品の数に合わせて 1 段 2〜4 作に分け、右端に穴があかないようにする。「高負荷版で開く」を入れると、高負荷版がある作品の行き先が `/high-load/` に変わる（端末に記憶）。`browser-games/`・`vr-games/`・`vr-mini/`・`vr-sports/`・`vr-training/` は以前の分類ページで、各ゲームの「戻る」が指しているため、ホームの該当する側へ送るだけのページとして残してある
- `prism-rally/` … PRISM RALLY 本体（このリポジトリ内）
- `kit/` … ミニゲーム共通部品（`vrkit.js`：VR 開始・両手・頭・立体音響・BGM・演出。`gfx.js`：手続き型テクスチャ・一体モデル・水・発光素材・手袋や木などのモデル。`sky.js`：空の焼き付けと環境反射。`audio.js`：残響・環境音・BGM・効果音の合成。`demo.js`：看板の横で操作を見せるお手本の人形。`page.css`：説明画面）。画像・音・3D モデルの素材ファイルは使わず、すべてコードで作っている
- `thumbs/` … 一覧に出す見出し画像（640×360 WebP）
- 読み込みの版番号 `?v=` は、`kit/` や `main.js` を変えたら全ページでそろえて上げる（同じモジュールが別 URL で二重に読み込まれるのを防ぐ）
- `gate-rush/` `toss/` `echo-hunt/` `punch-pop/` `home-run/` `bow/`（SKY ARCHER） `parry/` `star-link/` `pose/` `egg-catch/` `light-trace/` … VR ミニゲーム。`?bot&debug` で自動プレイし、`__g.run(秒)` で早送りできる
- `baseball/` `ping-pong/` `ice-hockey/` … VR スポーツ（相手 5 段階の試合）。選手は `kit/human.js`（モデルは `kit/chara/`。Blender 5.2 + MPFB で生成した人体に、布シミュレーションの服と道具を付けて焼き込んだもの）。名前が `an_` で始まるモデルはアニメ調（2 段の影・輪郭線・描いた顔の表情切りかえ・揺れる髪）。読めないときは `kit/figure.js` の簡単な人形で動く
- `/eye-training-vr/` … 目のトレーニング（別リポジトリ kiryuk-maker/eye-training-vr の Pages）
- `demae/` … スマホ・PC 向け「湯けむり出前ダッシュ」（VR 不要）。街並みと小物は Blender 5.2 で組み、太陽・空・提灯の光を別々に焼き込んで `data/*.bin` に入れたもの（`world.js` が時刻に合わせて混ぜる）。曲は `music.js`（楽器の波形も計算で作る）。主人公は `kit/chara/an_6`
- `yozakura/` … スマホ・PC 向けリズムゲーム「夜桜ステージ」（VR 不要）。`chart.js` が `kit/songs.js` の旋律から譜面を作り、`dance.js` が拍ごとの姿勢、`lane.js` がレーンの描画。舞台は Blender で作って光を焼き込んだ `data/stage.bin`（描画は `demae/world.js` と共通）。主役は `kit/chara/an_7`
- `hyakki/` … スマホ・PC 向け 2D ハクスラ「百鬼くだり」（VR 不要）。`data.js` が敵・装備・技の数値、`map.js` が階層の生成、`game.js` が戦闘、`render.js` が描画。絵は `img/`（画像生成で作成）、`sheets.js` が絵の寸法。`machi.js` が物語（`SCENES`）・村の庄屋／薬師／社・迷宮の合成の壺と店・鍛冶の強化（+15・銘）・裏の「迷い路」。迷宮は `data.js` の `DUNS`（古井戸 50 階で第一部、黄泉の大穴 100 階で第二部、迷い路 99 階）。追加の絵は `img/x/名前.webp` を置くと差し替わる（無ければ仮の絵）。発注の一覧は `hyakki/DOT_ART_REQUEST.md`
- `touge/` … スマホ・PC 向けレース「湯けむり峠グランプリ」（VR 不要）。`track.js` がコースの計算（逆回りも同じデータ）、`sim.js` が走りと相手の運転、`world.js` が景色の描画、`car.js` が車、`fx.js` がけむり・火花・跡、`snd.js` が音。景色と車は Blender で作り、影は `data/lm_*.webp` に焼いてある
- `yuyado/` … スマホ・PC 向けの湯温パズル「妖怪湯宿 ゆけむり大繁盛」（VR 不要、ライブラリなし）。`sim.js` が規則（node でも動く）、`game.js` が画面と入力、`sound.js` が音。企画と絵は GPT、実装は Claude
- `kaikei/` … スマホ・PC 向けノベルゲーム「一万七千四百円、足りない」（VR 不要、ライブラリなし）。`story.js` が本文と分岐、`game.js` が進行と画面、`sound.js` が音。絵と本文の査読は GPT、物語と実装は Claude
- `kotsutsubo/`・`hashi/`・`konoko/` … 同じ町を舞台にしたノベルゲーム「骨壺は三両目」「橋はまだ落ちていない」「この子は町にいません」（結末は各 7）。`story.js` が本文と分岐、`config.js` が人物・結末・曲、`voice.js` が声の一覧（いまは空）。進行・音・骨組みの CSS は `novel/` で共用。前の 2 作は設定で絵柄を手描き風（`img/`）と AI 風（`img_ai/`）に切り替えられる。絵と査読は GPT、物語と実装は Claude
- `rokkan/` … 同じ町のノベルゲーム「六巻目を見ましたか」（結末 6、途中で終わり 3）。作りは上の 3 作と同じで `novel/` を使う。絵は切り絵（`img/`）と AI 風（`img_ai/`）で、AI 風は結末をひとつ見ると選べる（`config.js` の `artLock`）。途中で終わる所は `bads` と `@bad`。`soukan.html` は人物の相関図で、結末を見る前と後で中身が変わる。絵と査読は GPT、物語と実装は Claude
- `juubyou/` … 同じ町のノベルゲーム「十秒だけ、あいています」（結末 13：トゥルー 1・ノーマル 8・バッド 4）。前の 5 作の全員が出る群像劇なので、最後に読むのがよい。作りは同じく `novel/` で、`fx.js` がこの作品だけの音・とまる雪・結末の種類。物語と実装は Claude、絵は GPT。絵柄は 6 通りで、`img/` がもとの絵、`img_kaikei/` などが前の 5 作それぞれの画風で人物・一枚絵・背景を全部描きなおしたもの。ここの結末 1 と、その作品の結末を全部見ると、ひとつずつ選べる（`config.js` の `arts`・`artEnd`）。文字の箱などの着替えは `gafu.css`
- 相関図 … 各作品の `soukan.html`。`novel/soukan.js`・`soukan.css` が共通の仕組みで、人物・関係・飾りと画風は各ページの中に書く（`rokkan/` だけ自前）。**矢印は「〜した」だけに使い、間柄は矢印のない線にする**。結末のあとの図は決まった結末を見ると開き、`?debug` を付けると見ていなくても開く
- `soukan/` … 六作ぜんぶの相関図（路線図）。全 45 の結末を見ると開き、それまでは駅のスタンプ帳。作品と結末の数は `novel/soukan.js` の `MACHI`。`img/` は各作品の絵から切り出した顔。ノベルを足すときは `MACHI` とこのページの `T`・`L` に足す
- 曲 … `kit/songs.js` にゲームごとの譜面、`kit/inst.js` に楽器の波形を作る計算（別スレッドで作る）。音源ファイルは使っていない。`makeAudio({ song: '名前' })` で鳴る
- `resonance-grid/` … スマホ・PC 向け RESONANCE GRID の配布用 Web ビルド（VR 不要）
