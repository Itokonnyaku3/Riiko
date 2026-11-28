# 4面で見分けやすくするもの

8才のプレイヤーが、城の暗さを感じながら通れる床と仕掛けを見分け、使いたい武器を押し、ハナが城全体を照らす変化に気づける。

| 場面 | 受け入れ基準 |
|---|---|
| 風のブーメランを持っている | 剣とブーメランが横並びになり、各ボタンから直接使える。タッチではブーメランを長押しでためる。取得前には剣が出る。 |
| 4面を探検する | 通れる床と壁の境に壁の厚みと足元の縁が見える。ネコが複数の場所で歩き、通行や戦闘を邪魔しない。 |
| 魔王の最終段階と救出 | 闇の鎧は体を覆う形と光る輪郭で見分けられ、月が差すと崩れる。ハナの点灯後は場面を移しながら、牢、まおうの間、回廊が明るくなる様子を見せる。 |

900×600と横向きタブレット相当の画面で確認する。点灯前の暗さの好みは娘さんの試遊で判断する。

## 画像素材

組み込みの画像生成を使用し、ミィの既存スプライトを画風の参照にした。灰色トラと三毛の歩行絵を2コマずつ切り出し、左右の128×128透過PNGとしてそろえた。[城のネコの画像](../../assets/castle-cats/)

```text
A single two-by-two pixel-art sprite sheet for a children's original top-down castle game. Genuine transparent background. Four isolated, small NORMAL QUADRUPED domestic cats, all right-facing side view from a slightly elevated 2.5D viewpoint. The top row is the same slate-grey tabby with a little white chest and cyan-blue collar in two walking poses, left-column front leg reaches forward, right-column opposite legs reach forward. The bottom row is the same cream calico cat with a dark ear spot, rust-orange tail patch and soft red collar in two alternating walking poses. Exactly one whole cat centered in each of the four equal quadrants, same footprint and scale, clear margin/transparency left right top bottom and between all four frames. Small heads and lively raised tails, clean colored pixel contours, readable at 44 pixels. In the existing game reference, match the compact hand-painted pixel-edge shading only. Keep all four cats on four legs, distinguish these castle residents from the humanoid companion. No canvas grid, text, labels, floor, scenery, contact shadow or gradients behind the isolated sprites.
```
