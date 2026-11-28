// 城の床を通行判定から組み立て、壁の面と照明を重ねる。
(function () {
  const floorBottom = 848;
  const lamps = [
    [425, 1033], [655, 1033], [425, 800], [655, 800],
    [244, 649], [832, 577], [434, 296], [646, 296], [628, 180],
    [864, 180], [1050, 180], [1368, 180], [1194, 541], [1585, 180],
    [1653, 546], [2165, 180], [2187, 226], [2391, 195],
    [2431, 270, true], [2342, 391, true],
  ];

  function masonryLayout(map) {
    const { width } = map.world;
    const rects = map.areas.filter(a => a.shape === "rect" && a.y < floorBottom);
    const cuts = (axis, size, limit) => [...new Set([0, limit, ...rects.flatMap(a =>
      [a[axis], a[axis] + a[size]].map(n => Math.max(0, Math.min(limit, n))))])].sort((a, b) => a - b);
    const xs = cuts("x", "w", width);
    const ys = cuts("y", "h", floorBottom);
    const open = ys.slice(0, -1).map((y, j) => xs.slice(0, -1).map((x, i) => {
      const terrain = MapData.terrainAt(map, (x + xs[i + 1]) / 2, (y + ys[j + 1]) / 2);
      return !!terrain && terrain.passable !== false && (terrain.kind === "stone" || terrain.kind === "stone2");
    }));

    const tiles = [], north = [], south = [], sides = [];
    for (let j = 0; j < open.length; j++) {
      for (let i = 0; i < open[j].length; i++) {
        if (!open[j][i]) continue;
        const x = xs[i], y = ys[j];
        const w = xs[i + 1] - x, h = ys[j + 1] - y;
        tiles.push([x, y, w, h]);
        if (!open[j - 1]?.[i]) {
          // 薄い壁面は、反対側の歩ける床まで覆わない高さに収める。
          let above = j - 1;
          while (above >= 0 && !open[above][i] && y - ys[above + 1] < 30) above--;
          north.push([x, y, w, Math.min(30, y - (ys[above + 1] || 0))]);
        }
        if (!open[j + 1]?.[i]) south.push([x, y + h, w]);
        if (!open[j][i - 1]) sides.push([x, y, h, -1]);
        if (!open[j][i + 1]) sides.push([x + w, y, h, 1]);
      }
    }
    return { width, tiles, north, south, sides };
  }

  function drawFloor(ctx, game, layout) {
    ctx.fillStyle = "#28273a";
    ctx.fillRect(0, 0, layout.width, floorBottom);
    ctx.fillRect(890, floorBottom, layout.width - 890, game.world.height - floorBottom);
    ctx.beginPath();
    for (const tile of layout.tiles) ctx.rect(...tile);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = "#afa198";
    ctx.fillRect(0, 0, layout.width, floorBottom);
    ctx.beginPath();
    const left = Math.floor(Math.max(0, game.cam.x) / 68) * 68;
    const right = Math.min(layout.width, left + 1080);
    const top = Math.floor(Math.max(0, game.cam.y) / 45) * 45;
    const bottom = Math.min(floorBottom, top + 680);
    for (let y = top; y <= bottom; y += 45) {
      ctx.moveTo(left - 10, y);
      ctx.lineTo(right, y);
      for (let x = left - (y / 45 % 2) * 34; x < right; x += 68) {
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 45);
      }
    }
    ctx.strokeStyle = "#74697286";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // 上側は高さのある壁面、両脇は笠石と影、手前は段差の縁。
    for (const [x, y, w, height] of layout.north) {
      ctx.fillStyle = "#575369";
      ctx.fillRect(x, y - height, w, height);
      ctx.fillStyle = "#77738b";
      ctx.fillRect(x, y - height, w, Math.min(5, height));
      ctx.fillStyle = "#302b44";
      const base = Math.min(7, height * 0.5);
      ctx.fillRect(x, y - base, w, base);
    }
    for (const [x, y, h, side] of layout.sides) {
      ctx.fillStyle = "#555066";
      ctx.fillRect(side < 0 ? x - 11 : x, y, 11, h);
      ctx.fillStyle = "#353046";
      ctx.fillRect(side < 0 ? x : x - 4, y, 4, h);
    }
    for (const [x, y, w] of layout.south) {
      ctx.fillStyle = "#d6bba3";
      ctx.fillRect(x, y - 4, w, 4);
      ctx.fillStyle = "#494256";
      ctx.fillRect(x, y, w, 8);
    }
  }

  function daylight(game) {
    if (!game.flags.castleLit) return 0;
    const litAt = game.stageVisuals.litAt;
    if (litAt == null) return 1;
    const amount = Math.min(1, (game.stageVisuals.elapsed - litAt) / 1.35);
    return amount * amount * (3 - 2 * amount);
  }

  function drawLighting(ctx, game, ox, oy, w, h) {
    const lit = daylight(game);
    ctx.save();
    ctx.fillStyle = "rgba(16, 12, 43, " + (0.57 - lit * 0.53) + ")";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "screen";
    const glow = (wx, wy, radius, rgb, strength) => {
      const x = wx + ox, y = wy + oy;
      if (x + radius < 0 || y + radius < 0 || x - radius > w || y - radius > h) return;
      const g = ctx.createRadialGradient(x, y, 4, x, y, radius);
      if (!g) return;
      g.addColorStop(0, "rgba(" + rgb + "," + strength + ")");
      g.addColorStop(0.4, "rgba(" + rgb + "," + strength * 0.34 + ")");
      g.addColorStop(1, "rgba(" + rgb + ",0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    };
    for (const [x, y, waitsForHana] of lamps) {
      const amount = waitsForHana ? lit * 0.75 : 0.26 + lit * 0.49;
      if (amount > 0) glow(x, y + 8, 68 + lit * 65, "255,191,107", amount);
    }
    glow(game.player.x, game.player.y, 102, "194,205,245", 0.23 * (1 - lit));
    if (!game.flags.castleBridgeDown) glow(635, 911, 53, "255,203,124", 0.38);
    if (game.flags.castleBossPhase3 && !game.flags.castleBossDefeated) {
      glow(2005, 174, 68, "213,190,255", 0.37);
      const boss = game.enemies.find(e => e.shadowArmor);
      if (boss) glow(boss.x, boss.y, 83, "172,101,249", 0.33);
    }
    ctx.restore();
  }

  window.CastleVisuals = { masonryLayout, drawFloor, lamps, daylight, drawLighting };
})();
