/*
 * =========================================================
 *  ゲームエンジン（うごく しくみ）
 * =========================================================
 *  ふつうは ここは さわらなくて大丈夫。
 *  おはなしを変えたいときは js/scenario.js を編集してください。
 * =========================================================
 */
(function () {
  "use strict";

  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  // ---- キャラの当たりの大きさ（半径） ----
  const PLAYER_R = 18;
  const CAT_R = 14;
  const ENEMY_R = 18;
  const TAP_R = 40; // 敵をタップしたと判定する ゆるさ
  const NPC_TALK_R = 30; // じゅうにんに 話しかける きょり（ちかづかないと 話さない）

  // ---- あるく絵（アニメ）の せってい ----
  const WALK_DIRS = ["down", "up", "left", "right"];
  const WALK_FRAME_SEC = 0.16; // 1コマを 出しつづける 時間（小さいほど 足が はやく うごく）
  const WALK_FOOT = 0.96; // 絵の中で 足のうらが ある たかさ（0=いちばん上, 1=いちばん下）

  // ---- 画面サイズ（固定）----
  //   ゲームの中の大きさは いつも LOGICAL_W × LOGICAL_H。
  //   じっさいの表示は、画面に合わせて 拡大/縮小します（アスペクト比は固定）。
  const LOGICAL_W = 900;
  const LOGICAL_H = 600;
  let viewW = LOGICAL_W,
    viewH = LOGICAL_H,
    dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = LOGICAL_W;
    viewH = LOGICAL_H;
    canvas.width = Math.floor(LOGICAL_W * dpr);
    canvas.height = Math.floor(LOGICAL_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 画面に収まるように CSS 表示サイズを決める（アスペクト比は固定）
    const scale = Math.min(
      window.innerWidth / LOGICAL_W,
      window.innerHeight / LOGICAL_H
    );
    canvas.style.width = Math.round(LOGICAL_W * scale) + "px";
    canvas.style.height = Math.round(LOGICAL_H * scale) + "px";
  }
  window.addEventListener("resize", resize);

  // =========================================================
  //  こうかおん（音の ファイルは つかわず、その場で 作る）
  // =========================================================
  const Sfx = (function () {
    let ac = null;
    let on = true;
    function ctx() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
      }
      if (ac.state === "suspended") ac.resume();
      return ac;
    }
    // ひとつの 音（しゅるい・高さ・長さ・大きさ・すべる先）
    function tone(type, f0, f1, dur, vol, delay) {
      const c = ctx();
      if (!c) return;
      const t = c.currentTime + (delay || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    }
    // ざらっとした 音（ノイズ）
    function noise(dur, vol, delay) {
      const c = ctx();
      if (!c) return;
      const t = c.currentTime + (delay || 0);
      const n = Math.floor(c.sampleRate * dur);
      const buf = c.createBuffer(1, n, c.sampleRate);
      const d = buf.getChannelData(0);
      let seed = 12345;
      for (let i = 0; i < n; i++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff; // Math.random を つかわない
        d[i] = ((seed / 0x7fffffff) * 2 - 1) * (1 - i / n);
      }
      const s = c.createBufferSource();
      const g = c.createGain();
      s.buffer = buf;
      g.gain.value = vol;
      s.connect(g);
      g.connect(c.destination);
      s.start(t);
    }
    const BANK = {
      swing: () => { tone("triangle", 780, 320, 0.09, 0.10); noise(0.06, 0.05); },
      swingBig: () => { tone("triangle", 900, 240, 0.16, 0.13); noise(0.12, 0.09); },
      nice: () => { tone("square", 440, 880, 0.09, 0.14); tone("square", 660, 1320, 0.14, 0.11, 0.07); },
      dash: () => { tone("sawtooth", 160, 420, 0.22, 0.12); noise(0.18, 0.07); },
      dizzy: () => { tone("sine", 700, 240, 0.35, 0.10); },
      hit: () => { tone("square", 260, 90, 0.11, 0.16); noise(0.07, 0.10); },
      dummy: () => { tone("triangle", 200, 140, 0.09, 0.10); noise(0.05, 0.06); },
      hurt: () => { tone("sawtooth", 320, 110, 0.22, 0.14); },
      down: () => { tone("sawtooth", 400, 70, 0.55, 0.16); },
      defeat: () => { tone("square", 520, 780, 0.10, 0.12); tone("square", 780, 1040, 0.12, 0.10, 0.09); },
      chest: () => { tone("sine", 660, 660, 0.10, 0.14); tone("sine", 880, 880, 0.14, 0.12, 0.09); },
      solved: () => {
        [523, 659, 784, 1046].forEach((f, i) => tone("sine", f, f, 0.16, 0.12, i * 0.09));
      },
      join: () => {
        // 明るく華やかな仲間加入ファンファーレ
        const notes = [
          { f: 523.25, d: 0.12, t: 0.00 }, // C5
          { f: 659.25, d: 0.12, t: 0.11 }, // E5
          { f: 783.99, d: 0.12, t: 0.22 }, // G5
          { f: 1046.50, d: 0.28, t: 0.33 }, // C6
          { f: 880.00, d: 0.14, t: 0.48 }, // A5
          { f: 1046.50, d: 0.48, t: 0.62 }, // C6
        ];
        notes.forEach((n) => tone("triangle", n.f, n.f, n.d, 0.16, n.t));
        [1318.5, 1567.98, 2093].forEach((f, i) => tone("sine", f, f, 0.22, 0.09, 0.35 + i * 0.1));
      },
      talk: () => { tone("sine", 620, 620, 0.05, 0.06); },
      bounce: () => { tone("sine", 320, 540, 0.12, 0.12); noise(0.04, 0.04); },
      boomerang: () => { tone("sine", 580, 720, 0.08, 0.08); tone("triangle", 400, 600, 0.10, 0.07, 0.05); },
      catch: () => { tone("sine", 880, 1100, 0.08, 0.12); },
      switch: () => { tone("triangle", 800, 1200, 0.06, 0.14); noise(0.04, 0.05); },
      shield: () => { tone("square", 900, 450, 0.08, 0.15); noise(0.08, 0.10); },
      barrier: () => { tone("sawtooth", 180, 80, 0.40, 0.18); noise(0.25, 0.12); },
    };
    return {
      play(name) {
        if (!on) return;
        try { (BANK[name] || (() => {}))(); } catch (e) {}
      },
      toggle(v) { on = v; },
      warmUp() { ctx(); },
      ctx() { return ctx(); },
    };
  })();

  // =========================================================
  //  BGM（WebAudio API による波形合成）
  // =========================================================
  const NOTE_SEMI = {
    c: 0, "c#": 1, db: 1, d: 2, "d#": 3, eb: 3, e: 4, f: 5, "f#": 6, gb: 6,
    g: 7, "g#": 8, ab: 8, a: 9, "a#": 10, bb: 10, b: 11
  };
  function noteToFreq(name) {
    if (!name || name === "-" || name === ".") return 0;
    const m = String(name).toLowerCase().match(/^([a-g][#b]?)([0-9])$/);
    if (!m) return 0;
    const semi = NOTE_SEMI[m[1]];
    if (semi === undefined) return 0;
    const oct = parseInt(m[2], 10);
    const midi = (oct + 1) * 12 + semi;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  const BGM_TRACKS = {
    forest: {
      bpm: 116,
      subdiv: 2, // 1ステップ = 8分音符
      totalSteps: 64,
      melody: [
        "C5", "-", "E5", "G5", "A5", "-", "G5", "-", "E5", "G5", "A5", "C6", "B5", "A5", "G5", "-",
        "A5", "-", "C6", "-", "D6", "-", "C6", "-", "B5", "G5", "A5", "B5", "C6", "-", "-", "-",
        "E5", "-", "D5", "E5", "G5", "-", "E5", "-", "D5", "-", "C5", "D5", "E5", "-", "D5", "-",
        "C5", "-", "D5", "E5", "G5", "-", "A5", "-", "G5", "-", "E5", "D5", "C5", "-", "-", "-"
      ],
      harmony: [
        "E4", "G4", "C5", "G4", "F4", "A4", "C5", "A4", "E4", "G4", "B4", "G4", "D4", "G4", "B4", "G4",
        "F4", "A4", "C5", "A4", "F4", "A4", "D5", "A4", "G4", "B4", "D5", "B4", "E4", "G4", "C5", "-",
        "G4", "C5", "E5", "C5", "E4", "G4", "C5", "G4", "F4", "A4", "C5", "A4", "G4", "B4", "D5", "B4",
        "E4", "G4", "C5", "G4", "E4", "G4", "C5", "G4", "F4", "A4", "C5", "A4", "E4", "G4", "C5", "-"
      ],
      bass: [
        "C3", "-", "C3", "-", "F2", "-", "F2", "-", "E2", "-", "E2", "-", "G2", "-", "G2", "-",
        "F2", "-", "F2", "-", "D2", "-", "D2", "-", "G2", "-", "G2", "-", "C3", "-", "C3", "-",
        "C3", "-", "C3", "-", "E2", "-", "E2", "-", "F2", "-", "F2", "-", "G2", "-", "G2", "-",
        "C3", "-", "C3", "-", "C3", "-", "C3", "-", "G2", "-", "G2", "-", "C3", "-", "C3", "-"
      ],
      drum: [
        "k", "h", "s", "h", "k", "h", "s", "h", "k", "h", "s", "h", "k", "h", "s", "h",
        "k", "h", "s", "h", "k", "h", "s", "h", "k", "h", "s", "h", "k", "h", "s", "s",
        "k", "h", "s", "h", "k", "h", "s", "h", "k", "h", "s", "h", "k", "h", "s", "h",
        "k", "h", "s", "h", "k", "h", "s", "h", "k", "h", "s", "h", "k", "k", "s", "h"
      ]
    },
    valley: {
      bpm: 96,
      subdiv: 2,
      totalSteps: 64,
      melody: [
        "D5", "-", "F5", "-", "A5", "-", "G5", "F5", "E5", "-", "G5", "-", "E5", "-", "D5", "-",
        "F5", "-", "A5", "-", "C6", "-", "B5", "A5", "G5", "-", "A5", "-", "F5", "-", "E5", "-",
        "D5", "E5", "F5", "G5", "A5", "-", "D6", "-", "C6", "-", "A5", "F5", "G5", "-", "A5", "-",
        "F5", "-", "E5", "D5", "C5", "-", "E5", "-", "D5", "-", "-", "-", "-", "-", "-", "-"
      ],
      harmony: [
        "F4", "A4", "D5", "A4", "F4", "A4", "D5", "A4", "E4", "G4", "C5", "G4", "E4", "G4", "C5", "G4",
        "D4", "F4", "Bb4", "F4", "D4", "F4", "Bb4", "F4", "C4", "E4", "G4", "E4", "C4", "E4", "A4", "E4",
        "F4", "A4", "D5", "A4", "F4", "A4", "F5", "A4", "E4", "G4", "C5", "G4", "E4", "G4", "C5", "G4",
        "D4", "F4", "Bb4", "F4", "C4", "E4", "A4", "E4", "D4", "F4", "A4", "F4", "D4", "F4", "A4", "-"
      ],
      bass: [
        "D2", "-", "D2", "-", "D2", "-", "D2", "-", "A1", "-", "A1", "-", "A1", "-", "A1", "-",
        "Bb1", "-", "Bb1", "-", "Bb1", "-", "Bb1", "-", "F2", "-", "F2", "-", "A1", "-", "A1", "-",
        "D2", "-", "D2", "-", "D2", "-", "D2", "-", "C2", "-", "C2", "-", "C2", "-", "C2", "-",
        "Bb1", "-", "Bb1", "-", "A1", "-", "A1", "-", "D2", "-", "D2", "-", "D2", "-", "D2", "-"
      ],
      drum: [
        "k", "-", "h", "-", "k", "-", "h", "-", "k", "-", "h", "-", "k", "-", "h", "-",
        "k", "-", "h", "-", "k", "-", "h", "-", "k", "-", "h", "-", "k", "-", "h", "h",
        "k", "-", "h", "-", "k", "-", "h", "-", "k", "-", "h", "-", "k", "-", "h", "-",
        "k", "-", "h", "-", "k", "-", "h", "-", "k", "-", "-", "-", "-", "-", "-", "-"
      ]
    },
    title: {
      bpm: 88,
      subdiv: 2,
      totalSteps: 16,
      melody: [
        "C5", "-", "E5", "-", "G5", "-", "C6", "-", "A5", "-", "G5", "E5", "D5", "-", "C5", "-"
      ],
      harmony: [
        "C4", "E4", "G4", "E4", "E4", "G4", "B4", "G4", "F4", "A4", "C5", "A4", "G4", "B4", "D5", "B4"
      ],
      bass: [
        "C2", "-", "C2", "-", "E2", "-", "E2", "-", "F2", "-", "F2", "-", "G2", "-", "G2", "-"
      ],
      drum: []
    }
  };

  const Bgm = (function () {
    let currentTrackName = null;
    let timerId = null;
    let stepIndex = 0;
    let nextStepTime = 0;
    let masterGain = null;
    let duckGain = null;
    let isDucking = false;
    let on = true;
    try {
      if (typeof localStorage !== "undefined") {
        const v = localStorage.getItem("riiko_bgm_on");
        if (v === "0") on = false;
      }
    } catch (e) {}

    function getAudioCtx() {
      return Sfx.ctx ? Sfx.ctx() : null;
    }

    function initNodes() {
      const ac = getAudioCtx();
      if (!ac) return;
      if (!masterGain) {
        masterGain = ac.createGain();
        masterGain.gain.setValueAtTime(on ? 0.65 : 0.0001, ac.currentTime);
        masterGain.connect(ac.destination);
      }
      if (!duckGain) {
        duckGain = ac.createGain();
        duckGain.gain.setValueAtTime(isDucking ? 0.28 : 1.0, ac.currentTime);
        duckGain.connect(masterGain);
      }
    }

    function playNote(ac, freq, time, dur, type, vol, filterFreq) {
      if (!freq || freq <= 0) return;
      initNodes();
      if (!duckGain) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, time);

      if (filterFreq) {
        const flt = ac.createBiquadFilter();
        flt.type = "lowpass";
        flt.frequency.setValueAtTime(filterFreq, time);
        gain.connect(flt);
        flt.connect(duckGain);
      } else {
        gain.connect(duckGain);
      }

      const attack = Math.min(0.015, dur * 0.15);
      const release = Math.min(0.05, dur * 0.35);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(vol, time + attack);
      gain.gain.setValueAtTime(vol * 0.85, time + dur - release);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(gain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    function playNoise(ac, time, dur, vol) {
      initNodes();
      if (!duckGain) return;
      const n = Math.floor(ac.sampleRate * dur);
      if (n <= 0) return;
      const buf = ac.createBuffer(1, n, ac.sampleRate);
      const d = buf.getChannelData(0);
      let seed = 4321;
      for (let i = 0; i < n; i++) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        d[i] = ((seed / 0x7fffffff) * 2 - 1) * (1 - i / n);
      }
      const s = ac.createBufferSource();
      const g = ac.createGain();
      s.buffer = buf;
      g.gain.setValueAtTime(vol, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      s.connect(g);
      g.connect(duckGain);
      s.start(time);
      s.stop(time + dur + 0.01);
    }

    function playDrum(ac, type, time) {
      if (type === "k") {
        initNodes();
        if (!duckGain) return;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(110, time);
        osc.frequency.exponentialRampToValueAtTime(32, time + 0.07);
        g.gain.setValueAtTime(0.09, time);
        g.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);
        osc.connect(g);
        g.connect(duckGain);
        osc.start(time);
        osc.stop(time + 0.09);
      } else if (type === "h") {
        playNoise(ac, time, 0.02, 0.02);
      } else if (type === "s") {
        playNoise(ac, time, 0.045, 0.04);
      }
    }

    function schedule() {
      if (!on || !currentTrackName) return;
      const ac = getAudioCtx();
      if (!ac) return;
      const track = BGM_TRACKS[currentTrackName];
      if (!track) return;

      const stepSec = (60 / track.bpm) / (track.subdiv || 2);
      const now = ac.currentTime;
      if (nextStepTime < now) nextStepTime = now + 0.03;

      while (nextStepTime < now + 0.25) {
        const step = stepIndex;
        // Melody
        if (track.melody && track.melody[step]) {
          const f = noteToFreq(track.melody[step]);
          if (f > 0) playNote(ac, f, nextStepTime, stepSec * 0.92, "triangle", 0.10, 2400);
        }
        // Harmony
        if (track.harmony && track.harmony[step]) {
          const f = noteToFreq(track.harmony[step]);
          if (f > 0) playNote(ac, f, nextStepTime, stepSec * 0.88, "sine", 0.055, 1800);
        }
        // Bass
        if (track.bass && track.bass[step]) {
          const f = noteToFreq(track.bass[step]);
          if (f > 0) playNote(ac, f, nextStepTime, stepSec * 0.90, "triangle", 0.11, 480);
        }
        // Drum
        if (track.drum && track.drum[step]) {
          playDrum(ac, track.drum[step], nextStepTime);
        }

        stepIndex = (stepIndex + 1) % track.totalSteps;
        nextStepTime += stepSec;
      }
    }

    function startTimer() {
      const ac = getAudioCtx();
      if (!ac) return; // Node.js環境ではタイマーを動かさない
      if (timerId) clearInterval(timerId);
      timerId = setInterval(schedule, 35);
      if (timerId && typeof timerId.unref === "function") timerId.unref();
    }

    return {
      play(name, fadeSec) {
        if (!BGM_TRACKS[name]) return;
        if (currentTrackName === name && timerId) return;
        currentTrackName = name;
        stepIndex = 0;
        const ac = getAudioCtx();
        if (ac) {
          initNodes();
          nextStepTime = ac.currentTime + 0.05;
          if (fadeSec && masterGain && on) {
            masterGain.gain.setValueAtTime(0.0001, ac.currentTime);
            masterGain.gain.linearRampToValueAtTime(0.65, ac.currentTime + fadeSec);
          }
        }
        if (on) startTimer();
      },
      stop(fadeSec) {
        currentTrackName = null;
        if (timerId) {
          clearInterval(timerId);
          timerId = null;
        }
        const ac = getAudioCtx();
        if (ac && masterGain) {
          if (fadeSec && on) {
            masterGain.gain.linearRampToValueAtTime(0.0001, ac.currentTime + fadeSec);
          } else {
            masterGain.gain.setValueAtTime(0.0001, ac.currentTime);
          }
        }
      },
      duck(ducking) {
        isDucking = !!ducking;
        const ac = getAudioCtx();
        if (ac && duckGain) {
          const target = isDucking ? 0.30 : 1.0;
          duckGain.gain.linearRampToValueAtTime(target, ac.currentTime + 0.25);
        }
      },
      toggle() {
        on = !on;
        try {
          if (typeof localStorage !== "undefined") {
            localStorage.setItem("riiko_bgm_on", on ? "1" : "0");
          }
        } catch (e) {}
        const ac = getAudioCtx();
        if (ac && masterGain) {
          masterGain.gain.setValueAtTime(on ? 0.65 : 0.0001, ac.currentTime);
        }
        if (on) {
          if (currentTrackName) {
            const ac2 = getAudioCtx();
            if (ac2) nextStepTime = ac2.currentTime + 0.05;
            startTimer();
          }
        } else {
          if (timerId) {
            clearInterval(timerId);
            timerId = null;
          }
        }
        return on;
      },
      isOn() {
        return on;
      },
      currentTrack() {
        return currentTrackName;
      },
      warmUp() {
        getAudioCtx();
      },
      TRACKS: BGM_TRACKS,
    };
  })();

  // ---- ゲームの状態 ----
  const G = {
    running: false,
    paused: false, // かいわ中は true
    last: 0,
    hitstop: 0, // 当たった しゅんかん 止まる
    shake: 0, // 画面の ゆれ
    downT: 0, // やられて いる あいだ
    respawn: { x: 0, y: 0 }, // やられたとき もどる ところ
    cam: { x: 0, y: 0 },
    world: null,
    player: null,
    partner: null,
    enemies: [],
    chests: [],
    npcs: [],
    obstacles: [],
    boulders: [], // 押せる岩・爆弾岩（2面など）
    decorations: [],
    bullets: [],
    floaters: [], // ふわっと出る文字（ダメージなど）
    gates: [], // とびら（なぞ解きで あく）
    crystalSwitches: [], // クリスタルスイッチ（遠隔スイッチ）
    exit: null, // つぎのステージへの 出口
    items: {}, // あつめたアイテムの数（例：{ ほうせき: 2 }）
    weapons: ["sword"], // 所持武器リスト
    currentWeapon: "sword", // 現在装備している武器
    boomerang: null, // 飛行中のブーメラン
    boomerangCharge: null, // 武器ボタンの長押し
    bossDefeated: false,
    keys: {},
    stick: { x: 0, y: 0 }, // バーチャルジョイスティック入力（-1.0〜+1.0）
    move: { active: false, tx: 0, ty: 0 }, // 「ここへ歩く」目標
    // ---- 面・きろく（Ph2）----
    stageId: null, // いま あそんで いる 面
    flags: {}, // おはなしの すすみぐあい（例：{ talkedToTaro: true }）
    talks: {}, // だれと 何回 話したか（ヒントを こくする のに つかう）
    opened: {}, // あけた たからばこ の id
    defeated: {}, // たおした てき の id
    triggers: [], // 通ると 何かが おきる ばしょ
    checkpoints: [], // やられた とき もどる ばしょ
    actors: [], // カットシーンに だけ 出る 人（ハナ・かげマント など）
    titleT: 0, // 面の なまえを 出して いる のこり 時間
    titleText: "",
    cut: null, // カットシーン（カメラを 動かして セリフを 出す）
    fairy: null, // 仲間1 妖精ピカ（加入するまでは null）
    // ---- こまって いないか 見はる（Ph3.5 / Ph5）----
    stuckT: 0, // すすまなく なって から の 時間
    hintLv: 0, // 出した ヒントの こさ（0＝まだ / 1〜3）
    guide: null, // ヒント3で 光らせる ばしょ
    guideT: 0,
    deaths: {}, // どの てきに 何回 やられたか
    lastFoe: null, // さいごに ダメージを くれた てき
    helpMode: false, // おたすけモード（手で えらべる）
  };

  // ヒントが 出る までの 時間（びょう）
  const HINT_SEC = [90, 180, 300];

  // ---- 「すすんだ」と きろく する（ヒントの タイマーを もどす）----
  function madeProgress() {
    G.stuckT = 0;
    G.hintLv = 0;
    G.guide = null;
  }

  // ---- そのときに 出す セリフを えらぶ ----
  //   ふつうは lines。variants を 書くと、じょうけんや 話した 回数で かえられる。
  //     variants: [
  //       { minTalks: 3, lines: [...] },   // 3回目 いこう
  //       { if: "sawCastle", lines: [...] },
  //       { lines: [...] },                // どれにも 当てはまらない とき
  //     ]
  function pickLines(n) {
    const list = n.variants;
    if (!list || !list.length) return n.lines || [""];
    const talks = G.talks[n.id] || 1;
    for (const v of list) {
      if (v.minTalks && talks < v.minTalks) continue;
      if (!condOk(v)) continue;
      applySet(v, n);
      return v.lines;
    }
    return n.lines || [""];
  }

  // =========================================================
  //  カットシーン（カメラを 動かして セリフを 出す）
  // =========================================================
  //   シナリオの かきかた：
  //     cutscene: { look: { x: 700, y: 160 }, lines: ["…"], hold: 1.2, name: "リイコ" }
  //  かきかた（かんたんな かたち）
  //    cutscene: { look:{x,y}, hold:1.2, name:"リイコ", lines:["…"] }
  //  かきかた（じゅんばんに いろいろ する）
  //    cutscene: { steps: [
  //      { look:{x:700,y:2200}, wait:0.6 },              // カメラを 動かす／まつ
  //      { name:"ハナ", lines:["…"] },                    // セリフ
  //      { spawn:{ id:"mant", x:700, y:1990, sprite:"🥷", size:64 } }, // 人を 出す
  //      { move:{ id:"mant", x:700, y:2150, sec:0.9 } },  // 人を うごかす
  //      { move:{ id:"mant", x:700, y:1900, sec:1.4, with:["hana"] } }, // いっしょに
  //      { despawn:["mant","hana"] },                     // 人を 消す
  //      { set:"prologueDone" },                          // フラグを 立てる
  //    ] }
  function startCutscene(cs, onEnd) {
    let steps = cs.steps;
    if (!steps) {
      // むかしの かんたんな かたちを steps に なおす
      steps = [];
      if (cs.look) steps.push({ look: cs.look, wait: cs.hold == null ? 1.0 : cs.hold });
      if (cs.lines && cs.lines.length) steps.push({ name: cs.name || "", lines: cs.lines });
    }
    G.cut = { steps: steps.slice(), i: -1, look: null, wait: 0, move: null, onEnd };
    G.paused = true; // うごけない（見せ場だから）
    Bgm.duck(true);
    nextCutStep();
  }

  function findActor(id) {
    for (const a of G.actors) if (a.id === id) return a;
    return null;
  }

  function nextCutStep() {
    const c = G.cut;
    if (!c) return;
    c.i += 1;
    if (c.i >= c.steps.length) {
      endCutscene();
      return;
    }
    const st = c.steps[c.i];

    if (st.look) c.look = st.look;
    if (st.set) G.flags[st.set] = true;

    if (st.spawn) {
      const a = { dir: "down", frame: 0, animT: 0, size: 80, ...st.spawn };
      const walkData =
        st.spawn.walk ||
        (st.spawn.walkKey && window.WALKS && window.WALKS[st.spawn.walkKey]) ||
        (st.spawn.id && window.WALKS && window.WALKS[st.spawn.id]) ||
        (st.spawn.id && st.spawn.id.startsWith("mant") && window.WALKS && window.WALKS.kagemanto);
      a.walk = walkData ? loadWalk(walkData) : null;
      G.actors.push(a);
    }
    if (st.despawn) {
      const ids = Array.isArray(st.despawn) ? st.despawn : [st.despawn];
      G.actors = G.actors.filter((a) => ids.indexOf(a.id) < 0);
    }
    if (st.sfx) Sfx.play(st.sfx);

    // うごかす
    if (st.move) {
      const who = [st.move.id].concat(st.move.with || []);
      const list = who.map(findActor).filter(Boolean);
      c.move = {
        list: list.map((a) => ({ a: a, x0: a.x, y0: a.y })),
        dx: st.move.x,
        dy: st.move.y,
        sec: st.move.sec || 1,
        t: 0,
      };
      c.wait = 0;
      return; // うごき おわったら つぎへ
    }

    // セリフ
    if (st.lines && st.lines.length) {
      Dialogue.open(st.name || "", st.lines, () => nextCutStep());
      return;
    }

    // まつ
    c.wait = st.wait == null ? 0.4 : st.wait;
    if (c.wait <= 0) nextCutStep();
  }

  function updateCutscene(dt) {
    const c = G.cut;
    if (!c) return;

    // 人が うごいて いる とちゅう
    if (c.move) {
      const m = c.move;
      m.t += dt;
      const k = Math.min(1, m.t / m.sec);
      for (const it of m.list) {
        const nx = it.x0 + (m.dx - it.x0) * k;
        const ny = it.y0 + (m.dy - it.y0) * k;
        advanceWalk(it.a, dt, nx - it.a.x, ny - it.a.y);
        it.a.x = nx;
        it.a.y = ny;
      }
      if (k >= 1) {
        c.move = null;
        nextCutStep();
      }
      return;
    }

    // まって いる とちゅう
    if (c.wait > 0) {
      c.wait -= dt;
      if (c.wait <= 0) nextCutStep();
    }
  }

  function endCutscene() {
    if (!G.cut) return;
    const onEnd = G.cut.onEnd;
    G.cut = null;
    G.actors = [];
    G.paused = false;
    Bgm.duck(false);
    saveGame();
    onEnd?.();
  }

  // カットシーン中の カメラの 目あて（なめらかに 近づく）
  function cutCamTarget() {
    if (G.riverCutscene && G.riverCutscene.active && G.riverCutscene.camTarget) {
      return G.riverCutscene.camTarget;
    }
    const c = G.cut;
    if (!c || !c.look) return null;
    return c.look;
  }

  // =========================================================
  //  仲間1：妖精ベル（Ph4）
  // =========================================================
  //  ・しゅじんこうの ななめ上を ふわふわ とぶ
  //  ・かってに しゃべる（おなじ ことばは つづけて 言わない）
  //  ・ヒントを 言う（💡ボタン／こまった とき）
  //  ・ピンチに なると 薬を とりに 飛んで いって もどってくる
  function makeFairy(src, px, py) {
    const s = src.size || 46;
    const f = {
      sprite: src.sprite || "🧚",
      name: src.name || "ベル",
      size: s,
      x: px + 36,
      y: py - 50,
      bob: 0,
      // おしゃべり
      say: "", // いま 出て いる ふきだし
      sayT: 0,
      talkCd: 6, // つぎに しゃべるまで
      lastSaid: "", // つづけて 同じ ことを 言わない
      // 薬
      potionsLeft: src.potions == null ? 2 : src.potions, // 1つの 面で 何回まで
      errand: null, // 薬を とりに 行って いる とちゅう
      lines: src.lines || {},
    };
    if (window.WALKS && window.WALKS.belle) {
      initWalker(f, { walk: window.WALKS.belle, size: s }, s);
    }
    return f;
  }

  // ベルに しゃべらせる
  function speakFairy(text, sec) {
    const f = G.fairy;
    if (!f || !text) return;
    if (text === f.lastSaid) return; // つづけて 同じ ことは 言わない
    f.say = text;
    f.sayT = sec || 3.2;
    f.lastSaid = text;
    f.talkCd = 7 + (text.length % 4);
  }

  // そのときの ようすに あった ひとことを えらぶ
  function fairyChatter(dt) {
    const f = G.fairy;
    const p = G.player;
    f.talkCd -= dt;
    if (f.talkCd > 0) return;

    const L = f.lines;
    let pool = L.idle || [];
    // てきが 近い
    const near = G.enemies.some(
      (e) => e.alive && !e.dummy && dist(e.x, e.y, p.x, p.y) < 200
    );
    if (near && L.enemy) pool = L.enemy;
    // たからばこが 近い
    else if (
      L.chest &&
      G.chests.some((c) => !c.opened && dist(c.x, c.y, p.x, p.y) < 220)
    )
      pool = L.chest;
    // ハートが へって いる
    else if (L.hurt && p.hp < p.maxHp) pool = L.hurt;

    if (!pool.length) {
      f.talkCd = 5;
      return;
    }
    // Math.random は つかわない（ならびを ずらして えらぶ）
    const i = Math.floor((G.stuckT * 7 + p.x + p.y) % pool.length);
    speakFairy(pool[i], 3.2);
  }

  // ピンチ → 薬を とりに 行く
  function fairyPotion(dt) {
    const f = G.fairy;
    const p = G.player;
    if (f.errand) {
      f.errand.t -= dt;
      if (f.errand.t <= 0) {
        // もどって きた
        p.hp = Math.min(p.maxHp, p.hp + 1);
        addFloater(p.x, p.y - 60, (f.name || "ベル") + "が 薬を くれた！💊", "#9fd");
        Sfx.play("chest");
        speakFairy("ほら、これ のみなさい！", 3);
        f.errand = null;
      }
      return;
    }
    if (f.potionsLeft <= 0) return;
    if (p.hp > 1 || G.downT > 0) return; // ハートが 1つに なったら
    f.potionsLeft -= 1;
    f.errand = { t: 2.4 };
    speakFairy("あぶないじゃない！ 薬 とってくるから！", 3);
  }

  // 面の とちゅうで 仲間に なった とき、その場で 出てくる（要件C6：うれしい 出来事に する）
  function checkFairyJoin() {
    if (G.fairy) return;
    const sc = window.STAGES[G.stageId];
    const src = sc && sc.fairy;
    if (!src || !src.if || !G.flags[src.if]) return;
    G.fairy = makeFairy(src, G.player.x, G.player.y);
    const btn = document.getElementById("btn-hint");
    if (btn) btn.classList.remove("hidden");
    addFloater(G.player.x, G.player.y - 74, (src.name || "ベル") + "が なかまに なった！✨", "#ffe36b", 3.2);
    Sfx.play("join");
    speakFairy("アタシの案内、感謝しなさいよね！", 4);
    madeProgress();
  }

  function updateFairy(dt) {
    const f = G.fairy;
    if (!f) return;
    const p = G.player;
    f.bob += dt * 3.4;
    if (f.sayT > 0) f.sayT -= dt;

    // 薬を とりに 行って いる あいだは はなれる
    let tx, ty;
    if (f.errand) {
      tx = p.x + 140;
      ty = p.y - 160;
    } else {
      // 主人公の斜め後ろ・上空をふわふわと飛ぶ（主人公の体と重ならない距離感を維持）
      const side = (p.dir === "left") ? 42 : (p.dir === "right" ? -42 : 38);
      tx = p.x + side + Math.sin(f.bob * 0.7) * 8;
      ty = p.y - 48 + Math.sin(f.bob) * 6;

      // 主人公と近すぎるときは外側へソフトに離れる（重なり防止）
      const dp = dist(f.x, f.y, p.x, p.y);
      if (dp < 48 && dp > 0.1) {
        tx += ((f.x - p.x) / dp) * (48 - dp);
        ty += ((f.y - p.y) / dp) * (48 - dp);
      }

      // 敵が近づいたらひらりと身をかわす（敵回避挙動）
      let fleeX = 0, fleeY = 0;
      for (const e of G.enemies) {
        if (!e.alive || e.hp <= 0) continue;
        const ed = dist(f.x, f.y, e.x, e.y);
        const dangerDist = 110;
        if (ed < dangerDist && ed > 0.1) {
          const force = ((dangerDist - ed) / dangerDist) * 75;
          fleeX += ((f.x - e.x) / ed) * force;
          fleeY += ((f.y - e.y) / ed) * force;
        }
      }
      if (fleeX !== 0 || fleeY !== 0) {
        tx += fleeX;
        ty += fleeY;
      }
    }
    const fdx = (tx - f.x) * Math.min(1, dt * 4.5);
    const fdy = (ty - f.y) * Math.min(1, dt * 4.5);
    f.x += fdx;
    f.y += fdy;
    if (f.walk) advanceWalk(f, dt, fdx, fdy);

    fairyChatter(dt);
    fairyPotion(dt);
  }

  function drawFairy(ox, oy) {
    const f = G.fairy;
    if (!f) return;
    const fBob = Math.sin(f.bob) * 3.5;
    const fx = f.x + ox;
    const fy = f.y + oy;

    // 飛んでいるベルの「少し下」に追随する影（足元から離れた位置に落ちる影）
    // 上下浮遊に合わせて影の大きさ・濃淡が自然に伸縮し、空中浮遊感を演出
    const shadowDist = 26;
    const shadowScale = clamp(1 - fBob * 0.08, 0.72, 1.28);
    const shadowAlpha = clamp(0.18 - fBob * 0.025, 0.10, 0.24);
    ctx.fillStyle = `rgba(0,0,0,${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(
      fx,
      fy + shadowDist,
      (f.size || 46) * 0.24 * shadowScale,
      (f.size || 46) * 0.09 * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.fillStyle = "#000";

    // ベル本体（足元の直接の影は消す）
    if (!drawWalker(f, fx, fy + fBob, 0, { noShadow: true })) {
      drawSprite(f.sprite, fx, fy + fBob, f.size);
    }
    if (f.sayT > 0) drawBubble(f.say, fx, fy + fBob - (f.size ? f.size * 0.55 : 36));
  }

  // ふきだし（ピカの ひとこと。かいわ まどは 出さない＝止まらない）
  function drawBubble(text, x, y) {
    if (!text) return;
    ctx.font = "14px system-ui, 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 18;
    const bx = clamp(x, w / 2 + 4, viewW - w / 2 - 4);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    roundRect(bx - w / 2, y - 13, w, 26, 12);
    ctx.fill();
    ctx.fillStyle = "#2b3a2f";
    ctx.fillText(text, bx, y);
  }

  // 2面：巨大なクモの巣に絡まる妖精ベルの描画
  let trappedBelleWalker = null;
  function getTrappedBelleWalker() {
    if (!trappedBelleWalker && typeof window !== "undefined" && window.WALKS && window.WALKS.belle) {
      trappedBelleWalker = {
        walk: loadWalk(window.WALKS.belle),
        size: 46,
        dir: "down",
        frame: 0,
      };
    }
    return trappedBelleWalker;
  }

  function drawTrappedBelle(n, ox, oy) {
    const cx = n.x + ox;
    const cy = n.y + oy;
    const webR = 62; // 直径124pxの大きなクモの巣

    ctx.save();

    // 1. 周囲の岩や壁に張られた頑丈な支持糸
    const anchors = [
      [-80, -55], [-90, 10], [-70, 65],
      [80, -60], [90, 10], [75, 70],
      [0, -85], [10, 85]
    ];
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "rgba(240, 245, 255, 0.65)";
    for (const [ax, ay] of anchors) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + ax, cy + ay);
      ctx.stroke();
    }

    // 2. 放射状の縦糸（12本）
    const numSpokes = 12;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "rgba(245, 248, 255, 0.85)";
    for (let i = 0; i < numSpokes; i++) {
      const ang = i * (Math.PI * 2 / numSpokes);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * webR, cy + Math.sin(ang) * webR);
      ctx.stroke();
    }

    // 3. 同心円状の横糸（5重のリング、自然なたるみ）
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    for (let ring = 1; ring <= 5; ring++) {
      const rDist = webR * (ring / 5);
      ctx.beginPath();
      for (let i = 0; i < numSpokes; i++) {
        const a1 = i * (Math.PI * 2 / numSpokes);
        const a2 = ((i + 1) % numSpokes) * (Math.PI * 2 / numSpokes);
        const p1x = cx + Math.cos(a1) * rDist;
        const p1y = cy + Math.sin(a1) * rDist;
        const p2x = cx + Math.cos(a2) * rDist;
        const p2y = cy + Math.sin(a2) * rDist;
        const midX = (p1x + p2x) * 0.5;
        const midY = (p1y + p2y) * 0.5;
        const sagX = midX * 0.93 + cx * 0.07;
        const sagY = midY * 0.93 + cy * 0.07;
        if (i === 0) ctx.moveTo(p1x, p1y);
        ctx.quadraticCurveTo(sagX, sagY, p2x, p2y);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // 4. 絡まっているベル本体（羽ばたき・もがきアニメーション）
    const now = (typeof performance !== "undefined" && performance.now ? performance.now() : Date.now());
    const struggleShake = Math.sin(now * 0.015) * 1.5;
    const struggleFrame = Math.floor(now / 220) % 2;
    const walker = getTrappedBelleWalker();

    let drawnBelle = false;
    if (walker) {
      walker.frame = struggleFrame;
      drawnBelle = drawWalker(walker, cx + struggleShake, cy + 4, 0);
    }
    if (!drawnBelle) {
      drawSprite("🧚", cx + struggleShake, cy, 38);
    }

    // 5. ベルの体に巻き付いている前面の白い粘着糸
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy - 10);
    ctx.lineTo(cx + 20, cy + 12);
    ctx.moveTo(cx - 18, cy + 15);
    ctx.lineTo(cx + 22, cy - 8);
    ctx.moveTo(cx - 20, cy - 2);
    ctx.lineTo(cx + 18, cy + 1);
    ctx.stroke();

    // 糸の光る粘着粒
    ctx.fillStyle = "#ffffff";
    const dew = [[-12, -7], [8, 4], [-4, 10], [14, -5], [-18, 6]];
    for (const [dx, dy] of dew) {
      ctx.fillRect(cx + dx, cy + dy, 2, 2);
    }

    ctx.restore();

    // 頭上のネームタグ（少し上部に表示）
    drawNameTag(n.name, cx, cy - 54);
  }

  // =========================================================
  //  ヒント（Ph3.5）
  // =========================================================
  //  シナリオに こう 書く：
  //    hints: [
  //      { ifNot: "sawFootprints",
  //        lines: ["（ぼんやり）", "（すこし くわしく）", "（ほとんど 答え）"],
  //        point: { x: 700, y: 1280 } },   // ヒント3で 光る ばしょ
  //      …うえから じゅんに 見て、さいしょに 当てはまった ものを つかう
  //    ]
  //  ★1面は 妖精ピカが いないので、リイコの「思い出し」として 出る。
  //    2面いこうは ピカが しゃべる（fairy が いれば そちらが 言う）。
  function currentHint() {
    const sc = window.STAGES[G.stageId];
    const list = (sc && sc.hints) || [];
    for (const h of list) if (condOk(h)) return h;
    return null;
  }

  // ヒントを 出す（lv: 1〜3）
  function showHint(lv) {
    const h = currentHint();
    if (!h) return false;
    const line = h.lines[Math.min(lv, h.lines.length) - 1];
    if (!line) return false;
    const p = G.player;
    if (G.fairy) {
      // ピカが いる ときは ピカが 言う
      speakFairy(line, 4.5);
    } else {
      addFloater(p.x, p.y - 52, line, "#dff");
    }
    Sfx.play("talk");
    // ヒント3では 行き先を 光らせる
    if (lv >= 3 && h.point) {
      G.guide = { x: h.point.x, y: h.point.y };
      G.guideT = 25; // しばらく 光って いる
    }
    return true;
  }

  // こまって いないか 見はる
  function updateStuck(dt) {
    if (G.paused || G.cut || G.downT > 0) return;
    G.stuckT += dt;
    if (G.guideT > 0) G.guideT -= dt;
    if (G.guideT <= 0) G.guide = null;

    const want = G.helpMode ? 1 : 0; // おたすけモードは 早めに 出す
    for (let lv = 3; lv >= 1; lv--) {
      const need = HINT_SEC[lv - 1] * (G.helpMode ? 0.5 : 1);
      if (G.hintLv < lv && G.stuckT >= need) {
        if (showHint(lv)) G.hintLv = lv;
        return;
      }
    }
    void want;
  }

  // ---- じょうけん（フラグ・アイテム）を みたして いるか ----
  //   シナリオに if:"◯◯" / ifNot:"◯◯" / requireItem:"◯◯" と 書くだけで 出しわけできる
  function condOk(o) {
    if (!o) return true;
    if (o.if && !G.flags[o.if]) return false;
    if (o.ifNot && G.flags[o.ifNot]) return false;
    if (o.requireItem) {
      const have = (G.items && G.items[o.requireItem]) || 0;
      if (o.exactCount != null && have !== o.exactCount) return false;
      if (o.exactItem != null && have !== o.exactItem) return false;
      if (o.maxItem != null && have > o.maxItem) return false;
      const need = o.itemCount || o.count || 1;
      if (o.exactCount == null && o.exactItem == null && have < need) return false;
    }
    return true;
  }
  // ---- フラグを 立てる（set:"◯◯" と 書く）----
  function applySet(o, n) {
    if (o && o.set) {
      G.flags[o.set] = true;
      madeProgress(); // 話が すすんだ ので ヒントの タイマーを もどす
    }
    if (o && o.resetTalks && n && n.id) {
      G.talks[n.id] = 1;
    }
  }

  // 川底と、放水で水が引く岸を同じフラグで切り替える。
  function riverTerrain(areas, flowing) {
    return areas.map((a) => {
      if (!a.river) return { ...a };
      const kind = flowing ? (a.flowKind || "water") : (a.dryKind || "sand");
      const color = flowing ? (MapData.GROUND_KINDS[kind]?.color || a.color) : (a.dryColor || "#c9a878");
      return { ...a, kind, color, river: !flowing || kind === "water" };
    });
  }

  function buildNpc(n) {
    const landing = G.flags.riverFlowing && n.riverDriftTo;
    const npc = { ...n, ...landing, _inside: false };
    const walkKey = n.walkKey || n.walk;
    const walkPaths =
      (window.WALKS && walkKey && window.WALKS[walkKey]) || (window.WALKS && window.WALKS[n.id]);
    if (walkPaths) initWalker(npc, { walk: walkPaths, size: n.size || 76 }, 76);
    return npc;
  }

  // 見える柵と当たり判定を、同じ頂点から組み立てる。
  function fenceWall(points) {
    return points.flatMap((point, index) => {
      const next = points[(index + 1) % points.length];
      const dx = next.x - point.x;
      const dy = next.y - point.y;
      const count = Math.ceil(Math.hypot(dx, dy) / 34);
      return Array.from({ length: count }, (_, i) => ({
        x: point.x + dx * i / count,
        y: point.y + dy * i / count,
        r: 16,
        rail: { x: dx / count, y: dy / count },
      }));
    });
  }

  function setGateOpen(gate, open) {
    gate.open = open;
    G.obstacles = G.obstacles.filter(o => o.gateId !== gate.id);
    if (!open) {
      for (const w of gate.wall || []) G.obstacles.push({ ...w, gateId: gate.id });
    }
  }

  const stageTools = { saveGame, setGateOpen, addPartner, startCutscene };

  function showEnding(visible) {
    if (G.endingVisible === visible) return;
    G.endingVisible = visible;
    document.getElementById("game-ending")?.classList.toggle("hidden", !visible);
    document.getElementById("game-container")?.classList.toggle("ending-visible", visible);
    if (visible) {
      G.keys = {};
      G.stick = { x: 0, y: 0 };
      document.getElementById("btn-ending-title")?.focus();
    }
  }

  // ---- しょきか ----
  function setup(scenario) {
    invalidateAreaChunks();
    const isRiverFlowing = !!G.flags["riverFlowing"];
    G.world = scenario.world ? { ...scenario.world } : null;
    if (G.world && scenario.world.areas) {
      G.world.areas = riverTerrain(scenario.world.areas, isRiverFlowing);
    }

    // せき止め石（川が流れていれば撤去）
    G.obstacles = (scenario.obstacles || [])
      .filter((o) => !(isRiverFlowing && o.dam))
      .map((o) => ({ ...o }));

    // 押せる岩・爆弾岩（川が流れていれば爆破済みなので出ない）
    G.boulders = (scenario.boulders || [])
      .filter(() => !isRiverFlowing)
      .map((b) => ({
        ...b,
        r: b.r || 28,
        size: b.size || 58,
        sprite: b.sprite || "💣",
        active: true,
      }));

    G.decorations = (scenario.decorations || []).map((d) => ({ ...d }));

    G.player = {
      x: scenario.player.x,
      y: scenario.player.y,
      sprite: scenario.player.sprite,
      name: scenario.player.name,
      speed: 150,
      moving: false,
      stuckT: 0,
      trail: [], // 通ったあと（ねこが これを おいかける）
      // ---- 剣で たたかう（Ph1）----
      dirX: 0,
      dirY: 1, // むいている ほう（さいごに 動いた ほう）
      maxHp: scenario.player.maxHp || 3, // ハートの かず
      hp: scenario.player.maxHp || 3,
      attack: scenario.player.attack || 5,
      atkT: 0, // 剣を ふって いる あいだ（見た目）
      atkCd: 0, // つぎに ふれるまで
      invT: 0, // むてき じかん（つづけて 減らない）
      combo: 0, // 何はつめ か（1→2→3）
      comboT: 0, // つづけて ふったと みなす のこり 時間
      knockX: 0,
      knockY: 0,
      knockT: 0,
    };
    initWalker(G.player, scenario.player, 68); // あるく絵（4方向×2まい）
    G.respawn = { x: scenario.player.x, y: scenario.player.y };
    G.downT = 0;
    G.hitstop = 0;
    G.shake = 0;

    // ★仲間は いない ことも ある（3面で ミィが 加わる まで は null）
    G.partner = !scenario.partner ? null : {
      x: scenario.player.x - 44,
      y: scenario.player.y + 26,
      sprite: scenario.partner.sprite,
      name: scenario.partner.name,
      maxHp: scenario.partner.maxHp,
      hp: scenario.partner.maxHp,
      attack: scenario.partner.attack,
      state: "follow", // follow / attack / rest / goto
      target: null,
      gotoX: 0,
      gotoY: 0,
      atkCd: 0,
      restT: 0,
      bob: 0,
      wanderT: 0,
      idleT: 0,
      orbitA: 0,
    };

    // てき：じょうけんを みたす もの だけ／たおした ものは 出さない
    G.enemies = (scenario.enemies || []).filter(condOk).map((e) => {
      const ent = {
        ...e,
        hp: e.maxHp,
        alive: !e.spawnIf || !!G.flags[e.spawnIf],
        atkCd: 0,
        shootCd: e.shootInterval ? e.shootInterval * 0.6 : 0,
        phase: Math.random() * Math.PI * 2, // 一人ひとり開始タイミングをずらす
        phaseSpeed: 3.2 + Math.random() * 1.6, // 個体ごとの移動・アニメーション周期差
        home: { x: e.x, y: e.y },
        dummy: e.behavior === "dummy", // かかし＝うごかない・こうげきしない・こわれない
        touchCd: 0, // ぶつかって リイコに ダメージを あたえる 間かく
        knockX: 0,
        knockY: 0,
        knockT: 0, // 斬られて うしろに さがる
        flashT: 0, // 斬られて 白く 光る
        attackedT: 9, // さいごに こうげきして から の 時間（ジャスト反げき用）
        // 個別ランダム移動用
        targetX: e.x,
        targetY: e.y,
        wanderT: 0.5 + Math.random() * 2.0, // 次の目的地決定タイマー
        idleT: Math.random() * 1.5, // 立ち止まりタイマー
        wanderSpeed: (e.speed || 35) * (0.85 + Math.random() * 0.3), // 個体ごとの歩行速度
        // 突進ネコ用
        chargeState: "wait", // wait → windup → dash → dizzy
        chargeT: 0.4 + Math.random() * 0.5,
        dashX: 0,
        dashY: 0,
      };
      if (e.dummy && window.WALKS && window.WALKS.kakashi) {
        e.walk = window.WALKS.kakashi;
      }
      initWalker(ent, e, e.dummy ? 80 : 72); // あるく絵（walk を 書いた てき だけ）
      return ent;
    });

    // たおした てきは そのまま（セーブから もどした ときも おなじ）
    for (const e of G.enemies) if (G.defeated[e.id]) e.alive = false;

    G.chests = (scenario.chests || [])
      .filter(condOk)
      .map((c) => ({ ...c, opened: !!G.opened[c.id] }));
    G.npcs = (scenario.npcs || []).map(buildNpc);
    G.actors = [];
    // ★仲間1 ピカ：加入フラグが 立って いる ときだけ 出す
    G.fairy =
      scenario.fairy && (!scenario.fairy.if || G.flags[scenario.fairy.if])
        ? makeFairy(scenario.fairy, G.player.x, G.player.y)
        : null;
    const hintBtn = document.getElementById("btn-hint");
    if (hintBtn) hintBtn.classList.toggle("hidden", !G.fairy);
    G.triggers = (scenario.triggers || []).map((t) => ({ ...t, _done: false, _inside: false }));
    G.checkpoints = (scenario.checkpoints || []).map((c) => ({ ...c, _done: false }));
    G.cooperativeSwitch = scenario.cooperativeSwitch || null;
    G.drawStageGround = scenario.drawGround || null;
    G.drawStageLighting = scenario.drawLighting || null;
    G.stageVisuals = { elapsed: 0 };
    G.updateStage = scenario.update || null;
    G.endingFlag = scenario.endingFlag || null;
    showEnding(!!(G.endingFlag && G.flags[G.endingFlag]));

    // とびら：かべ(木/レンガ)を 障害物に くわえる（あいたら 消える）
    G.gates = (scenario.gates || []).filter(condOk).map((g) => ({
      ...g,
      wall: g.fence ? fenceWall(g.fence) : g.wall,
      open: (g.closedIf && !G.flags[g.closedIf]) || !!G.flags[g.openIf] ||
        (G.stageId === "stage3" && G.isCustomMap && !!G.flags.fortCleared &&
          (g.id === "gate_trap" || g.id === "gate_north")),
      _inside: false,
    }));
    for (const g of G.gates) {
      if (g.bridge) g.bridgeProgress = g.open ? 1 : 0;
      if (g.open) continue;
      for (const w of g.wall || []) {
        G.obstacles.push({ ...w, gateId: g.id });
      }
    }

    // クリスタルスイッチ（遠隔スイッチ）
    G.crystalSwitches = (scenario.crystalSwitches || []).map((s) => ({
      ...s,
      active: !!G.flags[s.flag],
    }));

    // 以前の編集マップでは、宝箱がなくても水晶の仕掛けを解けるようにする。
    const legacyBoomerang = G.stageId === "stage3" && G.isCustomMap &&
      !(scenario.chests || []).some(c => c.set === "hasBoomerang");
    if (scenario.weapons) {
      G.weapons = [...scenario.weapons];
    } else if (G.flags.hasBoomerang || legacyBoomerang) {
      G.weapons = ["sword", "boomerang"];
    } else {
      G.weapons = ["sword"];
    }
    if (!G.weapons.includes(G.currentWeapon)) {
      G.currentWeapon = G.weapons[0] || "sword";
    }
    G.boomerang = null;
    G.boomerangCharge = null;
    updateWeaponUI();

    // ミィ（仲間2）の復元
    if ((G.flags.miiJoined || scenario.partner) && !G.partner) {
      const partnerSrc = scenario.joiningPartner || {};
      const partnerWalk = (window.WALKS && window.WALKS.mii) || null;
      G.partner = {
        x: G.player.x - 44,
        y: G.player.y + 26,
        sprite: partnerSrc.sprite || "🐱",
        name: partnerSrc.name || "ミィ",
        maxHp: partnerSrc.maxHp || 10,
        hp: partnerSrc.maxHp || 10,
        attack: partnerSrc.attack || 4,
        state: "follow",
        target: null,
        gotoX: 0,
        gotoY: 0,
        atkCd: 0,
        restT: 0,
        bob: 0,
        wanderT: 0,
        idleT: 0,
        orbitA: 0,
        walk: partnerWalk,
      };
      if (partnerWalk) {
        initWalker(G.partner, { walk: partnerWalk, size: 54 }, 54);
      }
    }

    G.exit = scenario.exit ? { ...scenario.exit, _done: false } : null;
    G.bossDefeated = false;
    G.bullets = [];
    G.floaters = [];
    G.riverCutscene = null;
    G.riverAfterRespawn = null;
    G.move.active = false;
    G.paused = false;
    const dlg = document.getElementById("dialogue");
    if (dlg) dlg.classList.add("hidden");
  }

  // ---- あるく絵を よみこむ ----
  //   scenario.js の walk:{down:[…], up:[…], left:[…], right:[…]} を 画像に する。
  //   1つでも 足りなければ null（＝絵文字の まま あそべる）。
  const walkCache = new Map(); // 同じ絵は 1回だけ よみこむ
  function loadWalk(paths) {
    if (!paths) return null;
    if (typeof paths === "string" && typeof window !== "undefined" && window.WALKS && window.WALKS[paths]) {
      paths = window.WALKS[paths];
    }
    if (!paths || typeof paths !== "object") return null;
    if (walkCache.has(paths)) return walkCache.get(paths);
    let set = {};
    for (const dir of WALK_DIRS) {
      const list = paths[dir];
      if (!list || list.length < 2) {
        set = null;
        break;
      }
      set[dir] = list.slice(0, 2).map((src) => {
        const img = new Image();
        img.src = src;
        return img;
      });
    }
    walkCache.set(paths, set);
    return set;
  }

  // キャラに あるく絵の じょうたいを もたせる
  function initWalker(ent, src, defaultSize) {
    let walkPaths = src ? (src.walkKey && typeof window !== "undefined" && window.WALKS ? window.WALKS[src.walkKey] : src.walk) : null;
    if (typeof walkPaths === "string" && typeof window !== "undefined" && window.WALKS) {
      walkPaths = window.WALKS[walkPaths];
    }
    ent.walk = loadWalk(walkPaths);
    ent.size = (src && src.size) || defaultSize;
    ent.dir = (src && src.dir) || "down"; // いま むいている ほうこう
    ent.frame = 0; // いま出している コマ（0＝立ち / 1＝ふみだし）
    ent.animT = 0; // コマを 切りかえるまでの 時間かせぎ
  }

  // うごいた ほうこうから むきを きめて、コマを すすめる
  //   dx, dy … このフレームで うごいた 向き（大きさは 気にしない）
  function advanceWalk(ent, dt, dx, dy) {
    if (Math.abs(dx) < 1e-3 && Math.abs(dy) < 1e-3) {
      ent.animT = 0; // とまったら 1まいめ（立ち）に もどす
      ent.frame = 0;
      return;
    }
    // ななめの ときは よこむき を ゆうせん
    if (Math.abs(dx) >= Math.abs(dy)) ent.dir = dx < 0 ? "left" : "right";
    else ent.dir = dy < 0 ? "up" : "down";

    ent.animT += dt;
    while (ent.animT >= WALK_FRAME_SEC) {
      ent.animT -= WALK_FRAME_SEC;
      ent.frame = 1 - ent.frame;
    }
  }

  // ---- べんりな計算 ----
  function dist(ax, ay, bx, by) {
    const dx = ax - bx,
      dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }
  function addFloater(x, y, text, color, duration) {
    const life = duration || (text && text.length > 5 ? 3.0 : 1.0);
    G.floaters.push({ x, y, text, color: color || "#fff", life: life, maxLife: life });
  }

  // ---- しょうがいぶつ：めりこみを外に押し出す（スライドできる） ----
  //   ★木の当たり判定はキャラクターの下半身（足元）で判定し、木の上半分はすり抜けられる
  function resolveObstacles(ent, radius) {
    const footOffset = (ent.size || 44) * 0.28;
    let fx = ent.x;
    let fy = ent.y + footOffset;
    const r = radius || PLAYER_R;

    for (const o of G.obstacles) {
      if (o.catPassable && ent === G.partner) continue;
      const ox = o.x;
      const oy = o.y + (o.r ? o.r * 0.2 : 0);
      const or = o.r;
      const min = or + r;
      if (Math.abs(fx - ox) > min || Math.abs(fy - oy) > min) continue;

      const dx = fx - ox;
      const dy = fy - oy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < min) {
        if (d < 0.001) {
          fx = ox + min;
        } else {
          fx = ox + (dx / d) * min;
          fy = oy + (dy / d) * min;
        }
      }
    }
    ent.x = fx;
    ent.y = fy - footOffset;
  }

  function isTerrainPassable(ent, x, y) {
    if (typeof MapData === "undefined" || !MapData.isPassable || !G.world) return true;
    const footOffset = (ent.size || 44) * 0.28;
    if (G.gates.some(g => g.open && g.bridgeProgress === 1 && MapData.inArea(g.bridge, x, y + footOffset, 0))) return true;
    return MapData.isPassable(G.world, x, y + footOffset);
  }

  // 放水の瞬間や古いセーブの再開時に、水中へ取り残されないようにする。
  function moveToDryRiverCheckpoint() {
    const p = G.player;
    if (!p || isTerrainPassable(p, p.x, p.y)) return false;
    let nearest = null;
    let distance = Infinity;
    for (const c of G.checkpoints) {
      const d = dist(p.x, p.y, c.x, c.y);
      if (d < distance && isTerrainPassable(p, c.x, c.y) && isSafePosition(c.x, c.y, PLAYER_R)) {
        nearest = c;
        distance = d;
      }
    }
    if (!nearest) return false;
    p.x = nearest.x;
    p.y = nearest.y;
    p.trail = [];
    return true;
  }

  // X/Yを分けて試すことで、水辺や溶岩の縁に沿って自然に滑れる。
  function movePlayerWithCollisions(ent, dx, dy) {
    const tryAxis = (axis, amount) => {
      if (!amount) return;
      const oldX = ent.x, oldY = ent.y;
      ent[axis] += amount;
      resolveObstacles(ent, PLAYER_R);
      if (!isTerrainPassable(ent, ent.x, ent.y)) {
        ent.x = oldX;
        ent.y = oldY;
      }
    };
    tryAxis("x", dx);
    tryAxis("y", dy);
  }

  // ---- ざひょうが 障害物と ぶつかっていないか（フェイルセーフ用） ----
  function isSafePosition(x, y, radius) {
    const r = radius || PLAYER_R;
    const footOffset = 44 * 0.28;
    const fx = x;
    const fy = y + footOffset;
    for (const o of G.obstacles) {
      const ox = o.x;
      const oy = o.y + (o.r ? o.r * 0.2 : 0);
      const or = o.r;
      const min = or + r;
      if (Math.abs(fx - ox) > min || Math.abs(fy - oy) > min) continue;
      if (dist(fx, fy, ox, oy) < min) return false;
    }
    return true;
  }

  // ---- しょうがいぶつを「自動でよける」進む向きの計算 ----
  function steerAround(ent, dirX, dirY, radius) {
    let ax = dirX,
      ay = dirY;
    const footOffset = 44 * 0.28;
    const fx = ent.x;
    const fy = ent.y + footOffset;
    const r = radius || PLAYER_R;

    for (const o of G.obstacles) {
      if (o.catPassable && ent === G.partner) continue;
      const ox = o.x;
      const oy = o.y + (o.r ? o.r * 0.2 : 0);
      const or = o.r;
      const reach = or + r + 26; // これより近い障害物をよける
      if (Math.abs(ox - fx) > reach || Math.abs(oy - fy) > reach) continue;

      const dx = ox - fx,
        dy = oy - fy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < reach && d > 0.001) {
        const nx = dx / d,
          ny = dy / d;
        const ahead = nx * dirX + ny * dirY; // 進行方向の前にあるか
        if (ahead > 0) {
          const strength = (1 - d / reach) * ahead;
          // 障害物の横へ すべる向き（左右どちらか、今の向きに近いほう）
          let px = -ny,
            py = nx;
          if (px * dirX + py * dirY < 0) {
            px = ny;
            py = -nx;
          }
          ax += px * strength * 1.8;
          ay += py * strength * 1.8;
        }
      }
    }
    const len = Math.sqrt(ax * ax + ay * ay) || 1;
    return { x: ax / len, y: ay / len };
  }

  // 目標にむかって 1歩すすむ（よけ＋押し出しつき）
  function stepToward(ent, tx, ty, speed, dt, radius, avoid) {
    const dx = tx - ent.x,
      dy = ty - ent.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1) return 0;
    let dirX = dx / d,
      dirY = dy / d;
    if (avoid) {
      const s = steerAround(ent, dirX, dirY, radius);
      dirX = s.x;
      dirY = s.y;
    }
    const step = Math.min(speed * dt, d);
    ent.x += dirX * step;
    ent.y += dirY * step;
    resolveObstacles(ent, radius);
    return step;
  }

  // ---- 入力：タップ／クリック ----
  //   画面上の指の位置（clientX/Y）を、ゲームの中の座標に変換する。
  //   canvas は 画面に合わせて拡大されているので、その ばいりつ を計算する。
  function clientToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const lx = (clientX - rect.left) * (LOGICAL_W / rect.width);
    const ly = (clientY - rect.top) * (LOGICAL_H / rect.height);
    return { x: lx + G.cam.x, y: ly + G.cam.y };
  }

  function findEnemyAt(wx, wy) {
    let best = null,
      bestD = TAP_R + 8;
    for (const e of G.enemies) {
      if (!e.alive) continue;
      const d = dist(wx, wy, e.x, e.y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  function handlePointer(clientX, clientY, isDown) {
    if (!G.running) return;

    // かいわ中は「つぎへ」だけ
    if (G.paused) {
      if (isDown) Dialogue.advance();
      return;
    }

    // タップ／クリックは「ねこ」への めいれい（主人公は うごかない）
    const w = clientToWorld(clientX, clientY);
    const e = findEnemyAt(w.x, w.y);
    if (e) {
      commandCat(e); // 敵をタップ＝あいぼうを差し向けて たたかう
    } else {
      commandCatMove(w.x, w.y); // じめんをタップ＝あいぼうを そこへ進ませる
    }
  }

  function commandCat(enemy) {
    if (!G.partner) return; // まだ 仲間が いない
    if (G.partner.state === "rest") return; // つかれ中は うごけない
    G.partner.target = enemy;
    G.partner.state = "attack";
    G.partner.atkCd = 0.2;
  }

  function commandCatMove(wx, wy) {
    if (!G.partner) return; // まだ 仲間が いない
    if (G.partner.state === "rest") return;
    G.partner.target = null;
    G.partner.state = "goto";
    const puzzle = G.cooperativeSwitch;
    const board = puzzle && !G.flags[puzzle.flag] && puzzle.cat;
    const onBoard = board && dist(wx, wy, board.x, board.y) <= board.r;
    G.partner.gotoX = onBoard ? board.x : clamp(wx, 10, G.world.width - 10);
    G.partner.gotoY = onBoard ? board.y : clamp(wy, 10, G.world.height - 10);
  }

  function orderedToBoard(pt, puzzle) {
    return puzzle && !G.flags[puzzle.flag] && pt.gotoX === puzzle.cat.x && pt.gotoY === puzzle.cat.y;
  }

  function updateCooperativeSwitch() {
    const puzzle = G.cooperativeSwitch;
    const pt = G.partner;
    if (!pt || pt.state !== "hold" || !orderedToBoard(pt, puzzle)) return;
    const board = puzzle.player;
    if (dist(G.player.x, G.player.y, board.x, board.y) > board.r) return;
    const gate = G.gates.find(g => g.id === puzzle.targetGateId);
    if (!gate) return;
    G.flags[puzzle.flag] = true;
    pt.state = "follow";
    setGateOpen(gate, true);
    Sfx.play("solved");
    addFloater(gate.x, gate.y - 44, "ふたりで あいた！", "#ffe696");
    madeProgress();
    saveGame();
  }

  // =========================================================
  //  仲間2（猫ミィ）の動的加入
  // =========================================================
  function addPartner(config) {
    const p = G.player;
    const partnerWalk = (window.WALKS && window.WALKS.mii) || null;
    G.partner = {
      x: config && config.x !== undefined ? config.x : p.x - 44,
      y: config && config.y !== undefined ? config.y : p.y + 26,
      sprite: (config && config.sprite) || "🐱",
      name: (config && config.name) || "ミィ",
      maxHp: (config && config.maxHp) || 10,
      hp: (config && config.maxHp) || 10,
      attack: (config && config.attack) || 4,
      state: "follow",
      target: null,
      gotoX: 0,
      gotoY: 0,
      atkCd: 0,
      restT: 0,
      bob: 0,
      wanderT: 0,
      idleT: 0,
      orbitA: 0,
      walk: partnerWalk,
    };
    if (partnerWalk) {
      initWalker(G.partner, { walk: partnerWalk, size: 54 }, 54);
    }
    G.flags.miiJoined = true;
    Sfx.play("join");
    addFloater(G.partner.x, G.partner.y - 40, "🐱 ミィが仲間に加わった！", "#ffdd44");
    madeProgress();
    saveGame();
  }

  // =========================================================
  //  武器システム（剣 ⇔ 風のブーメラン）
  // =========================================================
  function swapWeapon() {
    if (!G.weapons || G.weapons.length <= 1) return;
    const idx = G.weapons.indexOf(G.currentWeapon);
    const nextIdx = (idx + 1) % G.weapons.length;
    if (G.boomerangCharge?.input === "space") G.boomerangCharge = null;
    G.currentWeapon = G.weapons[nextIdx];
    updateWeaponUI();
    Sfx.play("talk");
    const weaponName = G.currentWeapon === "boomerang" ? "風のブーメラン🪃" : "けん🗡️";
    addFloater(G.player.x, G.player.y - 36, weaponName, "#8fe0ff");
  }

  function updateWeaponUI() {
    document.getElementById("btn-boomerang")?.classList.toggle("hidden", !G.weapons.includes("boomerang"));
  }

  function useWeapon() {
    if (G.currentWeapon === "boomerang") {
      throwBoomerang();
    } else {
      swingSword();
    }
  }

  // =========================================================
  //  風のブーメラン（トリッキーな遠隔・旋回・スタン武器）
  // =========================================================
const BOOMERANG_CHARGE_TIME = 0.85;

  function beginBoomerangCharge(input) {
    if (!G.running || G.paused || G.cut || G.downT > 0 || G.boomerangCharge || !G.weapons.includes("boomerang")) return false;
    G.boomerangCharge = { input, time: 0 };
    return true;
  }

  function endBoomerangCharge(input, release) {
    const charge = G.boomerangCharge;
    if (!charge || charge.input !== input) return;
    G.boomerangCharge = null;
    if (release) throwBoomerang(charge.time);
  }

  function throwBoomerang(held = 0) {
    const p = G.player;
    if (!G.running || G.paused || G.cut || G.downT > 0 || !G.weapons.includes("boomerang")) return;
    if (G.boomerang || G.boomerangCharge || p.atkCd > 0) return;

    p.atkCd = 0.32;
    p.atkT = 0.20;

    const dirX = p.dirX ?? 0;
    const dirY = p.dirY ?? 1;
    const charge = clamp(held / BOOMERANG_CHARGE_TIME, 0, 1);

    G.boomerang = {
      x: p.x,
      y: p.y,
      startX: p.x,
      startY: p.y,
      dirX,
      dirY,
      sideX: -dirY,
      sideY: dirX,
      radius: 64 + 132 * charge,
      duration: 0.82 + 0.98 * charge,
      progress: 0,
      returning: false,
      angle: 0,
      r: 16,
      hitIds: new Set(),
    };
    Sfx.play("boomerang");
  }

  function updateBoomerang(dt) {
    if (G.paused) return;
    if (G.boomerangCharge) {
      G.boomerangCharge.time = Math.min(BOOMERANG_CHARGE_TIME, G.boomerangCharge.time + dt);
    }
    const b = G.boomerang;
    if (!b) return;

    const p = G.player;
    const prevX = b.x;
    const prevY = b.y;
    b.angle += 28 * dt;
    if (b.returning) {
      // 何かに当たったあとは弧を切り上げ、動いているリイコを追いかける。
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      const distance = Math.hypot(dx, dy);
      const step = 560 * dt;
      if (distance <= step + 8) {
        b.x = p.x;
        b.y = p.y;
        G.boomerang = null;
        Sfx.play("catch");
        return;
      }
      b.x += dx / distance * step;
      b.y += dy / distance * step;
    } else {
      b.progress = Math.min(1, b.progress + dt / b.duration);
      const turn = b.progress * Math.PI * 2;
      const side = b.radius * Math.sin(turn);
      const forward = b.radius * (1 - Math.cos(turn));
      // 前半は投げた場所を基準にし、後半はリイコの現在地へなめらかに寄せる。
      const t = Math.max(0, 2 * b.progress - 1);
      const follow = t * t * (3 - 2 * t);
      b.x = b.startX + b.sideX * side + b.dirX * forward + (p.x - b.startX) * follow;
      b.y = b.startY + b.sideY * side + b.dirY * forward + (p.y - b.startY) * follow;

      if (b.progress === 1) {
        G.boomerang = null;
        Sfx.play("catch");
        return;
      }

      if (b.progress > 0.06 && G.obstacles.some(o => o.r > 0 &&
        Math.hypot(b.x - o.x, b.y - o.y) < b.r + o.r)) {
        b.x = prevX;
        b.y = prevY;
        b.returning = true;
        Sfx.play("bounce");
        return;
      }
    }

    const moveX = b.x - prevX;
    const moveY = b.y - prevY;
    // てきとの判定には、今の弧の進行方向を使う。
    for (const e of G.enemies) {
      if (!e.alive || b.hitIds.has(e.id)) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) >= b.r + ENEMY_R) continue;
      b.hitIds.add(e.id);
      let dmg = Math.max(2, Math.round(p.attack * 0.65));
      let praise = "スタン！🌀";

      if (e.behavior === "shield") {
        const dot = (e.dirX * moveX + e.dirY * moveY) / (Math.hypot(moveX, moveY) || 1);
        if (dot < -0.2 && e.chargeState !== "dizzy") {
          addFloater(e.x, e.y - 38, "ガード！🛡️", "#a0c0ff");
          Sfx.play("shield");
          b.returning = true;
          continue;
        }
        dmg = Math.round(p.attack * 1.2);
        praise = "ガードくずし！💥";
      }

      if (!e.noBoomerangStun) {
        e.chargeState = "dizzy";
        e.chargeT = 3.2;
      } else {
        praise = null;
      }
      const length = Math.hypot(moveX, moveY) || 1;
      hitEnemy(e, dmg, moveX / length, moveY / length, praise);
      b.returning = true;
    }

    for (const s of G.crystalSwitches) {
      if (!s.active && condOk(s) && Math.hypot(b.x - s.x, b.y - s.y) < b.r + (s.r || 26) + 18) {
        activateCrystalSwitch(s);
        b.returning = true;
        break;
      }
    }
  }

  // 遠隔クリスタルスイッチ起動
  function activateCrystalSwitch(s) {
    s.active = true;
    if (s.flag) G.flags[s.flag] = true;
    Sfx.play("switch");
    Sfx.play("solved");
    if (!s.gatePraise) addFloater(s.x, s.y - 32, s.praise || "スイッチON！✨", "#55ffaa");
    G.shake = 6;
    if (s.targetGateId) {
      for (const g of G.gates) {
        if (g.id === s.targetGateId) {
          setGateOpen(g, true);
          addFloater(g.x || s.x, g.y || s.y, s.gatePraise || "ゲートが開いた！🚪", "#ffff88");
        }
      }
    }
    if (s.message) {
      Dialogue.open(s.name || "仕掛け", [s.message]);
    }
    madeProgress();
    saveGame();
  }

  // =========================================================
  //  剣で たたかう（Ph1）
  // =========================================================
  const SWORD_REACH = 56; // 剣の とどく ながさ
  const SWORD_ARC = 0.3; // 前の どのくらい 広い はんいに 当たるか（小さいほど 広い）
  const COMBO_WINDOW = 0.75; // つづけて ふったと みなす 時間
  const JUST_WINDOW = 0.45; // てきの こうげきの すぐ あと＝ジャスト反げき

  function swingSword() {
    const p = G.player;
    if (!G.running || G.paused || G.downT > 0) return;
    if (p.atkCd > 0) return;

    // ---- 3だん コンボ（つづけて ふると 3はつめが つよい）----
    if (p.comboT > 0 && p.combo < 3) p.combo += 1;
    else p.combo = 1;
    p.comboT = COMBO_WINDOW;
    const finisher = p.combo === 3;

    p.atkCd = finisher ? 0.55 : 0.36;
    p.atkT = finisher ? 0.26 : 0.18;
    Sfx.play(finisher ? "swingBig" : "swing");

    const reach = SWORD_REACH * (finisher ? 1.25 : 1); // 3はつめは とどく はんいも 広い
    const arc = finisher ? 0.05 : SWORD_ARC;

    // 前方の おうぎ形に いる てきに 当たる
    let hitAny = false;
    for (const e of G.enemies) {
      if (!e.alive) continue;
      const dx = e.x - p.x,
        dy = e.y - p.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 0.001;
      if (d > reach + ENEMY_R) continue;
      const facing = (dx / d) * p.dirX + (dy / d) * p.dirY;
      if (facing < arc) continue; // うしろ・よこすぎる ものには 当たらない

      // 盾持ち敵の正面ガード判定
      if (e.behavior === "shield" && e.chargeState !== "dizzy") {
        const dot = (p.dirX * (e.dirX || 0)) + (p.dirY * (e.dirY || 0));
        const miiDistraction = G.partner && G.partner.state === "attack" && G.partner.target === e;
        if (dot < -0.25 && !miiDistraction) {
          addFloater(e.x, e.y - 38, "ガード！🛡️", "#a0c0ff");
          Sfx.play("shield");
          e.knockX = (dx / d) * 120;
          e.knockY = (dy / d) * 120;
          e.knockT = 0.1;
          continue;
        }
      }

      // ---- ごほうび：どれか 1つだけ つく ----
      //   ジャスト反げき（てきが こうげきした すぐ あと）… 2ばい
      //   目を まわして いる ところ            … 2ばい
      //   3だんめ                              … 1.8ばい
      let dmg = p.attack;
      let praise = null;
      const miiDistraction = G.partner && G.partner.state === "attack" && G.partner.target === e;
      if (e.behavior === "shield" && miiDistraction) {
        dmg = Math.round(p.attack * 1.8);
        praise = "れんけい攻撃！✨";
      } else if (e.attackedT < JUST_WINDOW || e.chargeState === "dizzy") {
        dmg = Math.round(p.attack * 2);
        praise = "ナイス！";
      } else if (finisher) {
        dmg = Math.round(p.attack * 1.8);
        praise = "ズバッ！";
      }
      hitEnemy(e, dmg, dx / d, dy / d, praise);
      hitAny = true;
    }

    // 剣でのクリスタルスイッチ起動
    for (const s of (G.crystalSwitches || [])) {
      if (s.active || s.boomerangOnly || !condOk(s)) continue;
      const d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d < reach + (s.r || 24)) {
        activateCrystalSwitch(s);
      }
    }

    return hitAny;
  }

  // てきに ダメージ（剣でも ミィでも ここを 通す＝手ざわりを そろえる）
  function hitEnemy(e, dmg, nx, ny, praise) {
    if (e.shadowArmor || (e.guardDuringCharge && e.chargeState !== "dizzy")) {
      if (!e.guardCueT) {
        addFloater(e.x, e.y - 48, e.shadowArmor ? "かげの よろい！" : "まだ すきが ない！", "#ddc6ff");
        Sfx.play("shield");
        e.guardCueT = 0.9;
      }
      return;
    }
    if (e.minimumHp && e.hp <= e.minimumHp) return;
    const big = !!praise;
    e.flashT = big ? 0.2 : 0.12;
    e.knockX = (nx || 0) * (big ? 420 : 260);
    e.knockY = (ny || 0) * (big ? 420 : 260);
    e.knockT = big ? 0.22 : 0.16;
    G.hitstop = big ? 0.09 : 0.05; // ★当たった しゅんかん 止まる（つよい ほど 長い）
    G.shake = big ? 10 : 5; // ★画面が ゆれる

    if (e.dummy) {
      // かかしは こわれない。手ごたえだけ かえす
      addFloater(e.x, e.y - 38, praise || "コンッ！", "#ffe36b");
      Sfx.play(big ? "nice" : "dummy");
      return;
    }
    e.hp = e.minimumHp ? Math.max(e.minimumHp, e.hp - dmg) : e.hp - dmg;
    // ★ほめる ことばは、成こう した ときだけ 出す（せつめいは しない）
    if (praise) {
      addFloater(e.x, e.y - 62, praise, "#ffe36b");
      addFloater(e.x, e.y - 38, "-" + dmg, "#ffd76b");
      Sfx.play("nice");
    } else {
      addFloater(e.x, e.y - 38, "-" + dmg, "#fff");
      Sfx.play("hit");
    }
    if (e.hp <= 0) defeatEnemy(e);
  }

  // リイコが ダメージを うける
  function damagePlayer(n) {
    const p = G.player;
    if (p.invT > 0 || G.downT > 0) return;
    p.hp -= n;
    p.invT = 1.0; // 1びょうは つづけて 減らない
    G.shake = 10;
    addFloater(p.x, p.y - 44, "-" + n, "#ff8f8f");
    Sfx.play("hurt");
    if (p.hp <= 0) {
      p.hp = 0;
      playerDown();
    }
  }

  function playerDown() {
    G.boomerang = null;
    G.boomerangCharge = null;
    G.downT = 1.6; // これが 0 に なると 再かいし
    addFloater(G.player.x, G.player.y - 46, "たおれた…", "#ff8f8f");
    Sfx.play("down");
    // ★だれに やられたか かぞえる（Ph5 くじけない ための しくみ）
    const id = G.lastFoe;
    if (id) {
      G.deaths[id] = (G.deaths[id] || 0) + 1;
      easeIfStruggling(id);
    }
  }

  // =========================================================
  //  くじけない ための しくみ（Ph5）
  // =========================================================
  //  ★かんじんな ところ：
  //    やさしく する ほうは「じどう・だまって・味方が つよくなった ように」見せる。
  //    「てきが よわく なった」とは ぜったいに 言わない（要件D3・D4）。
  function easeIfStruggling(foeId) {
    const n = G.deaths[foeId] || 0;
    if (n < 2) return;
    const e = G.enemies.filter((x) => x.id === foeId)[0];
    if (e) {
      // てきを こっそり よわく する（画面には 出さない）
      if (e.retryHp) {
        if (e.dashSpeed) e.dashSpeed = Math.max(220, e.dashSpeed * 0.9);
        if (e.bulletSpeed) e.bulletSpeed = Math.max(106, e.bulletSpeed * 0.9);
      } else {
        e.maxHp = Math.max(4, Math.round(e.maxHp * 0.8));
        e.hp = e.maxHp;
      }
      e.attack = Math.max(1, e.attack - 1);
      if (e.windupSec) e.windupSec = Math.min(2.4, e.windupSec + 0.2); // よける ゆうよを ふやす
    }
    if (n === 2) {
      // 2回目は 薬（ハートが 1つ ふえる）だけ。ことばは 出さない
      return;
    }
    // 3回目いこう：味方が つよく なった ように 見せる
    G.player.attack += 2;
    const msg = G.partner
      ? "ミィが 本気を だした！🔥"
      : G.fairy
      ? (G.fairy.name || "ベル") + "が いたずらっぽく おうえんした！✨"
      : "リイコの けんが 光った！⚔️";
    setTimeout(() => {
      addFloater(G.player.x, G.player.y - 60, msg, "#ffe36b");
      Sfx.play("nice");
    }, 0);
  }

  // おたすけモード（手で えらぶ）… ヒントが 早く 出て、ハートが ふえる
  function setHelpMode(on) {
    G.helpMode = !!on;
    if (G.helpMode && G.player) {
      G.player.maxHp = Math.max(G.player.maxHp, 5);
      G.player.hp = G.player.maxHp;
    }
    saveGame();
  }

  function respawnPlayer() {
    const p = G.player;
    p.x = G.respawn.x;
    p.y = G.respawn.y;
    p.hp = p.maxHp;
    p.invT = 1.5;
    p.trail.length = 0;
    G.bullets = [];
    // てきは もとの ばしょへ もどす（たおした てきは たおしたまま）
    for (const e of G.enemies) {
      if (!e.alive) continue;
      e.x = e.home.x;
      e.y = e.home.y;
      e.hp = e.retryHp || e.maxHp;
      e.knockT = 0;
      if (e.arena) {
        e.chargeState = "wait";
        e.chargeT = 1.1;
        e.shootCd = e.shootInterval || 1.1;
      }
    }
    if (G.partner) {
      G.partner.x = p.x - 44;
      G.partner.y = p.y + 26;
      G.partner.hp = G.partner.maxHp;
      G.partner.state = "follow";
      G.partner.target = null;
    }
    if (G.riverAfterRespawn) {
      const { x, y } = G.riverAfterRespawn;
      G.riverAfterRespawn = null;
      startRiverCutscene(x, y);
    }
  }

  function updateRoamingNpcs(dt) {
    for (const npc of G.npcs) {
      if (!npc.roam || !condOk(npc)) continue;
      const next = npc.roamIndex ?? 1;
      const [x, y] = npc.roam[next];
      const dx = x - npc.x;
      const dy = y - npc.y;
      const d = Math.hypot(dx, dy);
      const step = (npc.roamSpeed || 24) * dt;
      if (d <= step) {
        npc.x = x;
        npc.y = y;
        npc.roamIndex = (next + 1) % npc.roam.length;
      } else {
        npc.x += dx / d * step;
        npc.y += dy / d * step;
      }
      advanceWalk(npc, dt, dx, dy);
    }
  }

  // ---- こうしん（毎フレーム） ----
  function update(dt) {
    if (G.endingFlag && G.flags[G.endingFlag]) {
      showEnding(true);
      return;
    }
    G.stageVisuals.elapsed += dt;
    updateRoamingNpcs(dt);
    if (G.titleT > 0) G.titleT -= dt;
    if (G.cut) {
      updateCutscene(dt);
      updateCamera();
      return;
    }
    if (G.riverCutscene && G.riverCutscene.active) {
      updateRiverCutscene(dt);
      updateCamera();
      updateFloaters(dt);
      return;
    }
    if (G.paused) return;
    // ★ヒットストップ：当たった しゅんかん だけ 世界を 止める
    if (G.hitstop > 0) {
      G.hitstop -= dt;
      return;
    }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 40);
    for (const g of G.gates) {
      if (g.open && g.bridgeProgress < 1) g.bridgeProgress = Math.min(1, g.bridgeProgress + 0.9 * dt);
    }

    // やられて いる あいだ
    if (G.downT > 0) {
      G.downT -= dt;
      updateFloaters(dt);
      if (G.downT <= 0) respawnPlayer();
      return;
    }
    updatePlayer(dt);
    checkTriggers(); // ぶつかって発生するイベント
    if (!G.paused && G.updateStage) G.updateStage(G, Sfx, Dialogue, stageTools);
    if (G.paused) {
      updateCamera();
      return;
    }
    updateBoomerang(dt); // 風のブーメラン
    updatePartner(dt);
    updateCooperativeSwitch();
    checkFairyJoin();
    if (G.fairy) updateFairy(dt);
    updateEnemies(dt);
    updateBullets(dt);
    updateBoulders(dt);
    updateFloaters(dt);
    updateStuck(dt);
    updateCamera();
  }

  function updatePlayer(dt) {
    const p = G.player;
    const prevX = p.x,
      prevY = p.y;

    // キーボード（パソコンで確認用）
    let kx = 0,
      ky = 0;
    if (G.keys["ArrowLeft"] || G.keys["a"]) kx -= 1;
    if (G.keys["ArrowRight"] || G.keys["d"]) kx += 1;
    if (G.keys["ArrowUp"] || G.keys["w"]) ky -= 1;
    if (G.keys["ArrowDown"] || G.keys["s"]) ky += 1;

    // ジョイスティック・スライドパッド（タッチ操作用）
    if (G.stick && (Math.abs(G.stick.x) > 0.04 || Math.abs(G.stick.y) > 0.04)) {
      kx += G.stick.x;
      ky += G.stick.y;
    }

    // 剣の タイマー
    if (p.atkT > 0) p.atkT -= dt;
    if (p.atkCd > 0) p.atkCd -= dt;
    if (p.invT > 0) p.invT -= dt;
    if (p.comboT > 0) {
      p.comboT -= dt;
      if (p.comboT <= 0) p.combo = 0; // 間が あいたら 1はつめに もどる
    }

    // 敵や被弾によるノックバック／バウンス移動
    if (p.knockT > 0) {
      p.knockT -= dt;
      movePlayerWithCollisions(p, p.knockX * dt, p.knockY * dt);
      p.knockX *= 0.82;
      p.knockY *= 0.82;
    }

    // 主人公は キーボード／バーチャルジョイスティック だけで うごく
    if (Math.abs(kx) > 0.02 || Math.abs(ky) > 0.02) {
      const len = Math.sqrt(kx * kx + ky * ky) || 1;
      const normSpeed = Math.min(1, len); // キーボードの斜め移動（len ≈ 1.414）やスティック全開時は1に正規化
      p.dirX = kx / len; // むいている ほうを おぼえる（剣は こっちに 当たる）
      p.dirY = ky / len;
      // 剣を ふって いる あいだは すこし ゆっくり
      const sp = (p.atkT > 0 ? p.speed * 0.45 : p.speed) * normSpeed;
      movePlayerWithCollisions(p, (kx / len) * sp * dt, (ky / len) * sp * dt);
      advanceWalk(p, dt, kx, ky); // あるく絵の むき・コマ
    } else {
      advanceWalk(p, dt, 0, 0); // とまったら 立ちの 絵
    }

    // 他のキャラクター（NPC）との重なり防止（話しかけ距離30より少し狭い24pxで自然に押し戻す）
    for (const n of G.npcs) {
      if (n.roam || !condOk(n)) continue;
      const dx = p.x - n.x;
      const dy = p.y - n.y;
      const d = Math.hypot(dx, dy);
      const minNpcDist = 24;
      if (d < minNpcDist && d > 0.001) {
        const overlap = minNpcDist - d;
        p.x += (dx / d) * overlap;
        p.y += (dy / d) * overlap;
        resolveObstacles(p, PLAYER_R);
      }
    }

    p.x = clamp(p.x, 20, G.world.width - 20);
    p.y = clamp(p.y, 20, G.world.height - 20);

    // うごいたか？（ねこの追従につかう）
    const moved = dist(p.x, p.y, prevX, prevY);
    p.moving = moved > 0.4;

    // 通ったあとを記録（ねこが これを おいかける）
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 70) p.trail.shift();
  }

  // =========================================================
  //  面（ステージ）と きろく（Ph2）
  // =========================================================
  const SAVE_KEY = "riiko_save_v1";

  function saveGame() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          v: 1,
          stageId: G.stageId,
          flags: G.flags,
          talks: G.talks,
          items: G.items,
          opened: G.opened,
          defeated: G.defeated,
          respawn: G.respawn,
          helpMode: G.helpMode,
        })
      );
    } catch (e) {}
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && d.v === 1 && window.STAGES[d.stageId] ? d : null;
    } catch (e) {
      return null;
    }
  }

  function clearSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (e) {}
  }

  // 安全な初期位置を探す（障害物に埋まらないようにする）
  function findSafeSpawn(sc) {
    const px = (sc && sc.player && sc.player.x != null) ? sc.player.x : 1400;
    const py = (sc && sc.player && sc.player.y != null) ? sc.player.y : 4400;
    if (isSafePosition(px, py, PLAYER_R)) {
      return { x: px, y: py };
    }
    const areas = (sc && sc.world && sc.world.areas) || [];
    for (const a of areas) {
      const cx = a.shape === "circle" ? a.x : Math.round(a.x + (a.w || 0) / 2);
      const cy = a.shape === "circle" ? a.y : Math.round(a.y + (a.h || 0) / 2);
      if (isSafePosition(cx, cy, PLAYER_R)) {
        return { x: cx, y: cy };
      }
    }
    return { x: px, y: py };
  }

  // 面を よみこんで はじめる
  function goToStage(id, opts) {
    let sc = window.STAGES && window.STAGES[id];
    if (!sc && window.MAPS && window.MAPS[id] && typeof MapData !== "undefined" && MapData.build) {
      // 自動フォールバック：MAPS から STAGES を自動構築（誤って js/stages/ にマップデータを保存した場合の救済）
      const MAP = MapData.build(window.MAPS[id]);
      const PLAYER_WALK = (window.WALKS && window.WALKS.player) || null;
      const ENEMY_WALK = (window.WALKS && window.WALKS.enemy) || null;
      const enemiesWithWalk = (MAP.enemies || []).map((e) => {
        if (e.walk && ENEMY_WALK) return { ...e, walk: ENEMY_WALK };
        return { ...e };
      });
      window.STAGES = window.STAGES || {};
      window.STAGES[id] = {
        title: MAP.title || (id === "stage1" ? "1面 はじまりの森" : id),
        next: id === "stage1" ? "stage2" : (id === "stage2" ? "stage3" : null),
        world: MAP.world,
        obstacles: MAP.obstacles,
        decorations: MAP.decorations,
        player: {
          x: MAP.player ? MAP.player.x : 1200,
          y: MAP.player ? MAP.player.y : 4120,
          maxHp: 3,
          attack: 5,
          sprite: "👧",
          walk: PLAYER_WALK,
        },
        partner: null,
        intro: MAP.intro,
        npcs: MAP.npcs,
        enemies: enemiesWithWalk,
        gates: MAP.gates || [],
        triggers: MAP.triggers,
        chests: MAP.chests,
        checkpoints: MAP.checkpoints,
        hints: MAP.hints,
        exit: MAP.exit,
      };
      sc = window.STAGES[id];
    }
    if (!sc) return false;
    G.stageId = id;
    // 以前はミィの加入で砦を通過できた。そこまで進んだセーブは開門済みとする。
    if (id === "stage3" && G.flags.miiJoined && !G.flags.fortBattleStarted) {
      G.flags.fortCleared = true;
    }

    // ★マップエディタで編集されたデータがあれば自動適用する
    if (typeof MapData !== "undefined" && MapData.getEditedMap) {
      const edited = MapData.getEditedMap(id);
      if (edited) {
        MapData.applyMapToStage(sc, edited);
        G.isCustomMap = true;
      } else {
        G.isCustomMap = false;
      }
    }

    setup(sc);
    const bgmTrack = id === "stage2" ? "valley" : "forest";
    Bgm.play(bgmTrack, 0.6);

    // ★初期位置が障害物にめり込んでいる場合の安全策
    if (!isSafePosition(G.player.x, G.player.y, PLAYER_R)) {
      const safe = findSafeSpawn(sc);
      G.player.x = safe.x;
      G.player.y = safe.y;
      G.respawn = { x: safe.x, y: safe.y };
    }

    if (opts && opts.respawn) {
      // セーブから もどす ときは 前の ばしょへ
      G.player.x = opts.respawn.x;
      G.player.y = opts.respawn.y;
      G.respawn = { x: opts.respawn.x, y: opts.respawn.y };
      // 2面が新しくなったのに旧マップの座標（y < 2400 かつベル未救出）で復帰しようとした場合は谷の入り口に戻す
      if (id === "stage2" && G.player.y < 2400 && !G.flags.pikaJoined && !G.flags.riverFlowing) {
        G.player.x = (sc.player && sc.player.x) || 1100;
        G.player.y = (sc.player && sc.player.y) || 3420;
        G.respawn = { x: G.player.x, y: G.player.y };
      }
      if (id === "stage2" && G.flags.riverFlowing && moveToDryRiverCheckpoint()) {
        G.respawn = { x: G.player.x, y: G.player.y };
      }
      // 旧版では北門をすり抜けて、ミィに会う前に神殿で保存できた。
      if (id === "stage3" && !G.isCustomMap && !G.flags.miiJoined && !G.flags.templeCleared) {
        const north = G.gates.find(g => g.id === "gate_north");
        const fort = G.checkpoints.find(c => c.id === "cp_fort");
        if (north && fort && G.player.y < north.y) {
          G.respawn = { x: fort.x, y: fort.y };
          G.player.x = fort.x;
          G.player.y = fort.y;
          delete G.flags.fortTrapTriggered;
        }
      }
      // ★復帰地点が障害物にめり込んでいる場合は、安全な初期位置へ戻す（フェイルセーフ）
      if (!isSafePosition(G.player.x, G.player.y, PLAYER_R) ||
          ((id === "stage3" || id === "stage4") && !isTerrainPassable(G.player, G.player.x, G.player.y))) {
        const safe = findSafeSpawn(sc);
        G.player.x = safe.x;
        G.player.y = safe.y;
        G.respawn = { x: safe.x, y: safe.y };
      }
      if (G.partner) {
        G.partner.x = G.player.x - 44;
        G.partner.y = G.player.y + 26;
      }
    }
    G.titleText = sc.title || "";
    G.titleT = 2.6; // 面の なまえを しばらく 出す
    madeProgress();
    saveGame();
    // ★面に 入った ときの 見せ場（1回だけ）
    if (sc.intro && !(sc.intro.once && G.flags[sc.intro.once])) {
      if (sc.intro.once) G.flags[sc.intro.once] = true;
      startCutscene(sc.intro.cutscene || sc.intro);
    }
    return true;
  }

  // 出口 → つぎの 面へ
  function goNextStage() {
    const sc = (window.STAGES && window.STAGES[G.stageId]) || (window.MAPS && window.MAPS[G.stageId]);
    const next = (sc && sc.next) || (G.stageId === "stage1" ? "stage2" : (G.stageId === "stage2" ? "stage3" : null));
    if (next) {
      goToStage(next);
    } else {
      Dialogue.open("おしまい", [
        "ここまで！ つづきは これから 作ります。",
        "あそんで くれて ありがとう！🎉",
      ]);
    }
  }

  // 出口が つかえるか（ボスの いない ステージでは requireBoss:false に する）
  function exitReady() {
    if (!G.exit || !condOk(G.exit)) return false;
    return G.exit.requireBoss === false || G.bossDefeated;
  }

  // ---- ぶつかって発生するイベント（宝箱・会話・とびら・出口） ----
  function checkTriggers() {
    const p = G.player;

    // たからばこ（あけると アイテムが 手に入る）
    for (const c of G.chests) {
      if (!c.opened && dist(p.x, p.y, c.x, c.y) < PLAYER_R + 26) {
        c.opened = true;
        G.opened[c.id] = true;
        madeProgress();
        applySet(c);
        if (c.set === "hasBoomerang" && !G.weapons.includes("boomerang")) {
          G.weapons.push("boomerang");
          G.currentWeapon = "boomerang";
          updateWeaponUI();
        }
        if (c.key) G.items[c.key] = (G.items[c.key] || 0) + 1;
        if (Array.isArray(c.keys)) {
          for (const k of c.keys) {
            G.items[k] = (G.items[k] || 0) + 1;
          }
        }
        addFloater(c.x, c.y - 40, "たからばこ！", "#ffd76b");
        Sfx.play("chest");
        saveGame();
        Dialogue.open("たからばこ", [c.message, ...(c.lines || [])]);
        return;
      }
    }

    // とびら（アイテムが そろうと あく。まだなら ヒントを出す）
    for (const g of G.gates) {
      if (g.open) continue;
      if (g.defeatGroup && G.flags[g.defeatGroup] &&
          !G.enemies.some(e => e.spawnIf === g.defeatGroup && !G.defeated[e.id])) {
        G.flags[g.openIf] = true;
        for (const gate of G.gates) {
          if (gate.openIf === g.openIf) setGateOpen(gate, true);
        }
        addFloater(p.x, p.y - 60, "柵が 上がった！", "#ffe36b", 2.5);
        Sfx.play("solved");
        madeProgress();
        saveGame();
        return;
      }
      if (g.fence || g.defeatGroup || g.switchOnly) continue;
      const have = G.items[g.requireKey] || 0;
      if (have >= g.requireCount) {
        g.open = true;
        G.obstacles = G.obstacles.filter((o) => o.gateId !== g.id);
        addFloater(g.x, g.y - 30, "ひらいた！✨", "#ffe36b");
        Sfx.play("solved");
        Dialogue.open("とびら", g.openLines || ["とびらが ひらいた！"]);
        return;
      }
      const near = dist(p.x, p.y, g.x, g.y) < (g.r || 40) + 26;
      if (near && !g._inside) {
        g._inside = true;
        const lines = (g.lockedLines || ["かたく とじている…"]).map((s) =>
          s.replace("{have}", have).replace("{need}", g.requireCount)
        );
        Dialogue.open("とびら", lines);
        return;
      }
      if (!near) g._inside = false;
    }

    // とうじょうじんぶつ（ヒントをくれる）
    //   ★ちかづきすぎ ないと 話しかけない。NPCごとに r で かえられる
    for (const n of G.npcs) {
      if (n.roam || !condOk(n)) continue;
      const near = dist(p.x, p.y, n.x, n.y) < (n.r || NPC_TALK_R);
      if (near && !n._inside) {
        n._inside = true;
        G.talks[n.id] = (G.talks[n.id] || 0) + 1;
        Sfx.play("talk");
        Dialogue.open(n.name, pickLines(n), () => {
          applySet(n);
          saveGame();
        });
        return;
      }
      if (!near) n._inside = false;
    }

    // ★通ると 何かが おきる ばしょ（カットシーン・フラグ）
    for (const t of G.triggers) {
      if (t._done && t.once !== false) continue;
      if (!condOk(t)) continue;
      const near = t.width && t.height
        ? Math.abs(p.x - t.x) < t.width / 2 && Math.abs(p.y - t.y) < t.height / 2
        : dist(p.x, p.y, t.x, t.y) < (t.r || 50);
      if (near && !t._inside) {
        t._inside = true;
        t._done = true;
        applySet(t);
        saveGame();
        // ★ほめる（大きな もじ＋音）… 止めない
        if (t.praise) {
          addFloater(p.x, p.y - 70, t.praise, "#ffe36b");
          Sfx.play(t.sfx || "solved");
        }
        // ★つぶやき（小さな もじ）… 止めない ので テンポが 落ちない
        if (t.mutter) addFloater(p.x, p.y - 46, t.mutter, "#dff");
        if (t.cutscene) startCutscene(t.cutscene);
        else if (typeof t.action === "function") t.action(G, Sfx, Dialogue, stageTools);
        else if (t.lines) Dialogue.open(t.name || "", t.lines);
        return;
      }
      if (!near) t._inside = false;
    }

    // ★チェックポイント（やられた とき ここから)
    for (const c of G.checkpoints) {
      if (c._done) continue;
      if (dist(p.x, p.y, c.x, c.y) < (c.r || 50)) {
        c._done = true;
        madeProgress();
        G.respawn = { x: c.x, y: c.y };
        addFloater(c.x, c.y - 40, "ここから やりなおせるよ", "#9fd", 3.2);
        saveGame();
      }
    }

    // 出口（ボスをたおすと つかえる。requireBoss:false なら いつでも つかえる）
    if (G.exit) {
      const near = dist(p.x, p.y, G.exit.x, G.exit.y) < (G.exit.r || 40);
      if (near && exitReady() && !G.exit._done) {
        G.exit._done = true;
        applySet(G.exit);
        G.exit._goNext = true; // かいわが おわったら つぎの 面へ
        Dialogue.open("しゅつぐち", G.exit.lines || ["つぎの ステージへ！"]);
        return;
      }
    }
  }

  // ---- あいぼう（ねこ）※いない ときは 何も しない ----
  function updatePartner(dt) {
    const pt = G.partner;
    if (!pt) return;
    pt.bob += dt * 6;
    pt.wanderT += dt;

    if (pt.state === "hold") return;

    // つかれて休んでいる
    if (pt.state === "rest") {
      pt.restT -= dt;
      pt.hp = Math.min(pt.maxHp, pt.hp + pt.maxHp * dt * 0.5);
      followPlayer(pt, dt);
      if (pt.restT <= 0) {
        pt.hp = pt.maxHp;
        pt.state = "follow";
      }
      return;
    }

    // タップされた じめんへ 進む
    if (pt.state === "goto") {
      const d = dist(pt.x, pt.y, pt.gotoX, pt.gotoY);
      if (d < 12) {
        // 肉球の板だけは、もう一人が来るまでその場に待つ。
        pt.state = orderedToBoard(pt, G.cooperativeSwitch) ? "hold" : "follow";
        if (pt.state === "hold") Sfx.play("switch");
      } else {
        stepToward(pt, pt.gotoX, pt.gotoY, 240, dt, CAT_R, true);
      }
      return;
    }

    // 敵にむかって たたかう
    if (pt.state === "attack" && pt.target && pt.target.alive) {
      const e = pt.target;
      const d = dist(pt.x, pt.y, e.x, e.y);
      const range = 46;
      if (d > range) {
        // 障害物をよけて 敵へ近づく
        stepToward(pt, e.x, e.y, 230, dt, CAT_R, true);
      } else {
        pt.atkCd -= dt;
        if (pt.atkCd <= 0) {
          pt.atkCd = 0.7;
          const d2 = dist(pt.x, pt.y, e.x, e.y) || 1;
          hitEnemy(e, pt.attack, (e.x - pt.x) / d2, (e.y - pt.y) / d2);
        }
      }
      if (pt.hp <= 0) faint(pt);
      return;
    }

    // ふだん：しゅじんこうを 少しおくれて・少しはなれて おいかける
    if (pt.state !== "follow") pt.state = "follow";
    followPlayer(pt, dt);
  }

  function faint(pt) {
    pt.state = "rest";
    pt.restT = 3;
    pt.target = null;
    addFloater(pt.x, pt.y - 40, "つかれた…💤", "#9fd");
  }

  // ねこの おいかたり（おくれ・はなれ・ゆらぎ・止まると まわる）
  function followPlayer(pt, dt) {
    const p = G.player;

    if (p.moving) pt.idleT = 0;
    else pt.idleT += dt;

    let tx, ty;
    if (pt.idleT > 0.5) {
      // 主人公が 止まっているとき → まわりを ぐるぐる
      pt.orbitA += dt * (1.1 + Math.sin(pt.wanderT * 0.7) * 0.3);
      const r = 36 + Math.sin(pt.wanderT * 0.9) * 10;
      tx = p.x + Math.cos(pt.orbitA) * r;
      ty = p.y + Math.sin(pt.orbitA) * r * 0.7;
    } else {
      // うごいているとき → 通ったあとを 少しおくれて おいかける
      const idx = Math.max(0, p.trail.length - 16);
      const base = p.trail[idx] || p;
      const wx = Math.sin(pt.wanderT * 1.7) * 10 + Math.cos(pt.wanderT * 0.6) * 6;
      const wy = Math.cos(pt.wanderT * 1.3) * 10 + Math.sin(pt.wanderT * 0.8) * 6;
      tx = base.x + wx;
      ty = base.y + wy;
      // まわる角度を 今の位置に あわせておく（切りかわりを なめらかに）
      pt.orbitA = Math.atan2(pt.y - p.y, pt.x - p.x);
    }

    // 近いときは ゆっくり（自然なおくれ）、遠いときは 速く追いつく
    const dx = tx - pt.x,
      dy = ty - pt.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const deadzone = 6;
    if (d > deadzone) {
      const speed = Math.min(d * 4.2, 240);
      const step = Math.min(speed * dt, d);
      pt.x += (dx / d) * step;
      pt.y += (dy / d) * step;
      resolveObstacles(pt, CAT_R);
    }
  }

  // ---- てき ----
  function updateEnemies(dt) {
    const pt = G.partner;
    const p = G.player;
    for (const e of G.enemies) {
      if (!e.alive) continue;
      e.phase += dt * (e.phaseSpeed || 4);
      if (e.flashT > 0) e.flashT -= dt;
      if (e.touchCd > 0) e.touchCd -= dt;
      if (e.guardCueT > 0) e.guardCueT = Math.max(0, e.guardCueT - dt);
      if (e.armorBreakT > 0) e.armorBreakT = Math.max(0, e.armorBreakT - dt);
      e.attackedT += dt; // こうげきして から の 時間（ジャスト反げき用）

      // 斬られて うしろに さがる
      if (e.knockT > 0) {
        e.knockT -= dt;
        e.x += e.knockX * dt;
        e.y += e.knockY * dt;
        e.knockX *= 0.86;
        e.knockY *= 0.86;
        resolveObstacles(e, ENEMY_R);
        confineEnemy(e);
      }

      // 主人公との衝突・重なり防止およびバウンス
      const foeR = e.dummy ? 20 : (e.size ? e.size * 0.26 : ENEMY_R);
      const minD = PLAYER_R + foeR;
      let dx = p.x - e.x;
      let dy = p.y - e.y;
      let d = Math.hypot(dx, dy);

      if (d < minD) {
        if (d < 0.001) { dx = 0; dy = 1; d = 1; }
        const nx = dx / d;
        const ny = dy / d;
        const overlap = minD - d;

        if (e.dummy) {
          // かかしは固定：プレイヤーを押し戻す
          p.x += nx * overlap;
          p.y += ny * overlap;
          resolveObstacles(p, PLAYER_R);
        } else {
          // 通常敵：互いに押し合う
          p.x += nx * overlap * 0.55;
          p.y += ny * overlap * 0.55;
          e.x -= nx * overlap * 0.45;
          e.y -= ny * overlap * 0.45;
          resolveObstacles(e, ENEMY_R);
          resolveObstacles(p, PLAYER_R);
        }

        // バウンス（跳ね返りインパルス）
        const bounceSpeed = 240;
        if (p.knockT <= 0.06) {
          p.knockX = nx * bounceSpeed;
          p.knockY = ny * bounceSpeed;
          p.knockT = 0.22;
        }
        if (!e.dummy && e.knockT <= 0.06) {
          e.knockX = -nx * (bounceSpeed * 0.65);
          e.knockY = -ny * (bounceSpeed * 0.65);
          e.knockT = 0.20;
        }

        // 敵からのダメージ攻撃
        if (e.chargeState === "dizzy") e.touchCd = Math.max(e.touchCd, 0.2);
        if (!e.dummy && e.touchCd <= 0 && e.chargeState !== "dizzy") {
          e.touchCd = 0.9;
          e.attackedT = 0;
          G.lastFoe = e.id;
          damagePlayer(e.attack);
        } else {
          // ダメージを受けないバウンス時（無敵中・気絶中・かかしなど）のバウンス音
          if (p.invT <= 0 || p.invT > 0.85) {
            Sfx.play("bounce");
          }
        }
      }

      // かかしは これ以上 うごかない・こうげきしない
      if (e.dummy) continue;

      const engaged =
        !e.unstoppable && !!pt &&
        pt.state === "attack" &&
        pt.target === e &&
        dist(pt.x, pt.y, e.x, e.y) <= 52;

      if (engaged) {
        // せっきん戦：うごかず はんげき
        advanceWalk(e, dt, 0, 0);
        e.atkCd -= dt;
        if (e.atkCd <= 0) {
          e.atkCd = 1.0;
          pt.hp -= e.attack;
          addFloater(pt.x, pt.y - 38, "-" + e.attack, "#ff8f8f");
          if (pt.hp <= 0) faint(pt);
        }
      } else {
        const px = e.x,
          py = e.y;
        moveEnemy(e, dt, p);
        confineEnemy(e);
        // じっさいに うごいた 向きから むきと コマを きめる
        advanceWalk(e, dt, e.x - px, e.y - py);
      }

      // 弾を撃つタイプ（せっきん戦でも 撃つ）
      if (e.behavior === "shooter") updateShooter(e, dt, p);
    }

    // 敵同士の重なり防止（お互いに適度に離れて団子状態を防ぐ）
    for (let i = 0; i < G.enemies.length; i++) {
      const e1 = G.enemies[i];
      if (!e1.alive || e1.dummy) continue;
      for (let j = i + 1; j < G.enemies.length; j++) {
        const e2 = G.enemies[j];
        if (!e2.alive || e2.dummy) continue;
        const edx = e2.x - e1.x;
        const edy = e2.y - e1.y;
        const ed = Math.hypot(edx, edy);
        const minSep = ENEMY_R * 1.8;
        if (ed < minSep && ed > 0.001) {
          const push = (minSep - ed) * 0.35;
          const nx = edx / ed;
          const ny = edy / ed;
          e1.x -= nx * push;
          e1.y -= ny * push;
          e2.x += nx * push;
          e2.y += ny * push;
        }
      }
    }
  }

  function moveEnemy(e, dt, p) {
    if (e.behavior === "chase") {
      const d = dist(e.x, e.y, p.x, p.y);
      if (d < (e.sight || 240)) {
        // リイコを発見！追尾（個体ごとの位相による微小オフセットで一列重なりを防ぐ）
        const offsetAngle = Math.sin(e.phase) * 0.35;
        const cosO = Math.cos(offsetAngle),
          sinO = Math.sin(offsetAngle);
        const dx = p.x - e.x,
          dy = p.y - e.y;
        const tx = e.x + (dx * cosO - dy * sinO);
        const ty = e.y + (dx * sinO + dy * cosO);
        stepToward(e, tx, ty, e.speed || 50, dt, ENEMY_R, true);
      } else {
        // リイコが見えないときは、巣の周りを気まぐれにうろつく
        const dHome = dist(e.x, e.y, e.home.x, e.home.y);
        if (dHome > (e.sight || 240) * 0.75) {
          stepToward(e, e.home.x, e.home.y, (e.speed || 50) * 0.6, dt, ENEMY_R, true);
        } else {
          if (e.idleT > 0) {
            e.idleT -= dt;
            return;
          }
          e.wanderT = (e.wanderT || 0) - dt;
          const dTarget = dist(e.x, e.y, e.targetX || e.x, e.targetY || e.y);
          if (dTarget < 8 || e.wanderT <= 0) {
            e.idleT = 0.8 + Math.random() * 1.6;
            const angle = Math.random() * Math.PI * 2;
            const distR = 15 + Math.random() * 50;
            e.targetX = e.home.x + Math.cos(angle) * distR;
            e.targetY = e.home.y + Math.sin(angle) * distR;
            e.wanderT = 1.6 + Math.random() * 2.2;
            return;
          }
          stepToward(e, e.targetX, e.targetY, (e.wanderSpeed || e.speed || 50) * 0.5, dt, ENEMY_R, true);
        }
      }
    } else if (e.behavior === "patrol") {
      const r = e.patrolRange || 80;
      // 立ち止まって周りを見回す（気まぐれな停止）
      if (e.idleT > 0) {
        e.idleT -= dt;
        return;
      }
      e.wanderT = (e.wanderT || 0) - dt;
      const dTarget = dist(e.x, e.y, e.targetX || e.x, e.targetY || e.y);
      if (dTarget < 8 || e.wanderT <= 0) {
        // 目的地到達または時間切れ：立ち止まり、次のランダム目的地を決定
        e.idleT = 0.6 + Math.random() * 1.5;
        const angle = Math.random() * Math.PI * 2;
        const distR = 15 + Math.random() * Math.max(10, r - 15);
        e.targetX = e.home.x + Math.cos(angle) * distR;
        e.targetY = e.home.y + Math.sin(angle) * distR;
        e.wanderT = 1.8 + Math.random() * 2.4;
        return;
      }
      const moved = stepToward(e, e.targetX, e.targetY, e.wanderSpeed || e.speed || 35, dt, ENEMY_R, true);
      // 障害物に当たって進めない時は早めに次の目的地へ切り替え
      if (moved < 0.25 * (e.wanderSpeed || e.speed || 35) * dt) {
        e.wanderT -= dt * 2.5;
      }
    } else if (e.behavior === "shooter" && !e.damGuard) {
      const hx = e.home ? e.home.x : e.x;
      const hy = e.home ? e.home.y : e.y;
      const tx = hx + Math.sin((e.phase || 0) * 0.3) * 20;
      const ty = hy + Math.cos((e.phase || 0) * 0.3) * 20;
      stepToward(e, tx, ty, e.speed || 18, dt, ENEMY_R, false);
    } else if (e.behavior === "charge") {
      moveCharger(e, dt, p);
    } else if (e.behavior === "shield") {
      moveShieldEnemy(e, dt, p);
    }
  }

  // ---- 盾持ち敵（正面防御・背後から攻撃かブーメラン・ミィ連携で崩す）----
  function moveShieldEnemy(e, dt, p) {
    if (e.chargeState === "dizzy") {
      e.chargeT -= dt;
      if (e.chargeT <= 0) {
        e.chargeState = "wait";
      }
      return;
    }
    const d = dist(e.x, e.y, p.x, p.y);
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    // プレイヤーの方向を向く
    if (Math.abs(dx) > Math.abs(dy)) {
      e.dirX = dx > 0 ? 1 : -1;
      e.dirY = 0;
    } else {
      e.dirX = 0;
      e.dirY = dy > 0 ? 1 : -1;
    }
    if (d < (e.sight || 280) && d > 32) {
      stepToward(e, p.x, p.y, e.speed || 36, dt, ENEMY_R, true);
    }
  }

  function confineEnemy(e) {
    if (!e.arena) return;
    const { x, y, w, h } = e.arena;
    e.x = clamp(e.x, x, x + w);
    e.y = clamp(e.y, y, y + h);
  }

  // ---- 突進ネコ ----
  //   ためる → まっすぐ とつげき → かべに ぶつかって 目を まわす
  //   ★目を まわして いる あいだが チャンス（ダメージ 2ばい）
  function moveCharger(e, dt, p) {
    e.chargeT -= dt;

    if (e.chargeState === "wait") {
      // うろうろ しながら リイコを さがす（個別に気まぐれ徘徊）
      if (e.idleT > 0) {
        e.idleT -= dt;
      } else {
        e.wanderT = (e.wanderT || 0) - dt;
        const dTarget = dist(e.x, e.y, e.targetX || e.x, e.targetY || e.y);
        if (dTarget < 8 || e.wanderT <= 0) {
          e.idleT = 0.5 + Math.random() * 1.2;
          const angle = Math.random() * Math.PI * 2;
          const distR = 10 + Math.random() * 35;
          e.targetX = e.home.x + Math.cos(angle) * distR;
          e.targetY = e.home.y + Math.sin(angle) * distR;
          e.wanderT = 1.5 + Math.random() * 1.8;
        } else {
          stepToward(e, e.targetX, e.targetY, (e.speed || 60) * 0.4, dt, ENEMY_R, true);
        }
      }
      if (e.chargeT <= 0 && dist(e.x, e.y, p.x, p.y) < (e.sight || 260)) {
        e.chargeState = "windup";
        e.chargeT = e.windupSec || 0.8; // ためる 時間（よける ための ゆうよ）
      }
      return;
    }

    if (e.chargeState === "windup") {
      // その場で ぷるぷる。
      // ★ねらいを さだめるのは 前半だけ。後半は もう 向きを かえない。
      //   （さいごまで 追いかけると、どこへ にげても 当たって しまう）
      const aimUntil = (e.windupSec || 0.8) * (1 - (e.aimRatio == null ? 0.45 : e.aimRatio));
      if (e.chargeT > aimUntil) {
        const d = dist(e.x, e.y, p.x, p.y) || 1;
        e.dashX = (p.x - e.x) / d;
        e.dashY = (p.y - e.y) / d;
      }
      if (e.chargeT <= 0) {
        e.chargeState = "dash";
        e.chargeT = e.dashSec || 1.1;
        Sfx.play("dash");
      }
      return;
    }

    if (e.chargeState === "dash") {
      // まっすぐ 走る（よけない＝だから よけられる）
      const sp = e.dashSpeed || 300;
      const bx = e.x,
        by = e.y;
      e.x += e.dashX * sp * dt;
      e.y += e.dashY * sp * dt;
      resolveObstacles(e, ENEMY_R);
      confineEnemy(e);
      const moved = dist(e.x, e.y, bx, by);
      // かべに ぶつかった（思ったより すすめなかった）or 時間ぎれ
      const hitWall = moved < sp * dt * 0.5;
      if (hitWall || e.chargeT <= 0) {
        e.chargeState = "dizzy";
        e.chargeT = e.dizzySec || 1.8;
        const message = (hitWall && e.wallDizzyMessage) || e.dizzyMessage || "目が まわる…💫";
        addFloater(e.x, e.y - 40, message, "#9fd");
        Sfx.play("dizzy");
      }
      return;
    }

    // dizzy：うごかない。ここを たたく のが 正かい
    if (e.chargeT <= 0) {
      e.chargeState = "wait";
      e.chargeT = e.restSec || 1.2;
    }
  }

  function updateShooter(e, dt, p) {
    if (e.damGuard && (!G.boulders.some((b) => b.pushed) || G.boulders.some((b) => b.countdown != null))) {
      e.chargingBarrage = false;
      return;
    }
    if (e.barrageCd == null) e.barrageCd = e.barrageDelay ?? 3.5; // 初回の大技までの時間
    e.shootCd -= dt;
    e.barrageCd -= dt;

    const d = dist(e.x, e.y, p.x, p.y);
    const range = e.shootRange || e.sight || 360;

    // 大技（溜め猛烈投石）の予備動作中
    if (e.chargingBarrage) {
      e.chargeT -= dt;
      e.flashT = 0.1; // 体が赤く点滅
      if (Math.random() < 0.25) {
        addFloater(e.x + (Math.random() - 0.5) * 16, e.y - 28, "💢", "#ff4444", 0.3);
      }
      if (e.chargeT <= 0) {
        // 溜め完了！よけられないくらいたくさんの石を一斉発射！
        e.chargingBarrage = false;
        e.barrageCd = e.damGuard ? 5.4 : 7.0 + Math.random() * 2.0;
        e.shootCd = 2.2;
        addFloater(e.x, e.y - 35, e.damGuard ? "それっ！" : "ウキーーーッ！！💥", "#ff2200", 1.0);
        Sfx.play("dash");

        const dx = p.x - e.x,
          dy = p.y - e.y;
        const baseAngle = Math.atan2(dy, dx);
        const sp = (e.bulletSpeed || 150) * 1.15;

        // 扇状に7発の石を一斉発射
        const count = 7;
        const spread = 0.85; // 扇状に広がる
        for (let i = 0; i < count; i++) {
          const a = baseAngle - spread / 2 + (spread / (count - 1)) * i;
          G.bullets.push({
            x: e.x,
            y: e.y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            dmg: e.bulletDamage || 1,
            kind: "normal",
            sprite: e.bulletSprite || "🪨",
            color: "#ff8800",
            r: e.bulletR || 8,
            life: 3.5,
          });
        }
      }
      return;
    }

    // 投石敵が射程内にリイコを捉え、クールダウン完了で溜め開始！
    const isStoneThrower = e.bulletSprite === "🪨" || (e.id && e.id.includes("thrower"));
    if (isStoneThrower && d < range && e.barrageCd <= 0) {
      e.chargingBarrage = true;
      e.chargeT = e.damGuard ? 1.8 : 4.0;
      addFloater(e.x, e.y - 35, "⚠️ 力をためている…！", "#ffaa00", 2.0);
      Sfx.play("hurt");

      // ベルが「爆弾岩の陰に隠れて！」と叫ぶ！
      if (G.fairy) {
        G.fairy.say = "爆弾岩の陰に隠れて！";
        G.fairy.sayT = 4.2;
        G.fairy.talkCd = Math.max(G.fairy.talkCd, G.fairy.sayT);
      }
      addFloater(p.x, p.y - 45, "ベル「爆弾岩の陰に隠れて！」", "#5affaa", 3.0);
      return;
    }

    // 通常の投石攻撃
    if (!e.damGuard && d < range && e.shootCd <= 0) {
      e.shootCd = e.shootInterval || 1.8;
      const dx = p.x - e.x,
        dy = p.y - e.y;
      const dd = Math.sqrt(dx * dx + dy * dy) || 1;
      const sp = e.bulletSpeed || 140;
      const isSpider = e.walkKey === "spider" || e.sprite === "🕷️";
      G.bullets.push({
        x: e.x,
        y: e.y,
        vx: (dx / dd) * sp,
        vy: (dy / dd) * sp,
        dmg: e.bulletDamage || 1,
        kind: isSpider ? "web" : (e.bulletKind || "normal"),
        hitPlayerWithPartner: e.bulletHitsPlayer,
        sourceId: e.id,
        sprite: isSpider ? "🕸️" : e.bulletSprite,
        color: e.bulletColor || "#ff5a5a",
        r: e.bulletR || 7,
        life: 4,
      });
      if (isSpider) Sfx.play("dash");
    }
  }

  function defeatEnemy(e) {
    e.alive = false;
    if (e.remember) G.defeated[e.id] = true; // remember:true の てきは 生きかえらない
    madeProgress();
    applySet(e);
    if (e.spawnIf && e.remember) saveGame();
    addFloater(e.x, e.y - 30, "たおした！✨", "#ffe36b");
    Sfx.play("defeat");
    if (G.partner) {
      G.partner.target = null;
      G.partner.state = "follow";
    }

    if (e.id === "boss") {
      G.bossDefeated = true;
      setTimeout(() => {
        Dialogue.open("しま", [
          "ボスネコを たおした！",
          "うえに 光る とびらが あらわれた…",
          "ちかづくと つぎの ステージへ いけそうだ！🎉",
        ]);
      }, 500);
    }
  }

  // ---- 弾 ----
  function updateBullets(dt) {
    const pt = G.partner;
    const p = G.player;
    for (const b of G.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;

      // 岩の陰にいるときは、リイコに当たる前に岩で受け止める。
      const cover = G.boulders.find((rock) =>
        rock.active && dist(b.x, b.y, rock.x, rock.y) < (rock.r || 28) + (b.r || 7));
      if (cover) {
        b.life = 0;
        Sfx.play("hit");
        addFloater(b.x, b.y - 8, "💥", "#ffcc00", 0.25);
        continue;
      }

      // あいぼうに当たる
      if (pt && pt.state !== "rest" && dist(b.x, b.y, pt.x, pt.y) < CAT_R + 8) {
        pt.hp -= b.dmg;
        addFloater(pt.x, pt.y - 38, "-" + b.dmg, "#ff8f8f");
        b.life = 0;
        if (pt.hp <= 0) faint(pt);
        continue;
      }
      // 魔王の弾は、あいぼうがいてもリイコに当たる。
      if (p && (b.hitPlayerWithPartner || !pt || pt.state === "rest") &&
          p.invT <= 0 && G.downT <= 0 && dist(b.x, b.y, p.x, p.y) < PLAYER_R + 6) {
        b.life = 0;
        if (b.hitPlayerWithPartner) G.lastFoe = b.sourceId;
        damagePlayer(b.dmg || 1);
        continue;
      }
      // 障害物に当たったら 消える
      for (const o of G.obstacles) {
        if (dist(b.x, b.y, o.x, o.y) < o.r) {
          b.life = 0;
          break;
        }
      }
    }
    G.bullets = G.bullets.filter(
      (b) =>
        b.life > 0 &&
        b.x > -20 &&
        b.y > -20 &&
        b.x < G.world.width + 20 &&
        b.y < G.world.height + 20
    );
  }

  // ---- 押せる岩・爆弾岩（2面ギミック）----
  let boulderSoundCd = 0;
  function updateBoulders(dt) {
    if (!G.boulders || !G.boulders.length) return;
    const p = G.player;
    if (!p) return;
    if (boulderSoundCd > 0) boulderSoundCd -= dt;

    const footOffset = 44 * 0.28;
    const fx = p.x;
    const fy = p.y + footOffset;

    for (const b of G.boulders) {
      if (!b.active) continue;

      // カウントダウン処理（５，４，３，２，１）
      if (b.countdown != null) {
        b.countdown -= dt;
        const curInt = Math.ceil(b.countdown);
        if (curInt > 0 && curInt !== b.lastCountInt) {
          b.lastCountInt = curInt;
          if (G.fairy) {
            G.fairy.say = curInt + "！";
            G.fairy.sayT = 0.95;
          }
          addFloater(b.x, b.y - 45, curInt + "！", "#ff3333", 0.9);
          Sfx.play("step");
        }
        if (b.countdown <= 0) {
          b.countdown = null;
          executeDamExplosion(b);
          break;
        }
      }

      const br = b.r || 28;
      const minDist = br + PLAYER_R;
      const dx = b.x - fx;
      const dy = b.y - fy;
      const d = Math.hypot(dx, dy);

      if (d < minDist) {
        // プレイヤーから岩への方向
        const nx = dx / (d || 1);
        const ny = dy / (d || 1);

        // プレイヤーの進行方向（p.dirX, p.dirY）と、岩への方向の内積
        // 正なら「岩に向かって進んでいる＝後ろから押している」
        const pushAlignment = p.dirX * nx + p.dirY * ny;
        const isMoving = p.moving || G.keys["ArrowUp"] || G.keys["ArrowDown"] || G.keys["ArrowLeft"] || G.keys["ArrowRight"] ||
          (G.stick && (Math.abs(G.stick.x) > 0.1 || Math.abs(G.stick.y) > 0.1));

        const pushing = pushAlignment > 0.45 && isMoving && b.countdown == null;
        if (pushing) {
          const pushSpeed = p.speed * 0.65;
          const pushStep = pushSpeed * dt;
          // 接触位置が少しずれても、岩は押した入力の向きに進む。
          const nextBx = b.x + p.dirX * pushStep;
          const nextBy = b.y + p.dirY * pushStep;

          // 岩が他の障害物（壁や木）とぶつかるかチェック
          let blocked = G.boulders.some((other) => other !== b && other.active &&
            dist(nextBx, nextBy, other.x, other.y) < br + (other.r || 28));
          for (const o of G.obstacles) {
            if (o.dam) continue; // せき止め石には接近して接触させる
            const ox = o.x;
            const oy = o.y + (o.r ? o.r * 0.2 : 0);
            const or = o.r || 24;
            if (Math.hypot(nextBx - ox, nextBy - oy) < br + or) {
              blocked = true;
              break;
            }
          }

          if (nextBx < br + 20 || nextBx > G.world.width - br - 20 || nextBy < br + 20 || nextBy > G.world.height - br - 20) {
            blocked = true;
          }
          if (typeof MapData !== "undefined" && !MapData.isPassable(G.world, nextBx, nextBy)) blocked = true;

          if (!blocked) {
            b.x = nextBx;
            b.y = nextBy;
            b.pushed = true;
            if (boulderSoundCd <= 0) {
              boulderSoundCd = 0.28;
              Sfx.play("step");
              addFloater(b.x + (Math.random() - 0.5) * 16, b.y + br * 0.5, "💨", "#e0d5c0", 0.35);
            }
          }
        }

        // プレイヤー自身のめり込み防止押し戻し
        const overlap = minDist - d;
        if (pushing) {
          p.x -= p.dirX * overlap / pushAlignment;
          p.y -= p.dirY * overlap / pushAlignment;
        } else {
          p.x -= nx * overlap;
          p.y -= ny * overlap;
        }
      }

      // せき止め巨石（ダム）に到達したかチェック
      checkDamDestruction(b);
    }
  }

  // せき止め巨石（ダム）への到達検知
  function checkDamDestruction(bld) {
    if (G.flags["riverFlowing"] || G.boulders.some((b) => b.countdown != null)) return;
    const damList = (G.obstacles || []).filter((o) => o.dam);
    if (!damList.length) return;

    // ダムのいずれかの巨石に接触
    const nearDam = damList.some((d) => Math.hypot(bld.x - d.x, bld.y - d.y) < (bld.r || 28) + (d.r || 30) + 16);
    if (nearDam) {
      bld.countdown = 5.0;
      bld.lastCountInt = 5;

      // ① ベルが「爆発させるから遠くに逃げて！」と言う
      if (G.fairy) {
        G.fairy.say = "爆発させるから遠くに逃げて！";
        G.fairy.sayT = 3.5;
        G.fairy.talkCd = Math.max(G.fairy.talkCd, bld.countdown);
      }
      addFloater(bld.x, bld.y - 50, "ベル「爆発させるから遠くに逃げて！」💥", "#ff3333", 3.0);
      Sfx.play("hurt");
    }
  }

  // ② 爆発処理（爆弾岩、次いで石が爆発。触れると5ダメージ）
  function executeDamExplosion(bld) {
    G.shake = 45; // 画面大揺れ
    Sfx.play("defeat");

    // 爆弾岩が大爆発！
    addFloater(bld.x, bld.y - 30, "ドッカーーーーーン！！💥💥💥", "#ff2200", 2.2);
    addFloater(bld.x, bld.y, "🔥", "#ff8800", 1.8);

    // 次いでせき止め石群（ダム）が連鎖爆発
    const dams = (G.obstacles || []).filter((o) => o.dam);
    dams.forEach((d, idx) => {
      setTimeout(() => {
        addFloater(d.x, d.y - 20, "💥", "#ffaa00", 1.2);
        Sfx.play("hit");
      }, idx * 60);
    });

    // 爆風範囲内に主人公がいると「5ダメージ」！
    const p = G.player;
    if (p) {
      const distToBlast = Math.hypot(p.x - bld.x, p.y - bld.y);
      if (distToBlast < 160) {
        p.invT = 0; // 爆発直撃時は無敵を貫通
        damagePlayer(5);
        addFloater(p.x, p.y - 45, "爆風に巻き込まれた！！💥 -5", "#ff0000", 2.5);
      }
    }

    // せき止め巨石を障害物から全撤去
    G.obstacles = G.obstacles.filter((o) => !o.dam);
    G.boulders = [];
    G.bullets = [];
    for (const e of G.enemies) {
      if (!e.alive || !e.damGuard) continue;
      const dx = e.x - bld.x, dy = e.y - bld.y;
      const d = Math.hypot(dx, dy) || 1;
      defeatEnemy(e);
      G.floaters.push({
        x: e.x, y: e.y, enemy: e, vx: dx / d * 270, vy: dy / d * 195, life: 0.75, maxLife: 0.75,
      });
    }

    // 川の復活！
    G.flags["riverFlowing"] = true;
    if (G.world && G.world.areas) G.world.areas = riverTerrain(G.world.areas, true);
    if (G.downT <= 0) moveToDryRiverCheckpoint();
    invalidateAreaChunks();
    madeProgress();
    saveGame();

    // 爆風でたおれたときも、復帰してからペンタの場面を見せる。
    if (G.downT > 0) {
      G.riverAfterRespawn = { x: bld.x, y: bld.y };
    } else {
      const world = G.world;
      setTimeout(() => {
        if (G.running && G.world === world) startRiverCutscene(bld.x, bld.y);
      }, 700);
    }
  }

  // ---- ③ 水流カメラ追跡＆ペンギン流されカットシーン ----
  function startRiverCutscene(startX, startY) {
    const penguin = (G.npcs || []).find((n) => n.id === "s2_penguin");
    const penguinY = penguin ? penguin.y : 2550;
    const penguinX = penguin ? penguin.x : 1100;

    const waypoints = [
      { x: startX || 1280, y: startY || 1350 },
      { x: 1100, y: 1750 },
      { x: 1100, y: 2160 }, // 滝2
      { x: 1100, y: 2400 }, // 橋
      { x: penguinX, y: penguinY }, // ペンギンのオアシス
    ];

    G.riverCutscene = {
      active: true,
      waypoints: waypoints,
      wpIdx: 0,
      t: 0,
      camX: waypoints[0].x,
      camY: waypoints[0].y,
      camTarget: { x: waypoints[0].x, y: waypoints[0].y },
      splashes: [],
      penguin: penguin,
      penguinOrigY: penguinY,
      penguinOrigX: penguinX,
      penguinAngle: 0,
      phase: "flow", // "flow" | "penguin" | "thanks" | "return"
    };

    addFloater(waypoints[0].x, waypoints[0].y - 40, "ザーーーッ！！🌊🌊🌊", "#4da6ff", 2.5);
    Sfx.play("dash");
  }

  function updateRiverCutscene(dt) {
    const rc = G.riverCutscene;
    if (!rc || !rc.active) return;
    rc.t += dt;

    // 水しぶき・水泡パーティクルの生成
    if ((rc.phase === "flow" || rc.phase === "penguin") && Math.random() < 0.85) {
      rc.splashes.push({
        x: rc.camTarget.x + (Math.random() - 0.5) * 120,
        y: rc.camTarget.y + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 60,
        vy: 40 + Math.random() * 80,
        r: 6 + Math.random() * 12,
        life: 0.6 + Math.random() * 0.4,
        maxLife: 1.0,
      });
    }

    for (const sp of rc.splashes) {
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
    }
    rc.splashes = rc.splashes.filter((sp) => sp.life > 0);

    if (rc.phase === "flow") {
      const curWp = rc.waypoints[rc.wpIdx];
      const nextWp = rc.waypoints[rc.wpIdx + 1];

      if (nextWp) {
        const dx = nextWp.x - rc.camX;
        const dy = nextWp.y - rc.camY;
        const d = Math.hypot(dx, dy);
        const flowSpeed = 460;
        const step = Math.min(d, flowSpeed * dt);
        if (d > 0.1) {
          rc.camX += (dx / d) * step;
          rc.camY += (dy / d) * step;
        }
        if (d < 18) {
          rc.wpIdx++;
          if (rc.wpIdx === 2) {
            addFloater(rc.camX, rc.camY - 30, "ドザーーッ！滝を 落下！🌊", "#38b6ff", 1.8);
            Sfx.play("dash");
          } else if (rc.wpIdx === 3) {
            addFloater(rc.camX, rc.camY - 20, "橋の 下を つうか！🌉", "#5cdb95", 1.5);
          }
        }
      } else {
        rc.phase = "penguin";
        rc.t = 0;
        if (rc.penguin) {
          addFloater(rc.penguin.x, rc.penguin.y - 50, "ペンギン「わわわーっ！ 流される〜〜！💦💦」", "#38b6ff", 2.5);
          Sfx.play("defeat");
        }
      }
      rc.camTarget.x = rc.camX;
      rc.camTarget.y = rc.camY;
      return;
    }

    if (rc.phase === "penguin") {
      if (rc.penguin) {
        const { penguinOrigX: x, penguinOrigY: y } = rc;
        const landing = rc.penguin.riverDriftTo || { x, y: y + 185 };
        const t = Math.min(1, rc.t / 2.2);
        rc.penguinAngle = rc.t * 9;
        rc.penguin.x = x + (landing.x - x) * Math.min(1, t * 1.7) + Math.sin(t * 12) * 10 * (1 - t);
        rc.penguin.y = y + (landing.y - y) * t;
        rc.camTarget.x = rc.penguin.x;
        rc.camTarget.y = rc.penguin.y;
      }
      if (rc.t > 2.2) {
        rc.phase = "thanks";
        rc.t = 0;
        if (rc.penguin) {
          rc.penguinAngle = 0;
          addFloater(rc.penguin.x, rc.penguin.y - 45, "リコ、ありがとう！", "#ffe36b", 2.4);
          Sfx.play("step");
        }
        if (G.fairy) {
          G.fairy.say = "やったわ！ 川に水が戻ったわね！";
          G.fairy.sayT = 3.0;
        }
      }
      return;
    }

    if (rc.phase === "thanks") {
      if (rc.t >= 2.1) {
        rc.phase = "return";
        rc.t = 0;
      }
      return;
    }

    if (rc.phase === "return") {
      const p = G.player;
      const dx = p.x - rc.camTarget.x;
      const dy = p.y - rc.camTarget.y;
      const d = Math.hypot(dx, dy);
      if (d > 20 && rc.t < 2.0) {
        rc.camTarget.x += dx * 0.08;
        rc.camTarget.y += dy * 0.08;
      } else {
        rc.active = false;
        G.riverCutscene = null;
        Dialogue.open("ベル", [
          "やったわ！ 見なさいよ、この 威力！",
          "これで 川に 水が 戻ったわね！",
          "湖の 水が へって、西がわに 道が 見えるわ。広場から 石の 門へ 行けそうよ！"
        ]);
      }
    }
  }

  // 水流カットシーンの描画（水しぶき・波紋・ペンギンの流され回転）
  function drawRiverCutscene(ox, oy) {
    const rc = G.riverCutscene;
    if (!rc || !rc.active) return;

    // 白い水しぶきと波紋
    for (const sp of rc.splashes) {
      const alpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.85})`;
      ctx.beginPath();
      ctx.arc(sp.x + ox, sp.y + oy, sp.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(130, 215, 255, ${alpha * 0.65})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sp.x + ox, sp.y + oy, sp.r * 1.4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // ペンギンが回転して流される描画（ペンギン広場到達時）
    if (rc.phase === "penguin" && rc.penguin) {
      const px = rc.penguin.x + ox;
      const py = rc.penguin.y + oy;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(rc.penguinAngle);
      if (!drawWalker(rc.penguin, 0, 0, 0)) {
        ctx.fillStyle = "#000";
        ctx.font = "48px system-ui, 'Segoe UI Emoji', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(rc.penguin.sprite || "🐧", 0, 0);
      }
      ctx.restore();

      // あわわの汗しずくエフェクト
      if (Math.random() < 0.6) {
        ctx.fillStyle = "#4da6ff";
        ctx.font = "24px system-ui, sans-serif";
        ctx.fillText("💦", px + (Math.random() - 0.5) * 36, py - 30 + (Math.random() - 0.5) * 16);
      }
    }
  }

  function updateFloaters(dt) {
    for (const f of G.floaters) {
      if (!f.enemy) f.y -= 18 * dt; // 文字が読めるようゆっくり浮かび上がる
      f.life -= dt;
    }
    G.floaters = G.floaters.filter((f) => f.life > 0);
  }

  function updateCamera() {
    const p = G.player;
    const look = cutCamTarget();
    const fx = look ? look.x : p.x;
    const fy = look ? look.y : p.y;
    let cx = fx - viewW / 2;
    let cy = fy - viewH / 2;
    // ★カットシーンの ときは 世界の そとまで カメラを 出せる
    //   （しろは 世界の いちばん 上に あるので、そうしないと 見せ場に ならない）
    if (!look) {
      if (G.world.width > viewW) cx = clamp(cx, 0, G.world.width - viewW);
      else cx = (G.world.width - viewW) / 2;
      if (G.world.height > viewH) cy = clamp(cy, 0, G.world.height - viewH);
      else cy = (G.world.height - viewH) / 2;
      G.cam.x = cx;
      G.cam.y = cy;
    } else {
      // カットシーンでは すこしずつ 近づく（ぱっと 飛ばない）
      G.cam.x += (cx - G.cam.x) * 0.06;
      G.cam.y += (cy - G.cam.y) * 0.06;
    }
  }

  // 北の空を地面と木立の間に重ねる。カメラが地図の端を越えても、地面の境目は見せない。
  function drawCastleSky(ox, oy) {
    const bottom = oy + 198;
    if (G.stageId !== "stage1" || !G.cut || bottom <= 0) return;

    ctx.save();
    const sky = ctx.createLinearGradient(0, oy - 132, 0, bottom);
    sky.addColorStop(0, "#709cb4");
    sky.addColorStop(0.62, "#afc9d6");
    sky.addColorStop(0.82, "#c9d9d9");
    sky.addColorStop(1, "rgba(201, 217, 217, 0)");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, viewW, bottom);

    const cloud = typeof Assets !== "undefined" && Assets.image("cloud-small");
    if (cloud) {
      ctx.globalAlpha = 0.48;
      ctx.drawImage(cloud, ox + 1455, oy - 88, 84, 58);
      ctx.drawImage(cloud, ox + 1890, oy - 67, 64, 45);
    }
    ctx.restore();
  }

  // ---- びょうが ----
  function draw() {
    // ★画面の ゆれ（当たった とき・ダメージを うけた とき）
    let sx = 0,
      sy = 0;
    if (G.shake > 0) {
      const t = G.shake;
      sx = Math.sin(t * 3.1) * t * 0.5;
      sy = Math.cos(t * 2.3) * t * 0.5;
    }
    const ox = -G.cam.x + sx,
      oy = -G.cam.y + sy;

    // 背景の地面（テクスチャをワールド座標に固定して敷き詰める）
    ctx.save();
    ctx.translate(ox, oy);
    if (naturalGroundEnabled()) {
      // しぜん地面: 背景もチャンクに含まれる。未生成チャンクの保険に単色だけ敷く
      ctx.fillStyle = G.world.ground || "#4e7a44";
    } else {
      ctx.fillStyle = (typeof Assets !== "undefined" && Assets.getGroundPattern)
        ? Assets.getGroundPattern(ctx, G.world.ground, G.world.ground || "#4e7a44")
        : (G.world.ground || "#8fca7a");
    }
    ctx.fillRect(-ox, -oy, viewW, viewH);
    ctx.restore();

    drawAreas(ox, oy); // あるける じめん（マップ作成ツールで ぬった ところ）
    if (G.drawStageGround) {
      ctx.save();
      ctx.translate(ox, oy);
      G.drawStageGround(ctx, G);
      ctx.restore();
    }
    drawCastleSky(ox, oy);
    drawGrid();

    // 画面の外にあるものは えがかない（木がたくさんあっても かるく動く）
    const onScreen = (x, y, m) =>
      x + ox > -m && x + ox < viewW + m && y + oy > -m && y + oy < viewH + m;

    // 立体物（木・岩・家・宝箱・扉・NPC・敵・プレイヤー等）：
    //   ★足元のY座標（baseY）でソートして描画することで、木の後ろに回ると自然に隠れ、
    //   手前に来ると手前に表示される（2.5D深度ソート）
    const renderables = [];

    // かざり（ぶつからない）。
    //   地面のかざり（草・花・小石など）は足元の下に描画。
    //   木・葉のパーツ（tree-canopyなど）は立体物（renderables）として足元Yでソートし、
    //   キャラクターが木の下を通ると自然に隠れるようにする。
    for (const d of G.decorations) {
      const def = Assets.def(d.sprite);
      const isTree = def && (def.group === "tree" || (def.id && (def.id.startsWith("tree") || def.id.startsWith("fir"))));
      const ds = d.size || (def && def.size) || 30;

      if (!onScreen(d.x, d.y, 60)) continue;

      if (isTree) {
        // すり抜けられる木・葉のアーチ（キャラクターを隠す）
        renderables.push({
          baseY: d.y + ds * 0.45,
          draw: () => {
            Assets.drawDeco(ctx, d.sprite, d.x + ox, d.y + oy, ds);
          },
        });
      } else {
        // 地面のかざり（草・花・小石など）
        Assets.drawDeco(ctx, d.sprite, d.x + ox, d.y + oy, ds);
      }
    }

    // しょうがいぶつ（かげ＋絵）
    const isRiverFlowing = !!G.flags["riverFlowing"];
    for (const o of G.obstacles) {
      if (o.collisionOnly || !onScreen(o.x, o.y, o.riverDrop ? 110 : 60)) continue;

      if (o.rail) {
        const y = o.y + o.r * 0.2;
        renderables.push({
          baseY: y + o.rail.y / 2,
          draw: () => drawFenceRail(o.x + ox, y + oy, o.rail),
        });
        continue;
      }

      if (o.riverDrop) {
        renderables.push({
          baseY: o.y + o.r * 0.55,
          draw: () => Assets.drawRiverDrop(ctx, o.x + ox, o.y + oy, isRiverFlowing),
        });
        continue;
      }

      // 滝の枯れ・流水の連動
      let sprite = o.sprite;
      if (!isRiverFlowing) {
        if (sprite === "waterfall") {
          sprite = "waterfall-dry"; // 川が枯れている時は水のない乾いた段差崖
        } else if (sprite === "waterfall-basin") {
          continue; // 川が枯れている時は滝壺の白泡は出ない
        }
      }

      renderables.push({
        baseY: o.y + (o.r ? o.r * 0.55 : 0),
        draw: () => {
          // 滝パーツはグラフィック自体に崖や水流の陰影があるため丸い影は描かない
          if (o.r && !sprite.startsWith("waterfall")) {
            ctx.fillStyle = "rgba(0,0,0,0.12)";
            ctx.beginPath();
            ctx.ellipse(o.x + ox, o.y + oy + o.r * 0.5, o.r, o.r * 0.4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#000"; // かげの うすい色を もどす
          }
          Assets.drawPart(ctx, sprite, o.x + ox, o.y + oy, o.r);
        },
      });
    }

    // 押せる岩（爆弾岩）
    for (const b of G.boulders || []) {
      if (!b.active || !onScreen(b.x, b.y, 60)) continue;
      renderables.push({
        baseY: b.y + (b.r ? b.r * 0.55 : 14),
        draw: () => {
          ctx.globalAlpha = 1;
          // カウントダウン中の小刻みな振動
          const shakeX = b.countdown != null ? (Math.random() - 0.5) * 6 : 0;
          const shakeY = b.countdown != null ? (Math.random() - 0.5) * 6 : 0;
          const bx = b.x + ox + shakeX;
          const by = b.y + oy + shakeY;

          // 接地影
          ctx.fillStyle = "rgba(0,0,0,0.25)";
          ctx.beginPath();
          ctx.ellipse(bx, by + (b.r || 28) * 0.5, (b.r || 28) * 1.1, (b.r || 28) * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();

          // 爆弾岩（💣）不透明描画
          ctx.fillStyle = "#000";
          ctx.globalAlpha = 1;
          drawSprite(b.sprite || "💣", bx, by, b.size || 58);

          // 導火線の火花エフェクト（カウントダウン中は激しく火花が散る）
          const sparkChance = b.countdown != null ? 0.95 : 0.4;
          if (Math.random() < sparkChance) {
            const sparkColors = ["#ffcc00", "#ff6600", "#ff3300", "#ffffff"];
            const spCount = b.countdown != null ? 5 : 1;
            for (let s = 0; s < spCount; s++) {
              ctx.fillStyle = sparkColors[Math.floor(Math.random() * sparkColors.length)];
              ctx.fillRect(
                bx + 6 + (Math.random() - 0.5) * (b.countdown != null ? 18 : 8),
                by - 20 + (Math.random() - 0.5) * (b.countdown != null ? 16 : 4),
                b.countdown != null ? 4 : 2.5,
                b.countdown != null ? 4 : 2.5
              );
            }
          }

          // カウントダウン中の巨大数字表示
          if (b.countdown != null && b.countdown > 0) {
            const num = Math.ceil(b.countdown);
            ctx.fillStyle = "#ff2222";
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 4;
            ctx.font = "bold 38px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.strokeText(String(num), bx, by - 42);
            ctx.fillText(String(num), bx, by - 42);
          }
        },
      });
    }

    for (const c of G.chests) {
      if (!onScreen(c.x, c.y, 60)) continue;
      renderables.push({
        baseY: c.y + 14,
        draw: () => {
          const sprite = c.opened ? c.openSprite : c.closedSprite;
          if (!Assets.drawGrounded(ctx, sprite, c.x + ox, c.y + oy + 14, 64)) {
            drawSprite(c.opened ? "📭" : "🎁", c.x + ox, c.y + oy, 34);
          }
        },
      });
    }

    // とびら
    for (const g of G.gates) {
      if (g.fence || g.customDraw || (g.open && g.hideWhenOpen)) continue;
      if (!onScreen(g.x, g.y, 60)) continue;
      renderables.push({
        baseY: g.y + 18,
        draw: () => {
          drawSprite("🚪", g.x + ox, g.y + oy, 42);
          if (!g.open) drawSprite("🔒", g.x + ox, g.y + oy - 30, 22);
        },
      });
    }

    // 出口（つぎのステージへ。ボスをたおすと 光る）
    const exit = G.exit;
    const arch = exit && exit.arch;
    if (arch && onScreen(arch.x, arch.y, arch.width)) {
      renderables.push({
        baseY: arch.y,
        draw: () => {
          const x = arch.x + ox, y = arch.y + oy;
          const height = Assets.drawGrounded(ctx, arch.sprite, x, y, arch.width);
          if (!height) drawSprite("🚪", x, y - 24, 48);
          drawNameTag(exit.label || "つぎのステージへ", x, y - (height || 54) - 12);
        },
      });
    } else if (exit && !arch && onScreen(exit.x, exit.y, 60)) {
      renderables.push({
        baseY: exit.y + 20,
        draw: () => {
          ctx.globalAlpha = exitReady() ? 1 : 0.4;
          drawSprite("⛩️", exit.x + ox, exit.y + oy, 48);
          ctx.globalAlpha = 1;
          drawNameTag(exit.label || "つぎのステージへ", exit.x + ox, exit.y + oy - 36);
        },
      });
    }

    for (const n of G.npcs) {
      if (!condOk(n)) continue;
      if (!onScreen(n.x, n.y, 80)) continue;
      renderables.push({
        baseY: n.y + (n.size ? n.size * 0.44 : 18),
        draw: () => {
          if (n.id === "s2n1" || (n.sprite === "🕸️" && n.set === "pikaJoined")) {
            drawTrappedBelle(n, ox, oy);
          } else {
            if (!drawWalker(n, n.x + ox, n.y + oy, 0)) {
              drawSprite(n.sprite, n.x + ox, n.y + oy, 38);
            }
            if (n.name) drawNameTag(n.name, n.x + ox, n.y + oy - 34);
          }
        },
      });
    }

    // カットシーンに だけ 出る 人
    for (const a of G.actors) {
      if (!onScreen(a.x, a.y, 60)) continue;
      renderables.push({
        baseY: a.y + (a.size ? a.size * 0.44 : 20),
        draw: () => {
          if (!drawWalker(a, a.x + ox, a.y + oy, 0)) drawSprite(a.sprite, a.x + ox, a.y + oy, a.size || 44);
          if (a.name) drawNameTag(a.name, a.x + ox, a.y + oy - (a.size || 44) * 0.6);
        },
      });
    }

    for (const e of G.enemies) {
      if (!e.alive) continue;
      renderables.push({
        baseY: e.y + (e.dummy ? 24 : 16),
        draw: () => {
          const isFloating = e.walkKey === "bat" || e.sprite === "🦇" || e.floating;
          const bob = isFloating ? Math.sin(e.phase * 3.6) * 5 - 12 : Math.sin(e.phase) * 3;
          let ex = e.x,
            ey = e.y;
          if (isFloating) {
            ctx.fillStyle = "rgba(0,0,0,0.18)";
            ctx.beginPath();
            ctx.ellipse(ex + ox, ey + oy + 10, 16, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#000";
          }
          // 斬られた しゅんかん 白く 光る
          if (e.flashT > 0) {
            ctx.fillStyle = "rgba(255,255,255,0.85)";
            ctx.beginPath();
            ctx.arc(ex + ox, ey + oy + bob, 24, 0, Math.PI * 2);
            ctx.fill();
          }
          // ★突進：いま 何を して いるか 見て わかるように する
          if (e.behavior === "charge" && e.chargeState === "windup") {
            ex += Math.sin(e.phase * 9) * 4; // ぷるぷる ためて いる
          }
          let top = 32;
          if (e.dummy && e.walk) {
            e.frame = e.flashT > 0 ? 1 : 0;
            if (!drawWalker(e, ex + ox, ey + oy, 0)) drawSprite(e.sprite, ex + ox, ey + oy, 40);
            top = e.size * 0.5 + 4;
          } else if (drawWalker(e, ex + ox, ey + oy, bob, { noShadow: isFloating })) {
            top = e.size * 0.5 + 6;
          } else {
            drawSprite(e.sprite, ex + ox, ey + oy + bob, 40);
          }
          if (e.behavior === "charge") {
            if (e.chargeState === "windup") {
              drawSprite("❗", ex + ox, ey + oy - top - 14, 30);
            } else if (e.chargeState === "dizzy") {
              const a = e.phase * 3;
              drawSprite("💫", ex + ox + Math.cos(a) * 14, ey + oy - top - 10, 26);
            }
          }
          if (e.behavior === "shield") {
            drawSprite("🛡️", ex + ox - 18, ey + oy - 4, 24);
          }
          if (e.shadowArmor || e.armorBreakT > 0) drawShadowArmor(e, ex + ox, ey + oy + bob);
          if (e.shadowArmor) drawNameTag("かげの よろい", ex + ox, ey + oy - top - 13);
          if (e.chargeState === "dizzy" && e.behavior !== "charge") {
            const a = e.phase * 3;
            drawSprite("🌀", ex + ox + Math.cos(a) * 14, ey + oy - top - 10, 26);
          }
          if (!e.dummy) drawHpBar(ex + ox, ey + oy - top, e.hp, e.maxHp, "#ff6b6b");
          else drawNameTag(e.name || "かかし", ex + ox, ey + oy - top);
        },
      });
    }

    // クリスタルスイッチ（遠隔スイッチ）
    for (const s of (G.crystalSwitches || [])) {
      if (s.customDraw || !condOk(s) || !onScreen(s.x, s.y, 60)) continue;
      renderables.push({
        baseY: s.y + 12,
        draw: () => {
          const sx = s.x + ox;
          const sy = s.y + oy;
          ctx.save();
          ctx.fillStyle = "#2d3848";
          ctx.beginPath();
          ctx.ellipse(sx, sy + 8, 18, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          drawSprite(s.active ? "💎" : "🔷", sx, sy - 6, 32);
          if (s.active) {
            ctx.beginPath();
            ctx.arc(sx, sy - 6, 20, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(100, 255, 220, 0.6)";
            ctx.lineWidth = 3;
            ctx.stroke();
          }
          ctx.restore();
        },
      });
    }

    // あいぼう（いない ときは えがかない）
    const pt = G.partner;
    if (pt) {
      renderables.push({
        baseY: pt.y + 18,
        draw: () => {
          const ptBob = Math.sin(pt.bob) * 2;
          if (!pt.walk && window.WALKS && window.WALKS.mii) {
            initWalker(pt, { walk: window.WALKS.mii, size: 68 }, 68);
          }
          if (!drawWalker(pt, pt.x + ox, pt.y + oy + ptBob, 0)) {
            drawSprite(pt.sprite, pt.x + ox, pt.y + oy + ptBob, 44);
          }
          drawHpBar(pt.x + ox, pt.y + oy - 42, pt.hp, pt.maxHp, "#69c56b");
          if (pt.state === "rest") drawSprite("💤", pt.x + ox + 22, pt.y + oy - 38, 20);
        },
      });
    }

    // ---- しゅじんこう（剣を ふる 見た目つき）----
    const pl = G.player;
    renderables.push({
      baseY: pl.y + 20,
      draw: () => {
        // 剣：むいている ほうに 弧を えがく
        if (pl.atkT > 0) {
          const prog = 1 - pl.atkT / 0.18; // 0→1
          const base = Math.atan2(pl.dirY, pl.dirX);
          const a0 = base - 1.0 + prog * 2.0;
          ctx.strokeStyle = "rgba(255,255,255,0.9)";
          ctx.lineWidth = 7;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.arc(pl.x + ox, pl.y + oy, SWORD_REACH * 0.8, a0 - 0.5, a0 + 0.5);
          ctx.stroke();
          drawSprite(
            "🗡️",
            pl.x + ox + Math.cos(a0) * SWORD_REACH * 0.7,
            pl.y + oy + Math.sin(a0) * SWORD_REACH * 0.7,
            30
          );
        }
        // むてき中は ちかちかさせる
        if (G.downT > 0) ctx.globalAlpha = 0.5;
        else if (pl.invT > 0) ctx.globalAlpha = Math.sin(pl.invT * 30) > 0 ? 0.35 : 1;
        // あるく絵。まだ よみこめて いなければ 絵文字で あそべる
        if (!drawWalker(pl, pl.x + ox, pl.y + oy, 0)) {
          drawSprite(pl.sprite, pl.x + ox, pl.y + oy, 42);
        }
        ctx.globalAlpha = 1;
      },
    });

    // ★Y座標（足元）の小さい順（北から南）に描画
    renderables.sort((a, b) => a.baseY - b.baseY);
    for (const item of renderables) {
      item.draw();
    }

    // 弾
    for (const b of G.bullets) {
      if (b.sprite || b.kind === "web") {
        drawSprite(b.sprite || "🕸️", b.x + ox, b.y + oy, 22);
      } else {
        ctx.fillStyle = b.color || "#ff5a5a";
        ctx.strokeStyle = "rgba(0,0,0,0.3)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(b.x + ox, b.y + oy, b.r || 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 風のブーメラン
    drawBoomerang(ox, oy);

    G.drawStageLighting?.(ctx, G, ox, oy, viewW, viewH);
    drawFairy(ox, oy); // 仲間1 ピカ
    drawGuide(ox, oy); // ヒント3の 光る しるし
    drawRiverCutscene(ox, oy); // 水流・ペンギン流されカットシーン演出

    for (const f of G.floaters) {
      const maxL = f.maxLife || 0.9;
      const fadeIn = clamp((maxL - f.life) / 0.15, 0, 1);
      const fadeOut = clamp(f.life / 0.5, 0, 1);
      ctx.globalAlpha = Math.min(fadeIn, fadeOut);
      if (f.enemy) {
        const age = maxL - f.life;
        ctx.save();
        ctx.translate(f.x + ox + f.vx * age, f.y + oy + f.vy * age - 420 * age * (maxL - age));
        ctx.rotate(Math.sign(f.vx) * age * 9);
        if (!drawWalker(f.enemy, 0, 0, 0, { noShadow: true })) drawSprite(f.enemy.sprite, 0, 0, f.enemy.size);
        ctx.restore();
        ctx.globalAlpha = 1;
        continue;
      }
      ctx.fillStyle = f.color;
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.lineWidth = 3;
      ctx.font = "bold 20px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeText(f.text, f.x + ox, f.y + oy);
      ctx.fillText(f.text, f.x + ox, f.y + oy);
      ctx.globalAlpha = 1;
    }

    drawHud();
    drawDown();
    drawStageTitle();
  }

  // 面の はじめに なまえを ふわっと 出す
  function drawStageTitle() {
    if (G.titleT <= 0 || !G.titleText) return;
    const a = G.titleT > 2.1 ? (2.6 - G.titleT) / 0.5 : Math.min(1, G.titleT / 0.7);
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, viewH / 2 - 52, viewW, 104);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 40px system-ui, 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(G.titleText, viewW / 2, viewH / 2);
    ctx.globalAlpha = 1;
  }

  function drawFenceRail(x, y, rail) {
    ctx.save();
    ctx.lineCap = "round";
    const beam = (height) => {
      ctx.moveTo(x, y - height);
      ctx.lineTo(x + rail.x, y + rail.y - height);
    };
    ctx.beginPath();
    beam(13);
    beam(30);
    ctx.strokeStyle = "#2b3138";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = "#a5b5bf";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#333a40";
    ctx.fillRect(x - 4, y - 40, 8, 44);
    ctx.fillStyle = "#94aab6";
    ctx.fillRect(x - 2, y - 38, 3, 36);
    ctx.restore();
  }

  function drawShadowArmor(enemy, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(enemy.size / 112, enemy.size / 112);
    if (!enemy.shadowArmor) {
      const fade = enemy.armorBreakT / 0.7;
      ctx.globalAlpha = fade;
      ctx.fillStyle = "#e6cbff";
      const radius = 37 + 65 * (1 - fade);
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate(i * Math.PI / 4 + enemy.phase * 0.3);
        ctx.fillRect(radius, -4, 10, 8);
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // 肩、胸、外側の輪郭を大きな形に分け、離れた位置からもよろいと分かるようにする。
    const plate = (points, color) => {
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (const [px, py] of points.slice(1)) ctx.lineTo(px, py);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.stroke();
    };
    ctx.lineJoin = "round";
    ctx.lineWidth = enemy.guardCueT > 0.66 ? 5 : 3;
    ctx.strokeStyle = enemy.guardCueT > 0.66 ? "#fff0ff" : "#d4a4ff";
    ctx.shadowColor = "#b569ff";
    ctx.shadowBlur = 13;
    plate([[-53, -23], [-37, -38], [-20, -30], [-16, 2], [-37, 14], [-53, 1]], "#472063");
    plate([[53, -23], [37, -38], [20, -30], [16, 2], [37, 14], [53, 1]], "#472063");
    plate([[-25, -12], [0, -1], [25, -12], [21, 23], [0, 42], [-21, 23]], "#2f154deF");
    ctx.shadowBlur = 0;
    plate([[0, 0], [10, 12], [0, 28], [-10, 12]], "#ca81fa");
    ctx.restore();
  }

  // 画面内のブーメラン描画
  function drawBoomerang(ox, oy) {
    if (G.boomerangCharge) {
      const x = G.player.x + ox - 23;
      const y = G.player.y + oy - 56;
      const fill = G.boomerangCharge.time / BOOMERANG_CHARGE_TIME;
      ctx.fillStyle = "rgba(12, 35, 45, 0.9)";
      ctx.fillRect(x, y, 46, 8);
      ctx.fillStyle = "#a0edff";
      ctx.fillRect(x + 2, y + 2, 42 * fill, 4);
    }
    const b = G.boomerang;
    if (!b) return;
    const sx = b.x + ox;
    const sy = b.y + oy;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(b.angle);

    // 旋回の風エフェクト
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 1.5);
    ctx.strokeStyle = "rgba(160, 230, 255, 0.75)";
    ctx.lineWidth = 3.5;
    ctx.stroke();

    drawSprite("🪃", 0, 0, 32);
    ctx.restore();
  }

  // 左上：ハート（リイコの げんき）
  function drawHearts() {
    const p = G.player;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = "26px system-ui, 'Segoe UI Emoji', sans-serif";
    for (let i = 0; i < p.maxHp; i++) {
      ctx.globalAlpha = i < p.hp ? 1 : 0.28;
      ctx.fillText(i < p.hp ? "❤️" : "🤍", 14 + i * 30, 26);
    }
    ctx.globalAlpha = 1;
  }

  // やられた ときの 表示
  function drawDown() {
    if (G.downT <= 0) return;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 40px system-ui, 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("たおれた…", viewW / 2, viewH / 2 - 16);
    ctx.font = "20px system-ui, sans-serif";
    ctx.fillText("すぐ もどるよ！", viewW / 2, viewH / 2 + 26);
  }

  // ヒント3：行き先を 光らせる。画面の そとなら へりに やじるしを 出す
  function drawGuide(ox, oy) {
    if (!G.guide) return;
    const gx = G.guide.x + ox,
      gy = G.guide.y + oy;
    const puls = 1 + Math.sin(G.guideT * 5) * 0.18;
    if (gx > 20 && gx < viewW - 20 && gy > 20 && gy < viewH - 20) {
      // 画面の 中に ある → 光る わ
      ctx.strokeStyle = "rgba(255,235,120,0.9)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(gx, gy, 34 * puls, 0, Math.PI * 2);
      ctx.stroke();
      drawSprite("✨", gx, gy - 44, 26);
    } else {
      // 画面の そと → へりに やじるし
      const cx = viewW / 2,
        cy = viewH / 2;
      const dx = gx - cx,
        dy = gy - cy;
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min((viewW / 2 - 46) / Math.abs(dx || 1), (viewH / 2 - 46) / Math.abs(dy || 1));
      const ax = cx + dx * m,
        ay = cy + dy * m;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.fillStyle = "rgba(255,235,120,0.95)";
      ctx.beginPath();
      ctx.moveTo(18 * puls, 0);
      ctx.lineTo(-12, -11);
      ctx.lineTo(-12, 11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      void d;
    }
  }

  // 右上：やみの しろ まで あと 何めん か（原則A：目あてが いつも 見えている）
  function drawGoal() {
    const order = window.STAGE_ORDER || [];
    const i = order.indexOf(G.stageId);
    if (i < 0) return;
    const left = order.length - 1 - i;
    const text = left > 0 ? "🏰 やみのしろ まで あと " + left + "めん" : "🏰 やみのしろ";
    ctx.font = "bold 18px system-ui, 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 22;
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    roundRect(viewW - 12 - w, 12, w, 32, 10);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(text, viewW - 23, 29);
  }

  // あつめたアイテムの かず（とびらの じょうけん）を 左上に表示
  function drawHud() {
    drawHearts();
    drawGoal();
    const g = G.gates.find((gate) => !gate.open && gate.requireKey && gate.requireCount != null);
    if (!g) return;
    const have = G.items[g.requireKey] || 0;
    const text = (g.hudIcon || "🔮") + " " + have + " / " + g.requireCount;
    ctx.font = "bold 22px system-ui, 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 26;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    roundRect(12, 12, w, 38, 11);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(text, 25, 32);
  }

  // あるける じめんのオフスクリーンキャッシュ（パフォーマンス最適化）
  const AREA_CHUNK_SIZE = 800;
  let areaChunks = null;

  function invalidateAreaChunks() {
    areaChunks = null;
    naturalChunks = null;
    naturalFresh = true;
  }

  // ---- しぜん地面（js/ground-painter.js）----
  // ワールド全体を 800px チャンクに わけ、出力は 2px = 1ピクセルの ドット絵で 作る。
  // ?ground=classic か localStorage riiko_ground=classic、または 必要なAPIが ないとき(Nodeテスト)は 従来の描画。
  const NATURAL_SCALE = 2;
  let naturalChunks = null; // key "c,r" -> { x, y, w, h, canvas }
  let naturalFresh = true; // invalidate 直後の 最初のフレームか
  let naturalSwitch = null;

  function naturalGroundEnabled() {
    if (naturalSwitch === null) {
      let on = typeof window !== "undefined" && !!window.GroundPainter &&
        typeof document !== "undefined" && typeof document.createElement === "function";
      if (on) {
        try {
          if (typeof location !== "undefined" && /[?&]ground=classic\b/.test(location.search || "")) on = false;
        } catch (e) { /* 何もしない */ }
        try {
          if (typeof localStorage !== "undefined" && localStorage.getItem("riiko_ground") === "classic") on = false;
        } catch (e) { /* 何もしない */ }
      }
      if (on) {
        try {
          const c = document.createElement("canvas");
          c.width = 1; c.height = 1;
          const cc = c.getContext && c.getContext("2d");
          on = !!(cc && typeof cc.createImageData === "function" && typeof cc.putImageData === "function");
        } catch (e) { on = false; }
      }
      naturalSwitch = on;
    }
    return naturalSwitch && !!(G.world && G.world.areas);
  }

  function naturalSeed() {
    const str = String(G.stageId || (G.world && G.world.name) || "stage");
    let h = 7;
    for (let i = 0; i < str.length; i++) h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0;
    return (h & 0x7fffffff) % 100000 + 1;
  }

  // 作業用キャンバス（使いまわす）
  let natMaskCvs = null, natTmpCvs = null;

  function buildNaturalChunk(c, r) {
    const w = (G.world && G.world.width) || 2400;
    const h = (G.world && G.world.height) || 4400;
    const x = c * AREA_CHUNK_SIZE, y = r * AREA_CHUNK_SIZE;
    const cw = Math.min(AREA_CHUNK_SIZE, w - x), ch = Math.min(AREA_CHUNK_SIZE, h - y);
    const out = window.GroundPainter.paintChunk({
      areas: G.world.areas, ground: G.world.ground, x, y, w: cw, h: ch,
      scale: NATURAL_SCALE, seed: naturalSeed(), softGrass: G.stageId === "stage1",
    });
    const OW = out.width, OH = out.height;
    const dw = OW * NATURAL_SCALE, dh = OH * NATURAL_SCALE;

    const cvs = document.createElement("canvas");
    cvs.width = cw; cvs.height = ch;
    const cctx = cvs.getContext("2d");
    if (!natMaskCvs) natMaskCvs = document.createElement("canvas");
    if (!natTmpCvs) natTmpCvs = document.createElement("canvas");
    natMaskCvs.width = OW; natMaskCvs.height = OH;
    natTmpCvs.width = cw; natTmpCvs.height = ch;
    const mctx = natMaskCvs.getContext("2d");
    const tctx = natTmpCvs.getContext("2d");
    const mimg = mctx.createImageData(OW, OH);
    const md = mimg.data;
    const labels = out.labels;

    // 描く順番: じめん → ほかの領域(キー順) → 板(いちばん上)
    const order = [];
    out.kinds.forEach((k, i) => { if (k.count > 0) order.push(i); });
    order.sort((a, b) => {
      const ka = out.kinds[a], kb = out.kinds[b];
      const wa = ka.kind === "wood" ? 2 : ka.isGround ? 0 : 1, wb = kb.kind === "wood" ? 2 : kb.isGround ? 0 : 1;
      if (wa !== wb) return wa - wb;
      return ka.key < kb.key ? -1 : ka.key > kb.key ? 1 : 0;
    });

    for (const ki of order) {
      const kind = out.kinds[ki];
      const dilate = !kind.isGround && !kind.river && kind.kind !== "wood"; // ふちの すきまを うめる
      md.fill(0);
      for (let j = 0; j < OH; j++) {
        for (let i = 0; i < OW; i++) {
          const p = j * OW + i;
          let on = labels[p] === ki;
          if (!on && dilate) {
            on = (i > 0 && labels[p - 1] === ki) || (i < OW - 1 && labels[p + 1] === ki) ||
                 (j > 0 && labels[p - OW] === ki) || (j < OH - 1 && labels[p + OW] === ki);
          }
          if (on) { const o = p * 4; md[o] = md[o + 1] = md[o + 2] = 255; md[o + 3] = 255; }
        }
      }
      mctx.putImageData(mimg, 0, 0);

      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.globalCompositeOperation = "source-over";
      tctx.clearRect(0, 0, cw, ch);
      tctx.imageSmoothingEnabled = !kind.isGround && kind.kind !== "wood"; // 板は くっきり
      tctx.drawImage(natMaskCvs, 0, 0, dw, dh);
      tctx.globalCompositeOperation = "source-in";
      tctx.setTransform(1, 0, 0, 1, -x, -y); // テクスチャを ワールド座標に そろえる
      // 川にはかげ・さざ波・砂粒を重ねるので、くり返し模様のない地色を使う。
      let fill = kind.color;
      if (kind.river) {
        fill = kind.kind === "water" ? "#4c8b96" : "#d0b27f";
      } else if (typeof Assets !== "undefined" && Assets.getGroundPattern) {
        fill = Assets.getGroundPattern(tctx, kind.isGround ? kind.color : kind.kind, kind.color);
      }
      tctx.fillStyle = fill;
      tctx.fillRect(x, y, cw, ch);
      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.globalCompositeOperation = "source-over";
      cctx.drawImage(natTmpCvs, 0, 0);
    }

    // かげ・あわ・リムの うすい かさね
    mctx.putImageData((() => { const im = mctx.createImageData(OW, OH); im.data.set(out.shade); return im; })(), 0, 0);
    cctx.imageSmoothingEnabled = true;
    cctx.drawImage(natMaskCvs, 0, 0, dw, dh);
    return { x, y, w: cw, h: ch, canvas: cvs };
  }

  function drawNaturalGround(ox, oy) {
    if (!naturalChunks) naturalChunks = {};
    const w = (G.world && G.world.width) || 2400;
    const h = (G.world && G.world.height) || 4400;
    const cols = Math.ceil(w / AREA_CHUNK_SIZE), rows = Math.ceil(h / AREA_CHUNK_SIZE);
    const visible = [], hidden = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * AREA_CHUNK_SIZE, y = r * AREA_CHUNK_SIZE;
        const cw = Math.min(AREA_CHUNK_SIZE, w - x), ch = Math.min(AREA_CHUNK_SIZE, h - y);
        const vis = !(x + ox + cw < 0 || x + ox > viewW || y + oy + ch < 0 || y + oy > viewH);
        (vis ? visible : hidden).push({ c, r, key: c + "," + r, x, y, cw, ch });
      }
    }
    // 無効化の直後は 見えている分を すべて作る（ポップ防止）。以後は 1フレーム 2枚まで。
    let budget = naturalFresh ? Infinity : 2;
    naturalFresh = false;
    for (const t of visible) {
      if (!naturalChunks[t.key] && budget > 0) {
        naturalChunks[t.key] = buildNaturalChunk(t.c, t.r);
        budget--;
      }
    }
    // 見えていない チャンクを 1フレームに 1枚 先に作っておく
    if (budget > 0) {
      for (const t of hidden) {
        if (!naturalChunks[t.key]) { naturalChunks[t.key] = buildNaturalChunk(t.c, t.r); break; }
      }
    }
    for (const t of visible) {
      const ck = naturalChunks[t.key];
      if (ck) ctx.drawImage(ck.canvas, t.x + ox, t.y + oy);
    }
  }

  function areaBounds(a, pad) {
    const p = pad || 0;
    if (a.shape === "circle") {
      const r = (a.r || 0) + p;
      return { x: a.x - r, y: a.y - r, w: r * 2, h: r * 2 };
    }
    if (a.shape === "path") {
      const pts = a.points || [];
      if (!pts.length) return { x: 0, y: 0, w: 0, h: 0 };
      let minX = pts[0].x, maxX = pts[0].x, minY = pts[0].y, maxY = pts[0].y;
      for (const pt of pts) {
        minX = Math.min(minX, pt.x); maxX = Math.max(maxX, pt.x);
        minY = Math.min(minY, pt.y); maxY = Math.max(maxY, pt.y);
      }
      const r = (a.width || 0) * 0.5 + p;
      return { x: minX - r, y: minY - r, w: maxX - minX + r * 2, h: maxY - minY + r * 2 };
    }
    return { x: a.x - p, y: a.y - p, w: (a.w || 0) + p * 2, h: (a.h || 0) + p * 2 };
  }

  function paintAreaShape(drawCtx, a, expand) {
    const ex = expand || 0;
    if (a.shape === "circle") {
      drawCtx.beginPath();
      drawCtx.arc(a.x, a.y + (ex ? 1.5 : 0), (a.r || 0) + ex, 0, Math.PI * 2);
      drawCtx.fill();
      return;
    }
    if (a.shape === "path") {
      const pts = a.points || [];
      if (!pts.length) return;
      drawCtx.save();
      drawCtx.strokeStyle = drawCtx.fillStyle;
      drawCtx.lineWidth = Math.max(1, (a.width || 1) + ex * 2);
      drawCtx.lineCap = "round";
      drawCtx.lineJoin = "round";
      drawCtx.beginPath();
      drawCtx.moveTo(pts[0].x, pts[0].y + (ex ? 1.5 : 0));
      for (let i = 1; i < pts.length; i++) drawCtx.lineTo(pts[i].x, pts[i].y + (ex ? 1.5 : 0));
      drawCtx.stroke();
      drawCtx.restore();
      return;
    }
    const rad = Math.min(18, a.w / 2, a.h / 2);
    roundRect(a.x - ex, a.y, a.w + ex * 2, a.h + ex + (ex ? 1.5 : 0), rad + ex, drawCtx);
    drawCtx.fill();
  }

  function getAreaChunks() {
    if (areaChunks) return areaChunks;
    const areas = (G.world && G.world.areas) || [];
    if (!areas.length || typeof document === "undefined" || !document.createElement) {
      return null;
    }
    const w = (G.world && G.world.width) || 2400;
    const h = (G.world && G.world.height) || 4400;
    const cols = Math.ceil(w / AREA_CHUNK_SIZE);
    const rows = Math.ceil(h / AREA_CHUNK_SIZE);
    areaChunks = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = c * AREA_CHUNK_SIZE;
        const cy = r * AREA_CHUNK_SIZE;
        const cw = Math.min(AREA_CHUNK_SIZE, w - cx);
        const ch = Math.min(AREA_CHUNK_SIZE, h - cy);

        // このチャンクに重なるエリアのみ抽出（余白15px）
        const overlapping = areas.filter((a) => {
          const b = areaBounds(a, 15);
          return b.x + b.w >= cx && b.x <= cx + cw && b.y + b.h >= cy && b.y <= cy + ch;
        });

        if (!overlapping.length) continue;

        const cvs = document.createElement("canvas");
        cvs.width = cw;
        cvs.height = ch;
        const cctx = cvs.getContext("2d");
        if (!cctx) continue;

        cctx.translate(-cx, -cy);

        // パス1: 土の道・石畳の下に落とす柔らかな接地影
        cctx.fillStyle = "rgba(0, 0, 0, 0.09)";
        for (const a of overlapping) {
          if (a.kind !== "dirt" && a.kind !== "stone" && a.kind !== "stone2") continue;
          paintAreaShape(cctx, a, 2.5);
        }

        // パス2: 各エリアの本体テクスチャ塗り
        for (const a of overlapping) {
          const col = a.color || (typeof MapData !== "undefined" && MapData.GROUND_KINDS && MapData.GROUND_KINDS[a.kind] && MapData.GROUND_KINDS[a.kind].color) || "#8fca7a";
          const pat = (typeof Assets !== "undefined" && Assets.getGroundPattern)
            ? Assets.getGroundPattern(cctx, a.kind, col)
            : col;

          cctx.fillStyle = pat;
          paintAreaShape(cctx, a, 0);
        }

        areaChunks.push({ x: cx, y: cy, w: cw, h: ch, canvas: cvs });
      }
    }
    return areaChunks;
  }

  // あるける じめんを 色・テクスチャちがいで ぬる（world.areas がある ときだけ）
  function drawAreas(ox, oy) {
    const areas = (G.world && G.world.areas) || [];
    if (!areas.length) return;

    if (naturalGroundEnabled()) {
      drawNaturalGround(ox, oy);
      return;
    }

    const chunks = getAreaChunks();
    if (chunks) {
      for (const ch of chunks) {
        if (ch.x + ox + ch.w < 0 || ch.x + ox > viewW) continue;
        if (ch.y + oy + ch.h < 0 || ch.y + oy > viewH) continue;
        ctx.drawImage(ch.canvas, ch.x + ox, ch.y + oy);
      }
      return;
    }

    ctx.save();
    ctx.translate(ox, oy);

    // パス1: 土の道・石畳の下に落とす柔らかな接地影（先にまとめて描画することで、道の内側に余分な影の弧が出ない）
    ctx.fillStyle = "rgba(0, 0, 0, 0.09)";
    for (const a of areas) {
      if (a.kind !== "dirt" && a.kind !== "stone" && a.kind !== "stone2") continue;
      const b = areaBounds(a, 4);
      if (b.x + b.w < -ox || b.x > -ox + viewW || b.y + b.h < -oy || b.y > -oy + viewH) continue;
      paintAreaShape(ctx, a, 2.5);
    }

    // パス2: 各エリアの本体テクスチャ塗り
    for (const a of areas) {
      const col = a.color || (typeof MapData !== "undefined" && MapData.GROUND_KINDS && MapData.GROUND_KINDS[a.kind] && MapData.GROUND_KINDS[a.kind].color) || "#8fca7a";
      const pat = (typeof Assets !== "undefined" && Assets.getGroundPattern)
        ? Assets.getGroundPattern(ctx, a.kind, col)
        : col;

      const b = areaBounds(a, 0);
      if (b.x + b.w < -ox || b.x > -ox + viewW || b.y + b.h < -oy || b.y > -oy + viewH) continue;
      ctx.fillStyle = pat;
      paintAreaShape(ctx, a, 0);
    }

    ctx.restore();
  }

  function drawGrid() {
    if (!G.showGrid) return;
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    const size = 64;
    const startX = -(((G.cam.x % size) + size) % size);
    const startY = -(((G.cam.y % size) + size) % size);
    ctx.beginPath();
    for (let x = startX; x < viewW; x += size) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, viewH);
    }
    for (let y = startY; y < viewH; y += size) {
      ctx.moveTo(0, y);
      ctx.lineTo(viewW, y);
    }
    ctx.stroke();
  }

  // あるく絵で えがく。まだ よみこめて いなければ false を かえす
  //   絵は 128×128 の 正方形で、キャラが 下に そろえて 入っています。
  //   なので (x, y) を まん中に して そのまま おけば ちょうど よい イチに なります。
  //   bob … ふわふわ うかせる ぶん（かげは じめんに のこす）
  function drawWalker(ent, x, y, bob, opts) {
    const set = ent.walk && ent.walk[ent.dir];
    const img = set && set[ent.frame];
    if (!img || !img.complete || !img.naturalWidth) return false;

    const s = ent.size;
    const footY = y - s / 2 + s * WALK_FOOT; // 足のうらの たかさ

    // 足もとの かげ（飛んでいるキャラなど noShadow のときは描かない）
    if (!opts || !opts.noShadow) {
      ctx.fillStyle = "rgba(0,0,0,0.15)";
      ctx.beginPath();
      ctx.ellipse(x, footY - 2, s * 0.22, s * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#000"; // かげの うすい色を もどす（このあとの 絵文字が うすくならないように）
    }

    ctx.drawImage(img, x - s / 2, y - s / 2 + (bob || 0), s, s);
    return true;
  }

  function drawSprite(sprite, x, y, size) {
    ctx.fillStyle = "#000";
    ctx.globalAlpha = 1;
    ctx.font = size + "px system-ui, 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sprite, x, y);
  }

  function drawHpBar(x, y, hp, maxHp, color) {
    const w = 40,
      h = 6;
    const ratio = clamp(hp / maxHp, 0, 1);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = "#444";
    ctx.fillRect(x - w / 2, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x - w / 2, y, w * ratio, h);
  }

  function drawNameTag(name, x, y) {
    ctx.font = "12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(name).width + 12;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    roundRect(x - w / 2, y - 9, w, 18, 9);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(name, x, y);
  }

  function roundRect(x, y, w, h, r, targetCtx) {
    const c = targetCtx || ctx;
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // ---- メインループ ----
  function loop(ts) {
    if (!G.running) return;
    const dt = Math.min((ts - G.last) / 1000 || 0, 0.05);
    G.last = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // ---- かいわウィンドウ ----
  const Dialogue = {
    box: document.getElementById("dialogue"),
    nameEl: document.getElementById("dialogue-name"),
    textEl: document.getElementById("dialogue-text"),
    choicesEl: document.getElementById("dialogue-choices"),
    lines: [],
    idx: 0,
    onClose: null,
    choices: null,
    showingChoices: false,
    open(name, lines, onClose, choices) {
      G.boomerangCharge = null;
      this.lines = Array.isArray(lines) ? lines : [lines];
      this.idx = 0;
      this.onClose = onClose || null;
      this.choices = choices || null;
      this.showingChoices = false;
      this.nameEl.textContent = name || "";
      this.textEl.textContent = this.lines[0] || "";
      if (this.choicesEl) {
        this.choicesEl.innerHTML = "";
        this.choicesEl.classList.add("hidden");
      }
      this.box.classList.remove("hidden");
      G.paused = true;
      Bgm.duck(true);
      // 1行だけで選択肢がある場合は即座に選択肢を表示
      if (this.lines.length === 1 && this.choices && this.choices.length > 0) {
        this.showChoices();
      }
    },
    showChoices() {
      if (!this.choicesEl || !this.choices || this.choices.length === 0) return;
      this.showingChoices = true;
      this.choicesEl.innerHTML = "";
      this.choicesEl.classList.remove("hidden");
      this.choices.forEach((c, i) => {
        const btn = document.createElement("button");
        btn.className = "dialogue-choice-btn";
        btn.textContent = `${i + 1}. ${c.text}`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.selectChoice(i);
        });
        this.choicesEl.appendChild(btn);
      });
    },
    selectChoice(index) {
      if (!this.choices || !this.choices[index]) return;
      const c = this.choices[index];
      this.close();
      if (typeof c.onSelect === "function") {
        c.onSelect();
      }
    },
    advance() {
      if (this.showingChoices) return;
      this.idx++;
      if (this.idx >= this.lines.length) {
        if (this.choices && this.choices.length > 0) {
          this.idx = this.lines.length - 1;
          this.showChoices();
        } else {
          this.close();
        }
      } else {
        this.textEl.textContent = this.lines[this.idx];
        if (this.idx === this.lines.length - 1 && this.choices && this.choices.length > 0) {
          this.showChoices();
        }
      }
    },
    close() {
      this.showingChoices = false;
      if (this.choicesEl) {
        this.choicesEl.innerHTML = "";
        this.choicesEl.classList.add("hidden");
      }
      this.box.classList.add("hidden");
      G.paused = false;
      Bgm.duck(false);
      const cb = this.onClose;
      this.onClose = null;
      this.choices = null;
      if (cb) cb();
      // 出口の かいわが おわったら つぎの 面へ
      if (G.exit && G.exit._goNext) {
        G.exit._goNext = false;
        goNextStage();
      }
    },
  };
  Dialogue.box.addEventListener("pointerdown", (ev) => {
    ev.stopPropagation();
    Dialogue.advance();
  });

  // ---- 入力イベント ----
  function bindInput() {
    const sword = document.getElementById("btn-sword");
    const boomerang = document.getElementById("btn-boomerang");
    const onWeaponButton = e => e.target === sword || e.target === boomerang;
    canvas.addEventListener(
      "pointerdown",
      (ev) => handlePointer(ev.clientX, ev.clientY, true),
      { passive: false }
    );
    canvas.addEventListener("pointermove", (ev) => {
      if (ev.buttons) handlePointer(ev.clientX, ev.clientY, false);
    });
    window.addEventListener("keydown", (e) => {
      if (!G.running || G.endingVisible) return;
      const isAction = e.key === "j" || e.key === "J" || e.key === " ";

      // 会話中の数字キーによる選択肢決定
      if (G.paused && Dialogue.showingChoices && (e.key === "1" || e.key === "2" || e.key === "3")) {
        e.preventDefault();
        Dialogue.selectChoice(parseInt(e.key, 10) - 1);
        return;
      }

      // 会話中の「つぎへ」
      if (G.paused && (isAction || e.key === "Enter")) {
        e.preventDefault();
        if (!e.repeat && !G.keys["_sword"]) Dialogue.advance();
        G.keys["_sword"] = true;
        return;
      }

      // 武器切り替え（Kキー / Qキー）
      if (!G.paused && (e.key === "k" || e.key === "K" || e.key === "q" || e.key === "Q")) {
        e.preventDefault();
        if (!e.repeat) swapWeapon();
        return;
      }

      // 武器使用（けん / ブーメラン）：J または スペース
      if (!G.paused && e.key === " " && onWeaponButton(e)) return;
      if (isAction) {
        e.preventDefault();
        if (!e.repeat && !G.keys["_sword"]) {
          if (e.key === " " && G.currentWeapon === "boomerang") beginBoomerangCharge("space");
          else useWeapon();
        }
        G.keys["_sword"] = true;
        return;
      }
      G.keys[e.key] = true;
    });
    window.addEventListener("keyup", (e) => {
      if (!G.running || G.endingVisible) return;
      if (e.key === " ") {
        if (!onWeaponButton(e) || G.boomerangCharge?.input === "space") e.preventDefault();
        endBoomerangCharge("space", true);
      }
      if (e.key === "j" || e.key === "J" || e.key === " " || e.key === "Enter") {
        G.keys["_sword"] = false;
        return;
      }
      G.keys[e.key] = false;
    });

    window.addEventListener("blur", () => {
      G.keys["_sword"] = false;
      G.boomerangCharge = null;
      boomerang?.classList.remove("pressed");
    });

    // ヒントボタン（ピカが 仲間に なったら 出る）
    const hb = document.getElementById("btn-hint");
    if (hb) {
      hb.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        // 押したら いまの こまり具合より 1つ こい ヒントを 出す
        const lv = Math.min(3, Math.max(1, G.hintLv + 1));
        if (showHint(lv)) G.hintLv = lv;
      });
    }

    // おたすけボタン（こまった とき。ヒントが 早く 出て ハートが ふえる）
    const help = document.getElementById("btn-help");
    if (help) {
      help.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        setHelpMode(!G.helpMode);
        help.classList.toggle("on", G.helpMode);
        addFloater(
          G.player.x,
          G.player.y - 60,
          G.helpMode ? "おたすけモード オン！" : "おたすけモード オフ",
          "#9fd"
        );
        Sfx.play("talk");
      });
    }

    // 剣は押すと振る。風のブーメランは押した指を離すと投げる。
    sword?.addEventListener("pointerdown", ev => {
      ev.preventDefault();
      ev.stopPropagation();
      if (G.running && !G.endingVisible) swingSword();
    });
    sword?.addEventListener("click", ev => {
      if (ev.detail === 0 && G.running && !G.endingVisible) swingSword();
    });
    if (boomerang) {
      boomerang.addEventListener("pointerdown", ev => {
        ev.preventDefault();
        ev.stopPropagation();
        if (!beginBoomerangCharge(ev.pointerId)) return;
        boomerang.setPointerCapture?.(ev.pointerId);
        boomerang.classList.add("pressed");
      });
      boomerang.addEventListener("pointerup", ev => {
        endBoomerangCharge(ev.pointerId, true);
        boomerang.classList.remove("pressed");
      });
      const cancel = ev => {
        endBoomerangCharge(ev.pointerId, false);
        boomerang.classList.remove("pressed");
      };
      boomerang.addEventListener("pointercancel", cancel);
      boomerang.addEventListener("lostpointercapture", cancel);
      boomerang.addEventListener("click", ev => {
        if (ev.detail === 0) throwBoomerang();
      });
    }
  }

  let inputBound = false;

  // ---- そとから呼ぶ ----
  window.RiikoGame = {
    // scenario を そのまま わたす（テスト用）／なにも わたさないと STAGES から はじめる
    start(scenario, opts) {
      resize();
      Sfx.warmUp(); // スタートボタンを おした ながれで 音を つかえるように する
      const cont = opts && opts.continue;

      if (scenario && typeof scenario === "object") {
        // 1つの 面だけ うごかす（テストや ためし用）
        G.flags = {};
        G.talks = {};
        G.items = {};
        G.opened = {};
        G.defeated = {};
        G.stageId = null;
        setup(scenario);
        const bgmTrack = (scenario.id === "stage2" || scenario.name === "stage2") ? "valley" : "forest";
        Bgm.play(bgmTrack, 0.6);
        G.titleText = scenario.title || "";
        G.titleT = 2.6;
      } else {
        const targetStage = typeof scenario === "string" ? scenario : null;
        const save = cont ? loadSave() : null;
        if (save && (!targetStage || save.stageId === targetStage)) {
          G.flags = save.flags || {};
          G.talks = save.talks || {};
          G.items = save.items || {};
          G.opened = save.opened || {};
          G.defeated = save.defeated || {};
          G.helpMode = !!save.helpMode;
          goToStage(save.stageId, { respawn: save.respawn });
        } else {
          if (!targetStage) clearSave();
          G.flags = {};
          G.talks = {};
          G.items = {};
          G.opened = {};
          G.defeated = {};
          goToStage(targetStage || window.FIRST_STAGE || "stage1");
        }
      }

      if (!inputBound) {
        bindInput();
        inputBound = true;
      }
      G.running = true;
      G.last = performance.now();
      requestAnimationFrame(loop);

      const hint = document.getElementById("hint");
      if (hint) setTimeout(() => (hint.style.opacity = "0"), 5000);
    },
    // ステージ一覧（スタート画面の選択肢用）
    getStageList() {
      const order = window.STAGE_ORDER || ["stage1", "stage2", "stage3", "stage4"];
      const list = [];
      for (const id of order) {
        const sc = (window.STAGES && window.STAGES[id]) || (window.MAPS && window.MAPS[id]);
        if (sc) {
          list.push({ id: id, title: sc.title || id });
        }
      }
      return list;
    },
    // セーブの概要（スタート画面の「つづきから」表示用）
    getSaveInfo() {
      const s = loadSave();
      if (!s) return null;
      const sc = (window.STAGES && window.STAGES[s.stageId]) || (window.MAPS && window.MAPS[s.stageId]);
      return { stageId: s.stageId, title: (sc && sc.title) || s.stageId };
    },
    stop() {
      G.running = false;
      G.keys = {};
      showEnding(false);
      Bgm.stop(0.4);
    },
    // BGM（音楽）のそうさ
    bgm: {
      play: (name, fadeSec) => Bgm.play(name, fadeSec),
      stop: (fadeSec) => Bgm.stop(fadeSec),
      duck: (v) => Bgm.duck(v),
      toggle: () => Bgm.toggle(),
      isOn: () => Bgm.isOn(),
      currentTrack: () => Bgm.currentTrack(),
      warmUp: () => Bgm.warmUp(),
      TRACKS: Bgm.TRACKS,
    },
    // バーチャルジョイスティック入力（-1.0〜+1.0）
    setStick: (x, y) => {
      G.stick = { x: Number(x) || 0, y: Number(y) || 0 };
    },
    // つづきが あるか（スタート画面で つかう）
    hasSave: () => !!loadSave(),
    eraseSave: () => clearSave(),
    setHelpMode: (v) => setHelpMode(v),
    isHelpMode: () => G.helpMode,
    // マップエディタ連携
    hasEditedMap: (id) => (typeof MapData !== "undefined" && typeof MapData.getEditedMap === "function" && !!MapData.getEditedMap(id)),
    clearEditedMap: (id) => {
      if (typeof MapData !== "undefined" && typeof MapData.clearEditedMap === "function") {
        MapData.clearEditedMap(id);
      }
    },
    reloadCurrentMap: () => {
      if (G.stageId) {
        goToStage(G.stageId, { respawn: G.respawn });
      }
    },
    // テスト用：手動で1フレーム進める／状態をのぞく（ふだんは使いません）
    _test: {
      state: G,
      step: (dt) => {
        update(dt);
        draw();
      },
      tapEnemy: (x, y) => {
        const e = findEnemyAt(x, y);
        if (e) commandCat(e);
        return e ? e.id : null;
      },
      catTo: (x, y) => commandCatMove(x, y),
      press: (key, down) => {
        G.keys[key] = down;
      },
      swing: () => swingSword(),
      throwBoomerang: () => throwBoomerang(),
      swapWeapon: () => swapWeapon(),
      useWeapon: () => useWeapon(),
      addPartner: (cfg) => addPartner(cfg),
      dialogue: Dialogue,
      face: (x, y) => {
        const d = Math.hypot(x, y) || 1;
        G.player.dirX = x / d;
        G.player.dirY = y / d;
      },
      hurt: (n) => damagePlayer(n || 1),
      combo: () => G.player.combo,
      save: () => saveGame(),
      load: () => loadSave(),
      erase: () => clearSave(),
      goStage: (id) => goToStage(id),
      cutscene: (cs) => startCutscene(cs),
      hint: (lv) => showHint(lv || 1),
      helpMode: (v) => setHelpMode(v),
      fairySay: (t) => speakFairy(t, 3),
      killedBy: (id) => { G.lastFoe = id; },
      stuck: (sec) => { G.stuckT = sec; },
      applyLiveMap: (mapData) => applyLiveMap(mapData),
    },
  };

  // ---- マップエディタ連携：リアルタイム更新 ----
  function applyLiveMap(mapData) {
    if (!G.stageId || !mapData) return;
    const currentStage = window.STAGES[G.stageId];
    if (!currentStage || typeof MapData === "undefined") return;

    MapData.applyMapToStage(currentStage, mapData);
    G.isCustomMap = true;

    // 地形・障害物・装飾パーツを即座に更新
    invalidateAreaChunks();
    const flowing = !!G.flags.riverFlowing;
    G.world = { ...currentStage.world, areas: riverTerrain(currentStage.world.areas, flowing) };
    G.obstacles = (currentStage.obstacles || [])
      .filter((o) => !(flowing && o.dam))
      .map((o) => ({ ...o }));
    G.decorations = (currentStage.decorations || []).map((d) => ({ ...d }));

    // とびらの壁を障害物に追加
    for (const g of G.gates || []) {
      if (!g.open) {
        for (const w of g.wall || []) {
          G.obstacles.push({ ...w, gateId: g.id });
        }
      }
    }

    // トリガー・宝箱・出口・チェックポイント
    G.triggers = (currentStage.triggers || []).map((t) => ({
      ...t,
      _done: !!(t.set && G.flags[t.set]),
      _inside: false,
    }));
    G.chests = (currentStage.chests || []).filter(condOk).map((c) => ({
      ...c,
      opened: !!G.opened[c.id],
    }));
    G.checkpoints = (currentStage.checkpoints || []).map((c) => ({ ...c, _done: false }));
    G.exit = currentStage.exit ? { ...currentStage.exit, _done: false } : null;

    // NPCの更新（位置とセリフを即時反映）
    G.npcs = (currentStage.npcs || []).map(buildNpc);

    // 敵の更新（すでに倒した敵はそのまま、生存中の敵の位置を更新）
    G.enemies = (currentStage.enemies || []).filter(condOk).map((e) => {
      const existing = (G.enemies || []).find((ex) => ex.id === e.id);
      const alive = !G.defeated[e.id] && (existing ? existing.alive : !e.spawnIf || !!G.flags[e.spawnIf]);
      const ent = {
        ...e,
        hp: existing ? existing.hp : e.maxHp,
        alive: alive,
        atkCd: 0,
        shootCd: e.shootInterval ? e.shootInterval * 0.6 : 0,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 3.2 + Math.random() * 1.6,
        home: { x: e.x, y: e.y },
        dummy: e.behavior === "dummy",
        touchCd: 0,
        knockX: 0,
        knockY: 0,
        knockT: 0,
        flashT: 0,
        attackedT: 9,
        targetX: e.x,
        targetY: e.y,
        wanderT: 0.5 + Math.random() * 2.0,
        idleT: Math.random() * 1.5,
        wanderSpeed: (e.speed || 35) * (0.85 + Math.random() * 0.3),
        chargeState: "wait",
        chargeT: 0.4 + Math.random() * 0.5,
        dashX: 0,
        dashY: 0,
      };
      if (e.dummy && window.WALKS && window.WALKS.kakashi) {
        e.walk = window.WALKS.kakashi;
      }
      initWalker(ent, e, e.dummy ? 80 : 72);
      return ent;
    });

    // プレイヤーが新しく置かれた障害物に埋まった場合の安全脱出
    if (G.player && !isSafePosition(G.player.x, G.player.y, PLAYER_R)) {
      const safe = findSafeSpawn(currentStage);
      G.player.x = safe.x;
      G.player.y = safe.y;
    }

    showToast("⚡ エディタの編集内容を即座に反映しました！", null, 2500);
  }

  let toastTimer = 0;
  function showToast(text, onClick, duration) {
    if (typeof document === "undefined") return;
    let el = document.getElementById("map-sync-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "map-sync-toast";
      const container = document.getElementById("game-container") || document.body;
      if (container && container.appendChild) container.appendChild(el);
    }
    if (!el) return;
    el.textContent = text;
    el.className = "toast-visible";
    el.onclick = () => {
      el.className = "hidden";
      if (onClick) onClick();
    };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (el) el.className = "hidden";
    }, duration || 2500);
  }

  function setupMapSyncListener() {
    if (typeof window === "undefined") return;

    function onMapUpdated(stageId, mapData) {
      if (!G.running || !G.stageId) return;
      if (stageId && String(stageId).toLowerCase() !== String(G.stageId).toLowerCase()) return;
      if (!mapData && typeof MapData !== "undefined" && MapData.getEditedMap) {
        mapData = MapData.getEditedMap(G.stageId);
      }
      if (mapData) {
        applyLiveMap(mapData);
      }
    }

    function onMapCleared(stageId) {
      if (!G.running || !G.stageId) return;
      if (stageId && String(stageId).toLowerCase() !== String(G.stageId).toLowerCase()) return;
      G.isCustomMap = false;
      const baseStage = (window.MAPS && window.MAPS[G.stageId]) || null;
      if (baseStage) {
        applyLiveMap(baseStage);
        showToast("🔄 マップを元に戻しました", null, 2500);
      }
    }

    if (typeof BroadcastChannel !== "undefined") {
      try {
        const bc = new BroadcastChannel("riiko-map-sync");
        bc.onmessage = (e) => {
          if (e.data) {
            if (e.data.type === "map-updated") {
              onMapUpdated(e.data.stageId, e.data.map);
            } else if (e.data.type === "map-cleared") {
              onMapCleared(e.data.stageId);
            }
          }
        };
      } catch (e) {}
    }

    window.addEventListener("storage", (e) => {
      if (e.key && (e.key.startsWith("riiko.map.") || e.key === "riiko.mapeditor.v1")) {
        onMapUpdated(G.stageId);
      }
    });
  }

  setupMapSyncListener();
})();
