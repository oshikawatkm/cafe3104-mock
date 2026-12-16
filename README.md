# cafe3104 レジ（デモ）

Tokyo Bitcoin Base のカフェ「cafe3104」の Lightning レジを、見た目と基本の動きだけ再現したデモです。
HTML、CSS、JavaScript だけで動き、サーバーもビルドも要りません。

**実際の支払いは行われません。** 支払いページの QR は飾りの模様で、ウォレットで読み取っても支払えません。

- 公開ページ：https://oshikawatkm.github.io/cafe3104-mock/
- このレジを作るときに AI に渡した依頼文：https://oshikawatkm.github.io/cafe3104-mock/prompt.txt

## 画面と動き

1. **メニュー**（`index.html`）：商品と数量を選ぶと合計（sats）が出る。「Lightningで払う」で支払いページへ。
2. **支払い**（`pay.html`）：BTCPay Server の支払いページの代わり。金額、QR 風の模様、15 分の期限を表示。「デモで支払う」で支払い済みにして、完了画面へ自動で戻る。
3. **完了**（`done.html`）：支払い済みのときだけ「ご注文ありがとうございました」と注文番号を出す。まだなら「まだ支払いが確認できません」を出し、3 秒ごとに確かめ直す。

注文はブラウザのタブの中（`sessionStorage`）にだけ保存されます。タブを閉じると消えます。

## 本物のレジとの違い

| | 本物 | このデモ |
|---|---|---|
| 金額の計算 | サーバー（Node.js） | ブラウザ（`js/common.js`） |
| 請求書 | BTCPay Server の Greenfield API（regtest） | 作らない |
| 支払いの確認 | BTCPay に状態を問い合わせる | ボタンで支払い済みにする |
| 注文の保存 | BTCPay の invoice | `sessionStorage` |

## 手元で開く

このフォルダで簡単なサーバーを起動して開きます。

```bash
python3 -m http.server 4100
```

`http://localhost:4100` を開きます。

## メニューを変える

`js/common.js` の `MENU` を書き換えます。写真は `images/` に置き、`image` にパスを書きます（なければ雪の結晶の印になります）。

## 公開

GitHub Pages で、`main` ブランチのルートをそのまま公開します（`.nojekyll` で Jekyll の処理を止めています）。
