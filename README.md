# ただただパンダ

パンダたちを ただただ めでる3Dアプリ。 https://sorafjah.github.io/pandas2/

- ばしょ：竹林の ひろば（ブランコ・すべり台・木のぼり）／仕事中の デスク（ノートPC・ノート・マグ、えんぴつのブランコ、じょうぎのすべり台）
- 見た目：アニメ調／本物ふう（毛なみつき）
- そら：ひる・ゆうがた・よる・ゆき　パンダは1〜8ひき
- なかまは8ひき。顔のもよう・からだ・毛の色と、性格・くせ・声・はやさが ちがう（`js/crew.js`）。かざりは つけはずしできる
- なでる（すりすり）、もちあげる（ながおし）、笹をあげる（じめんをタップ）、ボール、おまかせカメラ、しゃしん

BGMは [BGM集♪](https://sorafjah.github.io/bgm/) の「ゆったり」。3Dモデルは [3Dモデルズ](https://sorafjah.github.io/threejs/) にもあります。

## ファイル
- `js/body.js` 見た目（毛・ぬりわけ・顔）　`js/act.js` 姿勢と動き　`js/brain.js` 気まま（何をするか）
- `js/crew.js` 8ひきの見た目と性格　`js/wear.js` かざり　`js/real.js` 本物ふうの背景・影・ぼけ　`js/room.js` 本物ふうデスクの光・質感・文字
- `real/` 本物ふうデスクの素材。`room.bin` `city.jpg` は @pmndrs/assets（CC0）の実写から、`bake.png` は `tools/bake.py`、`desk.jpg` は `tools/desktex.py` で作成。字は Yomogi と Shippori Mincho（SIL OFL 1.1）を使う文字だけにしたもの
- `js/garden.js` `js/desk.js` ばしょ　`js/kit.js` 材質・空・明かり　`js/main.js` 操作・カメラ・設定　`js/audio.js` 音
- `model/` 体の形。`tools/gen.py` で作る。`tools/export.html` は 3Dモデルズ用の .glb 書き出し
- 直したら `index.html` と `js/main.js` の `?v=` と build を新しくする
