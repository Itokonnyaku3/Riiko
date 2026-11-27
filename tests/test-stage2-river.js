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
ok("放水前は石門の奥まで来ても3面へ進めない", !exitBeforeRelease._done && st.stageId === "stage2");
ok("石門は1面と同じ絵で、出口は開口部の先にある",
  st.exit.arch.sprite === window.STAGES.stage1.exit.arch.sprite && st.exit.y + st.exit.r < st.exit.arch.y);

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

// 5. 運搬前は待機し、押し始めると投石を予告する。
const guards = st.enemies.filter((e) => e.damGuard);
const [thrower, secondThrower] = guards;
const bomb = (st.boulders || []).find((b) => b.id === "s2_bomb1" || b.sprite === "💣");
const reserve = st.boulders.find((b) => b.id === "s2_bomb2");
ok("投石ネコ2匹が運搬路の左にいる", guards.length === 2 && guards.every((e) => e.x < bomb.x && e.name === "いしなげネコ"));
ok("爆弾岩は縦横120で、2個の当たり判定が重ならない",
  bomb.size === 120 && reserve.size === 120 && bomb.r === 60 && reserve.r === 60 &&
  Math.hypot(bomb.x - reserve.x, bomb.y - reserve.y) > bomb.r + reserve.r);
st.enemies.find((e) => e.id === "s2e_bat1").alive = false;
st.player.x = 1030;
st.player.y = 1090;
run(240);
ok("爆弾岩を押す前は投石ネコが連射しない", !thrower.chargingBarrage && st.bullets.length === 0);

const initialBombY = bomb.y;
const initialBombX = bomb.x;
st.player.x = bomb.x + 4;
st.player.y = bomb.y - bomb.r - 40;
H.press("ArrowDown", true);
run(48);
H.press("ArrowDown", false);
ok("少しずれて後ろから押しても大きい爆弾岩が入力どおり南へ進む",
  bomb.x === initialBombX && bomb.y > initialBombY, "y: " + initialBombY + " → " + bomb.y);
ok("敵の溜め動作時、ベルが『爆弾岩の陰に隠れて！』と警告する",
  thrower.chargingBarrage && st.fairy.say.includes("爆弾岩の陰に隠れて"));

// 6. 同じ投石ネコの連射に対して、岩の陰と岩の外で結果を比べる。
const dx = bomb.x - thrower.x, dy = bomb.y - thrower.y;
const distance = Math.hypot(dx, dy);
st.player.x = bomb.x + dx / distance * 99;
st.player.y = bomb.y + dy / distance * 99;
const hpBehind = st.player.hp;
secondThrower.barrageCd = 12;
st.floaters = [];
let blockedStone = false;
for (let i = 0; i < 240; i++) {
  run(1);
  blockedStone ||= st.floaters.some((f) => f.text === "💥");
}
ok("投石ネコがばらまいた石を岩が受け、陰のリイコは無傷", blockedStone && st.player.hp === hpBehind);
ok("説明テキスト『ガード！』は表示されない（不要になったため削除）",
  !st.floaters.some((f) => f.text?.includes("ガード")));
st.bullets = [];
st.player.x = thrower.x + 84;
st.player.y = thrower.y + 15;
thrower.barrageCd = 0;
run(170);
ok("岩の陰から外れると同じ投石ネコの連射が当たる", st.player.hp < hpBehind);

// 湖に向けて押しても、爆弾岩が水の中に取り残されない。
bomb.x = 1168;
bomb.y = 1080;
st.player.x = 1081;
st.player.y = bomb.y - st.player.size * 0.28;
H.press("ArrowRight", true);
run(28);
H.press("ArrowRight", false);
ok("爆弾岩は湖の西岸で止まる",
  bomb.x > 1168 && MapData.isPassable(st.world, bomb.x, bomb.y) && !MapData.isPassable(st.world, bomb.x + 4, bomb.y));

// 7. 爆弾岩をせき止め巨石（ダム）に接触させるとカウントダウンが始まる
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
ok("投石ネコ2匹が吹き飛び、攻撃と連射弾が消える",
  guards.every((e) => !e.alive && st.defeated[e.id] && st.floaters.some((f) => f.enemy === e)) &&
  st.bullets.length === 0);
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

// 水流カットシーンを進め、カメラが下流を映している間の台詞を確認する。
let pentaThanks = false;
for (let i = 0; i < 660 && st.riverCutscene; i++) {
  run(1);
  if (st.riverCutscene?.phase !== "thanks") continue;
  pentaThanks ||= st.floaters.some((f) => f.text === "リコ、ありがとう！") &&
    penguin.x === penguin.riverDriftTo.x && penguin.y === penguin.riverDriftTo.y;
}
ok("ペンタは下流に流れ着いてから『リコ、ありがとう！』と言う", pentaThanks);
ok("ペンタの所へ移動せず、上流でカメラがリイコに戻る", !st.riverCutscene && st.player.y < 1400);
closeDialogue();

// 11. ペンギンのセリフ変化
ok("川が流れた後、ペンギンが大喜びする",
  penguin.variants[0].lines.some((l) => l.includes("水が 戻ってきた")));
closeDialogue();

// 12. 広場から道に沿って歩き、出口会話を進めて3面へ移る。
for (const enemy of st.enemies) enemy.alive = false;
st.bullets = [];
const route = [[1150, 1120], [1210, 1060], [1270, 1040], [1335, 976],
  [1395, 890], [1445, 804], [1506, 727], [1580, 666], [1645, 620], [1645, 535]];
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
ok("放水後に再開すると投石ネコはおらず、ペンタは下流にいる",
  !st.enemies.some((e) => e.damGuard) &&
  st.npcs.find((n) => n.id === "s2_penguin").y === penguin.riverDriftTo.y);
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
st.player.x = retryBomb.x;
st.player.y = retryBomb.y;
retryBomb.countdown = 0.03;
run(130);
ok("爆風で倒れても、復帰してから放水の演出が始まる",
  st.player.hp === st.player.maxHp && st.riverCutscene?.active);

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
