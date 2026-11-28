# 4面「やみのしろ」の回廊からエンディング

8才のプレイヤーが、城の仕掛けで試したブーメランやミィへの指示を戦いで使い、ハナと再会して一緒に城に明かりをともせる。

| 開始地点 | 主要タスク | 完了条件 |
|---|---|---|
| 肉球の広間の奥 | かげマントの突進をよける | 影で進む向きを読み、柱に引っかかるか突進が終わったすきに攻撃して回廊を抜ける |
| まおうの間 | 魔王の3段階を攻略する | 柱で弾をよけ、突進後に反撃し、手下が現れたら風車を一度回して月明かりで影のよろいを外す |
| ハナの牢 | 救出し、ハナと城を出る | 牢を開け、ハナがランタンをともし、城のネコたちの見送りとエンディングを見る |

- 見た目とベルの段階ヒントで、次の行動を判断できる。剣とブーメランはそれぞれのボタンで出せる。
- やられた場合や「つづきから」では、開いた扉、ボスの到達段階、救出の進み具合を保持する。以前の4面セーブからも回廊を進める。
- 入口から続く寄り道に、宝箱で眠っている子ネコを置く。救出に必要な道はひと続きにする。
- 対象はキーボードとクリック、横向きタブレットの移動・タップ。1マップで進行と再開を確認する。所要時間と楽しさの最終判断は娘さんの試遊で行う。

## 画像素材

組み込みの画像生成を使用した。城の柱は透過余白を詰めて PNG に、結末の一枚絵は WebP に収録した。

### 城の石柱

- [castle-pillar.png](../../assets/parts/castle-pillar.png)
- 参照は既存の石の家。

```text
Use case: stylized-concept. One isolated, reusable 2D game prop sprite on genuine transparent alpha: a chunky freestanding square dark-castle stone pillar that characters can hide behind in a children's top-down action adventure. Show it from the same south-facing front, slightly-above (2.5D) viewpoint and painted blocky pixel-edge style as the stone cottage reference; reference is for chunky stone rendering and camera only. Use five visible rows of cool desaturated lavender-gray rectangular stone blocks, a wide square base on the ground and simple beveled flat capital, with shallow highlights from upper left. Width is about three quarters of the visible pillar height. Strong clear silhouette at 85 display pixels wide. Single centered complete isolated object, minimal bottom contact shadow, no scenery, floor or cast shadow extending away, no pedestal ornament, no cracks large enough to read as a gap, no figures, text, flames or extra props. Keep generous transparent padding all around.
```

### エンディング

- [ending-castle.webp](../../assets/ending-castle.webp)
- 参照は既存のハナとリイコの立ち絵。

```text
Use case: illustration-story. Create one wide 16:10 illustrated ending scene for the original Japanese children's adventure game ねこの相棒とふしぎの島. At a gothic but welcoming purple-grey stone castle gate at twilight, Hana from reference 1 (human girl with warm brown bob, tiny yellow flower hair clip, salmon dress) has just lit a brass lantern and now walks out beside Riiko from reference 2 (small cream anthropomorphic cat girl wearing a blue tunic, brown cross-body strap and boots), smiling together. At their feet a small orange tabby cat walks alongside and a tiny green-winged fairy hovers. Two small castle guard cats bow goodbye inside the gate in the distance. Amber windows and flickering amber lanterns now light a castle that was dark, against an indigo twilight with a pale moon. Warm, relieved, gently funny, child-friendly. Hand-painted storybook illustration with lightly textured cel-shaded forms, clear readable silhouettes and cohesive blues and golds. Landscape framing with all major characters, lantern and gate inside middle 75 percent, characters in the lower middle. Leave outer edges low detail, showing castle stone and twilight. The two input sprites are identity and costume references only. No lettering, no symbols that look like text, no UI, no margins, no watermark, no extra main characters.
```
