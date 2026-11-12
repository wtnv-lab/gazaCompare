# ガザ地区 Sentinel-1／Sentinel-2 三時点比較
**Codex・GitHub開発 引き継ぎドキュメント**

**引き継ぎ日：2026年11月12日（日本時間）**  
対象：Google Earth Engine Code Editor用JavaScript  
作成目的：このチャットを参照できないCodex／開発者が，現在の仕様と判断理由を把握し，GitHubで開発を継続できるようにする。

## 1. 現在地と最初に行うこと

本プロジェクトは，ガザ地区について，侵攻前・2025年1月の停戦後・2026年11月の3時点を並べ，Sentinel-1の後方散乱およびSentinel-2の反射率・指数の変化を観察するものです。地図上で比較し，要求された表示範囲を数値化し，ガザ全域のCSV／GeoTIFFを出力します。

**現行版には地図の個別ON/OFFを含むUIと集計処理が実装され，GEEの動作確認を項目別に進めています。** ガザの初期視点とメタデータ再取得は前回検証版で確認済みです。今回のUI変更の検証とは区別し，実測結果は `docs/GEE_ACCEPTANCE.md` を参照してください。

### 1.1 引き継ぐ基準コード

| 項目 | 内容 |
| --- | --- |
| リポジトリ内の編集元 | `app/gaza_sentinel_three_epochs.js` |
| ファイルサイズ | 56,292 bytes，957行 |
| SHA-256 | `6a90624f53275e04342fe5a6c20d43e5b3792116aebd2487f2107521483cc640` |
| 実行方式 | GEE Code Editorへ全文を貼り付けてRun |
| 言語・依存 | 既存コードはES5形式のJavaScript。GEEが提供する `ee`，`ui`，`Export`，`print` を使用 |
| npm／ビルド／自動テスト／CI | 初回一式には同梱なし。引き継ぎ後にSAR感度分析用のPython生成スクリプトと小さなNode.js検証を追加。npm依存・CIはなし |
| 引き継ぎ一式作成時のGitHubリポジトリ／コミット | 移行先は未指定。当時は作成・pushしていない |
| GEE Appの公開 | 未設定。現在の成果物はCode Editor上で動くUI |

初回基準の本体は，直前にユーザーへ配布した「文字ボックス簡略化・ON/OFF・透明度スライダー追加版」と完全一致します。この引き継ぎ一式の作成では，解析コードを変更していません。SHA-256・サイズ・行数は初期スナップショットの識別情報であり，以後の修正後も同じ値になることを求めるものではありません。

**引き継ぎ後の登録状況（2026-11-12）：** [wtnv-lab/gazaCompare](https://github.com/wtnv-lab/gazaCompare)（private）へ，初回スナップショットを `main` のコミット `8d23d52` としてpush済みです。以下の初回移行手順と，一式作成時の未登録という記録は歴史的な状態です。

**前回検証版：** 本体コミットは `abbc4c2`（push済み），本体SHA-256は `7d36485289cb0be424573e251b4356fa757f2904f3542231e83dc69dcb228dfc` です。メタデータ再取得と初期視点を修正した版の識別情報です。現行版には地図の個別ON/OFFと左カラムの簡略化を追加しています。観測選定・分析条件・出力schemaは変更していません。

### 1.2 確認の水準

| 区分 | 確認できていること／できていないこと |
| --- | --- |
| ユーザー側の過去実行 | 旧版でガザの画像を表示。ハンユニス・ガザ市の画像と，メモリ超過・同時集計超過のエラー画面が共有された |
| 引き継ぎ時のローカル確認 | Node.js v24.22.1で `node --check` が終了コード0。表示・解析の分離，集計呼び出し，UI状態保持，出力schemaを静的に確認 |
| 本一式の確認 | コピーした本体のハッシュ一致，文書とコードの照合 |
| 前回検証版のローカル確認 | Node.js v24.22.2で `node --check`，Gitで `git diff --check` が成功 |
| 前回検証版のGEE確認 | 3画面のガザ初期中心，メタデータ2回取得・ボタン復帰・結果非重複，全域CSV 3件／GeoTIFF 1件の完了，統計CSV数値とGeoTIFFヘッダを確認。補助CSVのS2用列欠落は未解決。メタデータ失敗時の復帰は未確認 |
| 今回のUI変更の確認 | 構文・差分チェック成功。GEEで全7表示組合せ・最低1枚・視点と設定の保持・T2単独からの集計・再Runの初期状態を確認。対象ハッシュと未確認点は `docs/GEE_ACCEPTANCE.md` §8に記録。Exportは今回再実行していない |
| 科学的検証 | 高解像度画像・独立した被害資料との精度検証，閾値較正，不確かさ評価は未実施 |

本体コメントには，先行作業でローカルの日付選定ケースも確認した旨があります。ただし，そのテストファイルは今回の引き継ぎ一式に含まれません。本書は，現在再実行できる検査と，過去の作業記録を区別しています。構文チェックは，GEE API適合性・ES5互換性・実データ処理の成功を保証しません。

引き継ぎ後，初回スナップショットを新規GEEタブへ全文貼付してRunし，初期視点が北米・ズーム4になることと，メタデータ取得成功後にボタンが消えることを再現しました。前回検証版では各 `ui.Map` の生成時に中心（経度34.40，緯度31.42，ズーム10）を指定し，3画面のガザ初期中心をGEEの地図リンクとスクリーンショットで確認しました。さらに，Code Editorの再Runでは中心がリセットされることがあったため，初期メタデータ取得コールバックの入口で一度だけ中心を再適用し，再Run後の復帰も確認しました。起動中に視点を移動した場合は初期確認の完了時にガザへ戻ります。以後のpan/zoomや表示操作ではガザへの再中心化は行いません。現行版の地図ON/OFFでは操作直前の視点を再適用します。前回検証版ではメタデータを2回取得し，取得中の無効化・完了後の再有効化と，結果見出しが1件のまま重複しないことを確認しました。失敗経路は未確認です。実行条件と項目別の結果は `docs/GEE_ACCEPTANCE.md` に記録します。

## 2. ユーザーと合意した仕様

### 2.1 画面と操作

| 項目 | 現行仕様 |
| --- | --- |
| 画面構成 | T0／T1／T2を個別ON/OFFし，表示数に応じて3分割・2分割・分割なしに展開。初期は全ON，表示順はT0→T1→T2，最後の1枚はOFF不可。表示中の地図の位置・ズームを連動 |
| 初期視点 | 3画面ともガザ地区。経度34.40，緯度31.42，ズーム10を地図生成時に指定 |
| 背景の初期値 | S2自然色RGB |
| 変化の初期値 | ΔVV。減少＝青，増加＝赤，−6～＋6 dBの連続色 |
| 比較期間 | T0は背景画像。T1の比較はT0→T1，T2の比較はT1→T2に固定し，表示位置や他の時点のON/OFFには依存しない。期間選択プルダウンは削除済み |
| 変化種類の選択 | 変化候補，ΔVV，ΔNDVI，共通観測範囲，なし |
| 左カラム | 主要操作・凡例・取得結果を表示し，撮像・品質情報と集計を折りたたむ。細かい科学的留保はUIから除き，文書とコードコメントに保持 |
| 地図内の文字 | 時点・比較・SAR実撮像日・S2期間の3～4行。時刻・ミリ秒・日差の反復を省略 |
| 文字のON/OFF | 「地図内の情報を表示」で全時点を一括切替。初期ON。非表示地図にも適用し，再表示後も保持 |
| 透明度 | T1・T2の変化レイヤーに共通。0～100%，1%刻み，初期15%＝不透明度0.85 |
| 透明度の向き | 0%＝不透明，100%＝完全に透明。背景・灰色欠測・境界線には適用しない |
| 透明度の対象 | ΔVV・ΔNDVI・変化候補。「なし」「共通観測範囲」ではスライダーを無効化 |
| 状態保持 | 背景／変化種類を切り替えても透明度と文字ON/OFFを保持。地図ON/OFFでは既存の地図・レイヤー・視点を保持 |
| 数値化 | 「表示範囲を集計」を押した時点の表示中の先頭地図の範囲だけを計算。pan/zoom・地図ON/OFF・透明度操作では再集計しない |
| 詳細メタデータ | 「撮像・品質情報を取得」を押して取得 |
| 出力 | 全域CSVと全域GeoTIFFのタスクをボタンで作り，TasksのRunで実行 |

「変化レイヤーをT1→T2に固定」は**T2地図の比較期間**についての決定です。T1地図はT0→T1のままです。例えばT0をOFFにしてT1・T2だけを表示しても，比較期間は変わりません。変化種類を選ぶプルダウンは残っています。

地図ON/OFFでは表示対象の既存 `ui.Map` を `mapRow.widgets().reset()` へ渡します。中心・ズームは `onChangeBounds` が返すクライアント値（`lon`／`lat`／`zoom`）として保存し，配置変更後に再適用します。配置変更中はLinkerを一時解除し，表示中の地図だけを再登録します。この操作から `draw()`，`evaluate`，`getInfo`，数値集計は呼びません。非表示にした時点も3時点共通有効範囲の解析からは除外しません。

### 2.2 解釈の範囲

出力は探索的な地表・構造の変化指標です。被害建物数，被害確率，変化の原因や発生日を確定する実装ではありません。ΔVVが正ならVV後方散乱増加，負なら減少です。

ユーザーはハンユニス等について「赤＝破壊による粗面化，青＝片付け・整地」という仮説を示しました。これは光学画像等と照合する解釈候補として扱います。建物倒壊による二重反射の減少もあるため，青を復旧確定へ置き換えません。白に近い色は差が小さいことを示し，無被害の判定ではありません。GRDの強度変化を用いる本体には，SLC位相やコヒーレンスの計算はありません。[R7]

## 3. 三時点・設定・データ

### 3.1 固定された観測基準

解析上の日時はすべてUTC，S2期間は開始を含み終了を含まない `[start, end)` です。文書の日付や開発作業の記録時刻と混同しないでください。

| 時点 | S1候補衛星 | S1基準と選定方向 | S2合成期間（UTC） |
| --- | --- | --- | --- |
| T0 侵攻前 | A | `2023-10-07T00:00:00Z` より前 | `2023-09-13T00:00:00Z` ～ `2023-10-07T00:00:00Z` 未満 |
| T1 2025年1月の停戦後 | A | `2025-01-19T09:15:00Z` 以降 | `2025-01-19T09:15:00Z` ～ `2025-02-12T09:15:00Z` 未満 |
| T2 2026年11月 | D，Cを別々に検討 | `2026-11-12T00:00:00Z` より前 | `2026-10-19T00:00:00Z` ～ `2026-11-12T00:00:00Z` 未満 |

T1は，OCHAが報告した**2025年1月19日11:15（ガザ現地時刻）の停戦発効**を基準に設定しています。09:15 UTCに換算してコードへ保持しています。[R1]

T1は停戦の瞬間の単一画像ではなく，停戦以降の最寄りSAR撮像と12日後の撮像を合成します。S2も24日間の合成です。T1→T2全体を「復旧のみの期間」とは扱いません。

**「現在」は自動追随しません。** T2を更新するときは，`s1Anchor`とS2の`start/end`を別々に更新し，選択された実撮像日・衛星・軌道を改めて記録します。

ユーザーが共有した旧版の画面に表示されていたSARペアは，T0＝2023-09-19／10-01（A），T1＝2025-01-23／02-04（A），T2＝2026-10-28／11-09（D）です。これは比較の参考記録であり，最終版を今回GEEで再実行して確認した結果ではありません。コードはこの日付を直書きせず，実メタデータから選びます。

### 3.2 主なCFG

| キー | 値 | 意味 |
| --- | --- | --- |
| `roiAsset` | 空文字 | 既定のガザ境界を使用。指定時はFeatureCollectionのAssetへ切替 |
| `crs` / `scale` | `EPSG:32636` / `20` | 解析・出力のグリッド |
| `s1Pass` | `DESCENDING` | 全時点のSAR観測方向 |
| `s1RelativeOrbit` | `null` | 3時点で成立する共通相対軌道を自動選択 |
| `s1RepeatDays` / `s1PairSize` | `12` / `2` | ペアの間隔／撮像回数 |
| `repeatToleranceMinutes` | `10` | 12日差の許容幅±10分 |
| `maxAnchorOffsetDays` | `12` | 基準と最寄り撮像の距離。実装の比較には10分の許容差も加算 |
| `s1SearchCycles` | `3` | 基準の片側36日間のメタデータを検索 |
| `minS1Days` | `2` | 画素ごとのSAR有効撮像日数 |
| `minS2Days` / `minS2DisplayDays` | `2` / `1` | 光学解析とRGB/SWIR表示の最低日数 |
| `cloudScoreThreshold` | `0.65` | Cloud Score+の `cs` 閾値 |
| `changeThresholdDb` | `3` | 変化候補レイヤーと符号付きVV面積の主閾値 |
| `sensitivityThresholdsDb` | `[2, 3, 4]` | VV/VH候補面積の感度分析閾値 |
| `ndviBaselineThreshold` | `0.30` | 基準植生に求めるT0 NDVI |
| `ndviDeclineThreshold` | `0.20` | NDVI低下量の閾値 |
| `exportFolder` | `Gaza_Sentinel_ThreeEpochs` | Driveの出力フォルダ |

グリッド変換は `[20, 0, 0, 0, -20, 0]`。単なる20mという指定だけでなく，このCRSと原点を共有します。`s1PairSize`と`minS1Days`を2以外にすると初期確認で停止します。他の撮像回数へ一般化した版ではありません。

### 3.3 データセット

| 用途 | GEE ID／条件 | 参照 |
| --- | --- | --- |
| SAR | `COPERNICUS/S1_GRD`。IW，10m画素間隔，VV＋VH，DESCENDING | [カタログ](https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S1_GRD) |
| 光学 | `COPERNICUS/S2_SR_HARMONIZED` | [カタログ](https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S2_SR_HARMONIZED) |
| 光学QA | `GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED` の `cs` | [カタログ](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_CLOUD_SCORE_PLUS_V1_S2_HARMONIZED) |
| 建成地・植生基準 | `ESA/WorldCover/v200` の2021年分類 | [カタログ](https://developers.google.com/earth-engine/datasets/catalog/ESA_WorldCover_v200) |
| 既定境界 | `FAO/GAUL/2015/level0`，`ADM0_NAME == 'Gaza Strip'` | [カタログ](https://developers.google.com/earth-engine/datasets/catalog/FAO_GAUL_2015_level0) |

ROIは境界FeatureCollectionのgeometryです。初期値では個人のAssetを必要としません。境界が取得できない場合は停止し，`CFG.roiAsset`による差し替えができます。

## 4. 処理構成

```mermaid
flowchart TD
    A["設定と画像メタデータ"] --> B["12日ペア・共通軌道の選定"]
    B --> C["各時点の画像を定義"]
    C --> D["地図用の概観表示"]
    C --> E["20 mの解析画像"]
    E -->|集計ボタン| F["押下時範囲・1回の集計"]
    F --> G["数値とグラフ"]
    E -->|出力ボタン| H["全域CSV・GeoTIFFタスク"]
```

`ee`オブジェクトは計算内容を定義し，表示・evaluate・出力要求で評価されます。**オンデマンドとは地域の数値集計の実行条件**です。起動時のメタデータ確認や地図タイルの取得も停止するという意味ではありません。

### 4.1 関数の役割

| 関数／まとまり | 役割 |
| --- | --- |
| `groupS1Acquisitions` | 同一衛星・相対軌道・UTC日のスライスをまとめる |
| `chooseS1Pair` / `chooseS1Plan` | 純粋JavaScriptで12日ペアと3時点共通軌道を選ぶ |
| `s1SearchCollection` / `s1PreflightRecords` | SAR候補を抽出し，選定に必要なID・時刻・衛星・軌道を返す |
| `preflight.evaluate` | ROI件数，SAR候補，S2候補日数を取得し，不成立なら停止 |
| `dailyMosaics` | 同一UTC日を1観測へまとめる |
| `onGrid` / `aggregateToGrid` | 固定20m化，集約，元画素の有効被覆確認 |
| `s1Power` / `s1PowerForMap` | SARの線形化。前者は解析，後者は地図用 |
| `maskS2` / `s2At20` / `ratio` | 光学の雲・品質除去，グリッド化，指数計算 |
| `summarizeEpoch` | 各時点の解析用／表示用画像，日数，QA診断を作る |
| `actualMetadata` / `sourceInventory` | 時点単位のメタデータと元画像一覧 |
| `buildAnalysis` | 比較・重み・UI・出力を構成する |
| `buildStatistics` | 指定領域の多バンド集計を1回の `reduceRegion` にまとめる |
| `draw` / `addChangeLayer` | 地図再描画，変化レイヤー参照と不透明度を保持 |
| `visibleMaps` / `setMapVisibility` | 時点順の表示地図を選び，既存地図・レイヤー・視点を保って1～3枚へ配置変更。表示地図だけをLinkerへ登録 |
| `renderStatistics` | 取得済みのクライアント数値からラベルとチャートを作る |
| `showStatisticsError` | 集計失敗を画面・Consoleへ表示 |

## 5. 観測選定と前処理

### 5.1 SARの実撮像12日ペア

1. 同日スライスは，衛星・相対軌道・UTC日の組でまとめます。代表時刻はその日の最早のスライス時刻です。
2. T0/T2では基準より厳密に前の最寄り撮像を選び，その12日前を探します。T1では基準以降を含む最寄り撮像を選び，その12日後を探します。
3. ペアは同じ衛星・相対軌道で，12日差を±10分で判定します。passは元コレクションで固定済みです。
4. 最寄り撮像の相手がなければ，その衛星・軌道の候補を不成立にします。古い別ペア・6日・24日・別衛星へ暗黙に置換しません。
5. 各時点で成立する共通相対軌道を探し，基準からの距離の合計，衛星候補の優先順位，軌道番号の順に選びます。T2のD優先は距離が同じ場合です。Cが近ければCが選ばれます。
6. 選定後は，採用した `system:index` 一覧で元画像を限定します。検索用36日窓をそのまま合成しません。

「12日」は各時点内の2撮像の間隔です。2023年・2025年・2026年の撮像同士の差を12日の整数倍にそろえる実装ではありません。異なる衛星間の放射較正差は未補正で，較正済みと仮定するフラグも立てません。

SAR値はdBから線形パワーへ戻して2日の平均を求め，最後にdBへ戻します。解析側は20m集約，表示側は元の投影を引き継いだ概観処理です。GEEのGRD入力がdBである点は公式カタログを参照してください。[R2]

### 5.2 Sentinel-2

- QAを `linkCollection` し，`cs >= 0.65` とSCL除外 `0, 1, 3, 8, 9, 10, 11` を適用します。`cs_cdf`へは置換していません。
- B2/B3/B4/B8/B11/B12に0.0001を掛けて反射率化し，6バンドの元の有効マスクも共通化します。
- 同じUTC日のグラニュールをモザイクした後，日別画像から各バンドの中央値を求めます。
- NDVIは `(B8−B4)/(B8+B4)`，MNDWIは `(B3−B11)/(B3+B11)`。反射率中央値から指数を計算し，分母の絶対値が `0.00001` 以下ならマスクします。
- RGB/SWIRの表示だけは有効1日を許し，詳細設定で2日へ切り替えられます。指数・数値解析は2日以上を維持します。
- QAの画像ID不一致は雲とは別に診断します。S2候補画像の撮像日数が2日以上でも，各画素の晴天観測が2日あるとは限りません。

### 5.3 地図と数値の違い

| 項目 | 地図の概観表示 | 数値・GeoTIFF |
| --- | --- | --- |
| 尺度 | 表示縮尺に依存。強制20m再投影を避ける | EPSG:32636・20m固定 |
| SAR | `s1Map` | `s1` |
| 光学 | `rgbDisplay`，`s2MapDisplay`，`ndviMap` 等 | `s2`，`ndvi`，`mndwi` |
| 差分の有効範囲 | 通常は比較する2時点の共通範囲 | 全3時点の共通範囲 |
| 変化候補の建成地 | 元のWorldCover class 50の二値マスク | 20m内のclass 50被覆率による重み |
| ΔVVの対象 | SARが有効な場所。建成地に限定しない | 建成地の被覆率で重み付けして集計 |
| ΔNDVIの対象 | 光学の比較が有効な場所 | 固定した基準植生に限定して集計 |
| RGBの画素間隔 | 元の10mサンプリングを維持 | RGBそのものは出力対象外 |

SARと光学の共通有効範囲は別々に作り，光学の雲欠測でSAR数値を除外しません。解析側の集約では，元画素の有効被覆率が0.999以上のセルを残します。

**地図上の色付き画素を数えた面積と，集計値は厳密には一致しません。** 縮尺だけでなく，有効範囲と基準面積も異なります。概観描画へ解析用の `reproject`／`reduceResolution` を戻すと，既知のメモリ負荷を再導入する可能性があります。[R3]

## 6. 数値化の定義と実行

### 6.1 分母と重み

建成地はWorldCover 2021のclass 50です。20mセルの面積に，セル内の建成地被覆率を掛けます。

`建成地の重み[km²] = pixelArea / 1,000,000 × builtFraction`

- `built_total_km2`：対象領域内の2021年建成地の重みの合計。
- `built_observed_km2`：そのうちSARが3時点すべて有効な重みの合計。
- 候補面積・VV増減面積の割合の分母：`built_observed_km2`。
- `built_observed_pct`：観測できた建成地／建成地総面積×100。

基準植生はWorldCover class 10/20/30/40の割合に，T0の `NDVI > 0.30` を掛けたものです。光学の3時点共通有効範囲を適用した `vegetation_observed_km2` を，NDVI変化の割合・平均の分母に使います。

建成地分類は2021年固定なので，2022年以後の市街地拡大を完全には取り込みません。面積を建物数へ変換する処理もありません。

### 6.2 変化の指標

差分は後の時点から前の時点を引きます。例えば `T1_T2_dVV = T2_VV_db − T1_VV_db` です。

| 指標 | 条件・計算 |
| --- | --- |
| VV/VH変化候補 | `max(abs(ΔVV), abs(ΔVH)) >= threshold_db`。既定は2/3/4dBの感度分析 |
| VV増加 | `ΔVV >= +changeThresholdDb`。既定+3dB以上 |
| VV減少 | `ΔVV <= -changeThresholdDb`。既定−3dB以下 |
| VVしきい値未満 | 観測建成地面積−増加−減少。下限0で丸め誤差を吸収 |
| 平均ΔVV／ΔVH | 観測建成地の重みによるdB差の平均 |
| NDVI低下 | `ΔNDVI <= -0.20` |
| 平均ΔNDVI | 観測植生の重みによる平均 |

「しきい値未満」は無被害の意味ではありません。画面の連続色は±3dBで二値化されていません。

観測分母が0なら，面積指標・割合・平均の該当値をnullとします。観測がある中で該当変化が見つからない0と，欠測のnullを区別します。個別の和でall-maskedのnullを0へ正規化する処理と，最終指標を欠測にする処理は別です。

### 6.3 表示範囲の集計

「表示範囲を集計」を押すと，表示中の先頭地図の `getBounds(true)` からGeoJSONを取得し，ガザ境界との交差を作ります。T0が非表示ならT1，T0・T1が非表示ならT2を使います。**押下時に範囲を固定**するため，その後の地図移動や地図ON/OFFは進行中の計算対象を変えません。固定20mグリッドと3時点共通有効範囲を使う解析条件は表示枚数に依存しません。

`scope_label`には要求時点のUTC時刻付きの対象説明を記録し，範囲のGeoJSONをConsoleへ出します。これは現在，境界座標を自動的にファイル保存する実装ではありません。

ボタンは処理中に無効化し，成功・サーバーエラー・結果描画エラー・同期エラーのいずれでも復帰させます。結果は詳細欄の先頭へ表示します。画面に示すのはT0→T1とT1→T2の主閾値の行で，評価した全行もConsoleに出ます。結果の比較行は地図ON/OFFで変わりません。

### 6.4 集計負荷を抑える構造

`buildStatistics(region, scopeLabel)` は，既定で31バンドを連結し，**1回の `reduceRegion`** で必要な和を得ます。

| バンド群 | 数 |
| --- | --- |
| 建成地総面積・観測建成地・基準植生・観測植生 | 4 |
| 3比較×3候補閾値の面積 | 9 |
| 3比較のNDVI低下面積 | 3 |
| 3比較×ΔVV/ΔVH/ΔNDVIの重み付き和 | 9 |
| 3比較×VV増加/減少面積 | 6 |
| 合計 | 31 |

設定は `Reducer.sum()`，`crs=EPSG:32636`，`crsTransform=GRID`，`tileScale=8`，`maxPixels=1e8`，`bestEffort=false` です。感度分析の閾値を増やすとバンド数も増えます。

クリックごとに統計表を1回だけ `evaluate` し，チャートには取得済みのクライアントDataTableを渡します。統計を再評価する `ui.Chart.feature.byFeature` や，起動時の地域集計は使いません。`draw()`，地図ON/OFF，文字表示切替，透明度操作も数値集計を呼びません。地図描画と地域集計は別の制約として確認します。[R4]

## 7. 出力仕様

書き出しボタンはタスクを作成し，実行はGEE Code EditorのTasksからRunします。両ボタンの対象は**表示範囲ではなくガザ全域**です。保存先はDriveの `Gaza_Sentinel_ThreeEpochs` フォルダです。

### 7.1 統計CSV：`Gaza_change_statistics`

既定で3比較（T0_T1，T1_T2，T0_T2）×3閾値（2，3，4dB）＝9行。以下の57カスタムプロパティを定義します。`selectors`未指定のため，自動付加列や実際の列順は実出力で確認する必要があります。

```text
scope_label
comparison
comparison_label
threshold_db
built_reference_year
built_total_km2
built_observed_km2
built_observed_pct
candidate_km2
candidate_pct_of_observed
mean_dVV_db
mean_dVH_db
vv_signed_threshold_db
vv_increase_km2
vv_decrease_km2
vv_within_threshold_km2
vv_increase_pct_of_observed
vv_decrease_pct_of_observed
vv_within_threshold_pct_of_observed
vegetation_reference_km2
vegetation_observed_km2
vegetation_observed_pct
mean_dNDVI
ndvi_decline_km2
ndvi_decline_pct_of_observed
ndvi_decline_threshold
s2_from_start_utc
s2_from_end_exclusive_utc
s2_to_start_utc
s2_to_end_exclusive_utc
s1_from_platform
s1_to_platform
s1_from_target_utc
s1_to_target_utc
s1_from_acquisition_1_utc
s1_from_acquisition_2_utc
s1_to_acquisition_1_utc
s1_to_acquisition_2_utc
s1_from_pair_gap_days
s1_to_pair_gap_days
s1_from_anchor_offset_days
s1_to_anchor_offset_days
s1_cross_platform
s1_intercalibration_applied
s1_intercalibration_assumed
s1_repeat_days
s1_pair_size
repeat_tolerance_minutes
s1_relative_orbit
s1_pass
min_s1_days
min_s2_days
cloud_score_cs_threshold
grid_crs
grid_scale_m
roi_source
interpretation
```

単位は面積km²，割合0～100%，SAR差dBです。`threshold_db`はVV/VH候補の感度分析閾値，`vv_signed_threshold_db`は符号付きVVの主閾値です。

**符号付きVVの値は，同じ比較の2/3/4dBの各行に，同じ主閾値3dBの値を反復します。3行を合計しないでください。** このCSVは多くの条件を記録しますが，CFGの全キーの完全なスナップショットではありません。再現にはソースのコミットとCFGも残します。

### 7.2 時点メタデータCSV：`Gaza_epoch_metadata`

3時点×2センサーの6行です。基本フィールドは次の16項目です。

```text
sensor, epoch, window_start_utc, window_end_exclusive_utc,
actual_first_utc, actual_last_utc, available_unique_days, source_granules,
relative_orbit, platform, target_anchor_utc,
acquisition_1_utc, acquisition_2_utc, actual_pair_gap_days,
anchor_offset_days, date_note
```

S2には `cs_source_scene_count`，`cs_matched_scene_count`，`cs_unmatched_scene_count`，`cs_unmatched_scene_ids`，`cs_note` を追加します。S2の最初／最後の撮像時刻は期間内の候補画像の時刻であり，各画素に残った晴天観測の時刻ではありません。

上記はソース上のプロパティ定義です。2026-11-12の実出力では，S2用の5列がCSVに含まれない問題を確認しました。未解決事項と実ファイルは `GEE_ACCEPTANCE.md` §7を参照してください。

### 7.3 元画像CSV：`Gaza_source_inventory`

元画像1枚につき1行，次の12カスタムフィールドです。

```text
sensor, epoch, scene_id, acquisition_utc,
window_start_utc, window_end_exclusive_utc, target_anchor_utc,
acquisition_1_utc, acquisition_2_utc, relative_orbit, platform, note
```

SARは採用した2撮像に属するスライス，S2は期間内の候補画像です。S2には雲除去後に有効画素を残さなかった画像も含まれます。各画素への寄与画像を記録した一覧ではありません。

上記はソース上のプロパティ定義です。2026-11-12の実出力では，S2用の `window_start_utc`／`window_end_exclusive_utc` がCSVに含まれない問題を確認しました。撮像ID・件数は確認済みです。詳細は `GEE_ACCEPTANCE.md` §7を参照してください。

### 7.4 GeoTIFF：`Gaza_change_metrics_20m`

全ROI，EPSG:32636，固定20m，Float32，`maxPixels=1e9`，Cloud Optimized GeoTIFF，NoData=-9999です。バンド数は**34＝4＋3時点×6＋3比較×4**です。

| 群 | バンド名 |
| --- | --- |
| 共通4 | `built_fraction_2021`，`vegetation_reference_fraction`，`s1_common_valid`，`s2_common_valid` |
| 各時点6 | `T*_VV_db`，`T*_VH_db`，`T*_NDVI`，`T*_MNDWI`，`T*_s1_valid_days`，`T*_s2_valid_days` |
| 各比較4 | `PAIR_dVV`，`PAIR_dVH`，`PAIR_max_abs_dB`，`PAIR_dNDVI` |

`T*`はT0/T1/T2，`PAIR`はT0_T1/T1_T2/T0_T2です。RGB/SWIR反射率，RGB用10m日数，主閾値の二値候補画像，地図の色・透明度はこのGeoTIFFに含まれません。

### 7.5 0とNoDataの違い

| バンド／値 | 現行実装での扱い |
| --- | --- |
| `T*_s1_valid_days` | 解析用count後に0埋めをしない。完全欠測はマスクのままで，出力時に−9999となり得る |
| `T*_s2_valid_days` | `unmask(0, false)` を行うので，ROI内の有効0日は明示0 |
| `s1_common_valid` / `s2_common_valid` | 0/1に加え，元マスク由来の欠測が−9999として残り得る |
| SAR・指数・差分 | 計算できない画素は−9999。0は有効な数値として意味がある |
| CSVのnull | 観測分母がない等の欠測。0への置き換えで無変化と判断しない |

地図用の日数画像には0埋めがありますが，それをそのままGeoTIFFの解析用日数バンドへ書き出しているわけではありません。将来マスクを0/1へ統一する場合は，出力仕様の変更として記録します。

## 8. これまでの修正と再発を避ける点

| 経緯 | 現行版での対応 | 引き継ぐ判断 |
| --- | --- | --- |
| 実行先の訂正 | Google App EngineではなくGEE Code Editor | 一般的なWebサーバーへ移植する前提にしない |
| Sentinel-1の回帰日数 | 実撮像による同一衛星12日ペアを実装 | 任意の日付範囲の中央値へ安易に戻さない |
| 停戦日の訂正 | 2025年1月19日を採用 | 途中版の2025年10月設定を復活させない |
| T1が灰色になりがち | RGB/SWIR表示を有効1日，解析を2日に分ける | 雲・QA条件を緩めず，無観測を補完しない |
| 左カラムの冗長さ | 主要操作と凡例を残し，細かい科学的留保をUIから除去 | 解釈・限界は文書とコメントに保持し，画面へ細かい留保を再追加しない |
| 表示枚数の切替 | T0／T1／T2を個別ON/OFFし，時点順に1～3枚で展開 | 最後の1枚を残し，既存地図・レイヤー・視点を保持。表示操作で解析条件を変えない |
| 初期表示・比較期間 | ΔVVを初期値にし，T1地図はT0→T1／T2地図はT1→T2に固定 | 画面内の位置で期間を決めず，期間選択UIを戻さない |
| `Too many concurrent aggregations` | 自動集計と重複評価を外し，31バンドを単一の地域集計へ統合 | 画面・チャート・Consoleで同じ統計を再評価しない |
| `Earth Engine memory capacity exceeded` | 強制20m計算を通さない地図用処理を追加 | 地図用と解析用の枝を維持する |
| 画面内の文字が長い | 3～4行へ短縮し，共通ON/OFFを追加 | 詳細時刻はメタデータに残す |
| 変化の濃さを調整したい | 共有の透明度スライダー，既存layerの `setOpacity` を使用 | 操作で数値集計や全レイヤー再描画を行わない |

エラーへの対応は，コード上の負荷要因を減らす実装です。メモリ超過・同時集計数超過の再現条件と現行版の確認結果は `docs/GEE_ACCEPTANCE.md` を参照してください。単に `maxPixels` を増やすことを，タイルメモリや同時集計数への共通の解決策と扱わないでください。[R4]

## 9. 既知の限界・未実装・小さな注意点

### 9.1 研究上の限界

- 閾値2/3/4dBと主閾値3dBは探索的な設定です。被害の正解データで較正していません。
- T0/T1とT2で衛星が異なる可能性があり，衛星間の放射較正差を補正していません。
- 土壌水分・降雨・季節・耕作・入射角の影響を明示的に除去していません。追加のスペックル平滑化も実装していません。
- S2中央値は複数撮像日の合成です。変化が起きた日を特定する時系列モデルではありません。
- 2021年の固定建成地と3時点共通有効範囲に依存するため，ガザ全建物の被害率とは読み替えられません。
- 独立した高解像度画像・UNOSAT等との照合，不確かさ・誤検出の評価は未実施です。

現行コード冒頭の降雨前比較案について，2026-11-12にSAR専用の感度分析をGEEで実行しました。S1D・軌道94・DESCENDINGの10/16＋10/28と10/28＋11/09を，同じ20 m・四時点共通有効範囲で比較しています。全解析域の−3 dB以下の面積は洪水前90.87 km²，現行60.37 km²，建成地に限ると18.83→15.51 km²で，全体の青を洪水による増加で説明する結果ではありません。局所的な影響の因果判定は未確認です。通常アプリの設定は変更せず，実際の撮像・出典・生の結果・再実行手順を [SAR_RAIN_SENSITIVITY.md](SAR_RAIN_SENSITIVITY.md) に記録しました。運用時期・降雨等の外部事実は，研究報告に使う時点で原典を再確認してください。

### 9.2 まだない機能

建物単位の被害分類／棟数，コヒーレンス，衛星間補正，不確かさ区間，日付・軌道のGUI編集，2撮像以外への一般化，表示範囲の結果専用CSV，境界GeoJSONの永続保存，GEE App公開，自動GEE実行，GitHub CI/CDは未実装です。

### 9.3 実装上の注意

- **詳細メタデータのボタンを結果パネルから分離しました。** 成功・失敗時に `metadataResultsPanel` の内容だけを置き換え，`metadataPanel` 内のボタンを残します。GEEで2回の取得，取得中の無効化・完了後の再有効化，結果が重複しないことを確認しました。失敗時のエラー置換とボタン復帰は実装済みですが，GEEでの失敗経路は未確認です。地域の数値集計には影響しません。
- タイトルは日付のみの短縮表示です。T1の開始・終了は09:15 UTCなので，日付だけを精密な期間指定として再利用しないでください。
- `changeThresholdDb`を変更すると符号付きVVの区分と候補レイヤーが変わります。感度分析の行数・31バンドという記述も設定に依存します。
- 全域CSV／GeoTIFFは，画面の透明度や表示範囲とは独立です。画面と同じ画像を保存する機能として説明しないでください。
- 出力ファイルは元画像を同梱しません。データの再取得可能性・QA対応状況はGEE側にも依存します。

## 10. GitHubとCodexへの移行

### 10.1 この一式の構成

| パス | 用途 |
| --- | --- |
| `README.md` | 導入・実行・検証状況の要約 |
| `AGENTS.md` | 作業指針と重要なレビュー基準 |
| `app/gaza_sentinel_three_epochs.js` | 編集・実行の正規ソース |
| `docs/HANDOFF.md` | 本書。現行仕様・設計理由・出力・引き継ぎ事項 |
| `docs/GEE_ACCEPTANCE.md` | GEEでの確認手順と実測記録 |
| `docs/CODEX_START.md` | 初回の指示文 |

これは今回用意した最小構成です。README以外の旧配布TXT／ZIPや途中版JSは編集元として並べず，必要ならリリース成果物として管理します。モジュール分割・ビルドツール導入は，具体的な変更が必要になった段階で検討します。

### 10.2 連携の手順

1. **移行先リポジトリへ登録する。** 名前の案は `gaza-sentinel-change`。ZIPを展開し，フォルダの中身がリポジトリ直下になるように配置します。既存リポジトリへ入れる場合は既存構成に合わせます。移行先・公開範囲・コードライセンスは未指定です。
2. **初期スナップショットを記録する。** 本体のSHA-256と構文を確認し，最初のコミットに現状を保存します。この作業には分析条件の変更を混ぜません。
3. **Codexからリポジトリを扱える状態にする。** ローカル開発ならGitHubのcloneをCodexで開きます。Codex Cloudでは接続済みGitHubの対象リポジトリを指定します。公式の現行手順は，Web／デスクトップで `Work in > Cloud` を選び，再利用する場合は `Create environment` からリポジトリとツールを設定する流れです。[R9][R10]
4. **このコードに合う環境を用意する。** ローカル検査にはNode.jsとGitがあれば足ります。GEE UIの実行にはGEE側のプロジェクトとCode Editorが必要です。Codex環境を保存・Publishする操作は，Codex用の開発環境を確定する手順です。[R5][R10]
5. **初回指示を渡す。** `docs/CODEX_START.md` を使います。Codexはリポジトリの `AGENTS.md` を作業時の指示として読みます。既存のAGENTSがある場合は，その指示と本プロジェクトの条件を整合させます。[R11]
6. **変更をPRで扱う。** 1つの課題に絞って修正し，変更理由・影響・ローカル検査・GEE実行結果／未実施を説明します。GitHubのCodex Code Reviewを設定した場合は，PRコメントの `@codex review` でレビューを依頼できます。自動レビューの利用は任意です。[R12]

公式資料は2026-11-12に確認しました。現行のCloud開発環境と，GitHub／Code Review向けに残るLegacy環境には説明ページの違いがあります。実際に使う画面に合う公式ガイドへ進み，旧版の環境設定を一律に前提としないでください。[R10][R12]

GitHubの権限とGEE実行権限は別です。本体の構文・差分を確認する段階ではGEE認証情報をCodexへ渡す必要はありません。認証付きの自動解析は将来の別実装です。リポジトリに認証情報を格納せず，接続しただけでGEEの実行も検証済みとは扱いません。

### 10.3 実行・反映の流れ

ローカル確認：

```bash
node --check app/gaza_sentinel_three_epochs.js
git diff --check
```

`git diff --check`はGitリポジトリへ登録した後に使います。`node app/gaza_sentinel_three_epochs.js`でアプリ全体を実行する構成ではありません。`ee`・`ui`等のGEE環境を使います。[R5]

GEEへの反映は，対象コミットの `app/gaza_sentinel_three_epochs.js` 全文をCode Editorへ貼り付けてRunします。結果確認時にはコミットSHAと設定を残してください。GitHubの更新からGEEへ自動反映する仕組みは今回の一式にありません。

将来コードを分割する場合は，編集元とGEEへ渡す単一ファイルを明確に分け，生成手順を追加します。画像・CSV・大きなGeoTIFFをソースリポジトリへ直接大量投入する運用は，分析成果物の保存方式を決めてから行います。

## 11. 検証と次の課題

### 11.1 初回の受入確認

詳細手順と記録欄は `docs/GEE_ACCEPTANCE.md` にあります。初回は次の範囲で確認します。

1. 実撮像12日ペアと共通軌道が選ばれ，初期の3画面が描画できる。時点ON/OFFの全7組合せで1～3枚へ展開し，最後の1枚はOFFできない。
2. 全域と都市部への拡大でタイルのメモリエラーが出ない。
3. 文字ON/OFF，透明度0/15/100%，種類切替後の状態保持が動く。地図ON/OFF後も視点・レイヤー・比較期間・文字・透明度を保持する。
4. 有効日数1／2の表示切替で，無観測画素を埋めずにT1のRGBを表示する。
5. 小さな表示範囲の集計が1回で完了し，要求中の範囲固定とボタン復帰が動く。T0非表示時も表示中の先頭地図の範囲を使い，地図ON/OFFだけでは集計しない。
6. 面積・割合の関係と，無観測時のnullを確認する。
7. 全域CSVとGeoTIFFを各種類1回実行し，タスク完了と実出力を確認する。

数値の基本関係は以下です。丸め前の値を使います。

- `VV増加 + VV減少 + VVしきい値未満 ≈ SAR観測建成地面積`
- 観測面積が正なら，その3区分の割合合計は約100%。
- 同じ比較で `候補面積(2dB) >= 候補面積(3dB) >= 候補面積(4dB)`。
- 主閾値3dBで `VV増加 + VV減少 <= VV/VH候補面積 <= 観測建成地面積`。
- 観測分母0なら，割合・平均等はnull/NA。

### 11.2 次の作業候補

| 優先 | 課題 | 完了条件 |
| --- | --- | --- |
| 最初 | 最終版のGEE動作確認 | 描画・画面集計・Exportの実測結果と，失敗時の再現手順が記録される |
| 次 | 再現性の記録を整える | ソースのコミット，CFG，撮像ID，軌道，集計境界と時刻が結果に対応する |
| 必要に応じて | 表示範囲の結果と境界の保存 | 全域出力と混同せず，直前の集計値を再計算せず保存できる |
| 日付更新時 | T2の更新と選定の回帰確認 | SAR基準とS2期間を同時に記録し，実撮像・QA・共通観測範囲を確認する |
| 残る確認 | 詳細メタデータ取得の失敗経路 | 2回取得・成功時のボタン復帰・結果非重複はGEE確認済み。失敗後にもエラーが重複せず，ボタンが復帰することを確認する |
| 研究として継続 | 閾値・衛星間差・季節等の検証 | 独立資料との一致／誤検出と，設定変更に対する感度を示す |

SAR感度分析の追加時に，`node scripts/check_sar_rain_sensitivity.js` で日付選定（欠ペア・±10分境界・異衛星／軌道），異なるcoverageでの共通分母，重み付き閾値・遷移を検査できるようにしました。GEE実行の代替ではありません。検査を広げる場合は，基準の前後，同日スライス，共通軌道の不成立など，変更に直結する小さな固定データを使います。UIの軽微な変更のために大規模なテスト基盤を先行導入する必要はありません。

## 12. Codexへの引き継ぎ文（短縮版）

完全版は `docs/CODEX_START.md` にあります。次の文章だけでも開始できます。

> このGEEプロジェクトを引き継いでください。AGENTS.mdとdocs/HANDOFF.mdを参照し，app/gaza_sentinel_three_epochs.jsを編集元にしてください。まず本体の仕様を維持して構文・文書整合を確認し，docs/GEE_ACCEPTANCE.mdに沿って最終版のGEE動作確認を進めてください。GEEを実行できない場合は未確認と明記してください。12日ペア，地図と20m解析の分離，ボタン押下時だけの数値集計，時点ON/OFFによる1～3枚表示，初期ΔVV・T1のT0→T1／T2のT1→T2，文字ON/OFFと透明度を維持します。具体的な問題があれば1件に絞って修正し，理由・影響・検証結果を記載したPRを用意してください。

## 13. 出典・利用条件

実装仕様の一次資料は同梱の `app/gaza_sentinel_three_epochs.js` と，この会話で合意した要件です。外部の技術・日時の根拠は以下です。コードから読み取った仕様と，外部資料に基づく説明を分けて記載しています。

コードの公開ライセンスは未指定です。Sentinel，WorldCover，GAUL等のデータ利用条件は，ソースコードのライセンスとは別に扱います。特にGAULのカタログには非商用利用を含む条件が記載されています。公開・再配布時には対象の成果物に合う条件を確認し，既存の出典・クレジットを引き継いでください。[R8]

| ID | 資料 | 本書で参照する内容 |
| --- | --- | --- |
| R1 | [OCHA Humanitarian Situation Update #257](https://www.ochaopt.org/content/humanitarian-situation-update-257-gaza-strip) | 2025年1月19日の停戦発効日時 |
| R2 | [GEE Sentinel-1 GRDカタログ](https://developers.google.com/earth-engine/datasets/catalog/COPERNICUS_S1_GRD) | 入力のGRD・dB値・メタデータ |
| R3 | [GEE Projections](https://developers.google.com/earth-engine/guides/projections) | 縮尺・再投影の評価 |
| R4 | [GEE Debugging guide](https://developers.google.com/earth-engine/guides/debugging) | メモリ・同時集計等の制約 |
| R5 | [GEE User Interface API](https://developers.google.com/earth-engine/guides/ui) | `ui`による画面とCode Editorの実行環境 |
| R6 | [Cloud Score+カタログ](https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_CLOUD_SCORE_PLUS_V1_S2_HARMONIZED) | `cs`と画像対応の品質情報 |
| R7 | [Aimaiti et al., 2022, Remote Sensing 14(24), 6239](https://www.mdpi.com/2072-4292/14/24/6239) | Sentinel-1/2による戦災変化の評価と散乱の解釈 |
| R8 | [FAO GAUL 2015カタログ](https://developers.google.com/earth-engine/datasets/catalog/FAO_GAUL_2015_level0) | 境界データと利用条件 |
| R9 | [OpenAI：Codex Cloud](https://learn.chatgpt.com/docs/cloud) | リポジトリを使うクラウド開発 |
| R10 | [OpenAI：Cloud environments](https://learn.chatgpt.com/docs/environments/cloud-environments) | 現行の環境作成・GitHub接続・Publish |
| R11 | [OpenAI：Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md) | リポジトリの作業指針の読み込み |
| R12 | [OpenAI：Review GitHub pull requests with Codex](https://learn.chatgpt.com/docs/third-party/github) | GitHubでのCode Review設定と呼び出し |

GEEの動作・科学的妥当性・GitHubへの反映について，新たな確認が得られたら，この文書の状態表と受入記録を更新してください。
