// 風のブーメランとミィ、湖で覚えたことを使って城へ入る。
(function () {
  const data = window.MAPS.stage4;
  const map = MapData.build(data);
  const puzzle = data.cooperativeSwitch;
  const windmill = map.crystalSwitches[0];
  const finale = window.Stage4Finale;

  function masonry(ctx, x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = "#262235";
    ctx.fillRect(x, y, w, h);
    const stones = ["#514c65", "#454057", "#5b546a", "#49445d"];
    for (let row = 0; row * 23 < h; row++) {
      for (let col = -1; col * 53 < w; col++) {
        const rx = x + col * 53 + (row % 2) * 26;
        const ry = y + row * 23;
        ctx.fillStyle = stones[(row * 3 + col + 4) % stones.length];
        ctx.fillRect(rx, ry, 51, 21);
        ctx.fillStyle = "#ffffff0f";
        ctx.fillRect(rx, ry, 51, 2);
      }
    }
    ctx.restore();
  }

  function lantern(ctx, x, y) {
    ctx.fillStyle = "#e5ab5538";
    ctx.beginPath();
    ctx.ellipse(x, y + 8, 28, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#252236";
    ctx.fillRect(x - 9, y - 13, 18, 27);
    ctx.fillStyle = "#ffd685";
    ctx.fillRect(x - 6, y - 9, 12, 17);
    ctx.fillStyle = "#fff0c8";
    ctx.fillRect(x - 3, y - 8, 4, 14);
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
    // 影の色で水と城壁をなじませ、仕掛けと通り道に灯りを残す。
    ctx.fillStyle = "#26385d69";
    ctx.fillRect(0, 848, 1080, 156);
    ctx.fillStyle = "#27283b";
    ctx.fillRect(0, 235, 160, 613);
    ctx.fillRect(900, 270, 20, 578);
    masonry(ctx, 160, 267, 30, 581);
    masonry(ctx, 890, 267, 30, 581);
    drawHallRug(ctx);
    for (const x of [160, 626]) {
      masonry(ctx, x, 740, 294, 108);
      for (let i = 0; i < 5; i++) masonry(ctx, x + i * 61, 722, 44, 20);
    }
    ctx.strokeStyle = "#7f6e8c";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(454, 838);
    ctx.lineTo(454, 789);
    ctx.quadraticCurveTo(454, 747, 540, 747);
    ctx.quadraticCurveTo(626, 747, 626, 789);
    ctx.lineTo(626, 838);
    ctx.stroke();
    if (bridge) {
      drawBridge(ctx, bridge);
      drawWindmill(ctx, windmill, bridge.bridgeProgress);
    }
    for (const x of [425, 655]) {
      lantern(ctx, x, 800);
      ctx.fillStyle = "#3d3442";
      ctx.fillRect(x - 3, 1037, 6, 25);
      ctx.fillRect(x - 10, 1061, 20, 5);
      lantern(ctx, x, 1033);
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
    masonry(ctx, 160, 260, 304, 68);
    masonry(ctx, 616, 260, 304, 68);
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
    for (const x of [434, 646]) lantern(ctx, x, 296);
    finale.draw(ctx, game, masonry, lantern, drawWindmill);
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
