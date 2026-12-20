# C-VAL 統合機材管理 開発記録
2026-12-20

基準コミット: 406533f328830cd3f72a4db17710a17f130e2aec
復元用: backup/gear-integration-20261220
検証用: feature/gear-integration
本番 main は変更しない。BGM Studio は別ブランチ。

## 初期調査
- index.html から sound-lab/shop-check.html と equipment.html にリンク。
- 両画面は equipment.js, equipment-purchase.js, equipment-photos.js, equipment-transfer.js を共有。
- equipment.js は localStorage に所有・WANTS情報を保存し、Tesseract.js 6.0.1 を使用。
- equipment-purchase.js はオフモールへの CORS fetch、テキスト価格解析、価格履歴、店舗検索、IndexedDB のタグ保存を含む。実際の取得成功は未検証。
- 現段階ではソース変更なし。既存機能の実機動作・退行テスト未実施。

## 開発順序と状態
1. SHOP CHECK: 調査開始。OCR縦横、価格取得、手動修正、店舗、履歴、スペックを検証。価格取得失敗時は捏造せず手動登録。外部規約確認は未実施。
2. 共通DB: 未着手。製品IDと個体IDを分離、FOUND/WANT/OWNED/SOLD/DISPOSED、修理状態独立、履歴保持、非破壊移行。
3. WANTS・購入・MY GEAR: 未着手。ステータス変更で連携。
4. カルテ・修理・売却: 未着手。時系列、取得費・手取額・実質所有費。
5. SOUND LAB: 未着手。複数機材の録音条件と評価参照を保持。
6. Excel入出力・バックアップ: 未着手。10シート、列対応、プレビュー、重複確認、関連ファイル復元。
7. YouTube説明リンク: 未着手。未設定時非表示。
8. 統合テスト・公開: 未着手。発見から売却・Excel再取込まで、既存比較・公開音源・CREATORS・AUDIO APPSの退行テスト。iPhone優先。

## 再開条件
最新mainと差分を確認し、既存保存キーとデータ形式を詳細調査。実データや認証情報を公開リポジトリへ置かない。課金・データ消失リスクは事前確認。実機未検証を完成としない。

## SHOP CHECK 修正1
コミット 78407ea5df3dce7e5b4ad9a716eefb1dfdb049f0。equipment-purchase.js のみ変更。URL変更・再読取で旧価格・送料・型番・店舗・状態を消去し、店頭型番の自動流用を停止。古い非同期結果を無効化し、読取中の登録を抑止。6箇所の置換対象が各1件であることを確認。実行・iPhone・退行テストは未実施。外部サイト規約とCORS実測、OCR改善は残課題。本番反映なし。

## 方針確定：既存OCRの保護
ユーザー確認済み：店頭値札OCRは21回の改善を経て動作しているため、アルゴリズム・画像補正・認識パラメータを今回の統合開発で変更しない。認識結果の受け渡しと機材管理を優先する。実機での回帰確認は引き続き必要。既存OCRの分割・再実装も今回の必須範囲から除外する。

## 共通DB 基礎実装
コミット a4f497de11fa04b3b5118dece00501773e1d40c1 に gear-db.js を追加。既存保存データの読み取り専用投影、モデルIDと個体IDの分離、元データ保持、重複ID検出。画面接続・永続化・購入時の同一ID引継ぎ・実行テストは未実施。
ユーザー確認済み：個体IDは自動発行し、通常は表示・入力不要。同一機種の登録時だけ新規個体追加か既存個体更新を選択。製造番号は任意。既存データの自動統合や上書きは行わない。

## 個体IDと購入引継ぎの実装
コミット 65f6dc00402d9aca5213d516818c7f36ec1166a1。equipment.js の登録処理に gearId、同型番の新規/更新選択、購入時の候補ID・discoveryRecord引継ぎを追加。既存キー・保存領域を維持。OCR変更なし。暫定UIはブラウザ確認/入力ダイアログ。実行テスト未実施。購入情報なしの候補移行、重複候補残存時の扱い、共通DB永続化、写真参照の保全を次に検証する。本番未反映。

## 購入引継ぎの保全
コミット 73e49b5b8bdfa6f994894d4674a37a08331c5421。候補の購入情報なし移行を防止、発見時の資料参照を保持、発見時値札の参照を削除対象判定に追加し購入時の直接削除を停止。コミット後のソースで4項目の存在を確認。実行テスト・写真ストア別の削除動作・Excel転送互換性は未確認。本番未反映。

## 機材カルテ初期版
b7db1c73a322872f3c4e3fa9a2c06ff10f5708b3 gear-card.js追加、5db42d0bf7b9efbd6f33a9b64aa3f7eaf2ed7717 equipment.js保存接続、5015422214715919f636c984b418ae6128fd0fa6 equipment.html読込。発見・購入・修理・試聴・追加費用・売却の時系列、試聴/費用/売却入力、売却済み表示。既存localStorageに追加フィールドとして保存。売却済み一覧の分離、費用集計、詳細評価、写真/音源リンク、Excel互換性、実行・iPhoneテストは未実施。OCR変更なし。本番未反映。

## 費用集計・売却一覧
ffcadd8d9601b15f0f27d03b2d87f34658d6469e：購入費＋追加費用、売却手取り、実質所有費をカルテに表示。未入力費用は未確定として扱う。c018e6e9eb9dbabdc5d6444ae3862cb9b3aacb8a：売却済みをMY GEARの折りたたみ一覧に分離、履歴保持。修理費は現状追加費用入力、比較選択からの売却機材除外・売却取消・実行検証は未実施。本番未反映。

## SOUND LAB共通試聴記録 初期版
894eff9a0f7b56a0e4415b669499b128debe3fdd：gear-session.js、85e7dc64dbcd817a8d0462691f89931051a0178c：SOUND LABに追加。所有機材複数選択（売却済み除外）、曲名・収録条件・感想/解析結果手入力、共通sessionIdで一括localStorage保存。fec6e01d11a1cbf90c18d273ff6ecf162059caaf：カルテに組合せ表示、36e8108306aada2a55c9f11b7c24ab735b5ad46e：キャッシュ更新。自動解析値・音源参照・Excel・複数タブ競合・実機検証は未対応。本番未反映。既存比較アルゴリズム・OCR変更なし。

## 解析結果の保存
c9896744afe3ce5927964414cfd5a362f9bc911b：完了表示のある現在の解析iframeから帯域表・区間・補正条件、または差分RMS・相関・時間補正等の表示値を取得し共通試聴記録へ保存。76bc2b1510734ca2ba962902a49d484236f04db1：カルテに保存値表示。5a0cd41ebc26e2dc88475d37dabc387e593ef111、f679c3bc7708430213d1128fd1206cf76104cabf：バージョン更新。解析アルゴリズム未変更。現在表示中の一種類のみ、グラフ画像・音源本体・解析生データ・実機検証未対応。本番未反映。

## 統合Excel・記録バックアップ
26a42b82ada26c1ce0a50fa7b4d244f690ba6ffd、40804a9bedb4890b6ef427841f6583e5c9ee7128：10シートExcel書き出し。0f998b152f21387e499d48043644531ddb5aed69：JSON記録バックアップ、形式・ID重複検査、空の一覧へのみ復元、書込失敗時のロールバック試行。既存Excel入出力は維持。統合Excel再取込、既存データへの安全なマージ、写真/音源実体、ブラウザ実行テスト未対応。本番未反映。

## Automated verification checkpoint — 2026-12-20
- Node syntax and workbook/identity tests passed: run 50550914096.
- Backup validation and duplicate storage key checks passed: runs 50551227555, 50551448895.
- Chromium backup UI passed: run 50552051854 (Ubuntu 24.04 pinned after unsupported Ubuntu 26.04 runner failure).
- Gear card UI expense/listening/sale and net cost passed: run 50552291614.
- Shared SOUND LAB session with simulated analysis DOM, sold exclusion, workbook rows passed: run 50552501873.
- SHOP CHECK actual marketListings and observations export passed: run 50552875950.
- Tests use isolated fixtures; full actual page handoff, real audio/OCR, iPhone, integrated Excel import, photo/audio backup, help links and production deployment remain unverified or unfinished. Main unchanged. Preserve OCR implementation.


### XLSX import blocker
CI 50554582314: raw ZIP XML contains correct Japanese headers; SheetJS array, binary and base64 reads all corrupt the same characters. Legacy reader restored. Next: isolate an independent UTF-8 XML reader for integrated workbook imports; retain strict validation and test actual downloaded workbook roundtrip before release. Main remains unchanged.

### Independent XLSX reader verified
CI run 50555424797 passed actual XLSX download and restore, with exact owned fixture equality. Integrated reader uses native UTF-8 XML decoding and ZIP decompression; legacy reader unchanged. Remaining: Excel-edited/shared-string fixtures, iPhone Safari, full site and media backup. Main unchanged.

## 2026-12-20: Mobile page and public-use boundary
- Actual MY GEAR and SHOP CHECK page smoke tests passed at mobile viewport (run 50556169192).
- Actual MY GEAR JSON backup download and nonempty-storage restore rejection passed (run 50556507650).
- Public-use requirement: no owner-funded AI calls, no embedded AI credentials, no automatic paid services. User data must remain isolated; do not publish personal records or media. Audit existing and new public runtime network calls before release. Optional AI must use the user's own environment, not owner credentials.
- Existing OCR remains frozen. Physical iPhone testing, full discovery-to-sale flow, media backup, safe merge and site-wide network audit remain open. Main remains untouched.

## WANTS LIST and monitoring requirements (user confirmed)
- Keep candidate input simple: manufacturer, model, equipment photo, observed price, store, observation date. Preserve existing records and transfer discovery history on purchase.
- Future optional monitoring: OFF Mall and HiFi-Do; alert on new matching listings regardless of price, price drops, and highlight listings below observed price. Show price, condition, store and listing URL; deduplicate alerts.
- No owner-funded AI or credentials; ordinary scheduled code only if site terms and access permit. Private watchlists must not be published. Background notifications require separate opt-in infrastructure; not implemented or verified.
- Actual MY GEAR sale persistence and prior regression suite passed in run 50557603941. Full purchase handoff browser test remains pending. Main unchanged.

- User confirmed per-item monitoring ON/OFF, default OFF including legacy entries; OFF is memo-only, ON opts into new listing and price alerts. Stop monitoring upon purchase or removal. Do not claim monitoring is active before notification infrastructure is verified.

- User confirmed Afro Audio (アフロオーディオ) alongside HiFi-Do and OFF Mall as priority search sources. Prefer professional store inventory; exclude person-to-person marketplaces from automatic monitoring for now. Verify each site's access terms and technical feasibility before enabling automated checks. Manual search fallback; no automatic purchasing.

- User confirmed normal UI shows Hard Off/OFF Mall only. Collapsed advanced search settings allow individual opt-in to HiFi-Do and Afro Audio, both default OFF. Store preferences per browser; this is discoverable UI, not authentication or secrecy. Per-item alert opt-in remains separate. No automatic monitoring until verified.

## Purchase handoff verification
- Actual mobile-viewport Chromium SHOP CHECK → MY GEAR registration passed (run 50566279584).
- Discovery price history, market listings and reference links preserved (run 50566368954).
- Real PNG blob saved in existing IndexedDB photo store and read after purchase, with identical photo ID (run 50566583527).
- Main unchanged; physical iPhone, photo backup/restore, real OCR and notification delivery remain unverified.

## Photo backup checkpoint
- Optional JSON backup embeds referenced image bytes, with a provisional 12 MiB photo limit. Restore allocates fresh image IDs and remaps references; existing records are protected.
- Actual browser download and restore byte equality passed in run 50568689054. Audio files are not included. Physical iPhone and larger backups remain untested.
- Cache version updated in equipment.html; main remains unchanged.
