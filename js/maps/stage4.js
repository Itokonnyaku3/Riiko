// 4面「やみのしろ」― 堀、はね橋、肉球の広間。
window.MAPS = window.MAPS || {};
window.MAPS.stage4 = {
  name: "stage4",
  title: "やみのしろ",
  world: { width: 1080, height: 1320, ground: "#30354b" },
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
  ],
  player: { x: 540, y: 1156, maxHp: 4, attack: 6 },
  checkpoints: [
    { id: "cp_castle_entry", x: 540, y: 735 },
    { id: "cp_castle_hall", x: 540, y: 246 },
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
  ],
  crystalSwitches: [
    {
      id: "castle_windmill", x: 635, y: 911, r: 32, flag: "castleBridgeDown",
      targetGateId: "gate_drawbridge", boomerangOnly: true, customDraw: true,
      gatePraise: "はね橋が おりていく！",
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
  ],
  triggers: [
    {
      id: "stage4_arrival", x: 540, y: 1155, r: 35, set: "castleArrival", ifNot: "castleArrival",
      name: "ベル", lines: ["ついに やみのしろよ。ハナちゃんを さがそう！", "あら？ おほりの むこうに かざぐるまが あるわ。"],
    },
    {
      id: "stage4_entrance_end", x: 540, y: 207, r: 43, if: "castleHallOpen",
      set: "castleReachedCorridor", ifNot: "castleReachedCorridor",
      name: "ベル", lines: ["ハナちゃんは この ろうかの おくね。", "ここからさきは これから つくるよ。あそんでくれて ありがとう！"],
    },
  ],
};
