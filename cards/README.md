# cards/（紹介カードページ）

イベント「見つけよう、次の推し🎙️」の紹介カードページ（静的サイト・ビルド不要）。
find_new_oshi リポジトリの `cards/` に置き、https://find-new-oshi.otobanana.com/cards/ で配信します。

## ファイル
- `index.html` / `styles.css` / `cards.css` / `app.js` … ページ本体（パスはすべて相対）
- `config.js` … イベントURL・並びのランダム化・最初の表示（流れるカード／一覧で見る）
- `cards.js` … 掲載データ（31名）
- `assets/png/<ID>.png` … 保存用のカード画像（1600×800）、`<ID>.webp` は表示用
- `assets/cards/` … カード画像の元（提出画像を縮小したもの）
- `assets/ogp.png` … OGP 画像

検索避けのため `<meta name="robots" content="noindex, nofollow">` を入れています。
作り直しは手元の `新たな推し/紹介カード/`（build_cards.py → render_cards.py）で行います。
