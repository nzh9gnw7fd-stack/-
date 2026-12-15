# home-panel(ホームパネル)

Claude Code の横に表示する「ホーム」パネルの mod です。

- 🔍 **検索**:Google・Bing・DuckDuckGo・Yahoo!・YouTube・Wikipedia・X・Amazon のアイコン。キーワードを入れて Enter を押してからアイコンを押すと検索結果へ、何も入れずに押すとトップページへ飛びます。
- 📱 **アプリ**:Gmail・カレンダー・ドライブ・マップ・YouTube・Spotify・GitHub・Claude(Web版)のアイコン。
- 📰 **ニュース**:日本の Google トレンド急上昇ワードと関連記事を、15分ごとに自動更新します。
- **モチ**:オリジナルキャラ。時間帯であいさつが変わり、「なでる」で反応します。

パネルを閉じたあとは `/home` で開き直せます。

## 使い方

このフォルダを Claude Code のプラグインフォルダとして読み込みます。

```bash
claude --plugin-dir ./claude-mods/home-panel
```

## カスタマイズ

`hooks/register.tsx` の先頭近くにある `ENGINES`(検索エンジン)・`APPS`(アプリ)・`PET_LINES`(モチのセリフ)・`mochiSvg`(モチの見た目)を書き換えてください。

## テスト

```bash
claude plugin test ./claude-mods/home-panel
```
