// 風のブーメランとミィ、湖で覚えたことを使って城へ入る。
(function () {
  const data = window.MAPS.stage4;
  const map = MapData.build(data);
  const puzzle = data.cooperativeSwitch;
  const windmill = map.crystalSwitches[0];
  const finale = window.Stage4Finale;
  const visuals = window.CastleVisuals;
  const layout = visuals.masonryLayout(data);

  for (const [key, coat] of [["castleGray", "gray"], ["castleCalico", "calico"]]) {
    const prefix = "assets/castle-cats/" + coat + "-";
    const left = [prefix + "left1.png", prefix + "left2.png"];
    const right = [prefix + "right1.png", prefix + "right2.png"];
    window.WALKS[key] = { left, right, up: left, down: right };
  }

  function lantern(ctx, x, y, glow) {
    ctx.fillStyle = "#252236";
    ctx.fillRect(x - 9, y - 13, 18, 27);
    ctx.fillStyle = "#64516a";
    ctx.fillRect(x - 6, y - 9, 12, 17);
    ctx.save();
    ctx.globalAlpha = glow;
    ctx.fillStyle = "#ffd685";
    ctx.fillRect(x - 6, y - 9, 12, 17);
    ctx.fillStyle = "#fff0c8";
    ctx.fillRect(x - 3, y - 8, 4, 14);
    ctx.restore();
  }

  function drawBridge(ctx, gate) {
    const { x, y, w, h } = gate.bridge;
    const t = gate.bridgeProgress;
    const end = y + (-79 + (h + 79) * t);
    const deckY = Math.min(y, end);
    const deckH = Math.max(4, Math.abs(end - y));
    ctx.fillStyle = "#352438";
    ctx.fillRect(x, deckY, w, deckH + 5);
    for (let i = 0; i < 9; i++) {
      const height = deckH / 9;
      ctx.fillStyle = i % 2 ? "#a56f49" : "#be8555";
      ctx.fillRect(x + 4, deckY + i * height, w - 8, Math.max(1, height - 2));
    }
    for (const side of [x + 10, x + w - 10]) {
      ctx.fillStyle = "#654957";
      ctx.fillRect(side - 4, deckY, 8, deckH);
      ctx.beginPath();
      ctx.moveTo(side, y - 94);
      ctx.lineTo(side, end);
      ctx.strokeStyle = "#c9b397";
      ctx.lineWidth = 3;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawWindmill(ctx, sw, progress) {
    const { x, y } = sw;
    ctx.fillStyle = "#25394d";
    ctx.beginPath();
    ctx.ellipse(x, y + 33, 37, 16, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = "#6b7085";
    ctx.beginPath();
    ctx.ellipse(x, y + 28, 31, 12, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = "#38374f";
    ctx.fillRect(x - 12, y, 24, 30);
    ctx.fillStyle = "#5d5b73";
    ctx.fillRect(x - 17, y + 25, 34, 10);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.4 + progress * Math.PI * 5);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = "#533947";
      ctx.fillRect(-3, -31, 6, 30);
      ctx.fillStyle = i % 2 ? "#f0b977" : "#ffe0a5";
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.lineTo(18, -20);
      ctx.lineTo(0, -5);
      ctx.closePath();
      ctx.fill();
      ctx.rotate(Math.PI / 2);
    }
    ctx.fillStyle = "#fff4cf";
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
  }

  function drawPlate(ctx, board, paw, pressed) {
    const { x, y } = board;
    ctx.fillStyle = "#37334c";
    ctx.fillRect(x - 38, y - 29, 76, 61);
    ctx.fillStyle = pressed ? "#e2bc72" : paw ? "#66879b" : "#927b91";
    ctx.fillRect(x - 35, y - 28, 70, 54);
    ctx.strokeStyle = "#f3dfa9";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 29, y - 22, 58, 42);
    ctx.fillStyle = pressed ? "#473559" : "#ffefca";
    ctx.beginPath();
    if (paw) {
      ctx.ellipse(x, y + 6, 11, 7, 0, 0, 2 * Math.PI);
      for (const [dx, dy] of [[-12, -3], [-5, -9], [5, -9], [12, -3]]) {
        ctx.moveTo(x + dx + 3, y + dy);
        ctx.ellipse(x + dx, y + dy, 3.5, 4, 0, 0, 2 * Math.PI);
      }
    } else {
      for (const dx of [-8, 8]) {
        const dy = dx < 0 ? 3 : -4;
        ctx.moveTo(x + dx + 5, y + dy);
        ctx.ellipse(x + dx, y + dy, 5, 9, 0, 0, 2 * Math.PI);
        ctx.moveTo(x + dx + 3, y + dy + 14);
        ctx.ellipse(x + dx, y + dy + 14, 3, 3.5, 0, 0, 2 * Math.PI);
      }
    }
    ctx.fill();
  }

  function drawHallRug(ctx) {
    ctx.fillStyle = "#403248";
    ctx.fillRect(472, 345, 136, 451);
    ctx.fillStyle = "#855063";
    ctx.fillRect(476, 345, 128, 444);
    ctx.strokeStyle = "#c58b6c";
    ctx.lineWidth = 2;
    ctx.strokeRect(482, 350, 116, 432);
    ctx.fillStyle = "#a46b74";
    for (let y = 373; y < 780; y += 43) {
      ctx.beginPath();
      ctx.moveTo(540, y - 9);
      ctx.lineTo(552, y);
      ctx.lineTo(540, y + 9);
      ctx.lineTo(528, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawCastleGround(ctx, game) {
    const bridge = game.gates.find(g => g.id === "gate_drawbridge");
    const door = game.gates.find(g => g.id === "gate_paw_hall");
    visuals.drawFloor(ctx, game, layout);
    ctx.fillStyle = "#26385d69";
    ctx.fillRect(0, 848, 890, 156);
    drawHallRug(ctx);
    if (bridge) {
      drawBridge(ctx, bridge);
      drawWindmill(ctx, windmill, bridge.bridgeProgress);
    }
    for (const x of [425, 655]) {
      ctx.fillStyle = "#3d3442";
      ctx.fillRect(x - 3, 1037, 6, 25);
      ctx.fillRect(x - 10, 1061, 20, 5);
    }

    // 板は足の下、ごうしの下端にはミィの通るすき間がある。
    const solved = !!game.flags[puzzle.flag];
    drawPlate(ctx, puzzle.cat, true, solved || game.partner?.state === "hold");
    drawPlate(ctx, puzzle.player, false, solved || Math.hypot(game.player.x - puzzle.player.x, game.player.y - puzzle.player.y) <= puzzle.player.r);
    ctx.fillStyle = "#605873";
    ctx.fillRect(190, 440, 192, 5);
    ctx.fillRect(379, 328, 5, 145);
    for (let x = 192; x <= 382; x += 15) ctx.fillRect(x, 432, 5, 36);
    for (let y = 329; y <= 464; y += 15) ctx.fillRect(378, y - 11, 7, 17);
    if (door && !door.open) {
      ctx.fillStyle = "#4c3048";
      ctx.fillRect(464, 260, 152, 68);
      for (let x = 468; x < 613; x += 19) {
        ctx.fillStyle = x < 540 ? "#97605c" : "#8d555b";
        ctx.fillRect(x, 262, 16, 64);
      }
      ctx.fillStyle = "#d5a668";
      ctx.fillRect(524, 297, 8, 8);
      ctx.fillRect(548, 297, 8, 8);
    }
    finale.draw(ctx, game, drawWindmill);
    const lit = visuals.daylight(game);
    for (const [x, y, waitsForHana] of visuals.lamps) {
      lantern(ctx, x, y, waitsForHana ? lit : 0.35 + lit * 0.65);
    }
  }

  window.STAGES.stage4 = {
    ...map,
    title: "4面 やみのしろ",
    player: { ...map.player, walk: window.WALKS.player },
    enemies: map.enemies.map(e => ({ ...e, walk: window.WALKS[e.walkKey] })),
    triggers: finale.triggers(map.triggers),
    weapons: ["sword", "boomerang"],
    partner: { sprite: "🐱", name: "ミィ", maxHp: 14, attack: 6 },
    fairy: { sprite: "🧚", name: "ベル", size: 46, potions: 2 },
    cooperativeSwitch: puzzle,
    drawGround: drawCastleGround,
    drawLighting: visuals.drawLighting,
    update: finale.update,
    endingFlag: "castleFinished",
    hints: [
      {
        ifNot: "castleBridgeDown",
        lines: [
          "おほりの むこうを 見て。何かが まわりそうね。",
          "かざぐるままで とどきそうな ぶきが あったわね。",
          "道の さきで 北を 向いて、風のブーメランを なげてみて。",
        ],
        point: windmill,
      },
      {
        ifNot: "castleHallOpen",
        lines: [
          "てつごうしの 下を 見て。ミィなら 通れそうね。",
          "肉球の いたを タップすると、ミィが そこで まってくれるよ。",
          "ミィが 肉球に のったら、リイコは 足あとの いたに のってね。",
        ],
        point: puzzle.cat,
      },
      ...finale.hints,
    ],
  };
})();
