// 2面「ささやきの谷」の川さかのぼり・迂回路・滝・ペンギン・爆弾岩押し・大爆発・水流カットシーンのテスト
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");

const drawn = [];
const ctxStub = new Proxy({
  measureText: () => ({ width: 10 }),
  fillText: (t, x, y) => drawn.push({ t, x, y }),
}, {
  get: (t, k) => (k in t ? t[k] : () => {}),
  set: (t, k, v) => ((t[k] = v), true),
});

function mkEl(id) {
  const L = {};
  return {
    id: id || "",
    style: {},
    classList: {
      _s: new Set(),
      add(c) { this._s.add(c); },
      remove(c) { this._s.delete(c); },
      contains(c) { return this._s.has(c); },
      toggle(c, on) { const v = on === undefined ? !this._s.has(c) : !!on; if (v) this._s.add(c); else this._s.delete(c); return v; }
    },
    addEventListener: (t, fn) => ((L[t] = L[t] || []).push(fn)),
    dispatch: (t, ev) => (L[t] || []).forEach((f) => f(ev)),
    getContext: () => ctxStub,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 600 }),
    focus: () => {},
    textContent: "",
    querySelectorAll: () => [],
  };
}

const els = {};
global.document = {
  getElementById: (id) => els[id] || (els[id] = mkEl(id)),
  querySelectorAll: () => [],
};
global.requestAnimationFrame = () => 1;
global.performance = { now: () => 0 };
global.setTimeout = (fn) => { fn(); return 0; };
global.clearTimeout = () => {};
global.window = {
  addEventListener: () => {},
  devicePixelRatio: 1,
  innerWidth: 1280,
  innerHeight: 800,
  STAGES: {},
  MAPS: {},
  WALKS: {},
};
global.Image = function () { this.complete = false; this.naturalWidth = 0; };
const store = {};
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => (store[k] = String(v)),
  removeItem: (k) => delete store[k],
};
global.sessionStorage = global.localStorage;
global.AudioContext = undefined;

// スクリプト読み込み
eval(fs.readFileSync(path.join(ROOT, "js/assets-data.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/assets.js"), "utf8"));
global.Assets = global.window.Assets;
eval(fs.readFileSync(path.join(ROOT, "js/mapdata.js"), "utf8"));
global.MapData = global.window.MapData;
eval(fs.readFileSync(path.join(ROOT, "js/maps/stage1.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/maps/stage2.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/maps/stage3.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/scenario.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/stages/stage1.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/stages/stage2.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/stages/stage3.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/engine.js"), "utf8"));

const T = [];
const ok = (n, c, e) => T.push([c ? "✅" : "❌", n, e === undefined ? "" : e]);
const G = window.RiikoGame;
const H = G._test;
const dialogOpen = () => !els["dialogue"].classList.contains("hidden");
const closeDialogue = () => {
  for (let i = 0; i < 40 && dialogOpen(); i++)
    els["dialogue"].dispatch("pointerdown", { stopPropagation() {} });
};
const run = (n) => {
  for (let i = 0; i < n; i++) {
    H.step(1 / 60);
    if (dialogOpen()) closeDialogue();
  }
};

G.eraseSave();
G.start("stage2", { continue: false });
let st = H.state;
st.cut = null;
st.paused = false;

// 1. 初期状態
ok("2面『ささやきの谷』から開始", st.stageId === "stage2");
ok("開始時は川が流れていない（枯れている）", !st.flags["riverFlowing"]);
const riverAreas = (st.world.areas || []).filter((a) => a.river);
ok("川エリアが存在する", riverAreas.length > 0, riverAreas.length + "箇所");
ok("川が流れる前は川底が砂・土である", riverAreas.some((a) => a.kind === "sand" || a.kind === "dirt"));

// 2. 登れない2か所の滝の存在と枯れ滝連動
const wf1 = (st.obstacles || []).find((o) => o.id === "wf1" || o.sprite === "waterfall");
const wf2 = (st.obstacles || []).find((o) => o.id === "wf2" || (o.sprite === "waterfall" && o.y < 2500));
ok("下流に登れない滝1（waterfall）が存在する", !!wf1 && wf1.r > 0);
ok("中流に登れない滝2（waterfall）が存在する", !!wf2 && wf2.r > 0);

// 川の流路の連続性検証（湖・滝・橋・下流を一続きでたどれること）
const channel = riverAreas.find((a) => a.dryKind === "sand" && a.shape === "path");
let connected = new Set([1480]);
for (let y = 1060; y <= 3300 && connected.size; y += 10) {
  const nextRow = new Set();
  for (let x = 900; x <= 1750; x += 10) {
    if (!(connected.has(x - 10) || connected.has(x) || connected.has(x + 10))) continue;
    if (riverAreas.some((a) => MapData.inArea(a, x, y))) nextRow.add(x);
  }
  connected = nextRow;
}
ok("川の流路（湖〜最下流）が隙間なく連続している", connected.has(1100));
ok("川筋は左右に曲がり、滝と橋の中央につながっている",
  channel && channel.points.some((p) => p.x < 1070) && channel.points.some((p) => p.x > 1130 && p.y > 1750) &&
  [[1100, 2160], [1100, 2400], [1100, 2990]].every(([x, y]) => MapData.inArea(channel, x, y)));
ok("水が戻る前は川底を歩ける", MapData.isPassable(st.world, 1050, 2640));
ok("放水前は湖の西岸の道が水に沈んでいる", !MapData.isPassable(st.world, 1335, 995));
const exitBeforeRelease = st.exit;
st.player.x = exitBeforeRelease.x;
st.player.y = exitBeforeRelease.y;
run(2);
ok("放水前は鳥居に着いても3面へ進めない", !exitBeforeRelease._done && st.stageId === "stage2");

// 川の流路中央（x: 1050〜1150）に滝や橋以外の障害物（岩の壁）が存在しないこと
const midRiverObstacles = (st.obstacles || []).filter((o) => {
  return o.x >= 1060 && o.x <= 1140 && o.y >= 1400 && o.y <= 3300 &&
    !o.sprite.startsWith("waterfall") && o.sprite !== "bridge";
});
ok("川の中央に不要な岩や障害物が存在しない", midRiverObstacles.length === 0, midRiverObstacles.length + "個");

// 3. 右岸迂回路（クモの巣 s2n1）でベルを救出
const web = st.npcs.find((n) => n.id === "s2n1");
ok("右岸迂回路にベルの囚われたクモの巣がある", !!web && web.x > 1500);
st.player.x = web.x;
st.player.y = web.y;
run(5);
ok("ベルが仲間になる", !!st.fairy && st.flags["pikaJoined"]);

// 4. 川をまたぐ橋とペンギン（s2_penguin）
const penguin = st.npcs.find((n) => n.id === "s2_penguin");
ok("オアシスに困っているペンギンがいる", !!penguin);
st.player.x = penguin.x;
st.player.y = penguin.y;
run(5);
ok("ペンギンが川の水が流れてこなくて困っていると話す",
  penguin.variants[1].lines.some((l) => l.includes("川の水が ぜんぜん 流れてこない")));
closeDialogue();

// 5. 敵の溜め投石時にベルが「爆弾岩の陰に隠れて！」と警告すること
const thrower = st.enemies.find((e) => e.id === "s2e_thrower1" || e.name.includes("ザル"));
ok("投石敵（いしなげザル）が存在する", !!thrower);
if (thrower) {
  thrower.barrageCd = 0; // すぐに大技を発動可能に
  st.player.x = thrower.x + 100;
  st.player.y = thrower.y;
  run(2);
  ok("敵の溜め動作時、ベルが『爆弾岩の陰に隠れて！』と警告する",
    (st.fairy && st.fairy.say.includes("爆弾岩の陰に隠れて")) ||
    st.floaters.some((f) => f.text.includes("爆弾岩の陰に隠れて")));
}

// 6. 爆弾岩（s2_bomb1）の存在と押し操作
const bomb = (st.boulders || []).find((b) => b.id === "s2_bomb1" || b.sprite === "💣");
ok("上流広場の北に爆弾岩が存在する", !!bomb);
const initialBombY = bomb.y;

// プレイヤーを爆弾岩の後ろ（南側）に配置し、北へ押す
st.player.x = bomb.x;
st.player.y = bomb.y + 42;
st.player.dirX = 0;
st.player.dirY = -1;
st.player.moving = true;
H.press("ArrowUp", true);
for (let i = 0; i < 30; i++) H.step(1 / 60);
H.press("ArrowUp", false);
ok("後ろから体当たりすると爆弾岩が前へ押される", bomb.y < initialBombY, "y: " + initialBombY + " → " + bomb.y);

// 7. 敵の投石が爆弾岩に当たった際「ガード！」テキストが出ないこと
st.floaters = [];
st.bullets.push({
  x: bomb.x,
  y: bomb.y + 45,
  vx: 0,
  vy: -150,
  dmg: 1,
  sprite: "🪨",
  life: 3,
});
for (let i = 0; i < 15; i++) H.step(1 / 60);
ok("敵の投石が爆弾岩に当たると消える", st.bullets.length === 0);
ok("説明テキスト『ガード！』は表示されない（不要になったため削除）",
  !st.floaters.some((f) => f.text.includes("ガード")));

// 8. 爆弾岩をせき止め巨石（ダム）に接触させるとカウントダウンが始まる
const damsBefore = (st.obstacles || []).filter((o) => o.dam);
ok("川をせき止めている巨石群が存在する", damsBefore.length > 0, damsBefore.length + "個");

// ダムの接触位置へ移動
bomb.x = damsBefore[0].x;
bomb.y = damsBefore[0].y + 45;
run(5);

ok("ダム接触時、ベルが『爆発させるから遠くに逃げて！』と言う",
  (st.fairy && st.fairy.say.includes("遠くに逃げて")) ||
  st.floaters.some((f) => f.text.includes("遠くに逃げて")));
ok("カウントダウンが開始される", bomb.countdown != null && bomb.countdown > 0);

// 9. カウントダウン進行と爆発
st.player.x = bomb.x;
st.player.y = bomb.y + 10; // 爆発直前に至近距離に配置（5ダメージ検証のため）
st.player.hp = 10; // 耐えられるよう一時的にHPを増やす
st.player.maxHp = 10;

// カウントダウンを0にして爆発を発動
bomb.countdown = 0.05;
run(10);

ok("爆発エフェクトに触れると主人公が5ダメージを受ける", st.player.hp <= 5, "HP: 10 → " + st.player.hp);
ok("せき止め巨石が吹き飛び、ダムの石が消滅する", (st.obstacles || []).filter((o) => o.dam).length === 0);
ok("川が流れるフラグ（riverFlowing）が立つ", !!st.flags["riverFlowing"]);
ok("川エリアの kind が water（青い水）に変化する",
  st.world.areas.filter((a) => a.river).every((a) => a.kind === "water"));
ok("水が戻ると川には入れず、隣の東岸に立てる",
  !MapData.isPassable(st.world, 1050, 2640) && MapData.isPassable(st.world, 1250, 2550));
ok("水が戻った後も橋は岸から岸まで渡れる",
  Array.from({ length: 31 }, (_, i) => 950 + i * 10).every((x) => MapData.isPassable(st.world, x, 2400)));
ok("放水で湖の西岸に土の道が現れ、隣の湖には入れない",
  MapData.terrainAt(st.world, 1335, 995).kind === "dirt" &&
  MapData.isPassable(st.world, 1335, 995) && !MapData.isPassable(st.world, 1510, 995));
ok("放水で足元が水になった場合は上流広場へ避難する",
  st.player.x === 1050 && st.player.y === 1250);
const postReleaseSave = H.load();

// 10. 水流カットシーンとペンギンの流され演出
run(450); // カットシーン進行・完了
closeDialogue();

// 11. ペンギンのセリフ変化
ok("川が流れた後、ペンギンが大喜びする",
  penguin.variants[0].lines.some((l) => l.includes("水が 戻ってきた")));
closeDialogue();

// 12. 広場から道に沿って歩き、出口会話を進めて3面へ移る。
for (const enemy of st.enemies) enemy.alive = false;
st.bullets = [];
const route = [[1150, 1120], [1210, 1060], [1270, 1040], [1335, 976],
  [1395, 890], [1445, 804], [1506, 727], [1580, 666], [1650, 620]];
for (const [x, y] of route) {
  for (let i = 0; i < 160 && st.stageId === "stage2"; i++) {
    const dx = x - st.player.x, dy = y - st.player.y;
    if (Math.abs(dx) < 4 && Math.abs(dy) < 4) break;
    H.press("ArrowLeft", dx < -3);
    H.press("ArrowRight", dx > 3);
    H.press("ArrowUp", dy < -3);
    H.press("ArrowDown", dy > 3);
    run(1);
  }
  if (st.stageId === "stage2") {
    ok("放水後の道を歩いて次の地点に着く", Math.hypot(x - st.player.x, y - st.player.y) < 6, x + "," + y);
  } else {
    break;
  }
}
for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) H.press(key, false);
ok("出口まで実際に歩いて3面へ進める", st.stageId === "stage3");

// 13. 放水済みの古いセーブ（橋の南側が復帰地点）を読み込む。
postReleaseSave.respawn = { x: 1100, y: 2450 };
localStorage.setItem("riiko_save_v1", JSON.stringify(postReleaseSave));
G.start("stage2", { continue: true });
ok("放水済みセーブを再開しても湖の西岸の道が開いている",
  st.flags.riverFlowing && MapData.terrainAt(st.world, 1335, 995).kind === "dirt");
ok("古いセーブの水中の復帰地点を橋の上へ移す", st.player.x === 1100 && st.player.y === 2400);
postReleaseSave.flags.pikaJoined = false;
postReleaseSave.respawn = { x: 1050, y: 1250 };
localStorage.setItem("riiko_save_v1", JSON.stringify(postReleaseSave));
G.start("stage2", { continue: true });
ok("ベル加入前でも放水済みなら上流広場から再開する", st.player.x === 1050 && st.player.y === 1250);

// 14. 同じタブで2面を最初から始めたときも放水できる。
st.riverCutscene = { active: true };
G.start("stage2", { continue: false });
ok("面を始め直すと前の放水演出は終了する", !st.riverCutscene);
const retryBomb = st.boulders[0];
const retryDam = st.obstacles.find((o) => o.dam);
retryBomb.x = retryDam.x;
retryBomb.y = retryDam.y + 45;
run(5);
ok("同じタブで2面をやり直しても爆弾岩に点火できる", retryBomb.countdown > 0);

// 結果表示
console.log("");
T.forEach(([m, n, e]) => console.log(m, " " + n, e ? " " + e : ""));
const ng = T.filter((t) => t[0] === "❌").length;
console.log("");
if (ng === 0) {
  console.log(`${T.length} / ${T.length} OK (All Passed)`);
  process.exit(0);
} else {
  console.log(`${ng} FAILED`);
  process.exit(1);
}
