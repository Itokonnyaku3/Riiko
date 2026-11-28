// 回廊、まおうの間、ハナの牢の進行と演出。
(function () {
  const phaseHp = [40, 28, 12, 0];

  function awaken(game, id) {
    const enemy = game.enemies.find(e => e.id === id);
    if (enemy && !game.defeated[id]) enemy.alive = true;
  }

  function openGate(game, id, setGateOpen) {
    const gate = game.gates.find(g => g.id === id);
    if (gate && !gate.open) setGateOpen(gate, true);
  }

  function showFarewell(game, Sfx, dialogue, save) {
    dialogue.open("ハナ", ["これで、みんな まっくらな よるも あんしんだね。", "リイコ、ミィ、ベル。むかえに きてくれて ありがとう！"], () => {
      dialogue.open("みはりネコたち", ["さようならニャ。こんどは ともだちとして あそびに きてニャ！"], () => {
        game.flags.castleFinished = true;
        Sfx.play("solved");
        save();
      });
    });
  }

  const actions = {
    castle_duel_intro(game, Sfx, dialogue, { saveGame }) {
      dialogue.open("かげマント", ["ここは とおさないぞ！ かげの マントで つっこむぞ！"], () => {
        dialogue.open("ベル", ["ゆかに のびる かげを 見て。はしらの そばで、よこに よけるのよ。"], () => {
          game.flags.castleDuelStarted = true;
          awaken(game, "castle_manto");
          Sfx.play("barrier");
          saveGame();
        });
      });
    },
    castle_boss_intro(game, Sfx, dialogue, { saveGame }) {
      dialogue.open("やみの まおう", ["ハナは わたさんぞ！ この しろには、あの子の あかりが ひつようなのだ！"], () => {
        dialogue.open("ベル", ["あの むらさきの たまは、はしらに かくれると よけられるよ！"], () => {
          game.flags.castleBossArrived = true;
          awaken(game, "castle_maou");
          Sfx.play("barrier");
          saveGame();
        });
      });
    },
    castle_show_mercy(game, Sfx, dialogue, { saveGame, setGateOpen }) {
      dialogue.open("やみの まおう", [
        "しろの あかりが きえて、子ネコたちが よるを こわがった。",
        "むらで ランプを なおしていた ハナなら、しろを てらせると おもったのだ。",
        "つれてきて しまって ごめん。カギを わたすよ。ハナを たのむ。",
      ], () => {
        dialogue.open("リイコ", ["ハナ、いま あけるね！"], () => {
          game.flags.castleHanaFreed = true;
          openGate(game, "gate_hana_cell", setGateOpen);
          Sfx.play("solved");
          saveGame();
        });
      });
    },
    castle_rescue(game, Sfx, dialogue, { saveGame }) {
      if (game.flags.castleLit) {
        showFarewell(game, Sfx, dialogue, saveGame);
        return;
      }
      dialogue.open("ハナ", ["リイコ！ こんどは いっしょに かえれるね。"], () => {
        dialogue.open("リイコ", ["うん！ さいごに、しろの ランプを いっしょに みにいこう。"], () => {
          dialogue.open("ハナ", ["わたしが つけるね。せーの……！"], () => {
            game.flags.castleLit = true;
            game.respawn = { x: 2345, y: 280 };
            Sfx.play("solved");
            saveGame();
            showFarewell(game, Sfx, dialogue, saveGame);
          });
        });
      });
    },
  };

  function setBossPhase(boss, phase, game) {
    boss.castlePhase = phase;
    boss.retryHp = phaseHp[phase - 1];
    boss.minimumHp = phaseHp[phase];
    boss.hp = Math.min(boss.hp, boss.retryHp);
    boss.behavior = ["shooter", "charge", "idle"][phase - 1];
    boss.guardDuringCharge = phase === 2;
    boss.floating = phase === 3;
    boss.chargeState = "wait";
    boss.chargeT = 1.0;
    boss.knockT = 0;
    boss.shootCd = 1.35;
    if (phase === 3) {
      boss.home = { x: 1858, y: 228 };
      boss.x = boss.home.x;
      boss.y = boss.home.y;
      for (const id of ["castle_bat_0", "castle_bat_1"]) awaken(game, id);
    }
  }

  function update(game, Sfx, dialogue, { saveGame, setGateOpen }) {
    const flags = game.flags;
    // 戦闘の途中から再開したときは、面名で床の突進予告を隠さない。
    if ((flags.castleDuelStarted && !flags.castleMantoDefeated) ||
        (flags.castleBossArrived && !flags.castleBossDefeated)) game.titleT = 0;
    if (flags.castleMantoDefeated) {
      const gate = game.gates.find(g => g.id === "gate_castle_duel");
      if (gate && !gate.open) {
        setGateOpen(gate, true);
        dialogue.open("かげマント", ["まいった！ とびらは あけたぞ。ハナは まおうの へやの さきだ。"]);
        return;
      }
    }

    if (!flags.castleBossArrived) return;
    if (flags.castleBossDefeated) {
      for (const e of game.enemies) {
        if (e.spawnIf === "castleBossPhase3" && e.alive) e.alive = false;
      }
      game.bullets.length = 0;
      return;
    }

    const boss = game.enemies.find(e => e.id === "castle_maou");
    if (!boss?.alive) return;
    const phase = flags.castleBossPhase3 ? 3 : flags.castleBossPhase2 ? 2 : 1;
    if (boss.castlePhase !== phase) setBossPhase(boss, phase, game);
    boss.shadowArmor = phase === 3 && !flags.castleMoonlight;
    if (phase === 3 || boss.hp > boss.minimumHp) return;

    game.bullets = [];
    game.shake = 7;
    Sfx.play("barrier");
    if (phase === 1) {
      flags.castleBossPhase2 = true;
      setBossPhase(boss, 2, game);
      dialogue.open("やみの まおう", ["なら、かげを のばして とつげきだ！", "ベル「とまった ところが チャンスよ！」"]);
    } else {
      flags.castleBossPhase3 = true;
      setBossPhase(boss, 3, game);
      boss.shadowArmor = true;
      dialogue.open("ベル", ["まおうが かげの よろいを まとったよ！", "コウモリは ミィに まかせて、てんじょうの かざぐるまを まわそう。いりぐちと おなじ しるしね！"]);
    }
    saveGame();
  }

  function paintGrate(ctx, x, y, h, open) {
    ctx.fillStyle = "#514960";
    ctx.fillRect(x - 12, y - 9, 24, 13);
    ctx.fillRect(x - 12, y + h - 4, 24, 13);
    if (open) return;
    ctx.fillStyle = "#393349";
    ctx.fillRect(x - 6, y, 13, h);
    for (let v = y + 7; v < y + h; v += 13) {
      ctx.fillStyle = "#bfafca";
      ctx.fillRect(x - 6, v, 13, 4);
    }
  }

  function paintChargeHint(ctx, e) {
    if (e.chargeState !== "windup" && e.chargeState !== "dash") return;
    const end = e.dashSpeed * e.dashSec;
    const x = e.x + e.dashX * end;
    const y = e.y + e.dashY * end;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(x, y);
    ctx.strokeStyle = "#332543a0";
    ctx.lineWidth = 34;
    ctx.stroke();
    ctx.strokeStyle = "#ffc37cda";
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 11]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function draw(ctx, game, masonry, lantern, windmill) {
    // 入口の座標では奥の部屋が見えないので、描画を省く。
    if (game.cam.x < 130 && game.cam.y > 335) return;
    ctx.fillStyle = "#29273c";
    ctx.fillRect(890, 0, 1610, 83);
    ctx.fillRect(890, 677, 1610, 645);
    for (const [x, w] of [[920, 507], [1508, 722], [2304, 155]]) {
      masonry(ctx, x, 83, w, 48);
    }
    ctx.fillStyle = "#775068";
    ctx.fillRect(567, 195, 421, 37);
    ctx.strokeStyle = "#bd8869";
    ctx.lineWidth = 2;
    ctx.strokeRect(576, 199, 406, 29);
    for (const x of [628, 864, 1050, 1368, 1585, 2165, 2244]) lantern(ctx, x, 180);
    paintGrate(ctx, 1468, 184, 129, game.flags.castleMantoDefeated);
    paintGrate(ctx, 2268, 221, 125, game.flags.castleHanaFreed);
    const sw = game.crystalSwitches.find(s => s.id === "castle_moon_windmill");
    if (game.flags.castleBossPhase3) {
      ctx.fillStyle = game.flags.castleMoonlight ? "#a2acd5" : "#332c49";
      ctx.fillRect(sw.x - 52, 112, 104, 45);
      ctx.strokeStyle = "#9f92ad";
      ctx.lineWidth = 4;
      ctx.strokeRect(sw.x - 52, 112, 104, 45);
      if (!game.flags.castleBossDefeated) windmill(ctx, sw, sw.active ? 1 : 0);
      if (game.flags.castleMoonlight) {
        ctx.fillStyle = "#d7ddff76";
        ctx.beginPath();
        ctx.moveTo(sw.x - 53, 131);
        ctx.lineTo(sw.x + 52, 131);
        ctx.lineTo(2088, 355);
        ctx.lineTo(1765, 355);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = "#5a4d67";
        for (let y = 119; y < 153; y += 8) ctx.fillRect(sw.x - 49, y, 98, 3);
        // 下から狙いやすい位置に、風車と同じ金色の目印を置く。
        ctx.strokeStyle = "#f9ce88";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(1926, 282, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const e of game.enemies) {
      if (e.alive && e.arena) paintChargeHint(ctx, e);
    }
    if (game.flags.castleLit) {
      lantern(ctx, 2431, 270);
      lantern(ctx, 2342, 204);
      lantern(ctx, 2187, 226);
    } else {
      ctx.fillStyle = "#41394e";
      ctx.fillRect(2423, 260, 16, 24);
    }
  }

  window.Stage4Finale = {
    triggers: triggers => triggers.map(t => actions[t.id] ? { ...t, action: actions[t.id] } : t),
    update,
    draw,
    hints: [
      { ifNot: "castleDuelStarted", lines: ["ハナちゃんを さがして、ろうかを 右へ すすもう。"], point: { x: 975, y: 215 } },
      { ifNot: "castleMantoDefeated", lines: ["ゆかの かげを 見て。", "よこに よけて、マントが とまったら けんで たたこう！"] },
      { ifNot: "castleBossArrived", lines: ["おくの とびらが あいたよ。はしらの ある へやを さがそう。"], point: { x: 1590, y: 245 } },
      { ifNot: "castleBossPhase2", lines: ["まおうの たまは はしらに ぶつかるよ。", "はしらの かげで たまを よけて、すきに ちかづこう。"] },
      { ifNot: "castleBossPhase3", lines: ["まおうの かげが のびた ほうが あぶないよ。", "とつげきを よけて、とまったら けんを あてよう！"] },
      { ifNot: "castleMoonlight", lines: ["てんじょうの ランプの そばを 見て。", "ミィに コウモリを たのんで、かざぐるまに ブーメランを なげよう。", "金色の まるから 北をむいて、なげてみて。"], point: { x: 1926, y: 282 } },
      { ifNot: "castleBossDefeated", lines: ["月の ひかりで よろいが きえたよ。まおうを たおそう！"] },
      { lines: ["ハナちゃんの とびらは 右の おくよ！"], point: { x: 2308, y: 282 } },
    ],
  };
})();
