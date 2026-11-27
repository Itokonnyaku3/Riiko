/* このファイルは マップ作成ツール（tools/map-editor.html）で 読み書きできます */
/* 3面「静寂の湖」― 湖畔の船着き場、木道と浅瀬の分岐、湖上砦での包囲戦とミィ参戦、水上神殿とハナ遭遇ドラマ */
window.MAPS = window.MAPS || {};
window.MAPS["stage3"] = /*MAPDATA*/{
 "name": "stage3",
 "title": "静寂の湖",
 "updatedAt": 2600000000000,
 "world": {
  "width": 2600,
  "height": 3800,
  "ground": "#2d443e"
 },
 "areas": [
  // 湖のふちはゆるく曲げ、手前に砂浜が続く。
  { "shape": "path", "width": 2180, "kind": "water", "points": [
   { "x": 1250, "y": 1430 }, { "x": 1310, "y": 1780 },
   { "x": 1280, "y": 2200 }, { "x": 1320, "y": 2530 }
  ] },
  { "shape": "path", "width": 285, "kind": "sand", "points": [
   { "x": 1155, "y": 3540 }, { "x": 1260, "y": 3520 }, { "x": 1360, "y": 3505 },
   { "x": 1470, "y": 3510 }, { "x": 1600, "y": 3460 }, { "x": 1730, "y": 3360 }
  ] },
  { "shape": "path", "width": 126, "kind": "dirt", "points": [
   { "x": 1230, "y": 3555 }, { "x": 1330, "y": 3530 },
   { "x": 1430, "y": 3532 }, { "x": 1515, "y": 3535 }
  ] },
  { "shape": "rect", "x": 1220, "y": 3250, "w": 160, "h": 183, "kind": "wood" },

  // 西の板橋。橋の継ぎ目と両岸が十分に重なるようにする。
  { "shape": "rect", "x": 650, "y": 3200, "w": 610, "h": 100, "kind": "wood" },
  { "shape": "circle", "x": 650, "y": 3150, "r": 100, "kind": "wood" },
  { "shape": "rect", "x": 600, "y": 2700, "w": 100, "h": 450, "kind": "wood" },
  { "shape": "path", "width": 155, "kind": "stone2", "points": [
   { "x": 620, "y": 2725 }, { "x": 665, "y": 2665 }, { "x": 651, "y": 2600 }
  ] },
  { "shape": "rect", "x": 650, "y": 2600, "w": 300, "h": 100, "kind": "wood" },
  { "shape": "path", "width": 140, "kind": "stone2", "points": [
   { "x": 906, "y": 2650 }, { "x": 950, "y": 2600 }, { "x": 988, "y": 2575 }
  ] },
  { "shape": "rect", "x": 900, "y": 2300, "w": 100, "h": 320, "kind": "wood" },
  { "shape": "rect", "x": 950, "y": 2300, "w": 220, "h": 100, "kind": "wood" },

  // 東は砂洲と岩場。水晶の小島は深い水を挟んで離す。
  { "shape": "path", "width": 200, "kind": "sand", "points": [
   { "x": 1700, "y": 3370 }, { "x": 1790, "y": 3240 },
   { "x": 1820, "y": 3140 }, { "x": 1890, "y": 3045 }
  ] },
  { "shape": "path", "width": 165, "kind": "stone2", "points": [
   { "x": 1870, "y": 3040 }, { "x": 1935, "y": 2970 }, { "x": 1948, "y": 2895 }
  ] },
  { "shape": "rect", "x": 1710, "y": 2900, "w": 250, "h": 100, "kind": "wood" },
  { "shape": "path", "width": 155, "kind": "sand", "points": [
   { "x": 1740, "y": 2910 }, { "x": 1690, "y": 2845 }, { "x": 1700, "y": 2780 }
  ] },
  { "shape": "path", "width": 126, "kind": "stone", "points": [
   { "x": 2110, "y": 2725 }, { "x": 2150, "y": 2700 }, { "x": 2170, "y": 2650 }
  ] },
  { "shape": "rect", "x": 1650, "y": 2455, "w": 100, "h": 315, "kind": "wood" },
  { "shape": "path", "width": 155, "kind": "stone2", "points": [
   { "x": 1690, "y": 2490 }, { "x": 1650, "y": 2450 }, { "x": 1650, "y": 2380 }
  ] },
  { "shape": "rect", "x": 1440, "y": 2300, "w": 255, "h": 100, "kind": "wood" },

  // 湖上砦の岩棚と北へ続く石橋。
  { "shape": "path", "width": 330, "kind": "stone", "points": [
   { "x": 1160, "y": 2210 }, { "x": 1260, "y": 2180 },
   { "x": 1380, "y": 2210 }, { "x": 1450, "y": 2245 }
  ] },
  { "shape": "path", "width": 120, "kind": "stone2", "points": [
   { "x": 1300, "y": 2075 }, { "x": 1300, "y": 1880 },
   { "x": 1325, "y": 1760 }, { "x": 1300, "y": 1625 }
  ] },

  // 水上神殿は回廊から本殿まで石の道でつながる。
  { "shape": "path", "width": 230, "kind": "stone2", "points": [
   { "x": 970, "y": 1380 }, { "x": 1120, "y": 1410 }, { "x": 1300, "y": 1440 },
   { "x": 1490, "y": 1435 }, { "x": 1645, "y": 1370 }
  ] },
  { "shape": "path", "width": 340, "kind": "stone", "points": [
   { "x": 1300, "y": 1560 }, { "x": 1320, "y": 1460 }, { "x": 1255, "y": 1240 }
  ] },
  { "shape": "path", "width": 145, "kind": "stone2", "points": [
   { "x": 1260, "y": 1210 }, { "x": 1200, "y": 1110 },
   { "x": 1220, "y": 1030 }, { "x": 1300, "y": 980 }
  ] },
  { "shape": "path", "width": 295, "kind": "stone", "points": [
   { "x": 1300, "y": 960 }, { "x": 1360, "y": 800 },
   { "x": 1300, "y": 690 }, { "x": 1300, "y": 585 }
  ] },
  { "shape": "path", "width": 126, "kind": "dirt", "points": [
   { "x": 1300, "y": 550 }, { "x": 1300, "y": 330 },
   { "x": 1320, "y": 275 }, { "x": 1300, "y": 240 }
  ] }
 ],
 "fill": {
  "on": true,
  "sprite": "tree-big",
  "r": 28,
  "gap": 60,
  "jitter": 12,
  "margin": 30,
  "exclude": []
 },
 "player": {
  "x": 1300,
  "y": 3550,
  "maxHp": 4,
  "attack": 6
 },
 "checkpoints": [
  { "id": "cp_start", "x": 1300, "y": 3520 },
  { "id": "cp_fort", "x": 1300, "y": 2200 },
  { "id": "cp_temple", "x": 1300, "y": 1450 }
 ],
 "boulders": [],
 "obstacles": [
  // 船着き場の杭・柵
  { "x": 1150, "y": 3480, "r": 12, "sprite": "post" },
  { "x": 1450, "y": 3480, "r": 12, "sprite": "post" },

  // 西ルートの障害岩・壊れた樽
  { "x": 687, "y": 2900, "r": 18, "sprite": "barrel" },
  { "x": 750, "y": 2615, "r": 20, "sprite": "rocks" },

  // 東ルートの岩礁
  { "x": 1820, "y": 3050, "r": 24, "sprite": "rock-big" },
  { "x": 1680, "y": 2720, "r": 20, "sprite": "rocks-moss" },

  // 孤島の装飾石
  { "x": 2150, "y": 2660, "r": 16, "sprite": "rock-b" },

  // 湖上砦の四隅の柱
  { "x": 1100, "y": 2080, "r": 24, "sprite": "rock-big" },
  { "x": 1500, "y": 2080, "r": 24, "sprite": "rock-big" },
  { "x": 1100, "y": 2340, "r": 24, "sprite": "rock-big" },
  { "x": 1500, "y": 2340, "r": 24, "sprite": "rock-big" },

  // 神殿の石柱
  { "x": 1150, "y": 1300, "r": 22, "sprite": "rock-d" },
  { "x": 1450, "y": 1300, "r": 22, "sprite": "rock-d" },
  { "x": 1150, "y": 1550, "r": 22, "sprite": "rock-d" },
  { "x": 1450, "y": 1550, "r": 22, "sprite": "rock-d" },

  // 最奥の牢屋の柵（ハナが閉じ込められている）
  { "x": 1220, "y": 550, "r": 16, "sprite": "fence-tall" },
  { "x": 1380, "y": 550, "r": 16, "sprite": "fence-tall" }
 ],
 "decorations": [
  // 遠景の湖
  { "x": 300, "y": 300, "sprite": "scenery-lake" },
  { "x": 2200, "y": 300, "sprite": "scenery-lake" },

  // 船着き場の草花
  { "x": 1200, "y": 3580, "sprite": "bush-blue" },
  { "x": 1380, "y": 3580, "sprite": "bush-white" },

  // 湖面の水草
  { "x": 800, "y": 3000, "sprite": "leaf" },
  { "x": 1800, "y": 2600, "sprite": "leaf" },
  { "x": 1100, "y": 1700, "sprite": "leaf" },
  { "x": 1500, "y": 1700, "sprite": "leaf" }
 ],
 "gates": [
  // 東ルートの水門（ブーメランでスイッチを叩くと開く）
  {
   "id": "gate_east",
   "openIf": "sw_east_active",
   "hideWhenOpen": true,
   "x": 1700,
   "y": 2650,
   "name": "水門",
   "wall": [
    { "x": 1680, "y": 2650, "r": 20, "sprite": "fence-long" },
    { "x": 1720, "y": 2650, "r": 20, "sprite": "fence-long" }
   ]
  },
  // 包囲戦の間だけ、砦の周囲を鉄柵で閉じる。
  {
   "id": "gate_trap",
   "closedIf": "fortBattleStarted",
   "openIf": "fortCleared",
   "x": 1300,
   "y": 2180,
   "name": "砦の鉄柵",
   "fence": [
    { "x": 1090, "y": 2260 }, { "x": 1090, "y": 2110 },
    { "x": 1150, "y": 2055 }, { "x": 1460, "y": 2055 },
    { "x": 1510, "y": 2110 }, { "x": 1510, "y": 2270 },
    { "x": 1460, "y": 2340 }, { "x": 1140, "y": 2340 }
   ]
  },
  // 砦の北ゲート（包囲戦の敵を倒すと開く）
  {
   "id": "gate_north",
   "openIf": "fortCleared",
   "defeatGroup": "fortBattleStarted",
   "hideWhenOpen": true,
   "x": 1300,
   "y": 1950,
   "name": "砦の大扉",
   "wall": [
    { "x": 1260, "y": 1950, "r": 25, "sprite": "gate" },
    { "x": 1300, "y": 1950, "r": 25, "sprite": "gate" },
    { "x": 1340, "y": 1950, "r": 25, "sprite": "gate" }
   ]
  },
  // 神殿奥の結界扉（ハナ連れ去り後に山道への道が開く）
  {
   "id": "gate_exit",
   "openIf": "templeCleared",
   "hideWhenOpen": true,
   "x": 1300,
   "y": 380,
   "name": "神殿の奥扉",
   "wall": [
    { "x": 1260, "y": 380, "r": 25, "sprite": "gate" },
    { "x": 1300, "y": 380, "r": 25, "sprite": "gate" },
    { "x": 1340, "y": 380, "r": 25, "sprite": "gate" }
   ]
  }
 ],
 "crystalSwitches": [
  // 東ルートの孤島スイッチ（ブーメラン遠隔起動用）
  {
   "id": "sw_east",
   "x": 2150,
   "y": 2735,
   "r": 26,
   "flag": "sw_east_active",
   "targetGateId": "gate_east",
   "name": "青水晶のスイッチ",
   "message": "カチッ！ 遠くの水門が開いた！"
  },
  // 神殿内の跳ね橋スイッチ
  {
   "id": "sw_temple",
   "x": 950,
   "y": 1350,
   "r": 26,
   "flag": "sw_temple_active",
   "targetGateId": "gate_north",
   "name": "水神のスイッチ",
   "message": "神殿の扉が開いた！"
  }
 ],
 "enemies": [
  // 西ルートの敵（イノシシ・コウモリ）
  {
   "id": "s3_e1",
   "x": 650,
   "y": 2980,
   "sprite": "🦇",
   "behavior": "chase",
   "speed": 55,
   "maxHp": 8,
   "attack": 2,
   "walkKey": "bat"
  },
  {
   "id": "s3_e2",
   "x": 650,
   "y": 2800,
   "sprite": "🐗",
   "behavior": "charge",
   "speed": 40,
   "maxHp": 12,
   "attack": 3,
   "walkKey": "boar"
  },
  {
   "id": "s3_e3",
   "x": 800,
   "y": 2650,
   "sprite": "🦇",
   "behavior": "chase",
   "speed": 60,
   "maxHp": 8,
   "attack": 2,
   "walkKey": "bat"
  },

  // 東ルートの敵（水辺のクモ）
  {
   "id": "s3_e4",
   "x": 1800,
   "y": 3150,
   "sprite": "🕷️",
   "behavior": "patrol",
   "speed": 45,
   "maxHp": 10,
   "attack": 2,
   "walkKey": "spider"
  },
  {
   "id": "s3_e5",
   "x": 1700,
   "y": 2780,
   "sprite": "🕷️",
   "behavior": "patrol",
   "speed": 45,
   "maxHp": 10,
   "attack": 2,
   "walkKey": "spider"
  },

  // 中央砦の包囲敵（ミィ参戦で共闘する手強い敵群）
  {
   "id": "s3_e_shield1",
   "spawnIf": "fortBattleStarted",
   "remember": true,
   "x": 1220,
   "y": 2120,
   "sprite": "🐢",
   "behavior": "shield",
   "speed": 34,
   "maxHp": 14,
   "attack": 3,
   "walkKey": "enemy"
  },
  {
   "id": "s3_e_shield2",
   "spawnIf": "fortBattleStarted",
   "remember": true,
   "x": 1380,
   "y": 2120,
   "sprite": "🐢",
   "behavior": "shield",
   "speed": 34,
   "maxHp": 14,
   "attack": 3,
   "walkKey": "enemy"
  },
  {
   "id": "s3_e_bat1",
   "spawnIf": "fortBattleStarted",
   "remember": true,
   "x": 1150,
   "y": 2220,
   "sprite": "🦇",
   "behavior": "chase",
   "speed": 55,
   "maxHp": 8,
   "attack": 2,
   "walkKey": "bat"
  },
  {
   "id": "s3_e_bat2",
   "spawnIf": "fortBattleStarted",
   "remember": true,
   "x": 1450,
   "y": 2220,
   "sprite": "🦇",
   "behavior": "chase",
   "speed": 55,
   "maxHp": 8,
   "attack": 2,
   "walkKey": "bat"
  },

  // 神殿回廊の精鋭敵
  {
   "id": "s3_e_temple1",
   "x": 1200,
   "y": 1400,
   "sprite": "🐗",
   "behavior": "charge",
   "speed": 45,
   "maxHp": 14,
   "attack": 3,
   "walkKey": "boar"
  },
  {
   "id": "s3_e_temple2",
   "x": 1400,
   "y": 1400,
   "sprite": "🐢",
   "behavior": "shield",
   "speed": 36,
   "maxHp": 16,
   "attack": 3,
   "walkKey": "enemy"
  }
 ],
 "npcs": [],
 "chests": [
  {
   "id": "s3_boomerang",
   "x": 1515,
   "y": 3535,
   "closedSprite": "stage1-chest-closed",
   "openSprite": "stage1-chest-open",
   "item": "風のブーメラン",
   "set": "hasBoomerang",
   "message": "風のブーメランを てにいれた！",
   "lines": [
    "スペースキーか 🪃ボタンを おして、はなすと とぶよ！",
    "ながく おすと、おおきく まわるよ。"
   ]
  },
  // 西ルートの隠し宝箱
  {
   "id": "s3_c1",
   "x": 650,
   "y": 2600,
   "closedSprite": "stage1-chest-closed",
   "openSprite": "stage1-chest-open",
   "item": "いのちのしずく",
   "message": "いのちのしずくを 手に入れた！ ハートが ぜんかいふく！"
  },
  // 東ルートの宝箱
  {
   "id": "s3_c2",
   "x": 1950,
   "y": 2900,
   "closedSprite": "stage1-chest-closed",
   "openSprite": "stage1-chest-open",
   "item": "きんのコイン",
   "message": "きんのコインを 手に入れた！"
  },
  // 神殿内の秘宝
  {
   "id": "s3_c3",
   "x": 1650,
   "y": 1350,
   "closedSprite": "stage1-chest-closed",
   "openSprite": "stage1-chest-open",
   "item": "ふしぎな羽",
   "message": "ふしぎな羽を 手に入れた！ 体が 軽くなった 気がする！"
  }
 ],
 "triggers": [
  // 冒頭ベルの会話トリガー
  {
   "id": "trig_s3_intro",
   "x": 1300,
   "y": 3420,
   "r": 60,
   "set": "s3IntroDone",
   "name": "ベル",
   "lines": [
    "ここが 静寂の湖ね。湖のむこうの 神殿へ、ハナちゃんを さがしにいこう！"
   ]
  },
  // 砦の罠トリガー（柵が閉まり、包囲ピンチ→ミィ乱入）
  {
   "id": "trig_fort_trap",
   "x": 1300,
   "y": 2180,
   "width": 310,
   "height": 190,
   "ifNot": "miiJoined",
   "eventInfo": {
    "title": "湖上砦の包囲戦とミィ加入",
    "fire": "ミィ加入前に、砦の柵より内側へ入る",
    "effects": [
     "周囲の鉄柵を閉じ、砦の敵が現れる",
     "ミィの乱入会話を再生して仲間に加える",
     "ミィと敵を倒すと、周囲の柵と北門が開く"
    ],
    "targets": ["gate_trap", "gate_north"],
    "source": "js/stages/stage3.js#trig_fort_trap"
   }
  },
  // 神殿奥のハナ発見・かげマント強襲トリガー
  {
   "id": "trig_temple_hana",
   "x": 1300,
   "y": 680,
   "r": 80,
   "eventInfo": {
    "title": "ハナ再会とかげマント強襲",
    "fire": "神殿最奥に入る（templeCleared が未設定）",
    "effects": [
     "ハナとの再会、かげマント出現、結界演出を再生する",
     "ハナとかげマントを退場させる",
     "templeCleared を立て、4面への出口門を開く"
    ],
    "targets": ["gate_exit"],
    "source": "js/stages/stage3.js#trig_temple_hana"
   }
  }
 ],
 "exit": {
  "x": 1300,
  "y": 240,
  "requireBoss": false,
  "if": "templeCleared",
  "label": "4面 やみのしろ へ",
  "lines": [
   "湖の奥の山道を抜けると、目の前にそびえ立つ「やみのしろ」が迫ってきた…！",
   "リイコ「ハナ、待ってて…！ 今度こそ、絶対に助け出すから！」",
   "ミィ「ニャーーーン！！」",
   "ベル「覚悟しなさいよ、魔王！ 4面『やみのしろ』へ突入よ！」"
  ]
 }
};
