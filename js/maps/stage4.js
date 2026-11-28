// 4面「やみのしろ」― 入口から東の回廊、まおうの間とハナの牢へ。
window.MAPS = window.MAPS || {};
window.MAPS.stage4 = {
  name: "stage4",
  title: "やみのしろ",
  world: { width: 2500, height: 1320, ground: "#30354b" },
  areas: [
    { shape: "rect", x: -20, y: 848, w: 1120, h: 156, kind: "water" },
    { shape: "path", width: 146, kind: "dirt", points: [
      { x: 527, y: 1320 }, { x: 540, y: 1180 }, { x: 540, y: 1076 },
    ] },
    { shape: "rect", x: 190, y: 225, w: 700, h: 624, kind: "stone2" },
    { shape: "rect", x: 464, y: 68, w: 152, h: 180, kind: "stone" },
    { shape: "rect", x: 0, y: 0, w: 1080, h: 145, kind: "stone2", passable: false },
    { shape: "rect", x: 0, y: 145, w: 464, h: 183, kind: "stone2", passable: false },
    { shape: "rect", x: 616, y: 145, w: 464, h: 183, kind: "stone2", passable: false },
    { shape: "rect", x: 0, y: 328, w: 190, h: 520, kind: "stone2", passable: false },
    { shape: "rect", x: 890, y: 328, w: 190, h: 520, kind: "stone2", passable: false },
    { shape: "rect", x: 190, y: 804, w: 264, h: 45, kind: "stone2", passable: false },
    { shape: "rect", x: 626, y: 804, w: 264, h: 45, kind: "stone2", passable: false },
    // 入口の座標を残して、回廊を東へ延ばす。
    { shape: "rect", x: 890, y: -10, w: 1620, h: 1340, kind: "stone2", passable: false },
    { shape: "rect", x: 563, y: 152, w: 398, h: 120, kind: "stone" },
    { shape: "rect", x: 720, y: 244, w: 138, h: 75, kind: "stone" },
    { shape: "rect", x: 920, y: 90, w: 507, h: 510, kind: "stone2" },
    { shape: "rect", x: 1415, y: 184, w: 115, h: 129, kind: "stone" },
    { shape: "rect", x: 1508, y: 90, w: 722, h: 584, kind: "stone2" },
    { shape: "rect", x: 2220, y: 221, w: 99, h: 125, kind: "stone" },
    { shape: "rect", x: 2304, y: 176, w: 155, h: 260, kind: "stone2" },
  ],
  player: { x: 540, y: 1156, maxHp: 4, attack: 6 },
  checkpoints: [
    { id: "cp_castle_entry", x: 540, y: 735 },
    { id: "cp_castle_hall", x: 540, y: 246 },
    { id: "cp_castle_corridor", x: 684, y: 212, r: 45 },
    { id: "cp_castle_duel", x: 972, y: 218, r: 48 },
    { id: "cp_castle_boss", x: 1558, y: 245, r: 47 },
  ],
  gates: [
    {
      id: "gate_drawbridge", x: 540, y: 850, openIf: "castleBridgeDown",
      customDraw: true, switchOnly: true, bridge: { x: 454, y: 838, w: 172, h: 177 },
    },
    {
      id: "gate_paw_hall", x: 540, y: 328, openIf: "castleHallOpen", customDraw: true, switchOnly: true,
      wall: [469, 505, 540, 575, 611].map(x => ({ x, y: 318, r: 15, collisionOnly: true })),
    },
    {
      id: "gate_castle_duel", x: 1468, y: 250, openIf: "castleMantoDefeated", customDraw: true, switchOnly: true,
      wall: [185, 216, 247, 278, 310].map(y => ({ x: 1468, y, r: 17, collisionOnly: true })),
    },
    {
      id: "gate_hana_cell", x: 2268, y: 282, openIf: "castleHanaFreed", customDraw: true, switchOnly: true,
      wall: [222, 251, 280, 309, 342].map(y => ({ x: 2268, y, r: 17, collisionOnly: true })),
    },
  ],
  crystalSwitches: [
    {
      id: "castle_windmill", x: 635, y: 911, r: 32, flag: "castleBridgeDown",
      targetGateId: "gate_drawbridge", boomerangOnly: true, customDraw: true,
      gatePraise: "はね橋が おりていく！",
    },
    {
      id: "castle_moon_windmill", x: 2005, y: 174, r: 42, flag: "castleMoonlight",
      if: "castleBossPhase3", ifNot: "castleBossDefeated", boomerangOnly: true, customDraw: true,
      praise: "月の光が さしこんだ！",
    },
  ],
  cooperativeSwitch: {
    flag: "castleHallOpen", targetGateId: "gate_paw_hall",
    cat: { x: 300, y: 409, r: 37 },
    player: { x: 540, y: 548, r: 33 },
  },
  obstacles: [
    // 広間の小部屋は鉄ごうしで囲み、ミィだけが下をくぐれる。
    ...[192, 222, 252, 282, 312, 342, 372].map(x => ({ x, y: 473, r: 16, collisionOnly: true, catPassable: true })),
    ...[341, 371, 401, 431, 461].map(y => ({ x: 382, y, r: 16, collisionOnly: true, catPassable: true })),
    { x: 245, y: 1085, r: 36, sprite: "fir-big", size: 132 },
    { x: 330, y: 1170, r: 34, sprite: "tree-big", size: 124 },
    { x: 763, y: 1105, r: 38, sprite: "tree-big", size: 153 },
    { x: 833, y: 1218, r: 26, sprite: "tree2", size: 113 },
    { x: 368, y: 981, r: 18, sprite: "rocks" },
    { x: 745, y: 973, r: 20, sprite: "rocks" },
    { x: 747, y: 698, r: 15, sprite: "barrel" },
    { x: 781, y: 710, r: 16, sprite: "barrel" },
    { x: 1155, y: 293, r: 34, sprite: "castle-pillar" },
    { x: 1290, y: 412, r: 36, sprite: "castle-pillar" },
    { x: 1741, y: 258, r: 36, sprite: "castle-pillar" },
    { x: 1827, y: 442, r: 36, sprite: "castle-pillar" },
    { x: 2081, y: 418, r: 36, sprite: "castle-pillar" },
  ],
  enemies: [
    {
      id: "castle_manto", x: 1232, y: 256, size: 94, name: "かげマント", sprite: "🥷", walkKey: "kagemanto",
      behavior: "charge", attack: 1, maxHp: 18, sight: 440, windupSec: 1.45, aimRatio: 0.28,
      dashSpeed: 338, dashSec: 0.95, dizzySec: 3.9, restSec: 1.05,
      arena: { x: 963, y: 123, w: 420, h: 425 },
      guardDuringCharge: true, noBoomerangStun: true, unstoppable: true,
      wallDizzyMessage: "マントが はさまった！", dizzyMessage: "すきあり！",
      spawnIf: "castleDuelStarted", remember: true, set: "castleMantoDefeated",
    },
    {
      id: "castle_maou", x: 1870, y: 298, size: 112, name: "やみの まおう", sprite: "😈", walkKey: "maou",
      maxHp: 40, attack: 1, behavior: "shooter", sight: 440, shootRange: 540,
      shootInterval: 1.65, bulletSpeed: 160, bulletSprite: "🟣", bulletHitsPlayer: true,
      windupSec: 1.75, aimRatio: 0.30, dashSpeed: 340, dashSec: 1.02, dizzySec: 4, restSec: 1.4,
      arena: { x: 1565, y: 131, w: 612, h: 460 },
      noBoomerangStun: true, unstoppable: true, spawnIf: "castleBossArrived",
      remember: true, set: "castleBossDefeated",
    },
    ...[{ x: 1704, y: 382 }, { x: 2089, y: 304 }].map(({ x, y }, i) => ({
      id: "castle_bat_" + i, x, y, sprite: "🦇", walkKey: "bat", maxHp: 8, attack: 1,
      behavior: "chase", speed: 47, sight: 395, ifNot: "castleBossDefeated",
      spawnIf: "castleBossPhase3", remember: true,
    })),
  ],
  chests: [
    {
      id: "castle_kitten_chest", x: 792, y: 285, r: 33, set: "castleKittenFound",
      closedSprite: "stage1-chest-closed", openSprite: "stage1-chest-open",
      message: "たからばこを あけたら、ちいさな ネコが ねていた！",
      lines: ["ミィ「しーっ。ゆめの なかで おさかなを つかまえてるニャ。」"],
    },
  ],
  npcs: [
    {
      id: "castle_sleeping_guard", x: 671, y: 784, r: 67, sprite: "🐈",
      name: "みはりネコ", lines: ["ぐう……。ハナなら、ろうかの おくニャ……。", "むにゃ……。いまのは ないしょニャ……。"],
    },
    {
      id: "hana_castle_note", x: 532, y: 660, r: 48, sprite: "💌", ifNot: "castleHanaNote",
      name: "ハナの おてがみ", set: "castleHanaNote",
      lines: ["リイコへ。おくの おへやに つれていかれたよ。", "ろうかで まってる。ミィが いっしょなら、きっと だいじょうぶ。"],
    },
    { id: "castle_kitten", x: 792, y: 278, r: 1, name: "すやすや", sprite: "🐈", if: "castleKittenFound", lines: ["すぅ……。"] },
    { id: "castle_maou_waiting", x: 2188, y: 310, r: 1, size: 94, name: "やみの まおう",
      sprite: "😈", walkKey: "maou", if: "castleBossDefeated", ifNot: "castleHanaFreed", lines: ["……。"] },
    { id: "castle_hana", x: 2380, y: 278, r: 1, name: "ハナ", sprite: "👧", walkKey: "hana", ifNot: "castleLit", lines: ["リイコ！"] },
    { id: "castle_hana_lantern", x: 2416, y: 273, r: 1, name: "ハナ", sprite: "👧", walkKey: "hana", if: "castleLit", lines: ["ついたよ！"] },
  ],
  triggers: [
    {
      id: "stage4_arrival", x: 540, y: 1155, r: 35, set: "castleArrival", ifNot: "castleArrival",
      name: "ベル", lines: ["ついに やみのしろよ。ハナちゃんを さがそう！", "あら？ おほりの むこうに かざぐるまが あるわ。"],
    },
    {
      id: "stage4_corridor", x: 540, y: 207, r: 43, if: "castleHallOpen",
      set: "castleReachedCorridor", ifNot: "castleReachedCorridor",
      name: "ベル", lines: ["ハナちゃんは 右の ろうかの おくね。", "道に ひかる ランプが あるわ。たどってみよう！"],
    },
    { id: "castle_duel_intro", x: 1051, y: 343, width: 140, height: 516, if: "castleHallOpen", ifNot: "castleDuelStarted" },
    { id: "castle_boss_intro", x: 1651, y: 380, width: 132, height: 600, if: "castleMantoDefeated", ifNot: "castleBossArrived" },
    { id: "castle_show_mercy", x: 2208, y: 300, r: 77, if: "castleBossDefeated", ifNot: "castleHanaFreed" },
    { id: "castle_rescue", x: 2350, y: 280, r: 59, if: "castleHanaFreed", ifNot: "castleFinished" },
  ],
};
