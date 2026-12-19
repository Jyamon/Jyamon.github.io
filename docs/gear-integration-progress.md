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
