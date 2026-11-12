# Gaza Sentinel Change — GEE / Codex 開発引き継ぎ

Sentinel-1・Sentinel-2を用い，ガザ地区の侵攻前・2025年1月の停戦後・2026年11月の地表／構造の変化を比較するGoogle Earth Engine（GEE）スクリプトです。

**実行先はGEE Code Editorです。GitHubではコードと仕様を管理し，Codexで開発を進めます。** 最終版の実GEE動作確認はこれから行う段階です。

引き継ぎ日：2026-11-12（日本時間）。本一式の作成時に，既存の解析コードは変更していません。

## ファイル

| パス | 内容 |
| --- | --- |
| `app/gaza_sentinel_three_epochs.js` | GEEへ全文を貼り付けて実行する本体。今後の編集元をこの1ファイルに統一 |
| [AGENTS.md](AGENTS.md) | Codex向けの短い作業指針・レビュー基準 |
| [docs/HANDOFF.md](docs/HANDOFF.md) | 目的，現行仕様，処理構成，出力，既知の限界，移行手順，優先課題 |
| [docs/GEE_ACCEPTANCE.md](docs/GEE_ACCEPTANCE.md) | GEEでの手動確認手順と結果記録欄 |
| [docs/CODEX_START.md](docs/CODEX_START.md) | Codexに渡す最初の指示文 |

## 開発を始める

1. このフォルダの内容を移行先のGitHubリポジトリへ登録します。リポジトリ名の案は `gaza-sentinel-change` です。
2. Codexでそのリポジトリを開くか，GitHub接続済みのCodex Cloudから対象を指定します。具体的な連携手順は引き継ぎ本文にあります。
3. `docs/CODEX_START.md` の指示文を渡します。
4. ローカルで構文を確認し，認証済みのGEE Code Editorで手動確認します。変更はブランチ／PRで追跡します。

GitHubの接続先・リポジトリ作成・初回コミット・PR作成は，本一式の作成時には行っていません。

## 実行

GEEを利用できるGoogle Cloudプロジェクトを選んだうえで，`app/gaza_sentinel_three_epochs.js` の全文を [GEE Code Editor](https://code.earthengine.google.com/) に貼り付け，Runしてください。プライベートAssetは初期設定では不要です。

ローカルで可能な構文確認：

```bash
node --check app/gaza_sentinel_three_epochs.js
```

これは構文チェックです。`ee`・`ui`・`Export`を使うアプリ全体をNode.jsで実行するコマンドではありません。現段階ではnpm依存関係・ビルド・自動テスト・CIは同梱していません。

## 現行の主要仕様

- 左：T0の背景画像。中央：T0→T1。右：T1→T2。比較期間は固定。
- 変化レイヤーの初期値はΔVV。青は減少，赤は増加。
- Sentinel-1は，各時点で同一衛星・軌道の実撮像2回を12日間隔で選定。
- 地図は縮尺に応じた概観表示。数値・GeoTIFFは固定20 mグリッド。
- 数値は「表示範囲を集計」を押したときだけ計算。地図移動・透明度操作では再集計しない。
- 短い文字ボックスの共通ON/OFF，中央・右の変化レイヤーの透明度スライダーを実装。
- T2の「現在」は2026-11-12を基準にした固定設定。日々自動で更新する実装ではない。

変化面積は，2021年の建成地被覆を基準にした探索的な指標です。破壊された建物数や被害の確定値とは区別します。

## 検証状況

引き継ぎ時にNode.js v24.22.1で構文チェックを実行し，終了コード0を確認しました。コピーした本体が直前の配布版と完全一致することもSHA-256で確認しています。最終版の地図描画・オンデマンド集計・エラー解消・Export完走はGEE上で未確認です。実行結果は `docs/GEE_ACCEPTANCE.md` へ記録してください。

本体SHA-256：`6a90624f53275e04342fe5a6c20d43e5b3792116aebd2487f2107521483cc640`

コードの公開ライセンスは未指定です。データの利用条件・クレジットは引き継ぎ本文に記載しています。
