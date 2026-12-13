# 引き継ぎメモ：English Quest（中2英語・冬休みの宿題ゲーム）

ブラウザで動く勉強ゲーム（HTML/CSS/JavaScript、ライブラリなし）。使い方・先生向けの手順は README.md。

## ユーザーについて
- 日本語で会話する。プログラミングは初心者。説明は表や見出しで短く。
- 中学2年生の英語の宿題として、公立中学校の生徒全員が楽しめるものを作っている（先生の立場）。
- 数か月に1度、キャラや問題を追加するアップデートをする予定。生徒の記録は残すこと。

## 作り
- `src/js/` のファイルを番号順につなげて `dist/index.html`（と `gas/index.html`）を作る：`node tools/build.js`
- `node tools/check.js`：問題の書きまちがい・絵のエラー・バトルのバランス（変更したら必ず回す）
- `node tools/check_gas.js`：先生用スクリプト（gas/Code.gs）を仮のシートで動かすテスト（Code.gs を変えたら回す）
- 主なファイル：`10_data_game.js`（キャラ・装備・モンスター・章）、`11_data_ach.js`（称号）、`12_data_more.js`（★のごほうび・無限の塔の設定・称号のつづき）、`20〜28_q_*.js` と `28b_q_more.js`（問題。28b は各章への追加分を push している）、`02_music.js`（BGM：楽譜をその場で鳴らす）、`48_ui_review.js`（ふくしゅうの間・修了証）、`49_ui_tower.js`（無限の塔の入り口）、`29_vocab.js`（単語）、`31_game.js`（数値の計算）、`44_ui_battle.js`（バトル）、`30_save.js`（セーブと先生のシートへの送信）
- 記録：ブラウザの localStorage ＋ Google Apps Script（`gas/Code.gs`）でスプレッドシートに保存。キーは「組-番号」、あいことば4けた。
- セーブの形が変わるときは `Save.migrate` に変換を書く。id は変えない、追加は下に。
- 動作確認：`python -m http.server 8765 --directory dist` を起動して http://localhost:8765/ をブラウザで開く。

## 決めてあること
- 章：助動詞(草原) → 不定詞(ジャングル) → 不定詞・動名詞(地下) → 1年復習(雪山) → 2年1学期復習(砂漠) → 比較(火山・予習) → 受け身(空・予習)。エクストラは第3章クリアで解放。
  - 2026-11-27 ユーザーの希望で砂漠と雪山を入れかえた（学ぶ順番はそのまま、ステージだけ入れかえ）。
- ガチャ：キャラ R63/SR32/SSR5（全117人：R47・SR41・SSR29。c101〜c117 はどうぶつ）、装備 R60/SR32/SSR8。1回300コイン（1章で約1,900コイン）。
- おとも：「ふわまる」1体だけ（レア感のため）。SSR 5% の中にまぎれている（SSRの10%＝全体の約0.5%で固定。Game.PET_IN_SSR）。**生徒には秘密**：ガチャ画面・確率・一覧に出さない。持っているときだけ装備・図鑑に「おとも」タブ。演出はSSRよりさらに特別。
- 絵：ユーザーの希望で「細かめのドット絵」。07_pixel.js がベクターの絵（Art.charSvg など）をその場でドット絵にする（キャラ96×130、モンスター80×80、背景300×150）。結果は localStorage に保存。
- キャラ一覧：`node tools/gallery.js` → preview/gallery.html（先生用）。
- 記録の同期：シートの記録の rev より古いデータは上書きしない（eqSave が reason 'old' を返す → ゲームは Sync.loadNewer で新しいほうを読みこむ）。キー「組-番号」は日付に化けないよう文字の書式で書く。
- 2026-12-08 「やりこみ要素とゲーム性」の希望で追加：ふくしゅうの間（d.miss）、★評価（d.stars・d.starRw）、ガチャチケット（d.tickets）、無限の塔（d.tower、バトルの mode 'tower'）、称号（d.ach）、連続正解ボーナス、BGM、修了証。古いセーブは migrate で、まちがえた問題をふくしゅうリストへ、クリアずみステージを★1にする。
  - 塔の強さの目安は check.js の最後に出る（正答率80%で Lv10 → 平均13階、Lv20 → 平均23階）。
- 2026-12-08 「学生が没頭できるように」の希望で追加：ログインボーナス（d.login）、デイリーミッション（d.mission、13_data_daily.js の MISSIONS。進みは Game.mission(d, 種類, 数) で数える）、必殺技（d.sp、ゲージは持ちこし。ダメージは敵の最大HPの60%まで＝答えずに倒せないように）、宝箱（Game.rollChest）、スピードチャレンジ（51_ui_speed.js、d.speed）、英文の読み上げ（02b_voice.js、opt.voice）、称号を名前の横に出す（profile.title）。計算は 32_game_daily.js。
  - ホームのボタンは3列×5段（メイン・ふくしゅう／塔・スピード・エクストラ／ミッション・神経衰弱・ガチャ／能力・装備・ショップ／図鑑・きろく・アカウント）。
  - 読み上げは、確認用のブラウザに英語の音声がなく、実際の声は未確認。
  - 2026-12-13 「読み上げをネイティブに近く」の希望で 02b_voice.js を作り直し：端末の英語の声に点数をつけて自然な声をえらぶ（Natural/Neural > Premium > Enhanced > Google > ふつう。古い Windows の声は下げ、Apple のおもしろ声・eSpeak は使わない。en-US 優先）。Voice.parts で、話し手（Mother: / A:）・場面の説明 (On the phone)・— ・= ・→ で区切って別々に読む、「May 5」→「May fifth」。英語の声がない端末では🔊ボタンを出さない（Voice.can）。アカウント画面で声（opt.voiceName）と速さ（opt.voiceSlow：ふつう0.92／ゆっくり0.72）をえらべる。
- ユーザーはまだ、これらの新しい要素を遊んだ感想をくれていない。
- まだ確認できていないこと：Google Apps Script に実際に貼りつけて動かすこと（先生のアカウントが必要）。
- 2026-12-08 「キャラをより豪華に・動物キャラを各ランクに」の希望で：服・髪・毛にセル画ふうの影（03_art_chars.js の cel()）。look.tier（10_data_game.js がレア度を入れる）で、SR は金の袖口・マントのふち・金の魔法陣・キラキラ2つ、SSR はさらに虹の魔法陣・キラキラ5つ・すその金・肩かざり。キラキラは spkA/spkB の2組を、07_pixel.js の呼吸のコマで入れかえて光らせる。新しい体 body:'beast'（species で形が決まる。19種類）と持ち物 bone/fish/acorn/bamboo。どうぶつ17人（c101〜c117）と称号 beast3・beastAll、図鑑に「どうぶつ」の進み、ガチャの看板に NEW。キャラのドット絵は 96×130 に（細かく）。ドット絵の保存名は eqpx4_（古い版のものは起動時に消す）。
- 2026-12-12 GitHub に保存：https://github.com/mame2007-code/english-quest （公開）。GitHub Pages で https://mame2007-code.github.io/english-quest/ から遊べる（入口の index.html が dist/index.html へ飛ぶ）。Pages 版は先生のシートにはつながらず、記録はその端末だけに残る。先生用の一覧（preview/、dist/gallery.html）は秘密のおともがのっているので .gitignore で公開していない。直したら node tools/build.js のあと git add -A → git commit → git push で、1〜2分でページも新しくなる。
- 2026-12-12 公開方法 B を追加（ユーザーの希望）：ゲームは GitHub Pages のまま、記録だけ先生の Apps Script（doPost）へ fetch で送る。先生が配るリンク `…/english-quest/?s=<ウェブアプリURL または デプロイID>` の s を localStorage（SAVE_KEY+'_sheet'）に覚え、アドレス欄からは消す。Sync.mode は A も B も 'gas'（Sync.url があれば B）。Content-Type text/plain で送る（CORS の事前確認をさけるため）。Code.gs の守り：eqFind は名前の1文字目だけ返す・キーは「組-番号」の形だけ・あいことばを10回まちがえると30分読めない（CacheService）・あいことばちがいを言われた端末はその画面で送るのをやめる（Sync.stopped）。テスト：node tools/check_gas.js、ブラウザでの確認は node tools/mock_sheet_server.js（port 8777）を起動して dist/index.html?s=http://localhost:8777/exec。先生向け手順は 先生用_準備の手順.md。本物の Apps Script での確認と、40人同時の負荷はまだ。
- 2026-12-12 ユーザーの希望で、あいことば＝生徒の誕生日。登録画面で月・日をえらぶ → Screens.register.birthPin で "MMDD"（3月5日 → "0305"、2/29 まで可）。表示は pinText で「3月5日」。いったん「ゲームが自動で決める」形にしたが、すぐ誕生日に変更した。
