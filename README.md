# VR あそび場

GitHub Pages のホーム（https://kiryuk-maker.github.io/）。Quest のブラウザで開いて遊ぶ作品を、ホーム → カテゴリー → 作品 の階層で並べる。

- `catalog.js` … カテゴリーと作品の一覧。作品を足すときはここに追記し、カテゴリーを足すときはフォルダー（`<id>/index.html`、`data-cat="<id>"`）も作る
- `hub.js` / `hub.css` … ホームとカテゴリーのページを描く
- `prism-rally/` … PRISM RALLY 本体（このリポジトリ内）
- `kit/` … ミニゲーム共通部品（`vrkit.js`：VR 開始・両手・頭・立体音響・BGM・演出。`page.css`：説明画面）
- `gate-rush/` `toss/` `echo-hunt/` `punch-pop/` `home-run/` `bow/`（SKY ARCHER） `parry/` `star-link/` `pose/` `egg-catch/` `light-trace/` … VR ミニゲーム。`?bot&debug` で自動プレイし、`__g.run(秒)` で早送りできる
- `/eye-training-vr/` … 目のトレーニング（別リポジトリ kiryuk-maker/eye-training-vr の Pages）
