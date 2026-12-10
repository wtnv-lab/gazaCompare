// Paste this entire ES5 script into Google Earth Engine Code Editor and Run.
// Contains modified Copernicus Sentinel data (2023, 2025, 2026).
// This dataset is produced for the Dynamic World Project by Google in partnership
// with National Geographic Society and the World Resources Institute.
// ESA WorldCover 2021 v200 (CC BY 4.0); FAO GAUL 2015 boundary.

// Japanese/English UI only. Language changes never rebuild an ee.Image or re-run statistics.
var appLanguage = ui.url.get('lang', 'ja') === 'en' ? 'en' : 'ja';
var uiTranslations = {
  "戦前": "Prewar",
  "停戦発効後": "Post-ceasefire",
  "直近": "Latest",
  "IDFの支配エリア（2026/10/12）": "IDF control area (2026/10/12)",
  "ガザ地区全域": "Whole Gaza Strip",
  "ガザ市": "Gaza City",
  "デイル・アル・バラ": "Deir al-Balah",
  "シュジャイヤ（地図リンク）": "Shuja'iyya (map location)",
  "テル・アルハワ": "Tel al-Hawa",
  "ジャバリア中心部": "Central Jabalia",
  "シュジャイヤ（指定座標）": "Shuja'iyya (specified coordinates)",
  "ハンユニス中心部": "Central Khan Yunis",
  "ラファ中心部": "Central Rafah",
  "植生": "Vegetation",
  "人工面（建物・道路等）": "Built surfaces (buildings, roads, etc.)",
  "裸地・瓦礫・未判別": "Bare ground / rubble / unclassified",
  "水面": "Water",
  "地表被覆": "Land cover",
  "新たな裸地・瓦礫": "Newly bare ground / rubble",
  "同季節の植生変化": "Seasonal vegetation change",
  "SAR変化（長期参照）": "SAR change (long-term reference)",
  "停戦後の変化": "Post-ceasefire change",
  "SAR差＋地表被覆変化": "SAR difference + land-cover change",
  "SAR Urban差分＋被覆変化": "SAR Urban difference + cover change",
  "SAR Urban＋被覆変化": "SAR Urban + cover change",
  "SAR差（12日ペア）": "SAR difference (12-day pairs)",
  "自然色（合成）": "Natural color (composite)",
  "VV上昇 ≥ +3 dB": "VV increase ≥ +3 dB",
  "VV低下 ≤ −3 dB": "VV decrease ≤ −3 dB",
  "−3 < VV差 < +3 dB": "−3 < VV difference < +3 dB",
  "両時点で候補": "Candidate at both epochs",
  "新たに候補": "New candidate",
  "候補条件から外れた": "No longer meets candidate criteria",
  "両時点とも非該当": "Not a candidate at either epoch",
  "欠測": "No data",
  "VV低下（−6 dB）": "VV decrease (−6 dB)",
  "差が小さい（0 dB）": "Small difference (0 dB)",
  "VV上昇（+6 dB）": "VV increase (+6 dB)",
  "区分": "Category",
  "面積 (ha)": "Area (ha)",
  "グラフは既存の被覆変化先×VV差です。SAR Urbanの色別面積・表示差分の面積ではありません。": "Charts show land-cover destination × VV difference. They do not measure areas of SAR Urban colors or displayed Urban differences.",
  "差分輪郭はVHだけの変化も含みます。その場所はVVのグラフでは「−3 < VV差 < +3 dB」に入る場合があります。": "Difference outlines also include VH-only changes. These areas may fall in the “−3 < VV difference < +3 dB” group in the VV chart.",
  "｜半径 ": " | Radius ",
  " km ∩ ガザ地区": " km ∩ Gaza Strip",
  "比較条件を満たす共通観測がありません。0変化を意味しません。": "No common observations meet the comparison requirements. This does not mean zero change.",
  "共通陸域 ": "Common land area ",
  "共通人工面（被覆率加重） ": "Common built-surface area (coverage weighted) ",
  "全陸域 ": "Total land area ",
  " ha。茶色の「裸地・瓦礫・未判別」は判別保留を含み，瓦礫の確定ではありません。": " ha. Brown “Bare ground / rubble / unclassified” includes uncertain classifications; it does not confirm rubble.",
  "地表被覆の面積内訳（SAR判定から独立）": "Land-cover areas (independent of SAR classification)",
  "新たに「裸地・瓦礫」へ分類された面積｜変化元の内訳": "Newly classified as bare ground / rubble | Previous class",
  "戦前→停戦後": "Prewar → post-ceasefire",
  "停戦後→直近": "Post-ceasefire → latest",
  "人工面": "Built surfaces",
  "から": " (previous class)",
  "：比較可能 ": ": comparable ",
  " ha／判別保留を含む ": " ha / includes unclassified ",
  "判別保留のため比較できません。0変化を意味しません。": "Uncertain classifications prevent comparison. This does not mean zero change.",
  "：新規 ": ": newly entered ",
  " ha／区分から外れた ": " ha / left the class ",
  "比較可能範囲内の同区分：": "This class within the comparable area: ",
  "地図とグラフは新規に入った面積であり，純増とは異なります。前後のどちらかが判別保留の場所は，新規・減少・不変のいずれにも数えません。比較可能範囲はペアごとに異なります。": "The map and chart show newly entered area, not net gain. Pixels unclassified at either epoch are excluded from gains, losses and unchanged areas. The comparable area differs between pairs.",
  "裸地様の地表への分類変化であり，瓦礫の発生・量や破壊の確定ではありません。SARの条件は使いません。": "This is a transition to a bare-like surface class. It does not establish rubble generation, rubble quantity or destruction. No SAR condition is used.",
  "同季節基準の植生と，そこから0.20超低下した範囲": "Seasonal reference vegetation and areas with an NDVI decline > 0.20",
  "同季節基準の植生": "Seasonal reference vegetation",
  "NDVI低下候補": "NDVI decline candidate",
  "：基準植生内の低下 ": ": decline within reference vegetation ",
  "対象なし": "No eligible area",
  "。陸域平均偏差 ": ". Mean land NDVI anomaly ",
  "有効観測範囲：今回 ": "Valid observation area: current ",
  " ha／過去基準 ": " ha / historical reference ",
  "基準植生は季節ごとに異なります。樹木本数・農地消失率や，低下原因を示す値ではありません。": "Reference vegetation differs by season. These values do not represent tree counts, farmland loss rates or the cause of decline.",
  "｜被覆変化先 × VV差": " | Land-cover destination × VV difference",
  "植生へ": "To vegetation",
  "人工面へ": "To built surfaces",
  "裸地等へ": "To bare ground / rubble",
  "水面へ": "To water",
  "被覆不変": "Unchanged cover",
  "被覆区分の変化 ": "Changed land-cover class ",
  " ha／不変 ": " ha / unchanged ",
  " ha。両者の合計が比較可能面積です。": " ha. Their sum is the comparable area.",
  "前後とも判別できた4区分で変化を比較します。どちらかが判別保留の場所を，被覆不変とは扱いません。比較可能範囲はペアごとに異なります。": "Changes are compared only where both epochs have one of the four identified classes. An unclassified pixel at either epoch is not treated as unchanged. The comparable area differs between pairs.",
  "統計は輪郭化前の領域を集計。全陸域が対象で，基準人工面の外に生じた変化も含みます。": "Statistics use the original regions before outlining. The domain is land, including changes outside the reference built surfaces.",
  "VV上昇・低下は被害・復旧を確定しません。S1A→S1Dの衛星間差と直近の豪雨の影響は未分離です。": "VV increases/decreases do not confirm damage or recovery. S1A→S1D differences and recent heavy-rain effects have not been separated.",
  "12日ペア合成間の変化面積・閾値感度": "Change area between 12-day-pair composites | Threshold sensitivity",
  "2 dB以上": "≥ 2 dB",
  "3 dB以上": "≥ 3 dB",
  "4 dB以上": "≥ 4 dB",
  "VV平均差：": "Mean VV difference: ",
  " dB。感度幅は信頼区間ではありません。": " dB. The sensitivity range is not a confidence interval.",
  "長期参照からの反復支持候補（T0は評価対象外）": "Repeatedly supported candidates relative to the long-term reference (T0 not evaluated)",
  "停戦後60日": "60 days post-ceasefire",
  "直近60日": "Latest 60 days",
  "候補": "Candidate",
  "候補の遷移：停戦後→直近": "Candidate transitions: post-ceasefire → latest",
  "共通人工面": "Common built surfaces",
  "60日窓同士の直接変化候補 ": "Direct change candidates between 60-day windows ",
  " ha。VV平均差 ": " ha. Mean VV difference ",
  "候補から外れた面積は撤去・復旧量ではありません。両時点で候補でも，間の期間や瓦礫の残存は未確認です。": "Leaving the candidate class does not measure debris removal or recovery. A candidate at both epochs does not establish persistence between them or remaining rubble.",
  "基準人工面 ": "Reference built-surface area ",
  " ha。2021建成地と2023年人工面の和集合を被覆率で加重。建物・瓦礫の実面積ではありません。": " ha. Coverage-weighted union of 2021 built-up land and 2023 built surfaces; not the actual area of buildings or rubble.",
  "S1A→S1Dの衛星間差は未補正。直近は豪雨後の撮像を含みます。": "S1A→S1D differences are uncorrected. The latest window includes post-heavy-rain observations.",
  "ガザ地区の被害状況分析": "Gaza Damage Analysis",
  "撮像データを確認中…": "Checking acquisition data…",
  "表示する地図を左のチェックボックスで選択してください。": "Select maps to display using the checkboxes on the left.",
  "20 m解析表示": "20 m analysis",
  "地図内の説明": "Map labels",
  "標準表示": "Standard display",
  "Sentinel-2光学画像": "Sentinel-2 optical imagery",
  "被覆変化の面色を表示": "Show land-cover change fills",
  "SAR輪郭を表示（VV差 ±3 dB以上）": "Show SAR outlines (|VV difference| ≥ 3 dB)",
  "被覆変化の輪郭を表示": "Show land-cover change outlines",
  "SAR Urban差分の輪郭を表示": "Show SAR Urban difference outlines",
  "地点・指標": "Location and indicator",
  "地点": "Location",
  "指標": "Indicator",
  "地図の表示": "Map display",
  "透明度": "Transparency",
  "背景": "Background",
  "凡例": "Legend",
  "この地点・指標を集計": "Calculate statistics",
  "方法・注意点・出典": "Methods, limitations and sources",
  "表示の読み方": "Reading the displays",
  "地表被覆とSAR変化は別の指標です。人工面の灰ベージュは，建物の残存・健全性を示しません。\n茶色の「裸地・瓦礫・未判別」は裸地様の地表と判別保留をまとめた表示です。未判別は観測があっても分類条件を満たさない場所で，瓦礫や破壊を意味しません。": "Land cover and SAR change are separate indicators. Gray-beige built surfaces do not establish that buildings remain intact or safe.\nBrown “Bare ground / rubble / unclassified” combines bare-like surfaces and uncertain classifications. Unclassified pixels have observations but do not meet a class rule; they do not establish rubble or destruction.",
  "新たな裸地・瓦礫：元の中央図は戦前→停戦後，右図は停戦後→直近の比較です。\n植生・人工面・水面から，この区分へ新たに変わった場所だけを赤で示します。以前から同区分だった場所や，前後どちらかが判別保留の場所は含めません。": "Newly bare ground / rubble: the original middle map compares prewar→post-ceasefire; the right compares post-ceasefire→latest.\nRed shows only newly entered pixels from vegetation, built surfaces or water. Pixels already in this class, or unclassified at either epoch, are excluded.",
  "新規面積は純増とは異なります。土・砂と瓦礫を分離できないため，瓦礫の発生や破壊を確定する値ではありません。瓦礫量・撤去量・建物数・高さは算出していません。": "Newly entered area differs from net gain. Soil and sand cannot be separated from rubble, so the result does not establish rubble generation or destruction. Rubble quantity, removal volume, building counts and heights are not calculated.",
  "SAR変化の増減やスコアは，被害・復旧の確定や被害確率を意味しません。A/D衛星間差，水分変化，残存スペックルの影響があります。高解像度画像による独立した精度検証は未実施です。": "SAR changes and scores do not confirm damage or recovery and are not damage probabilities. A/D satellite differences, moisture changes and residual speckle affect them. Independent accuracy validation using high-resolution imagery has not been performed.",
  "背景・透明度・欠測": "Background, opacity and missing observations",
  "地図内の期間は日付だけを表示します。解析日時はUTCで，開始を含み終了を含まない区間です。正確な時刻は設定値とConsoleの撮像情報で確認できます。": "Map captions show dates only. Analysis times are UTC; the start is included and the end excluded. Exact times are available in the settings and acquisition information in the Console.",
  "「背景」で標準表示と各時点のSentinel-2光学画像を切り替えます。光学画像は各時点の通常24日間の自然色合成です。解析対象外にも背景を表示し，変化の色がない共通観測内は背景画像が見えます。": "“Background” switches between the standard display and Sentinel-2 optical imagery for each epoch. Optical backgrounds are natural-color composites from the regular 24-day windows. They also cover areas outside the analysis domain; within common coverage, the background is visible where no change color is drawn.",
  "透明度は0%で指標が不透明，100%で対象レイヤーが透明になります。光学背景では，地表被覆やSAR Urbanの色面も調整できます。\n背景と透明度の操作は，分類条件・共通観測範囲・面積集計に影響しません。": "The transparency slider is 0% for opaque indicators and 100% for transparent layers. With an optical background, land-cover and SAR Urban fills are adjustable too.\nBackground and transparency changes do not affect classification, common coverage or area calculations.",
  "光学背景にも品質マスクを適用します。灰色の観測不足は，0変化や無被害を意味しません。背景画像だけが見える場所と，指標の判定対象を区別して読んでください。": "Quality masks also apply to optical backgrounds. Gray missing-observation areas do not mean zero change or no damage. Distinguish visible background imagery from the indicator's comparison domain.",
  "地表被覆と植生の解析条件": "Land-cover and vegetation methods",
  "地表被覆：同じ撮像日に結合したS2とDynamic Worldを，共通品質マスクで日別合成します。そのNDVI中央値 ≥ 0.30を植生とします。水面は平均確率 ≥ 0.50かつ単独最多です。SARで分類を上書きしません。": "Land cover: S2 and Dynamic World from the same acquisition day are combined with a common quality mask into daily mosaics. A median NDVI ≥ 0.30 defines vegetation. Water requires a mean probability ≥ 0.50 and a unique maximum. SAR does not overwrite these classes.",
  "人工面・裸地様：平均確率 ≥ 0.60に加え，同日の確率 ≥ 0.60かつNDVI < 0.30となる日が2日以上，かつ有効日の2/3以上の場合だけ採用します。条件を満たさない場所は内部で判別保留とし，地図と地表被覆グラフでは「裸地・瓦礫・未判別」の茶色へまとめます。このしきい値は保守的な選別ルールであり，現地検証済みの正解率ではありません。": "Built and bare-like surfaces: mean probability ≥ 0.60 is required, plus at least two days with same-day probability ≥ 0.60 and NDVI < 0.30, covering at least 2/3 of valid days. Pixels failing these rules remain internally unclassified and are shown in brown with bare ground / rubble in land-cover maps and charts. These are conservative selection rules, not locally validated accuracy estimates.",
  "光学品質：Cloud Score+のcs ≥ 0.65とSCL品質マスクを使用します。解析には有効2日以上，自然色表示には1日以上が必要です。植生解析はDW・SARの欠測から独立しています。": "Optical quality: Cloud Score+ cs ≥ 0.65 and an SCL quality mask are used. Analysis requires at least two valid days; natural-color display requires at least one. Vegetation analysis is independent of missing DW or SAR data.",
  "変化の分母：3時点共通観測域のうち，比較する前後とも判別保留でない場所だけを集計します。比較可能面積と判別保留を含む面積を併記し，両者の合計は共通観測面積です。新規の裸地等にはSAR条件を加えません。": "Change denominator: within common observations across all three epochs, comparisons use only pixels classified at both epochs of each pair. Comparable area and area including unclassified pixels are reported separately; together they equal common observation area. Newly bare-like classifications do not require SAR conditions.",
  "同季節の植生：候補48日から，画素ごとにcsが高い異なる2日を選びます。同点なら早い日を採用し，NDVIの最大値では選びません。\n2017～2022年の同暦48日にも同じ方法を使い，有効4年以上の年別値の中央値を基準にします。基準NDVI ≥ 0.30で0.20超低下した範囲を候補とします。": "Seasonal vegetation: for each pixel, select the two distinct days with the highest cs from a 48-day window, breaking ties by the earlier date, not by maximum NDVI.\nApply the same method to the matching 48 calendar days in 2017–2022. The reference is the median of annual values from at least four valid years. Candidates have reference NDVI ≥ 0.30 and a decline > 0.20.",
  "SARの解析条件": "SAR methods",
  "SAR面積の基準人工面は従来の2021年建成地と旧2023年光学分類の和集合を維持します。今回の厳格化でSAR候補やその分母を変更しません。": "The SAR reference built-surface domain retains the union of 2021 built-up land and the legacy 2023 optical classification. The stricter land-cover classifier does not change SAR candidates or their denominator.",
  "長期参照：戦前1年の有効20日以上と，評価60日の有効5日以上を比較します。60日窓は停戦当日の状態ではなく，期間の代表状態です。\n日別dB平均差を標準誤差で割るPWTT型スコアを用い，標準誤差の下限は0.5 dBです。同一偏波で絶対差 ≥ 3 dB，絶対スコア ≥ 3，同方向の3 dB逸脱が60%以上の日にある場合を候補とします。": "Long-term reference: compare at least 20 valid days in the prewar year with at least five valid days in each 60-day evaluation window. A 60-day window represents the period, not the ceasefire instant.\nA PWTT-type score divides the mean daily dB difference by its standard error, with a 0.5 dB floor. A candidate requires, within the same polarization, absolute difference ≥ 3 dB, absolute score ≥ 3, and same-direction deviations ≥ 3 dB on at least 60% of days.",
  "SAR差＋地表被覆変化：変化後の被覆区分を面色，12日ペア間のVV差が+3 dB以上／−3 dB以下の領域を赤／青の輪郭で表示します。3時点の光学・SAR共通陸域が対象です。輪郭化は表示専用で，面積は元の領域から集計します。": "SAR difference + land-cover change: fills show destination cover classes; red/blue outlines show VV differences ≥ +3 dB / ≤ −3 dB between 12-day-pair composites. The domain is common optical/SAR land coverage across three epochs. Outlines are for display only; statistics use the original areas.",
  "SAR Urban：12日ペアのσ0を線形値へ戻し，R=(5.5×VH>0.5)，G=VV，B=8×VHを0～1へ制限します。Monja B. SebelaのUrban Areas式をσ0へ適用した表示で，元サービスのγ0表示の完全再現ではありません。色は建物や被害の分類を示しません。": "SAR Urban: convert the 12-day-pair σ0 composite to linear units; use R=(5.5×VH>0.5), G=VV, B=8×VH, limited to 0–1. This applies Monja B. Sebela's Urban Areas formula to σ0 and does not exactly reproduce the original service's γ0 display. Colors do not classify buildings or damage.",
  "SAR Urban＋被覆変化：被覆の変更先を色の輪郭で重ねます。変化領域の内部や欠測近傍に輪郭がない場合もあるため，輪郭がないことを不変とは扱いません。": "SAR Urban + cover change: colored outlines show land-cover destinations. Interior pixels and pixels near missing observations may lack outlines, so no outline does not mean unchanged.",
  "SAR Urban差分：表示RGBの絶対差が非0で，元のVVまたはVHの絶対差が3 dB以上の領域を紫の輪郭で示します。紫は増減の方向を示しません。RGBが飽和して同色になった変化は表示差分に含まれません。": "SAR Urban differences: purple outlines mark nonzero absolute displayed RGB differences where the original VV or VH absolute difference is ≥ 3 dB. Purple does not show increase/decrease direction. Changes that saturate to the same RGB color are not included.",
  "IDFの支配エリア": "IDF control area",
  "添付された地図の色付き領域を概略トレースした参照輪郭です。図中の日付表記は2026年10月12日です。現在の支配状況を独立に確認した境界ではありません。": "An approximate reference outline traced from the colored region of the supplied map, dated 12 October 2026. It is not an independently verified boundary of current control.",
  "三つの地図に同じ参照輪郭を重ねます。戦前・停戦後・直近それぞれの撮像時点の支配状況を示すものではありません。\n画像の線幅・変形・文字の重なりによる位置の不確かさを含み，細部の境界判定や面積集計には使いません。": "The same reference outline is shown on all three maps. It does not represent control at each prewar, post-ceasefire or latest acquisition date.\nPosition is uncertain because of line width, distortion and overlapping text in the source image. It is not used for precise boundary decisions or area calculations.",
  "集計範囲": "Statistics domain",
  "比較に必要な時点の共通有効範囲を固定し，EPSG:32636・20 mで面積を集計します。概観は縮尺に依存するため，解析と同じグリッドを見るには「20 m解析表示」を選びます。": "The common valid domain for the required epochs is fixed, and areas are calculated on a 20 m EPSG:32636 grid. Overview maps depend on scale; select “20 m analysis” to view the analytical grid.",
  "全域選択時はガザ地区全域，個別地点はガザ市・デイル・アル・バラが半径3.5 km，その他が1 kmの円とガザ境界の交差を対象とします。円の境界線は表示しません。地図の表示枚数や移動で集計範囲は変わりません。": "Whole-area selection uses the Gaza Strip. Individual sites use the intersection of the Gaza boundary with circles of radius 3.5 km for Gaza City and Deir al-Balah, and 1 km for other sites. Circles are not drawn. Map count and navigation do not change the statistics domain.",
  "出典": "Sources",
  "PWTT 原著": "Original PWTT paper",
  "FAO／UNOSATの歴史的NDVI比較": "FAO/UNOSAT historical NDVI comparison",
  "SAR Urban原式（Monja B. Sebela）": "Original SAR Urban formula (Monja B. Sebela)",
  "Sentinel-1衛星間較正": "Sentinel-1 cross-satellite calibration",
  "UNEPの瓦礫推計方法": "UNEP debris estimation method",
  "OCHA 2026年11月の豪雨": "OCHA: heavy rains in November 2026",
  "12日ペア検証：": "12-day-pair validation: ",
  "（黄線）": " (yellow outline)",
  "地表被覆とSAR変化は別の指標です。人工面の灰ベージュは建物の残存・健全性を示しません。茶色の「裸地・瓦礫・未判別」は裸地様の地表と判別保留の合計です。": "Land cover and SAR change are separate indicators. Gray-beige built surfaces do not establish building survival or safety. Brown “Bare ground / rubble / unclassified” combines bare-like surfaces and uncertain classifications.",
  "新たに「裸地・瓦礫」へ変化": "Newly changed to bare ground / rubble",
  "該当する変化なし（比較可能範囲）": "No qualifying change (comparable area)",
  "前後のどちらかが判別保留": "Unclassified at either epoch",
  "共通観測なし（光学）": "No common optical observations",
  "左：戦前の地表被覆": "Left: prewar land cover",
  "NDVI低下（−0.4）": "NDVI decline (−0.4)",
  "基準と同程度（0）": "Similar to reference (0)",
  "NDVI上昇（+0.4）": "NDVI increase (+0.4)",
  "候補48日から場所ごとに雲の少ない2日を選択し，2017–2022年の同季節基準と比較します。NDVI差 −0.4〜+0.4。必要な観測が不足する場所は灰色です。": "Select two clear days per pixel from 48-day windows and compare with the same-season reference for 2017–2022. NDVI difference: −0.4 to +0.4. Gray indicates insufficient observations.",
  "複数観測で支持されたSAR変化候補": "SAR change candidate supported by multiple observations",
  "候補条件に非該当（共通観測内）": "Does not meet candidate rules (common coverage)",
  "戦前1年に対する60日窓の変化。T0は評価対象外。A→D衛星間差は未補正，直近は豪雨後を含みます。": "60-day windows compared with the prewar year. T0 is not evaluated. A→D satellite differences are uncorrected; the latest window includes post-heavy-rain observations.",
  "中央：60日窓の直接VV差": "Middle: direct VV difference between 60-day windows",
  "右：候補の遷移": "Right: candidate transitions",
  "中央＝60日窓同士の直接VV差（青 −6〜赤 +6 dB）。右＝長期参照からの候補の遷移。条件外化は撤去ではありません。A→D未補正。": "Middle: direct VV difference between 60-day windows (blue −6 to red +6 dB). Right: transitions in long-term-reference candidates. Leaving the class does not mean debris removal. A→D differences are uncorrected.",
  "面色：判別できた被覆変化・未判別（左は戦前の被覆）": "Fills: classified cover changes / unclassified (left: prewar cover)",
  "被覆区分が不変（比較可能範囲）": "Unchanged cover class (comparable area)",
  "SAR Urban表示差分（VVかVHの絶対差 ≥ 3 dB）": "SAR Urban display difference (|VV or VH difference| ≥ 3 dB)",
  "共通観測なし（光学・SAR）": "No common optical/SAR observations",
  "12日ペアの実メタデータが不成立です。代替画像へ置換しません。": "The 12-day-pair metadata requirements are not met. No substitute images are used.",
  "中央＝戦前→停戦後，右＝停戦後→直近。茶色は裸地様への変化と前後どちらかの未判別を含みます。Urban表示色も変わった領域の縁を紫で重ねます。紫は増減の方向を示しません。": "Middle: prewar→post-ceasefire; right: post-ceasefire→latest. Brown includes bare-like transitions and pixels unclassified at either epoch. Purple outlines also require changed Urban display colors; they do not show the direction of change.",
  "SAR Urban（反射の組合せ）": "SAR Urban (backscatter combination)",
  "緑成分：VV": "Green channel: VV",
  "VHの反射：青～紫系（強いVHに赤を加算）": "VH backscatter: blue–purple (red added for strong VH)",
  "輪郭：変化後の被覆区分（中央・右）": "Outlines: destination cover class (middle / right)",
  "へ変化": " (destination)",
  "3枚とも各時点のSAR Urban。中央＝戦前→停戦後，右＝停戦後→直近。輪郭は判別できた被覆変化で，茶色は前後どちらかの未判別も含みます。光学背景ではSAR面も透過します。輪郭のない内部にも変化はあります。": "Each map shows SAR Urban for its epoch. Middle: prewar→post-ceasefire; right: post-ceasefire→latest. Outlines show identified cover changes; brown also includes pixels unclassified at either epoch. SAR fills can be made transparent over optical imagery. Changes can also occur inside the outlines.",
  "VV上昇 ≥ +3 dB（輪郭）": "VV increase ≥ +3 dB (outline)",
  "VV低下 ≤ −3 dB（輪郭）": "VV decrease ≤ −3 dB (outline)",
  "共通観測なし": "No common observations",
  "陸域の外（対象外）": "Outside the land domain",
  "中央＝戦前→停戦後，右＝停戦後→直近。面色は判別できた被覆変化で，茶色は前後どちらかの未判別も含みます。赤青の輪郭はVV差で，被覆不変・保留の場所にも表示します。": "Middle: prewar→post-ceasefire; right: post-ceasefire→latest. Fills show identified cover changes; brown also includes pixels unclassified at either epoch. Red/blue outlines show VV differences, including where cover is unchanged or unclassified.",
  "中央＝T0→T1，右＝T1→T2のVV差。青 −6〜赤 +6 dB。A→D衛星間差は未補正。": "Middle: T0→T1; right: T1→T2 VV difference. Blue −6 to red +6 dB. A→D satellite differences are uncorrected.",
  "基準人工面の外（対象外）": "Outside reference built surfaces",
  "・概略": " — approximate",
  "背景S2自然色（通常24日合成）": "S2 optical background (regular 24-day composite)",
  "光学背景の観測不足": "Missing optical-background observations",
  "対象外の背景": "Background outside the domain",
  "共通観測陸域（該当する変化なしの背景）": "Common observed land (no qualifying change background)",
  "陸域外・対象外": "Outside land / analysis domain",
  "共通観測陸域（被覆不変の背景）": "Common observed land (unchanged-cover background)",
  "SAR表示背景": "SAR display background",
  "基準人工面": "Reference built surfaces",
  "S2自然色": "S2 natural color",
  "戦前の地表被覆": "Prewar land cover",
  "戦前の地表被覆\n新規変化の比較基準": "Prewar land cover\nReference for new transitions",
  "新たに裸地・瓦礫へ変化": "Newly changed to bare ground / rubble",
  "\n新たな裸地・瓦礫": "\nNewly bare ground / rubble",
  "同季節NDVI偏差": "Same-season NDVI anomaly",
  "反復支持SAR候補": "Repeatedly supported SAR candidates",
  "\nSAR参照 ": "\nSAR reference ",
  "\nT0の候補面積は評価対象外": "\nT0 candidate area is not evaluated",
  "60日窓の直接VV差": "Direct VV difference between 60-day windows",
  "候補の遷移": "Candidate transitions",
  "戦前の自然色": "Prewar natural color",
  "停戦後→直近：直接VV差": "Post-ceasefire → latest: direct VV difference",
  "停戦後→直近：候補の遷移": "Post-ceasefire → latest: candidate transitions",
  "戦前の地表被覆\n差分の比較基準": "Prewar land cover\nReference for differences",
  "変化後の地表被覆（4区分）": "Destination land cover (four classes)",
  "SAR Urban差分（内側輪郭）": "SAR Urban difference (inner outline)",
  "：被覆変化＋SAR Urban差分": ": cover change + SAR Urban difference",
  "・": " · ",
  "12日ペア不成立": "12-day-pair requirements not met",
  "\n12日ペアを確認できないため比較なし": "\nNo comparison: 12-day pair could not be verified",
  "SAR Urban（σ0版）": "SAR Urban (σ0)",
  "\nSAR Urban（σ0版）\nS1": "\nSAR Urban (σ0)\nS1",
  "へ変化（輪郭）": " (destination outline)",
  "前後のどちらかが判別保留（輪郭）": "Unclassified at either epoch (outline)",
  "\n被覆輪郭：": "\nCover outlines: ",
  "\n被覆輪郭なし（比較の基準）": "\nNo cover outlines (reference epoch)",
  "（内側輪郭）": " (inner outline)",
  "：被覆変化＋VV輪郭": ": cover change + VV outlines",
  "12日ペア間VV差": "VV difference between 12-day-pair composites",
  "観測不足": "Insufficient observations",
  "\nNDVI：低雲2日合成\n解析S2候補 ": "\nNDVI: two clear-day composite\nS2 candidate window ",
  "\n背景RGB：同48日の晴天日中央値": "\nBackground RGB: clear-day median of the same 48 days",
  "\n選択範囲：20 m解析表示": "\nSelected domain: 20 m analysis",
  "\n背景S2 ": "\nBackground S2 ",
  "集計中… ": "Calculating… ",
  "集計できませんでした。再実行できます。": "Statistics failed. You can try again.",
  "集計結果を表示しました。": "Statistics displayed.",
  "集計エラー": "Statistics error",
  "低雲2日選択：48日候補・cs優先・同点は早いUTC日。採用日バンドは1970-01-01からの日数。": "Clear-day selection: 48-day candidates, highest cs first, earlier UTC day breaks ties. Selected-day bands are days since 1970-01-01.",
  "植生候補期間・画像ID（各画素の採用日は下の画像バンド）": "Vegetation candidate periods and image IDs (per-pixel selected dates are in the image bands below)",
  "現在と過去基準の画素別採用日・有効日数": "Per-pixel selected dates and valid days for current and historical references",
  "SAR解析期間・閾値": "SAR periods and thresholds",
  "SAR採用日・画像ID（メタデータのみ）": "Selected SAR dates and image IDs (metadata only)",
  "：撮像不足": ": insufficient acquisitions",
  "：撮像時刻の欠測": ": missing acquisition time",
  "：衛星・軌道不一致": ": satellite or orbit mismatch",
  "：12日±10分不成立": ": 12-day ±10-minute requirement failed",
  "：基準日時が不正": ": invalid anchor time",
  "：基準日時の方向不一致": ": acquisition is on the wrong side of the anchor",
  "境界・撮像データの取得に失敗しました。": "Failed to retrieve boundary or acquisition data.",
  "設定と実撮像一覧（期間終端は含まない）": "Settings and actual acquisitions (end time excluded)",
  "12日ペア検証エラー": "12-day-pair validation error",
  "植生から": "From vegetation",
  "植生へ変化": "Changed to vegetation",
  "植生へ変化（輪郭）": "Changed to vegetation (outline)",
  "人工面から": "From built surfaces",
  "人工面へ変化": "Changed to built surfaces",
  "人工面へ変化（輪郭）": "Changed to built surfaces (outline)",
  "人工面（建物・道路等）から": "From built surfaces (buildings, roads, etc.)",
  "人工面（建物・道路等）へ変化": "Changed to built surfaces (buildings, roads, etc.)",
  "人工面（建物・道路等）へ変化（輪郭）": "Changed to built surfaces (buildings, roads, etc.) (outline)",
  "水面から": "From water",
  "水面へ変化": "Changed to water",
  "水面へ変化（輪郭）": "Changed to water (outline)",
  "裸地・瓦礫・未判別から": "From bare ground / rubble / unclassified",
  "裸地・瓦礫・未判別へ変化": "Changed to bare ground / rubble / unclassified",
  "裸地・瓦礫・未判別へ変化（輪郭）": "Changed to bare ground / rubble / unclassified (outline)"
};
var translationPattern = new RegExp(Object.keys(uiTranslations).sort(function(a, b) {
  return b.length - a.length;
}).map(function(key) { return key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g');
function translate(source) {
  if (appLanguage !== 'en' || typeof source !== 'string') return source;
  if (Object.prototype.hasOwnProperty.call(uiTranslations, source)) return uiTranslations[source];
  // A single replacement pass keeps inserted English text out of subsequent matches.
  return source.replace(translationPattern, function(key) { return uiTranslations[key]; })
    .replace(/。/g, '. ').replace(/／/g, ' / ').replace(/｜/g, ' | ').replace(/：/g, ': ').replace(/〜/g, '–');
}
var uiBindings = {base: [], static: [], map: [], results: []};
var uiBindingScope = 'base';
var refreshLanguageControls = null;
function bindLocalized(widget, source, setter) {
  uiBindings[uiBindingScope].push({widget: widget, source: source, setter: setter});
  return widget;
}
function localizedLabel(source, style, targetUrl) {
  return bindLocalized(ui.Label(translate(source), style, targetUrl), source, 'setValue');
}
function localizedCheckbox(options) {
  var source = options.label;
  options.label = translate(source);
  return bindLocalized(ui.Checkbox(options), source, 'setLabel');
}
function localizedButton(options) {
  var source = options.label;
  options.label = translate(source);
  return bindLocalized(ui.Button(options), source, 'setLabel');
}
function localizedMapLayer(image, visualization, source, shown, opacity) {
  return bindLocalized(ui.Map.Layer(image, visualization, translate(source), shown, opacity), source, 'setName');
}
function setLocalizedValue(widget, source) {
  Object.keys(uiBindings).forEach(function(scope) {
    uiBindings[scope].forEach(function(binding) {
      if (binding.widget === widget) binding.source = source;
    });
  });
  widget.setValue(translate(source));
}
function refreshTranslations() {
  Object.keys(uiBindings).forEach(function(scope) {
    uiBindings[scope].forEach(function(binding) {
      binding.widget[binding.setter](translate(binding.source));
    });
  });
}

var settings = {ndvi: 0.30, landProbability: 0.50, clearScore: 0.65, minOpticalDays: 2,
  builtBareProbability: 0.60, minClassSupportDays: 2, classSupportFraction: 2 / 3,
  seasonYears: [2017, 2018, 2019, 2020, 2021, 2022], minSeasonYears: 4, ndviDecline: 0.20,
  seasonWindowDays: 48};
var epochs = [
  {label: '戦前', start: '2023-09-13', end: '2023-10-07',
    anchor: '2023-10-07T00:00:00Z', platform: 'A', sar: ['2023-09-19', '2023-10-01']},
  {label: '停戦発効後', start: '2025-10-10T09:00:00Z', end: '2025-11-03T09:00:00Z',
    anchor: '2025-10-10T09:00:00Z', platform: 'A', sar: ['2025-10-14', '2025-10-26']},
  {label: '直近', start: '2026-10-19', end: '2026-11-12',
    anchor: '2026-11-12T00:00:00Z', platform: 'D', sar: ['2026-10-28', '2026-11-09']}
];
// Static reference traced from the supplied Al Jazeera / AJ Labs graphic.
// Printed date: 2026-10-12. Approximate; not a time-specific analytical mask.
// Reproduction and fit details: docs/CONTROL_AREA_TRACE.md.
var controlAreaTrace = {label: 'IDFの支配エリア（2026/10/12）', sourceDate: '2026-10-12', coordinates: [[
    [34.467672,31.56372], [34.491457,31.594919], [34.493616,31.593985], [34.545896,31.557394],
    [34.557149,31.54832], [34.567622,31.541513], [34.568024,31.539987], [34.566499,31.533829],
    [34.564265,31.531093], [34.55961,31.527684], [34.559051,31.52523], [34.555099,31.522043],
    [34.554574,31.520439], [34.555105,31.518439], [34.553281,31.516916], [34.550865,31.516524],
    [34.547368,31.512701], [34.531724,31.506785], [34.525363,31.50272], [34.512495,31.50022],
    [34.493773,31.486613], [34.485702,31.479776], [34.48176,31.478067], [34.479593,31.478426],
    [34.478471,31.477938], [34.473539,31.470384], [34.468558,31.465706], [34.465915,31.461691],
    [34.453723,31.45167], [34.446486,31.443807], [34.441783,31.442517], [34.437843,31.440353],
    [34.433816,31.435407], [34.432308,31.432284], [34.426835,31.426841], [34.424224,31.426103],
    [34.422701,31.424182], [34.41407,31.418592], [34.413786,31.417185], [34.41204,31.415756],
    [34.409424,31.41519], [34.407053,31.412485], [34.405326,31.412624], [34.402247,31.41103],
    [34.398576,31.406264], [34.395679,31.404614], [34.393174,31.399977], [34.381079,31.389782],
    [34.381396,31.388105], [34.379989,31.385608], [34.378736,31.384827], [34.374485,31.378655],
    [34.374587,31.376995], [34.373813,31.376059], [34.374145,31.374331], [34.372002,31.372274],
    [34.372269,31.369982], [34.370558,31.369069], [34.367744,31.369369], [34.36566,31.362806],
    [34.367903,31.343286], [34.373949,31.305808], [34.370334,31.296353], [34.367275,31.290608],
    [34.343069,31.278413], [34.33672,31.267634], [34.331355,31.261709], [34.32749,31.25852],
    [34.317909,31.252026], [34.308189,31.248409], [34.293349,31.241429], [34.280607,31.229196],
    [34.267565,31.219972], [34.24022,31.295819], [34.235567,31.296874], [34.224029,31.316218],
    [34.218773,31.323738], [34.238462,31.33977], [34.243579,31.335377], [34.251419,31.333993],
    [34.260076,31.329244], [34.27104,31.328516], [34.27336,31.331193], [34.281963,31.331821],
    [34.289061,31.326408], [34.292198,31.325719], [34.312377,31.342421], [34.316291,31.342402],
    [34.318605,31.34575], [34.330249,31.3551], [34.334034,31.367849], [34.34103,31.372517],
    [34.346447,31.378536], [34.347945,31.385247], [34.356452,31.39528], [34.358004,31.396616],
    [34.364258,31.397256], [34.366559,31.401946], [34.378203,31.41129], [34.387453,31.425347],
    [34.387432,31.427361], [34.391318,31.430027], [34.392074,31.43271], [34.395177,31.43538],
    [34.399859,31.436699], [34.403786,31.435336], [34.407672,31.438002], [34.410749,31.443358],
    [34.40834,31.449412], [34.438598,31.475438], [34.456389,31.496152], [34.466502,31.50214],
    [34.476581,31.511482], [34.475744,31.516853], [34.481951,31.522188], [34.48498,31.532235],
    [34.488859,31.535569], [34.492773,31.535549], [34.499728,31.544233], [34.501266,31.546908],
    [34.500457,31.549595], [34.491779,31.556345], [34.480856,31.553047], [34.467672,31.56372]
  ]]};
var sites = [
  {name: 'ガザ地区全域', wholeArea: true, lon: 34.39, lat: 31.43, zoom: 10},
  {name: 'ガザ市', lon: 34.454, lat: 31.511, radius: 3500, zoom: 12},
  {name: 'デイル・アル・バラ', lon: 34.350931, lat: 31.417139, radius: 3500, zoom: 12},
  {name: 'シュジャイヤ（地図リンク）', lon: 34.4705065, lat: 31.5009022, radius: 1000, zoom: 14},
  {name: 'テル・アルハワ', lon: 34.4310, lat: 31.5060, radius: 1000, zoom: 14},
  {name: 'ジャバリア中心部', lon: 34.4830, lat: 31.5280, radius: 1000, zoom: 14},
  {name: 'シュジャイヤ（指定座標）', lon: 34.4780, lat: 31.4940, radius: 1000, zoom: 14},
  {name: 'ハンユニス中心部', lon: 34.3062, lat: 31.3406, radius: 1000, zoom: 14},
  {name: 'ラファ中心部', lon: 34.2410, lat: 31.2972, radius: 1000, zoom: 14}
];
// Raw 0 remains uncertain internally. Only maps/charts join it with raw 3.
var classes = [
  {code: 1, name: '植生', color: '#25854c'},
  {code: 2, name: '人工面（建物・道路等）', color: '#c9c3b8'},
  {code: 3, name: '裸地・瓦礫・未判別', color: '#c46d3b'},
  {code: 4, name: '水面', color: '#409db5'}
];
var uncertainColor = '#c46d3b';
var coverViz = {min: 0, max: 4, palette: ['c46d3b', '25854c', 'c9c3b8', 'c46d3b', '409db5']};
var missingColor = '#72777e';
var chartColors = classes.map(function(item) { return item.color; });
var grid = {crs: 'EPSG:32636', crsTransform: [20, 0, 0, 0, -20, 0]};
var projection = ee.Projection(grid.crs, grid.crsTransform);
var bounds = ee.Geometry.Rectangle([34.20, 31.25, 34.57, 31.61]);
var gaza = ee.FeatureCollection('FAO/GAUL/2015/level0')
  .filter(ee.Filter.eq('ADM0_NAME', 'Gaza Strip')).geometry();
var worldCover = ee.ImageCollection('ESA/WorldCover/v200').first().select('Map');
var rgbViz = {bands: ['B4', 'B3', 'B2'], min: 0, max: 3000, gamma: 1.1};
var dwBands = ['water', 'trees', 'grass', 'flooded_vegetation', 'crops', 'shrub_and_scrub', 'built', 'bare', 'snow_and_ice'];

function addSceneKey(image) {
  var index = ee.String(image.get('system:index'));
  // The middle segment is the product generation time and can differ by level.
  return image.set('scene_key', index.slice(0, 15).cat(index.slice(-6)));
}
var qa = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var dw = ee.ImageCollection('GOOGLE/DYNAMICWORLD/V1').filterBounds(bounds)
  .filter(ee.Filter.stringEndsWith('system:index', 'T36RXV')).map(addSceneKey);
var s2 = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED').filterBounds(bounds)
  .filter(ee.Filter.eq('MGRS_TILE', '36RXV')).map(addSceneKey);
var s1 = ee.ImageCollection('COPERNICUS/S1_GRD').filterBounds(bounds)
  .filter(ee.Filter.eq('instrumentMode', 'IW')).filter(ee.Filter.eq('resolution_meters', 10))
  .filter(ee.Filter.eq('orbitProperties_pass', 'DESCENDING'))
  .filter(ee.Filter.eq('relativeOrbitNumber_start', 94))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VH'));

function oneDay(collection, day) {
  return collection.filterDate(day, ee.Date(day).advance(1, 'day'));
}
var sources = epochs.map(function(epoch) {
  var window = s2.filterDate(epoch.start, epoch.end);
  var predictions = dw.filterDate(epoch.start, epoch.end);
  return {window: window, predictions: predictions, period: epoch, radar: epoch.sar.map(function(day) {
      return oneDay(s1.filter(ee.Filter.eq('platform_number', epoch.platform)), day);
    })};
});
var preflight = ee.Dictionary({roi_m2: gaza.area(1), epochs: sources.map(function(source) {
  var opticalKeys = ee.List(source.window.aggregate_array('scene_key')).distinct();
  var predictionKeys = ee.List(source.predictions.aggregate_array('scene_key')).distinct();
  var matched = opticalKeys.removeAll(opticalKeys.removeAll(predictionKeys));
  return ee.Dictionary({optical: source.window.aggregate_array('system:index'),
    dynamic_world_matched: matched,
    radar: source.radar.map(function(day) { return day.toList(day.size()).map(function(item) {
      return ee.Image(item).toDictionary(['system:index', 'system:time_start', 'platform_number', 'relativeOrbitNumber_start', 'orbitProperties_pass']);
    }); })});
})});

function gridMean(image) {
  return image.reduceResolution({reducer: ee.Reducer.mean(), maxPixels: 64}).reproject(grid);
}
function aggregateValid(image) {
  var valid = image.mask().reduce(ee.Reducer.min()).unmask(0, false);
  return gridMean(image).updateMask(gridMean(valid).gte(0.999));
}
function dailyMosaics(collection, proj) {
  var dated = collection.map(function(image) {
    return image.set('utc_day', ee.Date(image.get('system:time_start')).format('yyyy-MM-dd'));
  });
  var days = ee.List(dated.aggregate_array('utc_day')).distinct().sort();
  return ee.ImageCollection.fromImages(days.map(function(day) {
    return dated.filter(ee.Filter.eq('utc_day', day)).sort('system:index')
      .mosaic().setDefaultProjection(proj);
  }));
}
function clearOptical(image) {
  var scl = image.select('SCL');
  return image.select('cs').gte(settings.clearScore)
    .and(scl.neq(0)).and(scl.neq(1)).and(scl.neq(3)).and(scl.neq(8))
    .and(scl.neq(9)).and(scl.neq(10)).and(scl.neq(11));
}
function rgbComposite(source) {
  var proj = opticalNative(source.window);
  var usable = source.window.linkCollection(qa, ['cs']).map(function(image) {
    var rgb = image.select(['B4', 'B3', 'B2']).toFloat();
    return rgb.updateMask(clearOptical(image)).updateMask(rgb.mask().reduce(ee.Reducer.min()));
  });
  return safeOpticalDaily(usable, proj, ['B4', 'B3', 'B2']).median().setDefaultProjection(proj).clip(gaza);
}

// Optical state and seasonal vegetation are independent of SAR disturbance.
// These helpers require the host script's collections, masks and grid helpers.
function opticalEmpty(bands, proj) {
  return ee.Image.constant(bands.map(function() { return 0; })).rename(bands)
    .toFloat().setDefaultProjection(proj).updateMask(ee.Image.constant(0));
}
function opticalNative(window) {
  // An all-masked fallback makes empty historical periods safe. It contributes
  // neither a measurement nor a valid day to any composite.
  var fallback = opticalEmpty(['B8'], ee.Projection('EPSG:32636', [10, 0, 0, 0, -10, 0]));
  return ee.Image(window.select('B8').merge(ee.ImageCollection.fromImages([fallback])).first())
    .projection();
}
function safeOpticalDaily(collection, proj, bands) {
  var daily = dailyMosaics(collection, proj);
  return daily.merge(ee.ImageCollection.fromImages([opticalEmpty(bands, proj)]));
}
function ndviPeriod(window, fixedGrid) {
  var native = opticalNative(window);
  var proj = fixedGrid ? projection : native;
  var usable = window.linkCollection(qa, ['cs']).map(function(image) {
    var nir = image.select('B8');
    var red = image.select('B4');
    var sum = nir.add(red);
    var ndvi = nir.subtract(red).divide(sum).rename('ndvi').toFloat()
      .updateMask(sum.gt(0)).updateMask(clearOptical(image))
      .updateMask(nir.mask().and(red.mask())).setDefaultProjection(nir.projection());
    var output = fixedGrid ? aggregateValid(ndvi) : ndvi;
    return output.copyProperties(image, ['system:time_start', 'system:index']);
  });
  var daily = safeOpticalDaily(usable, proj, ['ndvi']);
  var days = daily.select('ndvi').count().unmask(0).rename('ndvi_days')
    .setDefaultProjection(proj).clip(gaza);
  var valid = days.gte(settings.minOpticalDays).rename('ndvi_valid');
  var ndvi = daily.select('ndvi').median().setDefaultProjection(proj)
    .updateMask(valid).rename('ndvi').clip(gaza);
  return {ndvi: ndvi, days: days, valid: valid};
}
function seasonPeriod(epoch, index) {
  var length = settings.seasonWindowDays * 86400000;
  var start = index === 1 ? Date.parse(epoch.start) : Date.parse(epoch.end) - length;
  var end = index === 1 ? start + length : Date.parse(epoch.end);
  return {label: epoch.label, start: new Date(start).toISOString(), end: new Date(end).toISOString()};
}
function clearDayPriority(score, utcDay) {
  // One quality step (0.0001) outweighs every date difference in a 48-day window.
  // The earlier UTC day breaks ties; NDVI itself never determines selection.
  return score.multiply(10000).round().toDouble().multiply(100000).subtract(utcDay);
}
function selectClearDays(daily, proj) {
  var first = daily.qualityMosaic('priority').setDefaultProjection(proj);
  var remaining = daily.map(function(image) {
    return image.updateMask(image.select('utc_day').neq(first.select('utc_day')));
  });
  var second = remaining.qualityMosaic('priority').setDefaultProjection(proj);
  var selected = ee.ImageCollection.fromImages([first.select('ndvi'), second.select('ndvi')]);
  var days = daily.select('ndvi').count().unmask(0).rename('ndvi_days').setDefaultProjection(proj).clip(gaza);
  var selectedDays = selected.count().unmask(0).rename('selected_days').setDefaultProjection(proj).clip(gaza);
  var valid = selectedDays.gte(2).rename('ndvi_valid');
  return {ndvi: selected.median().setDefaultProjection(proj).updateMask(valid).rename('ndvi').clip(gaza),
    valid: valid, days: days, selectedDays: selectedDays,
    firstDay: first.select('utc_day').rename('selected_day_1').updateMask(valid).clip(gaza),
    secondDay: second.select('utc_day').rename('selected_day_2').updateMask(valid).clip(gaza)};
}
function clearDayNdviPeriod(window, fixedGrid) {
  var native = opticalNative(window), proj = fixedGrid ? projection : native;
  var usable = window.linkCollection(qa, ['cs']).map(function(image) {
    var nir = image.select('B8'), red = image.select('B4'), sum = nir.add(red);
    var ndvi = nir.subtract(red).divide(sum).rename('ndvi');
    var packed = ndvi.addBands(image.select('cs').rename('clear_score'))
      .updateMask(sum.gt(0)).updateMask(clearOptical(image))
      .updateMask(nir.mask().and(red.mask())).setDefaultProjection(nir.projection());
    packed = fixedGrid ? aggregateValid(packed) : packed;
    var utcDay = ee.Image.constant(ee.Date(image.get('system:time_start'))
      .difference(ee.Date('1970-01-01'), 'day').floor()).rename('utc_day')
      .setDefaultProjection(proj).updateMask(packed.select('ndvi').mask());
    return packed.addBands(utcDay).addBands(clearDayPriority(packed.select('clear_score'), utcDay).rename('priority'))
      .toDouble().copyProperties(image, ['system:time_start', 'system:index']);
  });
  // Same-day duplicates count as one observation, using the established stable mosaic order.
  var daily = dailyMosaics(usable, proj).merge(ee.ImageCollection.fromImages([
    opticalEmpty(['ndvi', 'clear_score', 'utc_day', 'priority'], proj).toDouble()
  ]));
  var result = selectClearDays(daily, proj);
  result.ids = window.aggregate_array('system:index');
  return result;
}
function legacyProbabilityPeriod(source, fixedGrid) {
  var native = opticalNative(source.window);
  var proj = fixedGrid ? projection : native;
  var keys = source.predictions.aggregate_array('scene_key');
  var linked = source.window.filter(ee.Filter.inList('scene_key', keys))
    .linkCollection(qa, ['cs'])
    .linkCollection(source.predictions, dwBands, null, 'scene_key');
  var usable = linked.map(function(image) {
    var probabilities = image.select(dwBands).toFloat()
      .setDefaultProjection(image.select('B8').projection());
    var valid = probabilities.mask().reduce(ee.Reducer.min())
      .and(image.select(['B4', 'B8']).mask().reduce(ee.Reducer.min()));
    probabilities = probabilities.updateMask(valid).updateMask(clearOptical(image));
    var output = fixedGrid ? aggregateValid(probabilities) : probabilities;
    return output.copyProperties(image, ['system:time_start', 'system:index']);
  });
  var daily = safeOpticalDaily(usable, proj, dwBands);
  var days = daily.select('built').count().unmask(0).rename('dw_days')
    .setDefaultProjection(proj).clip(gaza);
  var valid = days.gte(settings.minOpticalDays).rename('dw_valid');
  var probabilities = daily.select(dwBands).mean().setDefaultProjection(proj)
    .updateMask(valid).clip(gaza);
  return {probabilities: probabilities, days: days, valid: valid};
}
function legacySurfaceClass(ndvi, probabilities) {
  var threshold = settings.landProbability === undefined ? settings.builtProbability : settings.landProbability;
  var top = probabilities.reduce(ee.Reducer.max());
  // Exact ties are ambiguous; class ordering must not decide their meaning.
  var unique = probabilities.eq(top).reduce(ee.Reducer.sum()).eq(1);
  function likely(band) {
    return probabilities.select(band).gte(threshold)
      .and(probabilities.select(band).eq(top)).and(unique);
  }
  return ndvi.multiply(0).where(likely('built'), 2).where(likely('bare'), 3)
    .where(likely('water'), 4).where(ndvi.gte(settings.ndvi), 1)
    .toByte().rename('class');
}
function builtBareSupport(ndvi, probabilities) {
  // Observed disagreement remains a valid zero vote, not a missing day.
  return probabilities.select(['built', 'bare']).gte(settings.builtBareProbability)
    .and(ndvi.lt(settings.ndvi));
}
function probabilityPeriod(source, fixedGrid) {
  var native = opticalNative(source.window), proj = fixedGrid ? projection : native;
  var keys = source.predictions.aggregate_array('scene_key');
  // Bound the derived-key join BEFORE mapping keys; scanning the full QA
  // archive for each tile can exhaust the interactive map memory budget.
  var quality = qa.filterDate(source.period.start, source.period.end).filterBounds(bounds)
    .filter(ee.Filter.stringEndsWith('system:index', 'T36RXV')).map(addSceneKey);
  var linked = source.window.filter(ee.Filter.inList('scene_key', keys))
    .linkCollection(quality, ['cs'], null, 'scene_key')
    .linkCollection(source.predictions, dwBands, null, 'scene_key');
  var packedBands = dwBands.concat(['ndvi']);
  var usable = linked.map(function(image) {
    var nir = image.select('B8'), red = image.select('B4'), sum = nir.add(red);
    var ndvi = nir.subtract(red).divide(sum).rename('ndvi');
    var packed = image.select(dwBands).addBands(ndvi).toFloat()
      .setDefaultProjection(nir.projection());
    var valid = packed.mask().reduce(ee.Reducer.min()).and(sum.gt(0));
    packed = packed.updateMask(valid).updateMask(clearOptical(image));
    // Average the paired observations before testing daily support at 20 m.
    var output = fixedGrid ? aggregateValid(packed) : packed;
    return output.copyProperties(image, ['system:time_start', 'system:index']);
  });
  // The common packed mask keeps NDVI and all probabilities on the same scene
  // when mosaicking duplicate UTC dates. The masked fallback adds no vote.
  var daily = safeOpticalDaily(usable, proj, packedBands);
  var days = daily.select('ndvi').count().unmask(0).rename('dw_days')
    .setDefaultProjection(proj).clip(gaza);
  var valid = days.gte(settings.minOpticalDays).rename('dw_valid');
  var probabilities = daily.select(dwBands).mean().setDefaultProjection(proj)
    .updateMask(valid).clip(gaza);
  var ndvi = daily.select('ndvi').median().setDefaultProjection(proj)
    .updateMask(valid).rename('cover_ndvi').clip(gaza);
  var supportDays = daily.map(function(image) {
    return builtBareSupport(image.select('ndvi'), image.select(dwBands));
  }).sum().unmask(0).setDefaultProjection(proj).clip(gaza);
  return {probabilities: probabilities, ndvi: ndvi, supportDays: supportDays,
    days: days, valid: valid};
}
function surfaceClass(ndvi, probabilities, supportDays, days) {
  var top = probabilities.reduce(ee.Reducer.max());
  var unique = probabilities.eq(top).reduce(ee.Reducer.sum()).eq(1);
  var water = probabilities.select('water').gte(settings.landProbability)
    .and(probabilities.select('water').eq(top)).and(unique);
  function supported(band) {
    var votes = supportDays.select(band).toDouble();
    // Double precision and a tiny tolerance retain exact integer ratios such as
    // 2/3; max(1) avoids division by zero for fully unobserved periods.
    var fraction = votes.divide(days.toDouble().max(1));
    return probabilities.select(band).gte(settings.builtBareProbability)
      .and(votes.gte(settings.minClassSupportDays))
      .and(fraction.gte(settings.classSupportFraction - 1e-9));
  }
  return ndvi.multiply(0).where(supported('built'), 2).where(supported('bare'), 3)
    .where(water, 4).where(ndvi.gte(settings.ndvi), 1)
    .toByte().rename('class');
}
function opticalEpoch(source, fixedGrid) {
  var vegetation = ndviPeriod(source.window, fixedGrid);
  var dwResult = probabilityPeriod(source, fixedGrid);
  var coverValid = dwResult.valid.rename('cover_valid');
  var cover = surfaceClass(dwResult.ndvi, dwResult.probabilities, dwResult.supportDays, dwResult.days)
    .updateMask(coverValid).clip(gaza);
  return {ndvi: vegetation.ndvi, ndviDays: vegetation.days, ndviValid: vegetation.valid,
    probabilities: dwResult.probabilities, dwDays: dwResult.days,
    dwValid: dwResult.valid, cover: cover, coverValid: coverValid,
    coverNdvi: dwResult.ndvi, supportDays: dwResult.supportDays};
}
function legacyBuiltBaseline(source) {
  var vegetation = ndviPeriod(source.window, false);
  var dwResult = legacyProbabilityPeriod(source, false);
  return legacySurfaceClass(vegetation.ndvi, dwResult.probabilities).eq(2)
    .updateMask(vegetation.valid.and(dwResult.valid)).clip(gaza);
}
function seasonalDecline(delta, baseline) {
  var threshold = settings.ndviDecline === undefined ? 0.20 : settings.ndviDecline;
  return delta.lt(-threshold).and(baseline.gte(settings.ndvi)).rename('seasonal_decline');
}
function seasonalEpoch(epoch, currentOptical, fixedGrid) {
  var referenceYears = settings.seasonYears || [2017, 2018, 2019, 2020, 2021, 2022];
  var minimumYears = settings.minSeasonYears === undefined ? 4 : settings.minSeasonYears;
  var native = opticalNative(s2.filterDate(epoch.start, epoch.end));
  var proj = fixedGrid ? projection : native;
  var references = referenceYears.map(function(year) {
    // Retain month, day and UTC time, including the exclusive end timestamp.
    // The epochs in this script do not cross New Year or contain 29 February.
    var start = String(year) + epoch.start.slice(4);
    var end = String(year) + epoch.end.slice(4);
    return {year: year, start: start, end: end,
      selection: clearDayNdviPeriod(s2.filterDate(start, end), fixedGrid)};
  });
  var annual = ee.ImageCollection.fromImages(references.map(function(reference) {
    return reference.selection.ndvi.set('reference_year', reference.year).setDefaultProjection(proj);
  }));
  var years = annual.count().unmask(0).rename('reference_years').setDefaultProjection(proj).clip(gaza);
  var baselineValid = years.gte(minimumYears).rename('baseline_valid');
  // Equal weight per year prevents years with more clear scenes dominating.
  var baseline = annual.median().setDefaultProjection(proj).updateMask(baselineValid)
    .rename('seasonal_ndvi').clip(gaza);
  var valid = baselineValid.and(currentOptical.ndviValid).rename('seasonal_valid');
  var delta = currentOptical.ndvi.subtract(baseline).rename('seasonal_delta')
    .updateMask(valid).clip(gaza);
  var eligible = baseline.gte(settings.ndvi).updateMask(valid).rename('reference_vegetation');
  var decline = seasonalDecline(delta, baseline).updateMask(valid);
  return {baseline: baseline, delta: delta, eligible: eligible, valid: valid,
    years: years, decline: decline, references: references};
}

function radarComposite(source, fixedGrid) {
  var fallback = sarTemplate(ee.Projection('EPSG:32636').atScale(10));
  var native = ee.Image(source.radar[0].merge(ee.ImageCollection([fallback])).first()).select('VV').projection();
  var proj = fixedGrid ? projection : native;
  var days = source.radar.map(function(day) {
    return day.merge(ee.ImageCollection([fallback])).map(function(image) {
      var db = image.select(['VV', 'VH']);
      var power = db.updateMask(db.mask().reduce(ee.Reducer.min())).multiply(Math.LN10 / 10).exp();
      return fixedGrid ? aggregateValid(power) : power;
    }).sort('system:index').mosaic().setDefaultProjection(proj);
  });
  var daily = ee.ImageCollection.fromImages(days);
  return daily.mean().setDefaultProjection(proj).max(1e-10).log10().multiply(10)
    .updateMask(daily.select('VV').count().eq(2));
}

// Multi-observation SAR changes are independent of the optical cover classes.
// This is a variance-standardized change score inspired by PWTT, not a calibrated
// damage probability or a formal p-value. Daily dB values enter the statistics.
// Spatial aggregation and the original 12-day image pairs use linear power.
// S1A / S1D are NOT cross-calibrated here; their differences remain a confounder.
var sarConfig = {
  reference: {platform: 'A', start: '2022-10-07', end: '2023-10-07', minDays: 20},
  windows: [null,
    {platform: 'A', start: '2025-10-10T09:00:00Z', end: '2025-12-09T09:00:00Z', minDays: 5},
    {platform: 'D', start: '2026-09-13', end: '2026-11-12', minDays: 5}],
  minimumEffectDb: 3,
  minimumScore: 3,
  standardErrorFloorDb: 0.5,
  minimumSupport: 0.60
};

function sarCollection(period) {
  return s1.filter(ee.Filter.eq('platform_number', period.platform))
    .filterDate(period.start, period.end);
}
function sarTemplate(proj) {
  return ee.Image.constant([0, 0]).rename(['VV', 'VH']).toFloat()
    .setDefaultProjection(proj).updateMask(ee.Image.constant(0));
}
function sarDaily(collection, fixedGrid) {
  // The masked fallback contributes neither an observation nor a value.
  var fallback = sarTemplate(ee.Projection('EPSG:32636').atScale(10));
  var first = ee.Image(collection.merge(ee.ImageCollection([fallback])).first());
  var proj = fixedGrid ? projection : first.select('VV').projection();
  var prepared = collection.map(function(image) {
    var db = image.select(['VV', 'VH']);
    var power = db.updateMask(db.mask().reduce(ee.Reducer.min()))
      .multiply(Math.LN10 / 10).exp();
    power = fixedGrid ? aggregateValid(power) : power;
    return power.copyProperties(image, ['system:time_start', 'system:index'])
      .set('utc_day', ee.Date(image.get('system:time_start')).format('yyyy-MM-dd'));
  });
  var dates = ee.List(prepared.aggregate_array('utc_day')).distinct().sort();
  var daily = ee.ImageCollection.fromImages(dates.map(function(day) {
    return prepared.filter(ee.Filter.eq('utc_day', day)).sort('system:index')
      .mosaic().setDefaultProjection(proj).max(1e-10).log10().multiply(10).toFloat()
      .set('utc_day', day).set('system:time_start', ee.Date(day).millis());
  }));
  return {daily: daily, projection: proj, template: sarTemplate(proj), dates: dates};
}
function sarSummary(period, fixedGrid) {
  var collection = sarCollection(period);
  var inputs = sarDaily(collection, fixedGrid);
  var safeDaily = inputs.daily.merge(ee.ImageCollection([inputs.template]));
  var count = safeDaily.select('VV').count().rename('count')
    .setDefaultProjection(inputs.projection).unmask(0, false).clip(gaza);
  var valid = count.gte(period.minDays).rename('valid');
  var mean = safeDaily.mean().setDefaultProjection(inputs.projection).updateMask(valid);
  var variance = safeDaily.reduce(ee.Reducer.sampleVariance()).rename(['VV', 'VH'])
    .setDefaultProjection(inputs.projection).max(0).updateMask(valid);
  return {daily: safeDaily, mean: mean, variance: variance, count: count,
    valid: valid, projection: inputs.projection, period: period,
    dates: inputs.dates, ids: collection.aggregate_array('system:index')};
}
function sarStandardError(before, after) {
  return before.variance.divide(before.count.max(1))
    .add(after.variance.divide(after.count.max(1))).sqrt()
    .max(sarConfig.standardErrorFloorDb);
}
function sarQualified(effect, signedScore, support) {
  return effect.abs().gte(sarConfig.minimumEffectDb)
    .and(signedScore.abs().gte(sarConfig.minimumScore))
    .and(support.gte(sarConfig.minimumSupport));
}
function sarCompare(before, after) {
  var valid = before.valid.and(after.valid).rename('valid');
  var effect = after.mean.subtract(before.mean).updateMask(valid);
  var standardError = sarStandardError(before, after);
  var signedScore = effect.divide(standardError).updateMask(valid);
  // A qualifying polarization must meet ALL three conditions itself; we never
  // combine the effect from VV with a score or recurrence from VH.
  var direction = effect.gte(0).multiply(2).subtract(1);
  var support = after.daily.map(function(image) {
    return image.subtract(before.mean).multiply(direction)
      .gte(sarConfig.minimumEffectDb).updateMask(valid);
  }).sum().divide(after.count.max(1)).rename(['VV', 'VH'])
    .setDefaultProjection(after.projection).updateMask(valid);
  var qualified = sarQualified(effect, signedScore, support);
  return {
    score: signedScore.abs().reduce(ee.Reducer.max()).rename('score').clip(gaza),
    effectVV: effect.select('VV').rename('deltaVV').clip(gaza),
    effectVH: effect.select('VH').rename('deltaVH').clip(gaza),
    candidate: qualified.reduce(ee.Reducer.max()).toByte().rename('candidate')
      .updateMask(valid).clip(gaza),
    valid: valid.clip(gaza),
    support: support,
    count: after.count,
    signedScore: signedScore
  };
}
function sarAnalysis(fixedGrid) {
  var reference = sarSummary(sarConfig.reference, fixedGrid);
  var windows = [null, sarSummary(sarConfig.windows[1], fixedGrid),
    sarSummary(sarConfig.windows[2], fixedGrid)];
  return {
    reference: reference,
    windows: windows,
    // T0 is not an evaluated change state: no fabricated zero baseline.
    changes: [null, sarCompare(reference, windows[1]), sarCompare(reference, windows[2])],
    direct: sarCompare(windows[1], windows[2])
  };
}

// Build each data family only when requested. No regional reduction on map events.
function allValid(images) {
  var common = images[0].unmask(0, false);
  images.slice(1).forEach(function(image) { common = common.and(image.unmask(0, false)); });
  return common.clip(gaza);
}
function candidateTransitions(before, after, common) {
  return before.multiply(0).where(before.and(after), 1)
    .where(before.not().and(after), 2).where(before.and(after.not()), 3)
    .toByte().rename('transition').updateMask(common);
}
var caches = {preview: {}, analysis: {}};
function getSurface(fixedGrid) {
  var cache = fixedGrid ? caches.analysis : caches.preview;
  if (!cache.surface) {
    var optical = sources.map(function(source) { return opticalEpoch(source, fixedGrid); });
    var land10 = worldCover.neq(80).clip(gaza);
    var landWeight = fixedGrid ? gridMean(land10.toFloat()) : land10.toFloat();
    cache.surface = {optical: optical, landWeight: landWeight,
      land: landWeight.gt(0),
      coverCommon: allValid(optical.map(function(o) { return o.coverValid; })).and(landWeight.gt(0)),
      ndviCommon: allValid(optical.map(function(o) { return o.ndviValid; })).and(landWeight.gt(0))};
  }
  return cache.surface;
}
function getUrbanWeight(fixedGrid) {
  var cache = fixedGrid ? caches.analysis : caches.preview;
  if (!cache.urban) {
    // Union the two 10 m binary maps BEFORE aggregation. Probability is not a
    // building fraction. Missing 2023 DW adds no new urban cells to WorldCover.
    // Freeze the previous optical baseline so stricter cover labels cannot
    // silently change the existing SAR denominator or candidate areas.
    var prewar = legacyBuiltBaseline(sources[0]).unmask(0, false);
    var urban10 = worldCover.eq(50).or(prewar).and(worldCover.neq(80))
      .setDefaultProjection(worldCover.projection()).clip(gaza);
    cache.urban = fixedGrid ? gridMean(urban10.toFloat()) : urban10.toFloat();
  }
  return cache.urban;
}
function getSeason(fixedGrid) {
  var cache = fixedGrid ? caches.analysis : caches.preview;
  if (!cache.season) {
    var surface = getSurface(fixedGrid);
    var items = epochs.map(function(epoch, i) {
      var period = seasonPeriod(epoch, i), window = s2.filterDate(period.start, period.end);
      var current = clearDayNdviPeriod(window, fixedGrid);
      var item = seasonalEpoch(period, {ndvi: current.ndvi, ndviValid: current.valid}, fixedGrid);
      item.current = current; item.period = period;
      item.background = rgbComposite({window: window});
      return item;
    });
    cache.season = {items: items, common: allValid(items.map(function(item) { return item.valid; })).and(surface.land)};
  }
  return cache.season;
}
function getRadar(fixedGrid) {
  var cache = fixedGrid ? caches.analysis : caches.preview;
  if (!cache.radar) {
    var radar = sarAnalysis(fixedGrid);
    radar.common = allValid([radar.changes[1].valid, radar.changes[2].valid, radar.direct.valid]);
    radar.transition = candidateTransitions(radar.changes[1].candidate, radar.changes[2].candidate, radar.common);
    cache.radar = radar;
  }
  return cache.radar;
}
function getPair(fixedGrid) {
  var cache = fixedGrid ? caches.analysis : caches.preview;
  if (!cache.pair) {
    var images = sources.map(function(source) { return radarComposite(source, fixedGrid); });
    cache.pair = {images: images,
      common: allValid(images.map(function(image) { return image.mask().reduce(ee.Reducer.min()); })),
      deltas: [null, images[1].subtract(images[0]), images[2].subtract(images[1])]};
  }
  return cache.pair;
}
function sarUrbanRgb(image) {
  // Display adaptation of Monja B. Sebela's Urban Areas script:
  // https://custom-scripts.sentinel-hub.com/custom-scripts/sentinel-1/urban_areas/
  // Apply its fixed RGB rule to linear sigma0 from the existing pair composite.
  // This is not a gamma0 reproduction or an urban/building classification.
  var power = image.multiply(Math.LN10 / 10).exp();
  var vv = power.select('VV'), vh = power.select('VH');
  return ee.Image.cat([vh.multiply(5.5).gt(0.5), vv, vh.multiply(8)])
    .clamp(0, 1).toFloat().rename(['red', 'green', 'blue']);
}
function sarUrbanDifference(before, after, common) {
  var rgb = sarUrbanRgb(after).subtract(sarUrbanRgb(before)).abs();
  // RGB is a display transform. Require a physical backscatter difference too,
  // so crossing the binary red-channel threshold alone cannot trigger a mark.
  var visible = after.subtract(before).abs().reduce(ee.Reducer.max()).gte(3)
    .and(rgb.reduce(ee.Reducer.max()).gt(0)).updateMask(common).rename('urban_changed');
  return {rgb: rgb.updateMask(common), visible: visible};
}
function surfaceDisplayClass(image) {
  return image.where(image.eq(0), 3).toByte().rename('display_class');
}
function bareGainComparison(before, after, common) {
  // Compare raw labels: the brown display group must not turn uncertainty
  // into a confirmed bare transition.
  var previous = before, current = after;
  var known = previous.gt(0).and(current.gt(0));
  var compared = known.and(common).rename('compared');
  var uncertain = known.not().and(common).rename('uncertain');
  var wasBare = previous.eq(3).updateMask(compared);
  var isBare = current.eq(3).updateMask(compared);
  var gain = wasBare.not().and(isBare).rename('bare_gain');
  return {gain: gain, loss: wasBare.and(isBare.not()).rename('bare_loss'),
    retained: wasBare.and(isBare).rename('bare_retained'), before: wasBare, after: isBare,
    compared: compared, uncertain: uncertain,
    origin: previous.where(gain.not(), 0).updateMask(compared).rename('bare_origin')};
}
function getBareGain(fixedGrid) {
  var cache = fixedGrid ? caches.analysis : caches.preview;
  if (!cache.bareGain) {
    var surface = getSurface(fixedGrid), common = surface.coverCommon;
    var comparisons = [null];
    [1, 2].forEach(function(i) {
      comparisons[i] = bareGainComparison(surface.optical[i - 1].cover, surface.optical[i].cover, common);
    });
    // Optical classification only: SAR availability does not restrict this mode.
    cache.bareGain = {common: common, comparisons: comparisons,
      baseline: surfaceDisplayClass(surface.optical[0].cover).updateMask(common)};
  }
  return cache.bareGain;
}
function pairCoverComparison(before, after, vvDelta, common) {
  var previous = before;
  var current = after;
  var known = previous.gt(0).and(current.gt(0));
  var compared = known.and(common).rename('compared');
  var uncertain = known.not().and(common).rename('uncertain');
  var changed = previous.eq(current).not().updateMask(compared).rename('cover_changed');
  // Destination 0 means a known, unchanged class. Uncertain pairs are masked.
  var destination = current.where(changed.not(), 0).updateMask(compared).rename('destination');
  var vvGroup = vvDelta.multiply(0).where(vvDelta.gte(3), 1).where(vvDelta.lte(-3), 2)
    .toByte().updateMask(common).rename('vv_group');
  // Keep the independent SAR overlay even where optical labels are uncertain.
  return {changed: changed, destination: destination, vvGroup: vvGroup,
    compared: compared, uncertain: uncertain};
}
function pairOutline(flag, common) {
  // Display only: the inner one-pixel boundary never expands the SAR region.
  // Suppress edges next to missing data; no erosion enters area statistics.
  var valid = common.unmask(0, false).gt(0);
  var binary = flag.unmask(0, false).and(valid);
  var kernel = {radius: 1, kernelType: 'square', units: 'pixels', iterations: 1};
  return binary.and(binary.focalMin(kernel).not()).and(valid.focalMin(kernel)).selfMask();
}
function getPairCover(fixedGrid) {
  var cache = fixedGrid ? caches.analysis : caches.preview;
  if (!cache.pairCover) {
    var surface = getSurface(fixedGrid), pair = getPair(fixedGrid);
    var common = allValid([surface.coverCommon, pair.common]).and(surface.land);
    var comparisons = [null];
    [1, 2].forEach(function(i) {
      comparisons[i] = pairCoverComparison(surface.optical[i - 1].cover,
        surface.optical[i].cover, pair.deltas[i].select('VV'), common);
    });
    cache.pairCover = {common: common, comparisons: comparisons,
      baseline: surfaceDisplayClass(surface.optical[0].cover).updateMask(common)};
  }
  return cache.pairCover;
}
var modeItems = ['地表被覆', '新たな裸地・瓦礫', '同季節の植生変化', 'SAR変化（長期参照）', '停戦後の変化', 'SAR差＋地表被覆変化', 'SAR Urban差分＋被覆変化', 'SAR Urban＋被覆変化', 'SAR差（12日ペア）', '自然色（合成）'];
var modeKeys = ['cover', 'bareGain', 'season', 'sar', 'post', 'pairCover', 'sarUrbanDiff', 'sarUrban', 'pair', 'rgb'];
function modeKey(value) { return modeKeys.indexOf(value) >= 0 ? value : modeKeys[modeItems.indexOf(value)]; }
function modeSelectItems() {
  return modeItems.map(function(label, i) { return {label: translate(label), value: modeKeys[i]}; });
}
function siteSelectItems() {
  return sites.map(function(site, i) { return {label: translate(site.name), value: 'site' + i}; });
}
function backgroundSelectItems() {
  return [{label: translate('標準表示'), value: 'standard'},
    {label: translate('Sentinel-2光学画像'), value: 'optical'}];
}
var sarUrbanDifferenceColor = '#6a3d9a';
var pairCoverSarGroups = [
  {code: 1, name: 'VV上昇 ≥ +3 dB', color: '#b2182b'},
  {code: 2, name: 'VV低下 ≤ −3 dB', color: '#2166ac'},
  {code: 0, name: '−3 < VV差 < +3 dB', color: '#ccd1d7'}
];
// Display colors only; candidate masks and area calculations are unchanged.
var sarCandidateColor = '#e63946';
var sarOutsideColor = '#e4e7ec';
var sarDifferenceViz = {min: -6, max: 6, palette: ['2166ac', 'f7f7f7', 'b2182b']};
var transitionClasses = [
  {code: 1, name: '両時点で候補', color: sarCandidateColor},
  {code: 2, name: '新たに候補', color: '#b89a60'},
  {code: 3, name: '候補条件から外れた', color: '#6f83a8'},
  {code: 0, name: '両時点とも非該当', color: '#d2cdc0'}
];
function dateLabel(date) {
  return date.slice(0, 10).replace(/-/g, '/');
}
function periodLabel(period) { return dateLabel(period.start) + '–' + dateLabel(period.end); }
function siteGeometry(site) {
  return site.wholeArea ? gaza : ee.Geometry.Point([site.lon, site.lat]).buffer(site.radius, 1).intersection(gaza, 1);
}
function formatHa(value) { return typeof value === 'number' && isFinite(value) ? value.toFixed(1) : translate('欠測'); }
function surfaceDisplayValues(values, epochIndex) {
  var prefix = 't' + epochIndex + '_c';
  return classes.map(function(item) {
    var value = values[prefix + item.code];
    if (item.code === 3) {
      var pending = values[prefix + '0'];
      return typeof value === 'number' && isFinite(value) && typeof pending === 'number' && isFinite(pending) ? value + pending : null;
    }
    return typeof value === 'number' && isFinite(value) ? value : null;
  });
}
function addLegend(parent, name, color) {
  parent.add(ui.Panel([localizedLabel('', {backgroundColor: color, border: '1px solid #bdc5cc', padding: '7px', margin: '2px 6px 2px 0'}),
    localizedLabel(name, {fontSize: '11px', margin: '3px 0'})], ui.Panel.Layout.flow('horizontal')));
}
function addSarDifferenceLegend(parent) {
  ['VV低下（−6 dB）', '差が小さい（0 dB）', 'VV上昇（+6 dB）'].forEach(function(name, i) {
    addLegend(parent, name, '#' + sarDifferenceViz.palette[i]);
  });
}
function addOutlineLegend(parent, name, color) {
  parent.add(ui.Panel([localizedLabel('', {backgroundColor: '#ffffff', border: '2px solid ' + color,
    padding: '6px', margin: '2px 6px 2px 0'}),
    localizedLabel(name, {fontSize: '11px', margin: '3px 0'})], ui.Panel.Layout.flow('horizontal')));
}
function note(parent, text, color) { parent.add(localizedLabel(text, {fontSize: '11px', color: color || '#455568', whiteSpace: 'pre-wrap'})); }
function chart(parent, title, labels, series, rows, stacked, unit) {
  note(parent, title);
  var table = {cols: [{id: 'x', label: translate('区分'), type: 'string'}].concat(series.map(function(s, i) {
    return {id: 's' + i, label: translate(s.name), type: 'number'};
  })), rows: labels.map(function(label, i) {
    return {c: [{v: translate(label)}].concat(rows[i].map(function(value) {
      return {v: value === undefined ? null : value, f: formatHa(value) + (unit || ' ha')};
    }))};
  })};
  parent.add(ui.Chart(table).setChartType('ColumnChart').setOptions({isStacked: stacked,
    colors: series.map(function(s) { return s.color; }), height: 240,
    legend: {position: 'bottom', textStyle: {fontSize: 10}},
    chartArea: {left: 55, right: 12, top: 12, bottom: 68},
    hAxis: {textStyle: {fontSize: 10}}, vAxis: {title: translate(unit || '面積 (ha)')}}));
}
function makeStatistics(key) {
  // Same comparison domain and raw statistics; RGB colors are display only.
  if (key === 'sarUrban' || key === 'sarUrbanDiff') key = 'pairCover';
  var surface = getSurface(true);
  var ha = ee.Image.pixelArea().divide(10000);
  var landHa = ha.multiply(surface.landWeight);
  var bands = [landHa.rename('land_ha')];
  function area(image, mask, weight, name) {
    // Treat common coverage as a numeric gate. updateMask(mask) can replace a
    // fractional boundary mask, making a subset appear larger than the domain.
    // Zero here means no contribution; common_ha separately distinguishes no data.
    bands.push(image.unmask(0, false).multiply(mask.unmask(0, false)).multiply(weight).rename(name));
  }
  if (key === 'cover' || key === 'rgb') {
    area(ee.Image.constant(1), surface.coverCommon, landHa, 'common_ha');
    epochs.forEach(function(epoch, i) {
      [0, 1, 2, 3, 4].forEach(function(code) { area(surface.optical[i].cover.eq(code), surface.coverCommon, landHa, 't' + i + '_c' + code); });
    });
  } else if (key === 'bareGain') {
    var bare = getBareGain(true);
    area(ee.Image.constant(1), bare.common, landHa, 'common_ha');
    [1, 2].forEach(function(i) {
      var change = bare.comparisons[i], prefix = 'bare_p' + i + '_';
      area(change.compared, bare.common, landHa, prefix + 'compared');
      area(change.uncertain, bare.common, landHa, prefix + 'uncertain');
      ['gain', 'loss', 'retained', 'before', 'after'].forEach(function(name) {
        area(change[name], bare.common, landHa, prefix + name);
      });
      [1, 2, 4].forEach(function(code) {
        area(change.origin.eq(code), bare.common, landHa, prefix + 'from' + code);
      });
    });
  } else if (key === 'season') {
    var season = getSeason(true);
    area(ee.Image.constant(1), season.common, landHa, 'common_ha');
    season.items.forEach(function(item, i) {
      area(item.eligible, season.common, landHa, 't' + i + '_eligible');
      area(item.decline, season.common, landHa, 't' + i + '_decline');
      area(item.delta, season.common, landHa, 't' + i + '_delta_ha');
      area(item.current.valid, surface.land, landHa, 't' + i + '_current_valid_ha');
      area(item.years.gte(settings.minSeasonYears), surface.land, landHa, 't' + i + '_reference_valid_ha');
    });
  } else if (key === 'pairCover') {
    var joint = getPairCover(true);
    area(ee.Image.constant(1), joint.common, landHa, 'common_ha');
    [1, 2].forEach(function(i) {
      var comparison = joint.comparisons[i], prefix = 'joint_p' + i + '_';
      area(comparison.compared, joint.common, landHa, prefix + 'compared');
      area(comparison.uncertain, joint.common, landHa, prefix + 'uncertain');
      area(comparison.changed, joint.common, landHa, prefix + 'changed');
      area(comparison.changed.not(), joint.common, landHa, prefix + 'unchanged');
      // 4 changed destination groups + unchanged, crossed with 3 disjoint VV
      // groups. Sum of these 15 region areas equals this pair's compared area.
      [1, 2, 3, 4, 0].forEach(function(destination) {
        pairCoverSarGroups.forEach(function(group) {
          var flag = comparison.destination.eq(destination).and(comparison.vvGroup.eq(group.code));
          area(flag, joint.common, landHa, prefix + 'c' + destination + '_v' + group.code);
        });
      });
    });
  } else {
    var urbanHa = ha.multiply(getUrbanWeight(true));
    area(ee.Image.constant(1), getUrbanWeight(true).gt(0), urbanHa, 'urban_ha');
    if (key === 'pair') {
      var pair = getPair(true);
      area(ee.Image.constant(1), pair.common, urbanHa, 'common_ha');
      [1, 2].forEach(function(i) {
        var delta = pair.deltas[i];
        area(delta.select('VV'), pair.common, urbanHa, 'p' + i + '_vv_ha');
        [2, 3, 4].forEach(function(threshold) {
          area(delta.abs().reduce(ee.Reducer.max()).gte(threshold), pair.common, urbanHa, 'p' + i + '_db' + threshold);
        });
      });
    } else {
      var radar = getRadar(true);
      area(ee.Image.constant(1), radar.common, urbanHa, 'common_ha');
      [1, 2].forEach(function(i) {
        area(radar.changes[i].candidate, radar.common, urbanHa, 't' + i + '_candidate');
        area(radar.changes[i].score, radar.common, urbanHa, 't' + i + '_score_ha');
      });
      transitionClasses.forEach(function(item) { area(radar.transition.eq(item.code), radar.common, urbanHa, 'tr' + item.code); });
      area(radar.direct.candidate, radar.common, urbanHa, 'direct_candidate');
      area(radar.direct.effectVV, radar.common, urbanHa, 'direct_vv_ha');
    }
  }
  return ee.Image.cat(bands);
}
function renderStatistics(parent, values, site, key) {
  if (key === 'sarUrban' || key === 'sarUrbanDiff') {
    note(parent, 'グラフは既存の被覆変化先×VV差です。SAR Urbanの色別面積・表示差分の面積ではありません。');
    if (key === 'sarUrbanDiff') note(parent, '差分輪郭はVHだけの変化も含みます。その場所はVVのグラフでは「−3 < VV差 < +3 dB」に入る場合があります。');
    key = 'pairCover';
  }
  note(parent, site.wholeArea ? site.name : site.name + '｜半径 ' + site.radius / 1000 + ' km ∩ ガザ地区');
  var common = values.common_ha;
  if (typeof common !== 'number' || common <= 0) {
    note(parent, '比較条件を満たす共通観測がありません。0変化を意味しません。');
    return;
  }
  note(parent, (key === 'cover' || key === 'rgb' || key === 'bareGain' || key === 'season' || key === 'pairCover' ? '共通陸域 ' : '共通人工面（被覆率加重） ') + formatHa(common) + ' ha');
  if (key === 'cover' || key === 'rgb') {
    note(parent, '全陸域 ' + formatHa(values.land_ha) + ' ha。茶色の「裸地・瓦礫・未判別」は判別保留を含み，瓦礫の確定ではありません。');
    // Positive stacked series are drawn bottom to top. Reorder only the chart.
    var coverSeries = classes.filter(function(c) { return c.code !== 2; })
      .concat(classes.filter(function(c) { return c.code === 2; }));
    chart(parent, '地表被覆の面積内訳（SAR判定から独立）', epochs.map(function(e) { return e.label; }), coverSeries,
      epochs.map(function(e, i) {
        var row = surfaceDisplayValues(values, i);
        return coverSeries.map(function(c) { return row[classes.indexOf(c)]; });
      }), true);
  } else if (key === 'bareGain') {
    var origins = classes.filter(function(c) { return c.code === 1 || c.code === 4; })
      .concat(classes.filter(function(c) { return c.code === 2; }));
    chart(parent, '新たに「裸地・瓦礫」へ分類された面積｜変化元の内訳',
      ['戦前→停戦後', '停戦後→直近'], origins.map(function(c) { return {name: (c.code === 2 ? '人工面' : c.name) + 'から', color: c.color}; }),
      [1, 2].map(function(i) { return origins.map(function(c) {
        return values['bare_p' + i + '_compared'] > 0 ? values['bare_p' + i + '_from' + c.code] : null;
      }); }), true);
    origins.slice().reverse().forEach(function(c) { addLegend(parent, c.name + 'から', c.color); });
    [1, 2].forEach(function(i) {
      var prefix = 'bare_p' + i + '_';
      note(parent, (i === 1 ? '戦前→停戦後' : '停戦後→直近') + '：比較可能 ' + formatHa(values[prefix + 'compared']) +
        ' ha／判別保留を含む ' + formatHa(values[prefix + 'uncertain']) + ' ha');
      if (!(values[prefix + 'compared'] > 0)) {
        note(parent, '判別保留のため比較できません。0変化を意味しません。');
        return;
      }
      note(parent, (i === 1 ? '戦前→停戦後' : '停戦後→直近') + '：新規 ' + formatHa(values[prefix + 'gain']) +
        ' ha／区分から外れた ' + formatHa(values[prefix + 'loss']) + ' ha。');
      note(parent, '比較可能範囲内の同区分：' + formatHa(values[prefix + 'before']) + ' → ' + formatHa(values[prefix + 'after']) + ' ha');
    });
    note(parent, '地図とグラフは新規に入った面積であり，純増とは異なります。前後のどちらかが判別保留の場所は，新規・減少・不変のいずれにも数えません。比較可能範囲はペアごとに異なります。');
    note(parent, '裸地様の地表への分類変化であり，瓦礫の発生・量や破壊の確定ではありません。SARの条件は使いません。');
  } else if (key === 'season') {
    chart(parent, '同季節基準の植生と，そこから0.20超低下した範囲', epochs.map(function(e) { return e.label; }),
      [{name: '同季節基準の植生', color: '#7fa674'}, {name: 'NDVI低下候補', color: '#b24d35'}],
      epochs.map(function(e, i) { return [values['t' + i + '_eligible'], values['t' + i + '_decline']]; }), false);
    epochs.forEach(function(e, i) {
      var eligible = values['t' + i + '_eligible'];
      note(parent, e.label + '：基準植生内の低下 ' + (eligible > 0 ? (100 * values['t' + i + '_decline'] / eligible).toFixed(1) + '%' : '対象なし') + '。陸域平均偏差 ' + (values['t' + i + '_delta_ha'] / common).toFixed(3));
      note(parent, '有効観測範囲：今回 ' + formatHa(values['t' + i + '_current_valid_ha']) +
        ' ha／過去基準 ' + formatHa(values['t' + i + '_reference_valid_ha']) + ' ha');
    });
    note(parent, '基準植生は季節ごとに異なります。樹木本数・農地消失率や，低下原因を示す値ではありません。');
  } else if (key === 'pairCover') {
    [1, 2].forEach(function(i) {
      var prefix = 'joint_p' + i + '_';
      note(parent, (i === 1 ? '戦前→停戦後' : '停戦後→直近') + '：比較可能 ' + formatHa(values[prefix + 'compared']) +
        ' ha／判別保留を含む ' + formatHa(values[prefix + 'uncertain']) + ' ha');
      if (!(values[prefix + 'compared'] > 0)) {
        note(parent, '判別保留のため比較できません。0変化を意味しません。');
        return;
      }
      var destinationCodes = [1, 2, 3, 4, 0];
      chart(parent, (i === 1 ? '戦前→停戦後' : '停戦後→直近') + '｜被覆変化先 × VV差',
        ['植生へ', '人工面へ', '裸地等へ', '水面へ', '被覆不変'], pairCoverSarGroups,
        destinationCodes.map(function(code) { return pairCoverSarGroups.map(function(group) {
          return values[prefix + 'c' + code + '_v' + group.code];
        }); }), true);
      note(parent, '被覆区分の変化 ' + formatHa(values[prefix + 'changed']) + ' ha／不変 ' +
        formatHa(values[prefix + 'unchanged']) + ' ha。両者の合計が比較可能面積です。');
    });
    note(parent, '前後とも判別できた4区分で変化を比較します。どちらかが判別保留の場所を，被覆不変とは扱いません。比較可能範囲はペアごとに異なります。');
    note(parent, '統計は輪郭化前の領域を集計。全陸域が対象で，基準人工面の外に生じた変化も含みます。');
    note(parent, 'VV上昇・低下は被害・復旧を確定しません。S1A→S1Dの衛星間差と直近の豪雨の影響は未分離です。', '#925217');
  } else if (key === 'pair') {
    chart(parent, '12日ペア合成間の変化面積・閾値感度', ['戦前→停戦後', '停戦後→直近'],
      [{name: '2 dB以上', color: '#b3cde3'}, {name: '3 dB以上', color: '#6497c3'}, {name: '4 dB以上', color: '#2166ac'}],
      [1, 2].map(function(i) { return [2, 3, 4].map(function(t) { return values['p' + i + '_db' + t]; }); }), false);
    note(parent, 'VV平均差：' + (values.p1_vv_ha / common).toFixed(2) + ' / ' + (values.p2_vv_ha / common).toFixed(2) + ' dB。感度幅は信頼区間ではありません。');
  } else {
    chart(parent, '長期参照からの反復支持候補（T0は評価対象外）', ['停戦後60日', '直近60日'],
      [{name: '候補', color: sarCandidateColor}], [[values.t1_candidate], [values.t2_candidate]], false);
    chart(parent, '候補の遷移：停戦後→直近', ['共通人工面'], transitionClasses,
      [transitionClasses.map(function(c) { return values['tr' + c.code]; })], true);
    note(parent, '60日窓同士の直接変化候補 ' + formatHa(values.direct_candidate) + ' ha。VV平均差 ' + (values.direct_vv_ha / common).toFixed(2) + ' dB。');
    note(parent, '候補から外れた面積は撤去・復旧量ではありません。両時点で候補でも，間の期間や瓦礫の残存は未確認です。');
  }
  if (key === 'sar' || key === 'post' || key === 'pair') {
    note(parent, '基準人工面 ' + formatHa(values.urban_ha) + ' ha。2021建成地と2023年人工面の和集合を被覆率で加重。建物・瓦礫の実面積ではありません。');
    note(parent, 'S1A→S1Dの衛星間差は未補正。直近は豪雨後の撮像を含みます。', '#925217');
  }
}

var side = ui.Panel({style: {width: '370px', padding: '14px', backgroundColor: '#f3f5f7'}});
var appHeading = localizedLabel('ガザ地区の被害状況分析',
  {fontWeight: 'bold', fontSize: '18px', color: '#243746', backgroundColor: '#f3f5f7', margin: '2px 0 16px 0'});
var status = localizedLabel('撮像データを確認中…', {fontSize: '11px', color: '#234968', backgroundColor: '#f3f5f7', margin: '4px 0'});
var languageSelect = ui.Select({items: [{label: '日本語', value: 'ja'}, {label: 'English', value: 'en'}],
  value: appLanguage, style: {width: '125px', margin: '0 0 10px 0'}, onChange: function(value) {
    appLanguage = value === 'en' ? 'en' : 'ja';
    ui.url.set('lang', appLanguage);
    refreshTranslations();
    if (refreshLanguageControls) refreshLanguageControls();
  }});
var languagePanel = ui.Panel([localizedLabel('Language / 言語', {fontSize: '12px', margin: '8px 12px 8px 0'}),
  languageSelect], ui.Panel.Layout.flow('horizontal'), {backgroundColor: '#f3f5f7'});
side.add(appHeading).add(languagePanel).add(status);
var maps = [], titles = [];
epochs.forEach(function() {
  var map = ui.Map();
  map.style().set('stretch', 'both');
  map.setOptions('ROADMAP');
  map.setControlVisibility({all: false, zoomControl: true, scaleControl: true});
  var title = localizedLabel('', {position: 'top-center', fontWeight: 'bold', fontSize: '11px',
    backgroundColor: '#ffffff', whiteSpace: 'pre', padding: '4px 6px'});
  map.add(title); maps.push(map); titles.push(title);
});
var linker = ui.Map.Linker(maps, 'change-bounds');
var noMaps = localizedLabel('表示する地図を左のチェックボックスで選択してください。',
  {stretch: 'both', shown: false, textAlign: 'center', padding: '24px', color: '#455568'});
var mapPanel = ui.Panel(maps.concat([noMaps]), ui.Panel.Layout.flow('horizontal'), {stretch: 'both'});
ui.root.widgets().reset([side, mapPanel]);
ui.root.setLayout(ui.Panel.Layout.flow('horizontal'));

function start(pairProblems) {
  var activeSite = sites[0], busy = false, updatingLanguage = false, lastStatistics = null;
  uiBindingScope = 'static';
  var result = ui.Panel(), legend = ui.Panel(), explanation = localizedLabel('', {fontSize: '11px', whiteSpace: 'pre-wrap',
    margin: '0 0 8px 0', padding: '8px', backgroundColor: '#f3f5f7'});
  var overlayLayers = [], pairCoverLayers = [], pairContourLayers = [], urbanBoundaryLayers = [], urbanDifferenceLayers = [];
  var controlOutlineLayers = [], controlOutlineLegend;
  var mode = ui.Select({items: modeSelectItems(), value: modeKeys[0], onChange: function() {
    if (updatingLanguage) return;
    clearStatistics(); draw();
  }});
  var siteSelect = ui.Select({items: siteSelectItems(), value: 'site0',
    onChange: function(value) {
      if (updatingLanguage) return;
      activeSite = sites[Number(value.slice(4))];
      maps.forEach(function(map) { map.setCenter(activeSite.lon, activeSite.lat, activeSite.zoom); });
      clearStatistics(); draw();
    }});
  var exact = localizedCheckbox({label: '20 m解析表示', value: false, onChange: draw,
    style: {fontSize: '12px', margin: '4px 0'}});
  var mapChoices = epochs.map(function(epoch, i) {
    return localizedCheckbox({label: epoch.label, value: true, style: {fontSize: '12px', margin: '4px 10px 4px 0'},
      onChange: function(shown) {
        // Change layout only. Keep map instances, layers and linked navigation.
        maps[i].style().set('shown', shown);
        noMaps.style().set('shown', !mapChoices.some(function(choice) { return choice.getValue(); }));
      }});
  });
  var mapControls = ui.Panel(mapChoices, ui.Panel.Layout.flow('horizontal'), {margin: '0 0 8px 0'});
  var labels = localizedCheckbox({label: '地図内の説明', value: true, style: {fontSize: '12px', margin: '4px 14px 4px 0'}, onChange: function(shown) {
    titles.forEach(function(title) { title.style().set('shown', shown); });
  }});
  var opacity = ui.Slider({min: 0, max: 100, value: 15, step: 1, style: {stretch: 'horizontal'},
    onChange: updateDisplayOpacity});
  var backgroundChoice = ui.Select({items: backgroundSelectItems(), value: 'standard',
    onChange: function() { if (!updatingLanguage) updateBackground(); }});
  var coverChangeShown = localizedCheckbox({label: '被覆変化の面色を表示', value: true, onChange: function(shown) {
    pairCoverLayers.forEach(function(layer) { layer.setShown(shown); });
  }});
  var sarOutlineShown = localizedCheckbox({label: 'SAR輪郭を表示（VV差 ±3 dB以上）', value: true, onChange: function(shown) {
    pairContourLayers.forEach(function(layer) { layer.setShown(shown); });
  }});
  var jointControls = ui.Panel({widgets: [coverChangeShown, sarOutlineShown], style: {shown: false}});
  var urbanBoundaryShown = localizedCheckbox({label: '被覆変化の輪郭を表示', value: true, onChange: function(shown) {
    urbanBoundaryLayers.forEach(function(layer) { layer.setShown(shown); });
  }});
  var urbanControls = ui.Panel({widgets: [urbanBoundaryShown], style: {shown: false}});
  var urbanDifferenceShown = localizedCheckbox({label: 'SAR Urban差分の輪郭を表示', value: true, onChange: function(shown) {
    urbanDifferenceLayers.forEach(function(layer) { layer.setShown(shown); });
  }});
  var urbanDifferenceControls = ui.Panel({widgets: [urbanDifferenceShown], style: {shown: false}});
  var controlOutlineShown = localizedCheckbox({label: controlAreaTrace.label, value: false,
    style: {fontSize: '12px', margin: '8px 0 0 0'}, onChange: function(shown) {
      controlOutlineLayers.forEach(function(item) { item.setShown(shown); });
      if (controlOutlineLegend) controlOutlineLegend.style().set('shown', shown);
    }});
  function section(title) {
    var panel = ui.Panel({style: {stretch: 'horizontal', padding: '10px 12px', margin: '0 0 10px 0',
      backgroundColor: '#ffffff', border: '1px solid #dfe5ea'}});
    panel.add(localizedLabel(title, {fontSize: '12px', fontWeight: 'bold', color: '#526675', margin: '0 0 8px 0'}));
    return panel;
  }
  function fieldRow(label, widget) {
    widget.style().set({stretch: 'horizontal', margin: '3px 0', fontSize: '12px'});
    return ui.Panel([localizedLabel(label, {width: '80px', fontSize: '12px', color: '#526675', margin: '8px 8px 8px 0'}),
      widget], ui.Panel.Layout.flow('horizontal'), {stretch: 'horizontal'});
  }
  var selectionPanel = section('地点・指標');
  selectionPanel.add(fieldRow('地点', siteSelect)).add(fieldRow('指標', mode));
  var displayPanel = section('地図の表示');
  var opacityBox = fieldRow('透明度', opacity);
  displayPanel.add(mapControls).add(fieldRow('背景', backgroundChoice)).add(opacityBox)
    .add(ui.Panel([labels, exact], ui.Panel.Layout.flow('horizontal')))
    .add(jointControls).add(urbanControls).add(urbanDifferenceControls).add(controlOutlineShown);
  var legendPanel = section('凡例'); legendPanel.add(legend);
  var statsButton = localizedButton({label: 'この地点・指標を集計', onClick: aggregate,
    style: {stretch: 'horizontal', fontSize: '12px', fontWeight: 'bold', margin: '0 0 4px 0'}});
  var methods = ui.Panel({widgets: [explanation], style: {shown: false, padding: '8px', backgroundColor: '#ffffff'}});
  var methodsToggle = localizedCheckbox({label: '方法・注意点・出典', style: {fontSize: '12px', margin: '12px 0 4px 0'},
    onChange: function(show) { methods.style().set('shown', show); }});
  side.widgets().reset([appHeading, languagePanel, selectionPanel, displayPanel, legendPanel, statsButton, status, result, methodsToggle, methods]);
  function methodSection(title, paragraphs) {
    methods.add(localizedLabel(title, {fontWeight: 'bold', fontSize: '12px', color: '#243746', margin: '12px 4px 4px 4px'}));
    paragraphs.forEach(function(text) { note(methods, text); });
  }
  methodSection('表示の読み方', [
    '地表被覆とSAR変化は別の指標です。人工面の灰ベージュは，建物の残存・健全性を示しません。\n茶色の「裸地・瓦礫・未判別」は裸地様の地表と判別保留をまとめた表示です。未判別は観測があっても分類条件を満たさない場所で，瓦礫や破壊を意味しません。',
    '新たな裸地・瓦礫：元の中央図は戦前→停戦後，右図は停戦後→直近の比較です。\n植生・人工面・水面から，この区分へ新たに変わった場所だけを赤で示します。以前から同区分だった場所や，前後どちらかが判別保留の場所は含めません。',
    '新規面積は純増とは異なります。土・砂と瓦礫を分離できないため，瓦礫の発生や破壊を確定する値ではありません。瓦礫量・撤去量・建物数・高さは算出していません。',
    'SAR変化の増減やスコアは，被害・復旧の確定や被害確率を意味しません。A/D衛星間差，水分変化，残存スペックルの影響があります。高解像度画像による独立した精度検証は未実施です。'
  ]);
  methodSection('背景・透明度・欠測', [
    '地図内の期間は日付だけを表示します。解析日時はUTCで，開始を含み終了を含まない区間です。正確な時刻は設定値とConsoleの撮像情報で確認できます。',
    '「背景」で標準表示と各時点のSentinel-2光学画像を切り替えます。光学画像は各時点の通常24日間の自然色合成です。解析対象外にも背景を表示し，変化の色がない共通観測内は背景画像が見えます。',
    '透明度は0%で指標が不透明，100%で対象レイヤーが透明になります。光学背景では，地表被覆やSAR Urbanの色面も調整できます。\n背景と透明度の操作は，分類条件・共通観測範囲・面積集計に影響しません。',
    '光学背景にも品質マスクを適用します。灰色の観測不足は，0変化や無被害を意味しません。背景画像だけが見える場所と，指標の判定対象を区別して読んでください。'
  ]);
  methodSection('地表被覆と植生の解析条件', [
    '地表被覆：同じ撮像日に結合したS2とDynamic Worldを，共通品質マスクで日別合成します。そのNDVI中央値 ≥ 0.30を植生とします。水面は平均確率 ≥ 0.50かつ単独最多です。SARで分類を上書きしません。',
    '人工面・裸地様：平均確率 ≥ 0.60に加え，同日の確率 ≥ 0.60かつNDVI < 0.30となる日が2日以上，かつ有効日の2/3以上の場合だけ採用します。条件を満たさない場所は内部で判別保留とし，地図と地表被覆グラフでは「裸地・瓦礫・未判別」の茶色へまとめます。このしきい値は保守的な選別ルールであり，現地検証済みの正解率ではありません。',
    '光学品質：Cloud Score+のcs ≥ 0.65とSCL品質マスクを使用します。解析には有効2日以上，自然色表示には1日以上が必要です。植生解析はDW・SARの欠測から独立しています。',
    '変化の分母：3時点共通観測域のうち，比較する前後とも判別保留でない場所だけを集計します。比較可能面積と判別保留を含む面積を併記し，両者の合計は共通観測面積です。新規の裸地等にはSAR条件を加えません。',
    '同季節の植生：候補48日から，画素ごとにcsが高い異なる2日を選びます。同点なら早い日を採用し，NDVIの最大値では選びません。\n2017～2022年の同暦48日にも同じ方法を使い，有効4年以上の年別値の中央値を基準にします。基準NDVI ≥ 0.30で0.20超低下した範囲を候補とします。'
  ]);
  methodSection('SARの解析条件', [
    'SAR面積の基準人工面は従来の2021年建成地と旧2023年光学分類の和集合を維持します。今回の厳格化でSAR候補やその分母を変更しません。',
    '長期参照：戦前1年の有効20日以上と，評価60日の有効5日以上を比較します。60日窓は停戦当日の状態ではなく，期間の代表状態です。\n日別dB平均差を標準誤差で割るPWTT型スコアを用い，標準誤差の下限は0.5 dBです。同一偏波で絶対差 ≥ 3 dB，絶対スコア ≥ 3，同方向の3 dB逸脱が60%以上の日にある場合を候補とします。',
    'SAR差＋地表被覆変化：変化後の被覆区分を面色，12日ペア間のVV差が+3 dB以上／−3 dB以下の領域を赤／青の輪郭で表示します。3時点の光学・SAR共通陸域が対象です。輪郭化は表示専用で，面積は元の領域から集計します。',
    'SAR Urban：12日ペアのσ0を線形値へ戻し，R=(5.5×VH>0.5)，G=VV，B=8×VHを0～1へ制限します。Monja B. SebelaのUrban Areas式をσ0へ適用した表示で，元サービスのγ0表示の完全再現ではありません。色は建物や被害の分類を示しません。',
    'SAR Urban＋被覆変化：被覆の変更先を色の輪郭で重ねます。変化領域の内部や欠測近傍に輪郭がない場合もあるため，輪郭がないことを不変とは扱いません。',
    'SAR Urban差分：表示RGBの絶対差が非0で，元のVVまたはVHの絶対差が3 dB以上の領域を紫の輪郭で示します。紫は増減の方向を示しません。RGBが飽和して同色になった変化は表示差分に含まれません。'
  ]);
  methodSection('IDFの支配エリア', [
    '添付された地図の色付き領域を概略トレースした参照輪郭です。図中の日付表記は2026年10月12日です。現在の支配状況を独立に確認した境界ではありません。',
    '三つの地図に同じ参照輪郭を重ねます。戦前・停戦後・直近それぞれの撮像時点の支配状況を示すものではありません。\n画像の線幅・変形・文字の重なりによる位置の不確かさを含み，細部の境界判定や面積集計には使いません。'
  ]);
  methodSection('集計範囲', [
    '比較に必要な時点の共通有効範囲を固定し，EPSG:32636・20 mで面積を集計します。概観は縮尺に依存するため，解析と同じグリッドを見るには「20 m解析表示」を選びます。',
    '全域選択時はガザ地区全域，個別地点はガザ市・デイル・アル・バラが半径3.5 km，その他が1 kmの円とガザ境界の交差を対象とします。円の境界線は表示しません。地図の表示枚数や移動で集計範囲は変わりません。'
  ]);
  methodSection('出典', []);
  [
    ['PWTT 原著', 'https://doi.org/10.1016/j.rse.2025.115025'],
    ['FAO／UNOSATの歴史的NDVI比較', 'https://unitar.org/results-evidence-learning/cropland-damage-assessment-space-gaza-strip'],
    ['Dynamic World', 'https://developers.google.com/earth-engine/datasets/catalog/GOOGLE_DYNAMICWORLD_V1'],
    ['SAR Urban原式（Monja B. Sebela）', 'https://custom-scripts.sentinel-hub.com/custom-scripts/sentinel-1/urban_areas/'],
    ['Sentinel-1衛星間較正', 'https://sar-mpc.eu/about/faq/'],
    ['UNEPの瓦礫推計方法', 'https://www.unep.org/en/what-we-do/waste/sustainable-debris-management/sustainable-debris-management-gaza'],
    ['OCHA 2026年11月の豪雨', 'https://www.ochaopt.org/content/humanitarian-situation-report-heavy-rains-gaza-strip-8-november-2026']
  ].forEach(function(item) { methods.add(localizedLabel(item[0], {fontSize: '11px', color: '#235c96'}, item[1])); });
  if (pairProblems.length) note(methods, '12日ペア検証：' + pairProblems.join(' / '), '#9b3030');
  var backgrounds = sources.map(rgbComposite);
  var controlFeatures = ee.FeatureCollection([
    ee.Feature(ee.Geometry.Polygon(controlAreaTrace.coordinates, null, false))
  ]);
  var controlOutlineImages = [
    {image: controlFeatures.style({color: 'ffd400', fillColor: 'ffd40026', width: 2}), name: controlAreaTrace.label + '（黄線）'}
  ];
  var standardBackgroundLayers = [], opticalBackgroundLayers = [], opticalBlendLayers = [];
  var standardBackgroundLegend = [], backgroundCaptions = [];
  var opticalBackgroundMissingColor = '#a4acb4';
  function opticalBackgroundSelected() { return backgroundChoice.getValue() === 'optical'; }
  function updateDisplayOpacity() {
    var alpha = 1 - opacity.getValue() / 100;
    overlayLayers.forEach(function(item) { item.setOpacity(alpha); });
    opticalBlendLayers.forEach(function(item) { item.setOpacity(opticalBackgroundSelected() ? alpha : 1); });
  }
  function updateMapTitles() {
    var optical = opticalBackgroundSelected();
    backgroundCaptions.forEach(function(caption, i) {
      setLocalizedValue(titles[i], optical ? caption.optical : caption.standard);
    });
  }
  function updateBackground() {
    var optical = opticalBackgroundSelected(), key = modeKey(mode.getValue());
    standardBackgroundLayers.forEach(function(item) { item.setShown(!optical); });
    opticalBackgroundLayers.forEach(function(item) { item.setShown(optical); });
    standardBackgroundLegend.forEach(function(item) { item.style().set('shown', !optical); });
    var adjustable = key !== 'rgb' && (key !== 'cover' || optical);
    opacity.setDisabled(!adjustable);
    opacityBox.style().set('shown', adjustable);
    updateDisplayOpacity();
    updateMapTitles();
  }
  function standardLegend(name, color) {
    var panel = ui.Panel();
    addLegend(panel, name, color); legend.add(panel); standardBackgroundLegend.push(panel);
  }
  function draw() {
    uiBindings.map = [];
    uiBindingScope = 'map';
    var key = modeKey(mode.getValue()), fixed = exact.getValue();
    // Read the legend top to bottom in the same order as the stacked bars.
    var legendClasses = [2, 4, 3, 1].map(function(code) {
      return classes.filter(function(c) { return c.code === code; })[0];
    });
    var sarMode = key === 'sar' || key === 'post' || key === 'pair';
    var jointMode = key === 'pairCover';
    var urbanMode = key === 'sarUrban';
    var urbanDifferenceMode = key === 'sarUrbanDiff';
    var bareMode = key === 'bareGain';
    var surface = getSurface(fixed), geometry = siteGeometry(activeSite);
    var urban, radar, season, pair, joint, bare;
    if (bareMode) bare = getBareGain(fixed);
    if (key === 'sar' || key === 'post') { radar = getRadar(fixed); urban = getUrbanWeight(fixed); }
    if (key === 'pair' && !pairProblems.length) { pair = getPair(fixed); urban = getUrbanWeight(fixed); }
    if ((jointMode || urbanMode || urbanDifferenceMode) && !pairProblems.length) joint = getPairCover(fixed);
    if ((urbanMode || urbanDifferenceMode) && !pairProblems.length) pair = getPair(fixed);
    if (key === 'season') season = getSeason(fixed);
    overlayLayers = []; pairCoverLayers = []; pairContourLayers = []; urbanBoundaryLayers = []; urbanDifferenceLayers = []; legend.clear();
    controlOutlineLayers = [];
    standardBackgroundLayers = []; opticalBackgroundLayers = []; opticalBlendLayers = [];
    standardBackgroundLegend = []; backgroundCaptions = [];
    jointControls.style().set('shown', jointMode);
    urbanControls.style().set('shown', urbanMode);
    urbanDifferenceControls.style().set('shown', urbanDifferenceMode);
    explanation.style().set('shown', !bareMode && key !== 'cover' && key !== 'rgb');
    statsButton.setDisabled(busy || ((key === 'pair' || jointMode || urbanMode || urbanDifferenceMode) && pairProblems.length > 0));
    if (key === 'cover' || key === 'rgb') {
      legendClasses.forEach(function(c) { addLegend(legend, c.name, c.color); });
      setLocalizedValue(explanation, '地表被覆とSAR変化は別の指標です。人工面の灰ベージュは建物の残存・健全性を示しません。茶色の「裸地・瓦礫・未判別」は裸地様の地表と判別保留の合計です。');
    } else if (bareMode) {
      addLegend(legend, '新たに「裸地・瓦礫」へ変化', '#b2182b');
      standardLegend('該当する変化なし（比較可能範囲）', '#f7f7f7');
      addLegend(legend, '前後のどちらかが判別保留', uncertainColor);
      addLegend(legend, '共通観測なし（光学）', missingColor);
      note(legend, '左：戦前の地表被覆');
      legendClasses.forEach(function(c) { addLegend(legend, c.name, c.color); });
      setLocalizedValue(explanation, '');
    } else if (key === 'season') {
      addLegend(legend, 'NDVI低下（−0.4）', '#b24d35');
      addLegend(legend, '基準と同程度（0）', '#f3f0e8');
      addLegend(legend, 'NDVI上昇（+0.4）', '#25854c');
      setLocalizedValue(explanation, '候補48日から場所ごとに雲の少ない2日を選択し，2017–2022年の同季節基準と比較します。NDVI差 −0.4〜+0.4。必要な観測が不足する場所は灰色です。');
    } else if (key === 'sar') {
      addLegend(legend, '複数観測で支持されたSAR変化候補', sarCandidateColor);
      standardLegend('候補条件に非該当（共通観測内）', '#ffffff');
      setLocalizedValue(explanation, '戦前1年に対する60日窓の変化。T0は評価対象外。A→D衛星間差は未補正，直近は豪雨後を含みます。');
    } else if (key === 'post') {
      note(legend, '中央：60日窓の直接VV差');
      addSarDifferenceLegend(legend);
      note(legend, '右：候補の遷移');
      transitionClasses.forEach(function(c) { addLegend(legend, c.name, c.color); });
      setLocalizedValue(explanation, '中央＝60日窓同士の直接VV差（青 −6〜赤 +6 dB）。右＝長期参照からの候補の遷移。条件外化は撤去ではありません。A→D未補正。');
    } else if (urbanDifferenceMode) {
      note(legend, '面色：判別できた被覆変化・未判別（左は戦前の被覆）');
      legendClasses.forEach(function(c) { addLegend(legend, c.name, c.color); });
      standardLegend('被覆区分が不変（比較可能範囲）', '#f7f7f7');
      addOutlineLegend(legend, 'SAR Urban表示差分（VVかVHの絶対差 ≥ 3 dB）', sarUrbanDifferenceColor);
      addLegend(legend, '共通観測なし（光学・SAR）', missingColor);
      setLocalizedValue(explanation, pairProblems.length ? '12日ペアの実メタデータが不成立です。代替画像へ置換しません。' :
        '中央＝戦前→停戦後，右＝停戦後→直近。茶色は裸地様への変化と前後どちらかの未判別を含みます。Urban表示色も変わった領域の縁を紫で重ねます。紫は増減の方向を示しません。');
    } else if (urbanMode) {
      note(legend, 'SAR Urban（反射の組合せ）');
      addLegend(legend, '緑成分：VV', '#008000');
      addLegend(legend, 'VHの反射：青～紫系（強いVHに赤を加算）', '#8040c0');
      note(legend, '輪郭：変化後の被覆区分（中央・右）');
      legendClasses.forEach(function(c) { addOutlineLegend(legend, c.code === 3 ? c.name : c.name + 'へ変化', c.color); });
      addLegend(legend, '共通観測なし（光学・SAR）', missingColor);
      setLocalizedValue(explanation, pairProblems.length ? '12日ペアの実メタデータが不成立です。代替画像へ置換しません。' :
        '3枚とも各時点のSAR Urban。中央＝戦前→停戦後，右＝停戦後→直近。輪郭は判別できた被覆変化で，茶色は前後どちらかの未判別も含みます。光学背景ではSAR面も透過します。輪郭のない内部にも変化はあります。');
    } else if (jointMode) {
      note(legend, '面色：判別できた被覆変化・未判別（左は戦前の被覆）');
      legendClasses.forEach(function(c) { addLegend(legend, c.name, c.color); });
      standardLegend('被覆区分が不変（比較可能範囲）', '#f7f7f7');
      addOutlineLegend(legend, 'VV上昇 ≥ +3 dB（輪郭）', '#b2182b');
      addOutlineLegend(legend, 'VV低下 ≤ −3 dB（輪郭）', '#2166ac');
      addLegend(legend, '共通観測なし', missingColor);
      standardLegend('陸域の外（対象外）', sarOutsideColor);
      setLocalizedValue(explanation, pairProblems.length ? '12日ペアの実メタデータが不成立です。代替画像へ置換しません。' :
        '中央＝戦前→停戦後，右＝停戦後→直近。面色は判別できた被覆変化で，茶色は前後どちらかの未判別も含みます。赤青の輪郭はVV差で，被覆不変・保留の場所にも表示します。');
    } else {
      if (!pairProblems.length) addSarDifferenceLegend(legend);
      setLocalizedValue(explanation, pairProblems.length ? '12日ペアの実メタデータが不成立です。代替画像へ置換しません。' : '中央＝T0→T1，右＝T1→T2のVV差。青 −6〜赤 +6 dB。A→D衛星間差は未補正。');
    }
    if (sarMode && urban) standardLegend('基準人工面の外（対象外）', sarOutsideColor);
    controlOutlineLegend = ui.Panel({style: {shown: controlOutlineShown.getValue()}});
    addLegend(controlOutlineLegend, controlAreaTrace.label + '・概略', '#fff9d9');
    legend.add(controlOutlineLegend);
    maps.forEach(function(map, i) {
      var layers = [], caption = epochs[i].label, mask;
      function layer(image, viz, name, overlay) {
        var display = fixed ? image.clip(geometry) : image;
        var item = localizedMapLayer(display, viz, name, true, overlay ? 1 - opacity.getValue() / 100 : 1);
        layers.push(item); if (overlay) overlayLayers.push(item);
        return item;
      }
      function standardLayer(image, viz, name) {
        var item = layer(image, viz, name, false);
        item.setShown(!opticalBackgroundSelected()); standardBackgroundLayers.push(item);
        return item;
      }
      function opticalLayer(image, viz, name) {
        var item = layer(image, viz, name, false);
        item.setShown(opticalBackgroundSelected()); opticalBackgroundLayers.push(item);
        return item;
      }
      function blendLayer(image, viz, name) {
        var item = layer(image, viz, name, false);
        opticalBlendLayers.push(item);
        return item;
      }
      opticalLayer(backgrounds[i], rgbViz, '背景S2自然色（通常24日合成）');
      // Optical availability affects the background only; valid SAR remains visible.
      var backgroundMissing = backgrounds[i].mask().reduce(ee.Reducer.min()).unmask(0, false).not().selfMask().clip(gaza);
      opticalLayer(backgroundMissing, {palette: [opticalBackgroundMissingColor.slice(1)]}, '光学背景の観測不足');
      if (bareMode) {
        standardLayer(ee.Image.constant(1).clip(gaza), {palette: [sarOutsideColor.slice(1)]}, '対象外の背景');
        standardLayer(bare.common.selfMask(), {palette: ['f7f7f7']}, '共通観測陸域（該当する変化なしの背景）');
      } else if (jointMode || urbanMode || urbanDifferenceMode) {
        standardLayer(ee.Image.constant(1).clip(gaza), {palette: [sarOutsideColor.slice(1)]}, '陸域外・対象外');
        if (joint) standardLayer(joint.common.selfMask(), {palette: ['f7f7f7']}, '共通観測陸域（被覆不変の背景）');
      } else if (sarMode && i > 0) {
        // Standard mode retains the opaque underlays, independent of opacity.
        standardLayer(ee.Image.constant(1).clip(gaza), {palette: [sarOutsideColor.slice(1)]}, 'SAR表示背景');
        if (urban) standardLayer(urban.gt(0).selfMask(), {palette: ['ffffff']}, '基準人工面');
      } else if (key !== 'cover') standardLayer(key === 'season' ? season.items[i].background : backgrounds[i], rgbViz, 'S2自然色');
      if (key === 'cover') {
        blendLayer(surface.optical[i].cover.updateMask(surface.coverCommon), coverViz, '地表被覆');
        mask = surface.coverCommon;
      } else if (bareMode) {
        mask = bare.common;
        if (i === 0) {
          blendLayer(bare.baseline, coverViz, '戦前の地表被覆');
          caption = '戦前の地表被覆\n新規変化の比較基準';
        } else {
          blendLayer(bare.comparisons[i].uncertain.selfMask(), {palette: [uncertainColor.slice(1)]}, '前後のどちらかが判別保留');
          layer(bare.comparisons[i].gain.selfMask(), {palette: ['b2182b']}, '新たに裸地・瓦礫へ変化', true);
          caption = (i === 1 ? '戦前→停戦後' : '停戦後→直近') + '\n新たな裸地・瓦礫';
        }
      } else if (key === 'season') {
        layer(season.items[i].delta.updateMask(season.common), {min: -0.4, max: 0.4, palette: ['b24d35', 'f3f0e8', '25854c']}, '同季節NDVI偏差', true);
        mask = season.common;
      } else if (key === 'sar') {
        if (i > 0) {
          layer(radar.changes[i].candidate.updateMask(radar.common).updateMask(urban.gt(0)).selfMask(), {palette: [sarCandidateColor.slice(1)]}, '反復支持SAR候補', true);
          mask = radar.common.or(urban.eq(0));
          caption += '\nSAR ' + periodLabel(sarConfig.windows[i]);
        } else caption += '\nSAR参照 ' + periodLabel(sarConfig.reference) + '\nT0の候補面積は評価対象外';
      } else if (key === 'post') {
        if (i === 1) layer(radar.direct.effectVV.updateMask(radar.common).updateMask(urban.gt(0)), sarDifferenceViz, '60日窓の直接VV差', true);
        if (i === 2) layer(radar.transition.updateMask(urban.gt(0)), {min: 0, max: 3, palette: ['d2cdc0', sarCandidateColor.slice(1), 'b89a60', '6f83a8']}, '候補の遷移', true);
        if (i > 0) mask = radar.common.or(urban.eq(0));
        caption = i === 0 ? '戦前の自然色' : i === 1 ? '停戦後→直近：直接VV差' : '停戦後→直近：候補の遷移';
        if (i > 0) caption += '\nT1 ' + periodLabel(sarConfig.windows[1]) + '\nT2 ' + periodLabel(sarConfig.windows[2]);
      } else if (urbanDifferenceMode) {
        if (joint) {
          mask = joint.common;
          if (i === 0) {
            blendLayer(joint.baseline, coverViz, '戦前の地表被覆');
            caption = '戦前の地表被覆\n差分の比較基準';
          } else {
            blendLayer(joint.comparisons[i].uncertain.selfMask(), {palette: [uncertainColor.slice(1)]}, '前後のどちらかが判別保留');
            blendLayer(joint.comparisons[i].destination.selfMask(),
              {min: 1, max: 4, palette: ['25854c', 'c9c3b8', 'c46d3b', '409db5']}, '変化後の地表被覆（4区分）');
            var urbanDifference = sarUrbanDifference(pair.images[i - 1], pair.images[i], joint.common);
            var differenceLayer = layer(pairOutline(urbanDifference.visible, joint.common),
              {palette: [sarUrbanDifferenceColor.slice(1)]}, 'SAR Urban差分（内側輪郭）', true);
            differenceLayer.setShown(urbanDifferenceShown.getValue()); urbanDifferenceLayers.push(differenceLayer);
            caption = (i === 1 ? '戦前→停戦後' : '停戦後→直近') + '：被覆変化＋SAR Urban差分';
            caption += '\nS1' + epochs[i - 1].platform + ' ' + epochs[i - 1].sar.join('・') +
              '\n→ S1' + epochs[i].platform + ' ' + epochs[i].sar.join('・');
          }
        } else {
          layer(surface.land.selfMask(), {palette: [missingColor.slice(1)]}, '12日ペア不成立', false);
          caption += '\n12日ペアを確認できないため比較なし';
        }
      } else if (urbanMode) {
        if (joint) {
          mask = joint.common;
          blendLayer(sarUrbanRgb(pair.images[i]).updateMask(joint.common),
            {bands: ['red', 'green', 'blue'], min: 0, max: 1, gamma: 1}, 'SAR Urban（σ0版）');
          caption += '\nSAR Urban（σ0版）\nS1' + epochs[i].platform + ' ' + epochs[i].sar.join('・');
          if (i > 0) {
            var urbanComparison = joint.comparisons[i];
            var knownClasses = classes.filter(function(c) { return c.code > 0; });
            var edges = knownClasses.map(function(c) { return pairOutline(urbanComparison.destination.eq(c.code), urbanComparison.compared); });
            var boundaryLayer = function(image, color, name) {
              var item = layer(image, {palette: [color.slice(1)]}, name, true);
              item.setShown(urbanBoundaryShown.getValue()); urbanBoundaryLayers.push(item);
            };
            knownClasses.forEach(function(c, j) { boundaryLayer(edges[j], c.color, c.name + 'へ変化（輪郭）'); });
            boundaryLayer(pairOutline(urbanComparison.uncertain, joint.common), uncertainColor, '前後のどちらかが判別保留（輪郭）');
            caption += '\n被覆輪郭：' + (i === 1 ? '戦前→停戦後' : '停戦後→直近');
          } else caption += '\n被覆輪郭なし（比較の基準）';
        } else {
          layer(surface.land.selfMask(), {palette: [missingColor.slice(1)]}, '12日ペア不成立', false);
          caption += '\n12日ペアを確認できないため比較なし';
        }
      } else if (jointMode) {
        if (joint) {
          mask = joint.common;
          if (i === 0) {
            blendLayer(joint.baseline, coverViz, '戦前の地表被覆');
            caption = '戦前の地表被覆';
          } else {
            var comparison = joint.comparisons[i];
            var pending = layer(comparison.uncertain.selfMask(), {palette: [uncertainColor.slice(1)]}, '前後のどちらかが判別保留', true);
            pending.setShown(coverChangeShown.getValue()); pairCoverLayers.push(pending);
            var face = layer(comparison.destination.selfMask(), {min: 1, max: 4, palette: ['25854c', 'c9c3b8', 'c46d3b', '409db5']}, '変化後の地表被覆（4区分）', true);
            face.setShown(coverChangeShown.getValue()); pairCoverLayers.push(face);
            pairCoverSarGroups.slice(0, 2).forEach(function(group) {
              var edge = pairOutline(comparison.vvGroup.eq(group.code), joint.common);
              var contour = layer(edge, {palette: [group.color.slice(1)]}, group.name + '（内側輪郭）', true);
              contour.setShown(sarOutlineShown.getValue()); pairContourLayers.push(contour);
            });
            caption = (i === 1 ? '戦前→停戦後' : '停戦後→直近') + '：被覆変化＋VV輪郭';
            caption += '\nS1' + epochs[i - 1].platform + ' ' + epochs[i - 1].sar.join('・') +
              '\n→ S1' + epochs[i].platform + ' ' + epochs[i].sar.join('・');
          }
        } else {
          layer(surface.land.selfMask(), {palette: [missingColor.slice(1)]}, '12日ペア不成立', false);
          caption += '\n12日ペアを確認できないため比較なし';
        }
      } else if (key === 'pair' && pair) {
        if (i > 0) layer(pair.deltas[i].select('VV').updateMask(pair.common).updateMask(urban.gt(0)), sarDifferenceViz, '12日ペア間VV差', true);
        mask = pair.common.or(urban.eq(0));
        caption += '\nS1' + epochs[i].platform + ' ' + epochs[i].sar.join('・');
        if (i > 0) caption += '\n' + (i === 1 ? 'T0→T1' : 'T1→T2');
      }
      // Analytical NoData remains above indicators; the reference outline stays on top.
      if (mask) layer(mask.unmask(0, false).not().updateMask(surface.land).selfMask(), {palette: [missingColor.slice(1)]}, '観測不足', false);
      controlOutlineImages.forEach(function(outline) {
        // Reference lines are not clipped to the selected analytical geometry.
        var item = localizedMapLayer(outline.image, {}, outline.name, controlOutlineShown.getValue(), 1);
        layers.push(item); controlOutlineLayers.push(item);
      });
      map.layers().reset(layers);
      var seasonAnalysisCaption = key === 'season' ?
        '\nNDVI：低雲2日合成\n解析S2候補 ' + dateLabel(season.items[i].period.start) + '〜\n' +
        dateLabel(season.items[i].period.end) : '';
      var opticalCaption = sarMode && i > 0 ? '' : key === 'season' ?
        seasonAnalysisCaption + '\n背景RGB：同48日の晴天日中央値' : '\nS2 ' + periodLabel(epochs[i]);
      var fixedCaption = fixed ? '\n選択範囲：20 m解析表示' : '';
      var selectedOpticalCaption = seasonAnalysisCaption + '\n背景S2 ' + periodLabel(epochs[i]);
      backgroundCaptions.push({standard: caption + opticalCaption + fixedCaption,
        optical: caption + selectedOpticalCaption + fixedCaption});
      titles[i].style().set('shown', labels.getValue());
    });
    updateBackground();
    setLocalizedValue(status, '');
    uiBindingScope = 'static';
  }
  function clearStatistics() {
    lastStatistics = null;
    uiBindings.results = [];
    result.clear();
  }
  function renderCachedStatistics() {
    uiBindings.results = [];
    result.clear();
    if (!lastStatistics) return;
    uiBindingScope = 'results';
    try {
      renderStatistics(result, lastStatistics.values, lastStatistics.site, lastStatistics.key);
    } finally { uiBindingScope = 'static'; }
  }
  function changeLanguage() {
    // Updating labels must not trigger selection callbacks, drawing or evaluation.
    var siteValue = siteSelect.getValue(), modeValue = mode.getValue(), backgroundValue = backgroundChoice.getValue();
    updatingLanguage = true;
    try {
      // GEE retains the value when items reset but clears its displayed label.
      // Clear first so restoring the same stable value also refreshes the label.
      siteSelect.setValue(null, false); mode.setValue(null, false); backgroundChoice.setValue(null, false);
      siteSelect.items().reset(siteSelectItems()); siteSelect.setValue(siteValue, false);
      mode.items().reset(modeSelectItems()); mode.setValue(modeValue, false);
      backgroundChoice.items().reset(backgroundSelectItems()); backgroundChoice.setValue(backgroundValue, false);
    } finally { updatingLanguage = false; }
    updateMapTitles();
    if (lastStatistics) renderCachedStatistics();
  }
  refreshLanguageControls = changeLanguage;
  function aggregate() {
    if (busy) return;
    busy = true;
    [statsButton, siteSelect, mode, exact].forEach(function(widget) { widget.setDisabled(true); });
    clearStatistics();
    var selected = activeSite, key = modeKey(mode.getValue()), geometry = siteGeometry(selected);
    setLocalizedValue(status, '集計中… ' + selected.name + '／' + modeItems[modeKeys.indexOf(key)]);
    function finish(error) {
      busy = false;
      [statsButton, siteSelect, mode, exact].forEach(function(widget) { widget.setDisabled(false); });
      setLocalizedValue(status, error ? '集計できませんでした。再実行できます。' : '集計結果を表示しました。');
      if (error) {
        uiBindingScope = 'results';
        note(result, String(error), '#9b3030');
        uiBindingScope = 'static';
        print(translate('集計エラー'), error);
      }
    }
    try {
      // Allow whole-Gaza multiband sums without coarsening the fixed 20 m grid.
      var sums = makeStatistics(key).reduceRegion({reducer: ee.Reducer.sum(), geometry: geometry,
        crs: grid.crs, crsTransform: grid.crsTransform, bestEffort: false, maxPixels: 1e8, tileScale: 4});
      sums.evaluate(function(values, error) {
        try {
          if (!error) {
            lastStatistics = {values: values || {}, site: selected, key: key};
            renderCachedStatistics();
            print('land_cover_v3_consensus / ' + key + ' / ' + selected.name, values);
            if (key === 'season') {
              var season = getSeason(true);
              print(translate('低雲2日選択：48日候補・cs優先・同点は早いUTC日。採用日バンドは1970-01-01からの日数。'), settings);
              print(translate('植生候補期間・画像ID（各画素の採用日は下の画像バンド）'), season.items.map(function(item) {
                return ee.Dictionary({start: item.period.start, end: item.period.end, ids: item.current.ids,
                  references: item.references.map(function(reference) {
                    return ee.Dictionary({year: reference.year, start: reference.start, end: reference.end,
                      ids: reference.selection.ids});
                  })});
              }));
              print(translate('現在と過去基準の画素別採用日・有効日数'), season.items.map(function(item) {
                function selectionBands(selection) {
                  return selection.firstDay.addBands(selection.secondDay).addBands(selection.days)
                    .addBands(selection.selectedDays).clip(geometry);
                }
                return {current: selectionBands(item.current), references: item.references.map(function(reference) {
                  return selectionBands(reference.selection).set('reference_year', reference.year);
                })};
              }));
            }
            if (key === 'sar' || key === 'post') {
              var radar = getRadar(true);
              print(translate('SAR解析期間・閾値'), sarConfig);
              print(translate('SAR採用日・画像ID（メタデータのみ）'), ee.Dictionary({
                reference: radar.reference.dates, t1: radar.windows[1].dates, t2: radar.windows[2].dates,
                reference_ids: radar.reference.ids, t1_ids: radar.windows[1].ids, t2_ids: radar.windows[2].ids}));
            }
          }
          finish(error);
        } catch (renderError) { finish(renderError); }
      });
    } catch (error) { finish(error); }
  }
  maps.forEach(function(map) { map.setCenter(activeSite.lon, activeSite.lat, activeSite.zoom); });
  draw();
}
function validatePairs(info) {
  var problems = [];
  info.epochs.forEach(function(record, i) {
    var days = record.radar;
    if (!days[0].length || !days[1].length) { problems.push(epochs[i].label + '：撮像不足'); return; }
    var times = days.map(function(scenes) {
      scenes.forEach(function(scene) {
        if (typeof scene['system:time_start'] !== 'number' || !isFinite(scene['system:time_start'])) problems.push(epochs[i].label + '：撮像時刻の欠測');
        if (scene.platform_number !== epochs[i].platform || scene.relativeOrbitNumber_start !== 94 || scene.orbitProperties_pass !== 'DESCENDING') problems.push(epochs[i].label + '：衛星・軌道不一致');
      });
      return Math.min.apply(null, scenes.map(function(scene) { return scene['system:time_start']; }));
    });
    if (Math.abs(times[1] - times[0] - 12 * 86400000) > 10 * 60000) problems.push(epochs[i].label + '：12日±10分不成立');
    var anchor = Date.parse(epochs[i].anchor);
    if (!isFinite(anchor)) problems.push(epochs[i].label + '：基準日時が不正');
    if (i === 1 ? times[0] < anchor : times[1] >= anchor) problems.push(epochs[i].label + '：基準日時の方向不一致');
  });
  return problems;
}
preflight.evaluate(function(info, error) {
  if (error || !info || !info.roi_m2) { setLocalizedValue(status, '境界・撮像データの取得に失敗しました。'); print('Preflight', error || info); return; }
  print(translate('設定と実撮像一覧（期間終端は含まない）'), epochs, info.epochs);
  var problems = validatePairs(info);
  if (problems.length) print(translate('12日ペア検証エラー'), problems);
  start(problems);
});
