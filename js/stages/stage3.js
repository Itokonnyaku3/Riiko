/*
 * =========================================================
 *  3面「静寂の湖」の おはなし（シナリオスクリプト）
 * =========================================================
 *  ・新武器「風のブーメラン」による遠隔攻撃・スタン・スイッチ作動
 *  ・湖畔の宝箱と、西の板橋・東の浅瀬
 *  ・湖上砦での包囲戦と、相棒猫ミィの颯爽とした乱入参戦カットシーン
 *  ・タップ戦闘（画面タップによるミィへの指示）の正式解禁
 *  ・盾持ち敵（シールドタートル）に対するミィとの連携・ブーメラン攻略
 *  ・神殿最奥での友達ハナとの再会と、かげマントの闇の結界による連れ去りドラマ演出
 *  ・4面「やみのしろ」への出口開放
 * =========================================================
 */
(function () {
  const MAP = MapData.build(window.MAPS["stage3"]);
  const PLAYER_WALK = window.WALKS.player;
  const ENEMY_WALK = window.WALKS.enemy;
  const MII = { name: "ミィ", sprite: "🐱", attack: 6, maxHp: 14 };

  // 発火位置・半径・説明はマップ側に置き、複雑な処理だけをこのファイルで実装する。
  // これによりエディタで位置を微調整しても、実際のイベントへそのまま反映される。
  const scriptedTrigger = (id, action) => {
    const placed = (MAP.triggers || []).find((t) => t.id === id);
    if (!placed) throw new Error("マップにイベント地点がありません: " + id);
    return { ...placed, action };
  };

  // 敵の歩行アニメーションキーを付与
  const enemiesWithWalk = (MAP.enemies || []).map((e) => {
    if (e.walkKey || e.walk) {
      const walkKey = e.walkKey || (typeof e.walk === "string" ? e.walk : "enemy");
      const walkData = (window.WALKS && window.WALKS[walkKey]) || ENEMY_WALK;
      return { ...e, walk: walkData, walkKey: walkKey };
    }
    return { ...e };
  });

  window.STAGES.stage3 = {
    title: "3面 静寂の湖",
    next: "stage4",

    world: MAP.world,
    obstacles: MAP.obstacles,
    decorations: MAP.decorations,

    player: {
      ...MAP.player,
      walk: PLAYER_WALK,
    },

    // 仲間1：妖精ベル（2面から継続して同行）
    fairy: {
      sprite: "🧚",
      name: "ベル",
      size: 46,
      potions: 2,
      lines: {
        idle: [
          "湖の水、とっても澄んでて綺麗ね…でも油断しちゃダメよ！",
          "神殿の奥からハナちゃんの気配がするわ…急ぎましょ！",
          "湖の風、アタシの羽にはちょっと湿りすぎかしら？",
        ],
        enemy: [
          "ちょっと、あの亀！ 正面の盾が固いわよ！",
          "ミィに正面を引きつけさせて、背後を斬るのよ！",
          "ブーメランをカーブさせて背中に当てなさい！",
          "コウモリが飛んできてるわ！ ブーメランで落としちゃいなさい！",
        ],
        chest: [
          "あら、あそこ光ってない？ 宝箱よ、アタシに開けさせなさい！",
          "湖の底にもお宝が沈んでたりしないかしら？",
        ],
        hurt: [
          "きゃあっ！ ちょっと、しっかりしなさいよ！",
          "ハートが減ってるじゃない！ 薬草使ってあげるから踏ん張りなさい！",
        ],
      },
    },

    // 仲間2：猫ミィ（包囲戦イベントで加入）
    partner: null,
    joiningPartner: MII,

    hints: [
      {
        ifNot: "hasBoomerang",
        lines: ["右の砂浜に、何か あるみたい！", "右の宝箱に 近づいてみて！"],
        point: { x: 1515, y: 3535 },
      },
      {
        ifNot: "sw_east_active",
        lines: [
          "東の水門は、湖の小島にある 青い水晶で 開くよ。",
          "岩場から 右上の水晶のほうを向いて、ブーメランを ためて投げてみて！",
        ],
        point: { x: 2150, y: 2735 },
      },
      {
        lines: ["湖の北へ 進んで、水上神殿を さがそう！"],
      },
    ],

    checkpoints: MAP.checkpoints,
    boulders: MAP.boulders || [],
    crystalSwitches: MAP.crystalSwitches || [],
    enemies: enemiesWithWalk,
    chests: MAP.chests || [],
    gates: MAP.gates || [],
    npcs: [
      ...MAP.npcs,
      // 牢屋の中のハナ（イベント発生前は牢屋にいる）
      {
        id: "s3_hana_cell",
        x: 1300,
        y: 530,
        sprite: "👧",
        name: "ハナ",
        walkKey: "hana",
        ifNot: "hanaSeen",
        lines: ["リイコ…！ 助けて…！"],
      },
    ],
    exit: MAP.exit,

    // トリガーイベント
    triggers: [
      // 1) 湖に着いたときの会話
      MAP.triggers.find((t) => t.id === "trig_s3_intro"),

      // 2) 湖上砦での包囲ピンチと、相棒猫ミィの乱入参戦！
      scriptedTrigger("trig_fort_trap", function (G, Sfx, Dialogue, { saveGame, setGateOpen, addPartner }) {
          if (G.flags.miiJoined || G.flags.fortCleared) return;
          const trap = G.gates.find(g => g.id === "gate_trap");
          const north = G.gates.find(g => g.id === "gate_north");
          const enclosed = trap?.fence && north?.defeatGroup;
          if (!G.flags.fortBattleStarted) {
            G.flags.fortBattleStarted = true;
            if (enclosed) setGateOpen(trap, false);
            for (const e of G.enemies) {
              if (e.spawnIf === "fortBattleStarted") e.alive = !G.defeated[e.id];
            }
            const checkpoint = G.checkpoints.find(c => c.id === "cp_fort");
            G.respawn = { x: checkpoint?.x ?? G.player.x, y: checkpoint?.y ?? G.player.y };
            if (checkpoint) checkpoint._done = true;
            saveGame();
          }

          // 画面揺れと緊迫音
          G.shake = 12;
          Sfx.play("barrier");

          Dialogue.open("ベル", [
            ...(enclosed ? ["きゃあっ！？ まわりの鉄柵が ガシャンと閉まったわ！"] : []),
            "ちょっと、何これ！？ 周りから魔物が湧いてきたわよ！！",
          ], () => {
            // 包囲ピンチ演出
            Dialogue.open("リイコ", [
              "くっ…！ 前も後ろも魔物だらけ…！？",
              "挟み撃ちされちゃう…！",
            ], () => {
              // ミィの乱入カットシーン！
              G.shake = 15;
              Sfx.play("dash");
              Sfx.play("nice");

              Dialogue.open("？？？", [
                "「ニャアアアアアン！！💥」",
              ], () => {
                // 古い編集マップでも、ミィと合流すれば先へ進める。
                if (!enclosed) {
                  G.flags.fortCleared = true;
                  if (trap) setGateOpen(trap, true);
                  if (north) setGateOpen(north, true);
                }
                addPartner({ ...MII, x: G.player.x - 30, y: G.player.y + 20 });

                Dialogue.open("リイコ", [
                  "ミィ！？ あなた、無事だったのね！？",
                ], () => {
                  Dialogue.open("ミィ", [
                    "ニャッ！（まかせてニャ！ リイコ、いっしょに戦うニャ！）",
                  ], () => {
                    Dialogue.open("ベル", [
                      enclosed
                        ? "ミィといっしょに 砦の敵をたおそう！ みんな倒すと柵が開くわ！"
                        : "ミィといっしょに 砦を抜けよう！",
                      "【あそびかた】",
                      "画面の敵をタップすると、ミィが突撃して攻撃してくれるわ！",
                      "盾を持った敵は、ミィに正面を引きつけさせて背後から斬るか、",
                      "風のブーメランをカーブさせて背中に当てなさい！",
                    ], () => {
                      G.player.invT = Math.max(G.player.invT, 1);
                    });
                  });
                });
              });
            });
          });
      }),

      // 3) 神殿最奥：ハナ遭遇・かげマント強襲連れ去りドラマ演出
      scriptedTrigger("trig_temple_hana", function (G, Sfx, Dialogue, { saveGame }) {
          if (G.flags.templeCleared) return;
          G.flags.hanaSeen = true;

          Dialogue.open("ハナ", [
            "あ……リイコ！ ベルちゃん！ ミィもいるの！？",
            "助けに来てくれたんだね…！",
          ], () => {
            Dialogue.open("リイコ", [
              "ハナ！ よかった、無事だったんだね！",
              "今すぐその牢屋を開けるから待ってて！",
            ], () => {
              // 突如現れるかげマント！
              G.shake = 16;
              Sfx.play("barrier");

              // かげマントをアクターとして召喚
              G.actors.push({
                x: 1300,
                y: 580,
                sprite: "🥷",
                name: "かげマント",
                walkKey: "kagemanto",
                size: 60,
              });

              Dialogue.open("かげマント", [
                "フハハハ…！ 甘いぞ、小娘ども！",
                "ここまで辿り着いたことは褒めてやるが、ハナは渡さん！",
              ], () => {
                // 闇の結界で弾き飛ばされる演出！
                G.shake = 22;
                Sfx.play("down");
                G.player.x = 1300;
                G.player.y = 820; // 吹き飛ばされる
                G.player.invT = 1.0;

                Dialogue.open("ハナ", [
                  "きゃあああっ！！ リイコーーッ！！",
                ], () => {
                  Dialogue.open("かげマント", [
                    "フフフ…ハナは北の『やみのしろ』へ連れていく！",
                    "貴様らごときに、魔王様の壮大なる野望は止められん！",
                    "闇の転移陣よ、開けッ！",
                  ], () => {
                    // ハナとかげマントが転移消滅
                    Sfx.play("solved");
                    G.actors = [];
                    // NPCのハナも消滅
                    G.npcs = G.npcs.filter((n) => n.id !== "s3_hana_cell");

                    Dialogue.open("リイコ", [
                      "ハナ……ッ！ ハナーーーッ！！",
                      "そんな……目の前にいたのに……あと一歩だったのに……！",
                    ], () => {
                      Dialogue.open("ミィ", [
                        "ニャウ…！（リイコ、泣かないでニャ！ まだ間に合うニャ！）",
                        "ニャーーーッ！（北の城へ飛んで行ったニャ！ おいかけるニャ！）",
                      ], () => {
                        Dialogue.open("ベル", [
                          "そうよ、リイコ！ 落ち込んでる暇なんてないわ！",
                          "あいつら、北の『やみのしろ』へ向かったわ！",
                          "アタシたち3人で、絶対にハナちゃんを助け出すわよ！！",
                        ], () => {
                          // 出口の扉を開放
                          for (const g of G.gates) {
                            if (g.id === "gate_exit") {
                              g.open = true;
                              G.obstacles = G.obstacles.filter((o) => o.gateId !== g.id);
                            }
                          }
                          G.flags.templeCleared = true;
                          saveGame();
                          Sfx.play("solved");
                        });
                      });
                    });
                  });
                });
              });
            });
          });
      }),
    ],
  };
})();
