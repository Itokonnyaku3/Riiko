// 3面「静寂の湖」の本格テスト
// 武器切り替え、ブーメラン遠隔攻撃・スタン、通路と水門、包囲戦ミィ乱入参戦、盾持ち敵、ハナ連れ去りドラマ演出
// 3面から4面への引き継ぎ、城の仕掛け、ボス戦、エンディング、再開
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
  const children = [];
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
    setAttribute: () => {},
    appendChild: (ch) => { children.push(ch); return ch; },
    querySelectorAll: () => children,
    children: children,
    innerHTML: "",
  };
}

const els = {};
global.document = {
  getElementById: (id) => els[id] || (els[id] = mkEl(id)),
  createElement: (tag) => mkEl(tag),
  querySelectorAll: () => [],
};
global.requestAnimationFrame = () => 1;
global.performance = { now: () => 0 };
global.setTimeout = (fn) => { fn(); return 0; };
global.clearTimeout = () => {};
const input = mkEl("window");
global.window = {
  addEventListener: input.addEventListener,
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
eval(fs.readFileSync(path.join(ROOT, "js/maps/stage4.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/scenario.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/stages/stage1.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/stages/stage2.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/stages/stage3.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/stages/stage4-visuals.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/stages/stage4-finale.js"), "utf8"));
eval(fs.readFileSync(path.join(ROOT, "js/stages/stage4.js"), "utf8"));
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
const key = (type, key, repeat = false) => input.dispatch(type, { key, repeat, preventDefault() {} });
const run = (n) => {
  for (let i = 0; i < n; i++) {
    H.step(1 / 60);
    if (dialogOpen() && !H.dialogue.showingChoices) closeDialogue();
  }
};

const walkTo = (x, y) => {
  for (let i = 0; i < 420; i++) {
    const dx = x - S.player.x;
    const dy = y - S.player.y;
    const length = Math.hypot(dx, dy);
    if (length < 5) {
      G.setStick(0, 0);
      return true;
    }
    G.setStick(dx / length, dy / length);
    run(1);
  }
  G.setStick(0, 0);
  return false;
};

console.log("=== 3面「静寂の湖」本格実装テスト ===");

// 1. 3面ロードと初期状態の検証
G.eraseSave();
// ベル加入フラグを事前セット（2面突破後を想定）
G._test.state.flags.pikaJoined = true;
G.start("stage3", { continue: false });

const S = H.state;
ok("3面『静寂の湖』から開始できる", S.stageId === "stage3");
ok("初期位置が湖畔の船着き場（y: 3550付近）にある", S.player && Math.abs(S.player.y - 3550) < 50);
ok("妖精ベルが最初から帯同している", S.fairy !== null && S.fairy.name === "ベル");
ok("初期状態では相棒猫ミィはまだ加入していない（null）", S.partner === null);
ok("宝箱を開ける前は剣だけを所持している", S.weapons.length === 1 && S.weapons[0] === "sword");
ok("取得前はブーメランのボタンが隠れている", els["btn-boomerang"].classList.contains("hidden"));
ok("初期装備武器は『けん』である", S.currentWeapon === "sword");

// 湖そのものは通れず、上に重なった木道・浅瀬だけを歩ける
ok("湖の深い水は通行できない", MapData.isPassable(S.world, 1300, 3200) === false);
ok("西ルートの木道は通行できる", MapData.isPassable(S.world, 900, 3250) === true);
ok("東ルートの浅瀬は通行できる", MapData.isPassable(S.world, 1740, 3330) === true);

// 中央の船着き場から湖に入れず、岸の道は右の宝箱まで歩ける
S.player.x = 1300;
S.player.y = 3350;
H.press("w", true);
run(90);
H.press("w", false);
ok("中央の船着き場から深い水には入れない", S.player.y >= 3220, "y=" + Math.round(S.player.y));
G.start("stage3", { continue: false });

ok("コード実装イベントに発火条件と結果の説明がある",
  S.triggers.filter(t => typeof t.action === "function").every(t => t.eventInfo && t.eventInfo.fire && t.eventInfo.effects.length));
ok("コード実装イベントの座標はマップデータと一致する",
  S.triggers.every(t => {
    const placed = window.MAPS.stage3.triggers.find(m => m.id === t.id);
    return !placed || (placed.x === t.x && placed.y === t.y && placed.r === t.r);
  }));
drawn.length = 0;
H.step(1 / 60);
ok("アイテム鍵ではない門をHUDカウンターに出さない", !drawn.some(d => d.x === 25 && d.y === 32));

// 2. 宝箱の取得と、キー・画面ボタンの長押し
const chest = S.chests.find(c => c.set === "hasBoomerang");
const firstChest = window.MAPS.stage1.chests[0];
ok("宝箱は出発点の右側にあり、1面の開閉画像を使う",
  chest.x > S.player.x && chest.closedSprite === firstChest.closedSprite && chest.openSprite === firstChest.openSprite);
H.press("ArrowRight", true);
run(86);
H.press("ArrowRight", false);
ok("出発点から右を押し続けるだけで宝箱が開く", chest.opened);
ok("宝箱を開けるとブーメランを取得して装備する",
  chest.opened && S.flags.hasBoomerang && S.currentWeapon === "boomerang");
ok("取得後は剣とブーメランのボタンが両方使える",
  !els["btn-sword"].classList.contains("hidden") && !els["btn-boomerang"].classList.contains("hidden"));

S.player.x = 1330;
S.player.y = 3570;
const startX = S.player.x;
const startY = S.player.y;
H.face(1, 0); // 東向き。右側は画面下。
key("keydown", " ");
run(5);
key("keydown", " ", true);
ok("スペースを押している間は、繰り返し入力でも投げない", S.boomerang === null);
key("keyup", " ");
const short = S.boomerang;
ok("スペースを離すと投げる", !!short);
run(6);
ok("東向きに投げると、下側から前方へ曲がる", short.y > startY && short.x > startX);
let passedLeft = false;
for (let i = 0; i < 65 && S.boomerang; i++) {
  run(1);
  if (short.y < startY - 10) passedLeft = true;
}
ok("円の反対側も通って投げた手元へ戻る",
  passedLeft && S.boomerang === null && Math.hypot(short.x - startX, short.y - startY) < 0.01);

key("keydown", " ");
key("keyup", " ");
const firstThrow = S.boomerang;
key("keydown", " ");
run(90);
key("keyup", " ");
ok("飛んでいる間に押し始めても、回収後に離せば次を投げられる",
  firstThrow && S.boomerang && S.boomerang !== firstThrow && S.boomerang.radius > firstThrow.radius);
run(130);

S.player.x = 1250;
S.player.y = 3500;
const movingStartX = S.player.x;
const movingStartY = S.player.y;
H.face(0, -1);
key("keydown", " ");
run(62);
key("keyup", " ");
const long = S.boomerang;
ok("長押しで円が大きくなる", long && long.radius > short.radius * 2);
H.press("d", true);
run(14);
H.press("d", false);
H.press("s", true);
run(16);
H.press("s", false);
let oppositeSide = false;
for (let i = 0; i < 120 && S.boomerang; i++) {
  run(1);
  if (long.x < movingStartX - 30) oppositeSide = true;
}
ok("歩いて最初の場所から離れても追尾し、現在の手元に戻る",
  oppositeSide && S.boomerang === null &&
  Math.hypot(long.x - S.player.x, long.y - S.player.y) < 0.01 &&
  Math.hypot(long.x - movingStartX, long.y - movingStartY) > 25);

const button = els["btn-boomerang"];
const pointer = { pointerId: 7, preventDefault() {}, stopPropagation() {} };
els["btn-sword"].dispatch("pointerdown", pointer);
ok("キーボード用の装備がブーメランでも、剣のボタンで剣を振れる",
  S.currentWeapon === "boomerang" && S.player.atkCd > 0 && S.boomerang === null && S.boomerangCharge === null);
run(40);
H.face(0, -1);
button.dispatch("pointerdown", pointer);
run(18);
ok("画面のボタンでも押している間は投げない", S.boomerang === null);
button.dispatch("pointerup", pointer);
ok("画面のボタンを離すとためた分だけ投げる", S.boomerang && S.boomerang.radius > short.radius);
run(130);
button.dispatch("pointerdown", pointer);
button.dispatch("pointercancel", pointer);
button.dispatch("pointerup", pointer);
ok("タッチが取り消された場合は投げない", S.boomerang === null);
key("keydown", " ");
H.dialogue.open("ベル", ["テスト会話"]);
key("keyup", " ");
closeDialogue();
ok("ためている途中で会話に入ると、キーを離しても投げない", S.boomerang === null);

// 3. 敵へのスタン攻撃テスト
const testEnemy = S.enemies.find(e => e.id === "s3_e1");
ok("西ルートに敵（コウモリ）が存在する", !!testEnemy);
// プレイヤーの北に配置してブーメランを当てる
testEnemy.x = S.player.x;
testEnemy.y = S.player.y - 105;
testEnemy.speed = 0.01;
const prevHp = testEnemy.hp;
S.player.atkCd = 0;
H.face(0, -1);
H.useWeapon();
for (let i = 0; i < 55 && testEnemy.hp === prevHp; i++) {
  H.step(1 / 60);
}
ok("ブーメランが敵に当たるとダメージを与える", testEnemy.hp < prevHp);
ok("ブーメランが当たった敵は目を回してスタン（dizzy）状態になる", testEnemy.chargeState === "dizzy");

// 4. 盾持ち敵（シールドタートル）のガードと背後崩しテスト
const shieldEnemy = S.enemies.find(e => e.behavior === "shield");
ok("盾持ち敵（behavior: shield）が存在する", !!shieldEnemy);
shieldEnemy.alive = true; // ガード判定を個別に確かめる

// 武器を剣に戻す
H.swapWeapon();
ok("武器を剣（sword）に戻せる", S.currentWeapon === "sword");

// 正面から斬るテスト（敵が南を向いており、リイコが北を向いて正面対峙）
shieldEnemy.x = S.player.x;
shieldEnemy.y = S.player.y - 45;
shieldEnemy.dirX = 0;
shieldEnemy.dirY = 1; // 敵は南向き
shieldEnemy.chargeState = "wait";
S.player.atkCd = 0;
H.face(0, -1); // リイコは北向き（正面対決）
const shieldHpBefore = shieldEnemy.hp;
H.useWeapon();
ok("盾持ち敵の正面からの通常攻撃は盾で完全にガードされ、ダメージを受けない", shieldEnemy.hp === shieldHpBefore);

// 背後から斬るテスト（敵が北向き、リイコも北向きで背後から斬る）
shieldEnemy.dirX = 0;
shieldEnemy.dirY = -1; // 敵は北向き（背中を見せている）
S.player.atkCd = 0; // クールダウン解除
H.useWeapon();
ok("盾持ち敵の背後からの攻撃はガードを崩してダメージを与える", shieldEnemy.hp < shieldHpBefore);
Object.assign(shieldEnemy, shieldEnemy.home, { alive: false, hp: shieldEnemy.maxHp, knockT: 0 });

// 古いブーメランを確実に手元に回収
for (let i = 0; i < 100 && S.boomerang; i++) {
  H.step(1 / 60);
}
S.boomerang = null;

// 5. 遠隔クリスタルスイッチと水門開放テスト
const sw = S.crystalSwitches.find(s => s.id === "sw_east");
ok("東ルートの孤島にクリスタルスイッチが存在する", !!sw);
const gateEast = S.gates.find(g => g.id === "gate_east");
ok("東ルートの水門ゲートが存在する", !!gateEast && !gateEast.open);

// ブーメランでスイッチを狙い撃つ
H.swapWeapon(); // ブーメランへ
S.player.x = 1910;
S.player.y = 2970;
ok("水晶を狙う岩場は通行でき、水晶の手前は深い水", MapData.isPassable(S.world, 1910, 2989) &&
  !MapData.isPassable(S.world, 2025, 2780));
S.player.atkCd = 0;
H.face(1, -1);
key("keydown", " ");
run(55);
key("keyup", " ");
for (let i = 0; i < 60 && !sw.active; i++) {
  H.step(1 / 60);
}
ok("遠隔クリスタルスイッチにブーメランが当たるとスイッチが起動する", sw.active === true);
ok("スイッチ起動により対応する水門（gate_east）が開く", gateEast.open === true);

// ブーメラン回収
for (let i = 0; i < 100 && S.boomerang; i++) {
  H.step(1 / 60);
}
S.boomerang = null;

// スイッチのメッセージダイアログを閉じる
closeDialogue();

// 6. 湖畔には看板もルート選択の会話も出ない
const introTrig = S.triggers.find(t => t.id === "trig_s3_intro");
ok("開始地点にルートを選ばせる看板がない", !S.npcs.some(n => n.sprite === "🪧"));
S.player.x = introTrig.x;
S.player.y = introTrig.y;
H.step(1 / 60);
ok("ベルが行き先を話すが、選択ボタンは出ない",
  dialogOpen() && !H.dialogue.showingChoices && !H.dialogue.choices);
closeDialogue();

S.player.x = 1300;
S.player.y = 2050;
S.player.invT = 60;
H.press("w", true);
run(85);
H.press("w", false);
ok("ミィ加入前に閉じた北門の中央を通れない", S.player.y > 1945 && !S.flags.miiJoined);

// 7. 湖上砦での包囲ピンチとミィ乱入参戦テスト
const fortTrig = S.triggers.find(t => t.id === "trig_fort_trap");
ok("湖上砦の罠トリガーが存在する", !!fortTrig);
const fortEnemies = () => S.enemies.filter(e => e.spawnIf === "fortBattleStarted");
const gate = id => S.gates.find(g => g.id === id);
const hasFence = () => S.obstacles.some(o => o.gateId === "gate_trap" && o.rail);
ok("広場に入る前は周囲の柵も包囲戦の敵も出ていない",
  gate("gate_trap").open && !hasFence() && fortEnemies().every(e => !e.alive));

// 柵が上がる位置より内側へ、自分の足で入る
S.player.x = fortTrig.x;
S.player.y = 2290;
H.press("ArrowUp", true);
for (let i = 0; i < 30 && !dialogOpen(); i++) H.step(1 / 60);
H.press("ArrowUp", false);
ok("砦に歩き入った瞬間に周囲の柵が閉じ、4体の敵が現れる",
  dialogOpen() && !gate("gate_trap").open && hasFence() && fortEnemies().filter(e => e.alive).length === 4);
ok("包囲戦が始まると、砦の中がやり直す場所になる",
  H.load().flags.fortBattleStarted && S.respawn.x === fortTrig.x && S.respawn.y === 2200);
G.start("stage3", { continue: true });
H.step(1 / 60);
ok("ミィが来る前に中断しても、柵の内側から合流の会話を再開できる",
  dialogOpen() && hasFence() && !S.flags.miiJoined && fortEnemies().filter(e => e.alive).length === 4);

// ダイアログを進めてミィの乱入カットシーンを実行
for (let i = 0; i < 60 && !S.flags.miiJoined; i++) {
  if (dialogOpen()) {
    H.dialogue.advance();
  }
  H.step(1 / 60);
}
ok("砦の包囲ピンチで相棒猫ミィが乱入し、仲間に加入する", S.flags.miiJoined === true);
ok("仲間オブジェクト（G.partner）が生成されている", S.partner !== null && S.partner.name === "ミィ");
ok("ミィのステータス（HP・攻撃力）が正しく設定されている", S.partner.hp > 0 && S.partner.attack >= 5);

// タップ戦闘（ミィへの攻撃指示）の検証
const fortEnemy = S.enemies.find(e => e.id === "s3_e_shield1" && e.alive);
ok("砦内に交戦中の敵が存在する", !!fortEnemy);
H.tapEnemy(fortEnemy.x, fortEnemy.y);
ok("画面タップでミィがターゲットを認識して攻撃状態（attack）になる", S.partner.state === "attack" && S.partner.target === fortEnemy);
closeDialogue();
ok("ミィが来ても敵がいる間は柵と北門が閉まっている",
  !gate("gate_trap").open && !gate("gate_north").open);
const approaching = fortEnemies().find(e => e.id === "s3_e_bat2");
const distanceFromPlayer = e => Math.hypot(e.x - S.player.x, e.y - S.player.y);
const initialDistance = distanceFromPlayer(approaching);
S.player.invT = 0;
S.lastFoe = null;
run(20);
ok("会話後は包囲戦の敵がリイコへ向かって動く", distanceFromPlayer(approaching) < initialDistance);
run(185);
ok("同じ場所にいると敵が実際にリイコを攻撃する", fortEnemies().some(e => e.id === S.lastFoe));
run(150); // やられていた場合は再開する

// 戦闘と別に、柵の当たり判定を四方から確かめる。
for (const e of fortEnemies()) e.alive = false;
const probes = [
  ["ArrowLeft", () => S.player.x > 1090], ["ArrowRight", () => S.player.x < 1510],
  ["ArrowUp", () => S.player.y > 2050], ["ArrowDown", () => S.player.y < 2330],
];
ok("柵は東西南北すべてでリイコを止める", probes.every(([arrow, inside]) => {
  Object.assign(S.player, { x: 1300, y: 2180, knockT: 0 });
  H.press(arrow, true);
  run(150);
  H.press(arrow, false);
  return inside();
}));

// 各敵を通常の剣の処理で倒し、最後の1体までは退路が開かないことを確かめる。
const finishFoe = e => {
  Object.assign(S.player, { x: 1300, y: 2180, atkCd: 0, invT: 60 });
  Object.assign(e, { x: 1300, y: 2136, hp: 1, alive: true, dirX: 0, dirY: -1 });
  if (S.currentWeapon !== "sword") H.swapWeapon();
  H.face(0, -1);
  H.useWeapon();
  run(9);
};
finishFoe(fortEnemies()[0]);
const firstId = fortEnemies()[0].id;
ok("敵が残っている場合は柵も北門も開かない",
  S.defeated[firstId] && !gate("gate_trap").open && !gate("gate_north").open);
G.start("stage3", { continue: true });
ok("戦闘途中の再開では、柵と残った敵、ミィを復元する",
  hasFence() && !gate("gate_north").open && S.partner?.name === "ミィ" &&
  fortEnemies().filter(e => e.alive).length === 3 && !fortEnemies()[0].alive);
ok("戦闘途中から再開したミィは、砦の中にいて加入時と同じ強さ",
  distanceFromPlayer(S.partner) < 60 && S.partner.maxHp === 14 && S.partner.attack === 6);
for (const e of fortEnemies()) e.alive = false;
for (const e of fortEnemies().slice(1)) finishFoe(e);
ok("4体を倒すと周囲の柵が消え、北門も開く",
  S.flags.fortCleared && gate("gate_trap").open && !hasFence() && gate("gate_north").open);
ok("包囲戦のあとに砦から北門を歩いて通れる", walkTo(1300, 1900));

// 8. 神殿奥での友達ハナ遭遇・かげマント強襲連れ去りドラマテスト
const hanaTrig = S.triggers.find(t => t.id === "trig_temple_hana");
ok("神殿最奥のハナ救出トリガーが存在する", !!hanaTrig);

// 神殿奥へ移動
S.player.x = hanaTrig.x;
S.player.y = hanaTrig.y;
H.step(1 / 60);

// ドラマカットシーン（ハナ再会 → かげマント出現 → 結界吹き飛ばし → 空中連れ去り → 決意）を進める
for (let i = 0; i < 120 && !S.flags.templeCleared; i++) {
  if (dialogOpen()) {
    H.dialogue.advance();
  }
  H.step(1 / 60);
}
ok("友達ハナとの遭遇・かげマント強襲イベントが完了する", S.flags.hanaSeen === true);
ok("かげマントがハナを連れ去り、神殿クリアフラグが立つ", S.flags.templeCleared === true);

const gateExit = S.gates.find(g => g.id === "gate_exit");
ok("北の山道（やみのしろ）への出口扉が開く", gateExit.open === true);

// 9. 出口到達と次面（4面）への引き
ok("3面の出口が存在する", !!S.exit);
const stage3Exit = S.exit;
const stage3Save = H.load();
S.player.x = stage3Exit.x;
S.player.y = stage3Exit.y;
H.step(1 / 60);
closeDialogue();
ok("3面の出口の会話後に4面へ進める", stage3Exit._done && S.stageId === "stage4");
ok("4面のセーブに3面の進み具合を引き継ぎ、ブーメランとベルとミィを使える",
  H.load().stageId === "stage4" && H.load().flags.templeCleared && H.load().flags.hasBoomerang &&
  S.weapons.includes("boomerang") && S.fairy?.name === "ベル" && S.partner?.name === "ミィ");

// 再開後も取得した武器と開いた門を引き継ぐ。
localStorage.setItem("riiko_save_v1", JSON.stringify(stage3Save));
G.start("stage3", { continue: true });
ok("続きから再開すると、開いた宝箱とブーメランが残る",
  S.chests.find(c => c.id === chest.id).opened && S.weapons.includes("boomerang"));
ok("続きから再開しても水門、砦の北門、神殿の奥扉は閉じ直さない",
  ["gate_east", "gate_trap", "gate_north", "gate_exit"].every(id => gate(id).open));

// 開いた道は、衝突判定のある通常の移動で先へ進める。
for (const enemy of S.enemies) enemy.alive = false;
S.player.x = 1725;
S.player.y = 2690;
ok("水門を抜けて東の木道から砦まで歩ける", [
  [1700, 2490], [1650, 2415], [1635, 2345], [1545, 2370], [1470, 2370], [1410, 2280], [1300, 2180],
].every(([x, y]) => walkTo(x, y)));
S.player.x = 700;
S.player.y = 2650;
ok("西の板橋は岩を大きくよけずに通り抜けられる", walkTo(830, 2650));
S.player.x = 1270;
S.player.y = 1270;
ok("水上神殿の回廊から本殿と北の出口まで歩ける", [
  [1235, 1190], [1205, 1110], [1220, 1045], [1300, 980], [1350, 850], [1300, 700],
  [S.exit.x, S.exit.y + (S.exit.r || 40) + 10],
].every(([x, y]) => walkTo(x, y)));

const previousSave = H.load();
H.press("w", true);
run(12);
H.press("w", false);
ok("3面を歩いて出ると4面の城に着く", S.stageId === "stage4");
previousSave.flags = { fortTrapTriggered: true };
previousSave.respawn = { x: 1300, y: 1450 };
localStorage.setItem("riiko_save_v1", JSON.stringify(previousSave));
G.start("stage3", { continue: true });
ok("ミィ加入前に神殿で保存した旧セーブは、砦に戻って加入イベントを見られる",
  S.respawn.y === 2200 && !S.flags.fortTrapTriggered);
previousSave.flags = { miiJoined: true, fortTrapTriggered: true };
localStorage.setItem("riiko_save_v1", JSON.stringify(previousSave));
G.start("stage3", { continue: true });
ok("すでにミィと合流していた旧セーブでは、北門を開けた状態で再開する",
  S.respawn.y === 1450 && gate("gate_north").open && !hasFence());

const edited = { ...window.MAPS.stage3, chests: window.MAPS.stage3.chests.filter(c => c.id !== chest.id) };
MapData.saveEditedMap("stage3", edited);
G.start("stage3", { continue: false });
ok("宝箱追加前の編集マップは、従来どおりブーメランを使える",
  S.isCustomMap && S.weapons.includes("boomerang") && MapData.getEditedMap("stage3"));
Object.assign(S.player, { x: fortTrig.x, y: fortTrig.y });
H.step(1 / 60);
ok("マップエディタで保存しても、同じ砦の地点で柵と敵が現れる",
  S.isCustomMap && hasFence() && fortEnemies().filter(e => e.alive).length === 4);

const legacyFortMap = {
  ...edited,
  gates: edited.gates.map(g => g.id === "gate_trap" || g.id === "gate_north"
    ? { id: g.id, x: g.x, y: g.id === "gate_trap" ? 2360 : g.y, wall: g.wall }
    : g),
};
MapData.saveEditedMap("stage3", legacyFortMap);
G.start("stage3", { continue: false });
Object.assign(S.player, { x: fortTrig.x, y: fortTrig.y });
H.step(1 / 60);
closeDialogue();
G.start("stage3", { continue: true });
ok("鉄柵を追加する前の編集マップでも、ミィ加入後は先へ進める",
  S.isCustomMap && S.flags.miiJoined && gate("gate_north").open);

// 4面の入口。面選択からでも、覚えた武器と仲間を使って試せる。
G.start("stage4", { continue: false });
run(2);
const bridge = S.gates.find(g => g.id === "gate_drawbridge");
const windmill = S.crystalSwitches[0];
const pawHall = S.gates.find(g => g.id === "gate_paw_hall");
const boards = S.cooperativeSwitch;
ok("面選択から4面を始めてもブーメランとミィがいる",
  G.getStageList().some(stage => stage.id === "stage4") && S.weapons.includes("boomerang") && !!S.partner);
ok("閉じたはね橋では堀を渡れない", !walkTo(540, 947) && S.player.y > 970 && bridge.bridgeProgress === 0);
const shore = { x: S.player.x, y: S.player.y };
S.player.x = windmill.x;
S.player.y = windmill.y + 46;
S.currentWeapon = "sword";
key("keydown", "j");
key("keyup", "j");
ok("剣が届く距離でも、剣では風車を回せない", !windmill.active);
S.player.x = shore.x;
S.player.y = shore.y;
run(40);
key("keydown", "k");
key("keyup", "k");
key("keydown", " ");
run(12);
key("keyup", " ");
for (let i = 0; i < 120 && !windmill.active; i++) run(1);
ok("岸から北向きのブーメランで風車に当てられる", windmill.active && bridge.open);
H.press("w", true);
run(10);
H.press("w", false);
ok("橋が下り切るまでは向こう岸に進めない", bridge.bridgeProgress < 1 && S.player.y > 970);
run(80);
ok("橋が下りたら城の中まで歩ける", bridge.bridgeProgress === 1 && walkTo(540, 615));
ok("城の入口を通ったあとから再開できる", H.load().respawn.y === 735 && H.load().flags.castleBridgeDown);

ok("扉が閉じている間は回廊に進めない", !walkTo(540, 260) && !pawHall.open);
ok("リイコは鉄ごうしを越えて肉球の板に乗れない", !walkTo(boards.cat.x, boards.cat.y));
ok("足あとの板だけでは扉が開かない", walkTo(boards.player.x, boards.player.y) && !pawHall.open);
ok("板を離れ、広間の中でミィに指示を出せる", walkTo(540, 617));
H.catTo(boards.cat.x + 19, boards.cat.y - 12);
run(145);
ok("ミィはタップした肉球の板に向かい、扉を開けるまで待つ",
  S.partner.state === "hold" && !pawHall.open && Math.hypot(S.partner.x - boards.cat.x, S.partner.y - boards.cat.y) < 12);
H.catTo(480, 550);
run(100);
ok("別の場所をタップするとミィは板を離れる", S.partner.state === "follow");
H.catTo(boards.cat.x, boards.cat.y);
run(105);
ok("ミィが待つ肉球とリイコの足あとで扉が開く",
  walkTo(boards.player.x, boards.player.y) && pawHall.open && S.flags.castleHallOpen && S.partner.state === "follow");
ok("扉を通って次の回廊に着ける", walkTo(540, 215) && S.flags.castleReachedCorridor);
G.start("stage4", { continue: true });
ok("つづきから始めても橋と扉は開いていて回廊から再開できる",
  S.gates.filter(g => ["gate_drawbridge", "gate_paw_hall"].includes(g.id)).every(g => g.open) &&
  S.respawn.y === 246 && S.player.y === 246);

// 城の奥。通常の移動で部屋をつなぎ、戦闘の判定は各場面の位置をそろえて測る。
const moveRoute = (...points) => points.every(([x, y]) => walkTo(x, y));
const enemyInCastle = id => S.enemies.find(e => e.id === id);
const castleGate = id => S.gates.find(g => g.id === id);
const strike = enemy => {
  S.player.x = enemy.x - 49;
  S.player.y = enemy.y;
  H.face(1, 0);
  S.player.atkCd = 0;
  H.swing();
};
ok("古い入口の復帰位置から回廊と寄り道の宝箱まで歩ける",
  moveRoute([540, 213], [792, 213], [792, 258]) && S.flags.castleKittenFound);
ok("宝箱の子ネコはクリアに必須の鍵を使わない",
  S.chests.find(c => c.id === "castle_kitten_chest").opened && Object.keys(S.items).length === 0);
ok("回廊を歩くとかげマント戦が始まり、手前に復帰地点がある",
  moveRoute([792, 210], [1022, 215]) && S.flags.castleDuelStarted && S.respawn.x === 972);
const manto = enemyInCastle("castle_manto");
strike(manto);
ok("突進前のかげマントに剣が通らず、まおうの間は閉じている",
  manto.hp === manto.maxHp && !castleGate("gate_castle_duel").open);
// マントを柱の中心へ向け、壁に当たるまでフレームを進める。
const pillar = S.obstacles.find(o => o.sprite === "castle-pillar" && o.x < 1300 && o.y < 350);
manto.x = pillar.x + 62;
manto.y = pillar.y + pillar.r * 0.2 - manto.size * 0.28;
manto.dashX = -1;
manto.dashY = 0;
manto.chargeState = "dash";
manto.chargeT = 1;
S.player.x = pillar.x - 72;
S.player.y = pillar.y + 72;
run(15);
ok("柱に突進したかげマントにすきができる",
  manto.chargeState === "dizzy" && S.floaters.some(f => f.text === "マントが はさまった！"));
strike(manto);
run(24);
manto.chargeState = "dizzy";
strike(manto);
run(28);
ok("すきに攻撃して勝つとまおうの間への扉が開く",
  S.flags.castleMantoDefeated && !manto.alive && castleGate("gate_castle_duel").open && H.load().flags.castleMantoDefeated);

ok("次の部屋まで歩くと魔王の弾の段階が始まる",
  moveRoute([1310, 222], [1595, 224]) && S.flags.castleBossArrived && S.respawn.x === 1558);
let maou = enemyInCastle("castle_maou");
const moonSwitch = () => S.crystalSwitches.find(s => s.id === "castle_moon_windmill");
S.player.x = 1926;
S.player.y = 280;
S.player.invT = 60;
H.face(0, -1);
H.throwBoomerang();
let fired = false;
for (let i = 0; i < 100; i++) {
  run(1);
  fired ||= S.bullets.some(b => b.sourceId === maou.id);
}
ok("第1段階の魔王は弾を撃ち、月の風車はまだ回せない", maou.castlePhase === 1 && !moonSwitch().active);
ok("魔王の弾が発射される", fired);
strike(maou);
run(30);
strike(maou);
run(35);
ok("魔王の体力が段階の境目に達すると突進に変わる",
  S.flags.castleBossPhase2 && maou.behavior === "charge" && maou.hp === 28);
G.start("stage4", { continue: true });
run(3);
maou = enemyInCastle("castle_maou");
S.player.invT = 60;
ok("再開しても第2段階と開けた扉を保持し、面名で突進の予告を隠さない",
  maou.alive && maou.castlePhase === 2 && maou.hp === 28 && castleGate("gate_castle_duel").open && S.titleT === 0);
maou.chargeState = "dizzy";
strike(maou);
run(25);
maou.chargeState = "dizzy";
strike(maou);
run(32);
ok("突進のすきに反撃すると手下2体と影のよろいが現れる",
  S.flags.castleBossPhase3 && maou.shadowArmor && maou.hp === 12 &&
  S.enemies.filter(e => e.alive && e.spawnIf === "castleBossPhase3").length === 2);
strike(maou);
ok("影のよろいをまとった魔王は剣をはじく", maou.hp === 12);
S.player.invT = 0;
H.hurt(S.player.hp);
run(115);
ok("やられても第3段階を部屋の入口からやり直せる",
  S.player.x === S.respawn.x && S.respawn.x === 1558 && maou.hp === 12 && maou.shadowArmor);
const bat = enemyInCastle("castle_bat_0");
ok("出現した手下をクリック相当の操作でミィに指示できる",
  H.tapEnemy(bat.x, bat.y) === bat.id && S.partner.target === bat);
S.player.x = 1926;
S.player.y = 280;
S.player.invT = 60;
H.face(0, -1);
S.player.atkCd = 0;
H.throwBoomerang();
run(84);
ok("風車にブーメランが当たり、月明かりでよろいが外れる",
  moonSwitch().active && S.flags.castleMoonlight && !maou.shadowArmor);
strike(maou);
run(29);
strike(maou);
run(32);
ok("魔王に勝つと手下と弾が消え、牢のカギの場面へ向かえる",
  S.flags.castleBossDefeated && !maou.alive && !S.enemies.some(e => e.alive) && S.bullets.length === 0);
ok("カギを受け取り牢を開けて、ハナのいる部屋に歩いて入れる",
  moveRoute([2110, 285], [2215, 282], [2286, 282]) && S.flags.castleHanaFreed && castleGate("gate_hana_cell").open);
H.press("d", true);
run(13);
H.press("d", false);
ok("点灯後は城を見渡してからエンディングへ進む", S.flags.castleLit && !!S.cut && !S.flags.castleFinished);
run(335);
ok("ハナがランプをともしてエンディングが表示される",
  S.flags.castleLit && S.flags.castleFinished && S.endingVisible &&
  !els["game-ending"].classList.contains("hidden") && H.load().flags.castleFinished);
G.start("stage4", { continue: true });
run(2);
ok("クリア後の『つづきから』でエンディングを見られる", S.endingVisible && S.respawn.x === 2345);
G.start("stage4", { continue: false });
ok("面選択から遊び直すと通常のゲーム画面と仕掛けに戻る",
  !S.endingVisible && els["game-ending"].classList.contains("hidden") && !S.flags.castleFinished);
const roaming = S.npcs.filter(n => n.roam);
const firstCatX = roaming[0].x;
run(70);
ok("複数の部屋のネコに画像と通れる巡回ルートがあり、実際に歩く",
  roaming.length === 10 && roaming.every(n => n.walk && n.roam.every(([x, y]) => MapData.isPassable(S.world, x, y))) &&
  roaming[0].x !== firstCatX);

// 結果出力
let err = 0;
for (const [st, n, e] of T) {
  console.log(`${st}  ${n} ${e}`);
  if (st === "❌") err++;
}
console.log(`\n${T.length - err} / ${T.length} OK ${err === 0 ? "(All Passed)" : "Failed"}`);
process.exit(err === 0 ? 0 : 1);
