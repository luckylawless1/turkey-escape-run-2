// Turkey Run 2 — state machine, frame loop, screenshot shot mode and the
// debug hooks the playtest drives. The game runs on one canvas, 1280x720,
// with no network request and no assets: every pixel is drawn in code.
import { GAME, STAGES, TURKEY, POINTS } from './config.js';
import { makeRng } from './random.js';
import { createAudio } from './audio.js';
import { createInput, bindInput } from './input.js';
import { createFarmer, updateFarmer, farmerScreenX } from './farmer.js';
import { createWorld, updateWorld, throwKnife, stageAt, addFloat, addParticles, screenXOf } from './world.js';
import { createTurkey, updateTurkey } from './physics.js';
import { renderGame } from './render.js';
import { drawHud, drawTitle, drawCaught, drawEscaped, drawButton, hitButton } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = GAME.width;
canvas.height = GAME.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261127');
const shot = params.get('shot') || '';

const audio = createAudio();
const input = createInput();
bindInput(input, canvas);

function readBest() {
  try {
    return Number(localStorage.getItem(GAME.bestKey) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(v) {
  try {
    localStorage.setItem(GAME.bestKey, String(Math.floor(v)));
  } catch {
    // Storage may be off; the best score is a nicety, not the game.
  }
}

function newGame() {
  const rng = makeRng(seed + Math.floor(Math.random() * 100000));
  return {
    mode: 'title',
    time: 0,
    distance: 0,
    speed: STAGES[0].baseSpeed,
    score: 0,
    combo: 1,
    comboTimer: 0,
    best: readBest(),
    hearts: TURKEY.maxHearts,
    gap: 18,
    stage: 0,
    stageDef: STAGES[0],
    stageCardT: 0,
    shake: 0,
    runTime: 0,
    corn: 0,
    hides: 0,
    dashes: 0,
    turkey: createTurkey(),
    farmer: createFarmer(),
    world: createWorld(),
    rng,
    audio,
    hoverStart: false,
    button: null,
  };
}

let G = newGame();

function resetRun() {
  const best = G.best;
  G = newGame();
  G.best = best;
  G.mode = 'playing';
  G.stageCardT = 2.2;
  audio.ensure();
  audio.startMusic();
  audio.click();
}

function endRun(kind) {
  if (G.mode !== 'playing') return;
  G.mode = kind;
  G.turkey.hidden = false;
  if (kind === 'escaped') {
    G.score += POINTS.escapeBonus + G.hearts * POINTS.heartBonus;
    audio.escaped();
    addParticles(G, GAME.turkeyX, GAME.groundY - 120, 30, '#9ad65a', 260, 200, 5);
  } else {
    audio.caught();
  }
  audio.stopMusic();
  if (G.score > G.best) {
    G.best = Math.floor(G.score);
    saveBest(G.best);
  }
}

function update(dt) {
  G.time += dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 1.6);

  // Mute works everywhere.
  if (input.muteQueued) {
    input.muteQueued = false;
    audio.ensure();
    audio.setMuted(!audio.muted);
  }

  if (G.mode === 'title') {
    if (input.startQueued || input.jumpQueued) {
      input.startQueued = false;
      input.jumpQueued = false;
      resetRun();
      return;
    }
    if (input.consumeClick() && G.button && hitButton(G.button, input.mouseX, input.mouseY)) resetRun();
    G.hoverStart = G.button ? hitButton(G.button, input.mouseX, input.mouseY) : false;
    return;
  }

  if (G.mode === 'caught' || G.mode === 'escaped') {
    if (input.restartQueued || input.startQueued) {
      input.restartQueued = false;
      input.startQueued = false;
      resetRun();
      return;
    }
    if (input.consumeClick() && G.button && hitButton(G.button, input.mouseX, input.mouseY)) resetRun();
    G.hoverStart = G.button ? hitButton(G.button, input.mouseX, input.mouseY) : false;
    return;
  }

  if (G.mode === 'paused') {
    if (input.pauseQueued) {
      input.pauseQueued = false;
      G.mode = 'playing';
      audio.startMusic();
    }
    if (input.restartQueued) {
      input.restartQueued = false;
      resetRun();
    }
    return;
  }

  // Playing.
  if (input.pauseQueued) {
    input.pauseQueued = false;
    G.mode = 'paused';
    audio.stopMusic();
    return;
  }
  if (input.restartQueued) {
    input.restartQueued = false;
    resetRun();
    return;
  }

  G.runTime += dt;
  if (G.comboTimer > 0) {
    G.comboTimer -= dt;
    if (G.comboTimer <= 0) G.combo = 1;
  }
  if (G.stageCardT > 0) G.stageCardT -= dt;

  const tEvents = updateTurkey(G, dt, input);
  if (tEvents.hide) {
    G.hides++;
    audio.hideRustle();
  }
  if (tEvents.emerge) audio.sneak();
  if (tEvents.dashed) G.dashes++;

  const fEvents = updateFarmer(G, dt);
  if (fEvents.threw) {
    throwKnife(G);
    audio.knifeWhoosh();
  }
  if (fEvents.chaseStarted) audio.spotted();
  if (G.farmer.spotted) {
    G.farmer.spotted = false;
    audio.spotted();
    addFloat(G, farmerScreenX(G.gap), GAME.groundY - 190, 'SPOTTED!', '#ff6a5a', 26);
  }

  updateWorld(G, dt);

  // Stage transitions.
  const stage = stageAt(G.distance);
  if (stage > G.stage) {
    G.stage = stage;
    G.stageDef = STAGES[stage];
    G.stageCardT = 2.4;
    G.score += POINTS.stageBonus;
    audio.stageClear();
    addFloat(G, GAME.turkeyX, GAME.groundY - 180, `STAGE BONUS +${POINTS.stageBonus}`, '#ffe9a8', 26);
  }

  audio.musicTick(G.stage);

  if (tEvents.caught || fEvents.caught) endRun('caught');
  else if (tEvents.escaped) endRun('escaped');
}

function render() {
  ctx.clearRect(0, 0, GAME.width, GAME.height);
  if (G.mode === 'title') {
    // A lively farmyard behind the title: the game idles in attract mode.
    renderGame(ctx, G);
    G.button = drawTitle(ctx, G);
    return;
  }
  renderGame(ctx, G);
  drawHud(ctx, G);
  if (G.mode === 'caught') G.button = drawCaught(ctx, G);
  else if (G.mode === 'escaped') G.button = drawEscaped(ctx, G);
  else G.button = null;
}

let last = performance.now();
let shotReady = false;
function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
  last = now;
  update(dt);
  render();
  if (!shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// --- screenshot shot mode: ?seed=N&shot=title|chase|hide|escaped -----------
function setupShot() {
  if (!shot) return;
  G.rng = makeRng(seed);
  if (shot === 'title') {
    G.mode = 'title';
  } else if (shot === 'chase') {
    G.mode = 'playing';
    G.distance = 120;
    G.gap = 6.8;
    G.score = 1240;
    G.combo = 3;
    G.farmer.state = 'chase';
    G.farmer.stateT = 1.2;
    G.farmer.throwT = 0.4;
    G.turkey.y = 120;
    G.turkey.vy = -300;
    G.turkey.grounded = false;
    G.world.obstacles.push({ dist: 131, kind: 'fence', w: 1.6, h: 62, passed: false });
    G.world.obstacles.push({ dist: 138, kind: 'bale', w: 2.2, h: 78, passed: false });
    G.world.pickups.push({ dist: 129, kind: 'corn', y: 120, taken: false });
    G.world.pickups.push({ dist: 131, kind: 'corn', y: 140, taken: false });
    G.world.thrown.push({ x: 420, y: GAME.groundY - 90, vx: 430, vy: 0, spin: 1.2 });
    G.world.nextSpawn = 220; // keep the staged scene clean for the photo
  } else if (shot === 'hide') {
    G.mode = 'playing';
    G.distance = 380;
    G.stage = 1;
    G.stageDef = STAGES[1];
    G.gap = 9;
    G.score = 3860;
    G.turkey.hidden = true;
    G.farmer.state = 'suspicious';
    G.farmer.stateT = 0.4;
    G.farmer.suspicion = 0.65;
    G.world.obstacles.push({ dist: 380, kind: 'haystack', w: 2.8, h: 86, passed: false });
    G.world.obstacles.push({ dist: 392, kind: 'oven', w: 2.6, h: 74, phase: 'warn', phaseT: 0.4, passed: false });
    G.world.pickups.push({ dist: 396, kind: 'pie', y: 30, taken: false });
    G.world.nextSpawn = 500; // keep the staged scene clean for the photo
  } else if (shot === 'escaped') {
    G.mode = 'escaped';
    G.distance = 1000;
    G.stage = 2;
    G.stageDef = STAGES[2];
    G.score = 12840;
    G.hearts = 2;
    G.corn = 47;
    G.hides = 3;
    G.dashes = 11;
    G.runTime = 96.4;
    G.best = 12840;
  }
}

setupShot();
requestAnimationFrame(frame);

// --- debug hooks for the playtest driver ------------------------------------
Object.defineProperty(window, '__gameDebug', {
  get() {
    return {
      mode: G.mode,
      distance: Math.round(G.distance * 10) / 10,
      score: Math.floor(G.score),
      hearts: G.hearts,
      gap: Math.round(G.gap * 10) / 10,
      turkeyY: Math.round(G.turkey.y),
      stage: G.stage,
      farmerState: G.farmer.state,
      combo: G.combo,
      stamina: Math.round(G.turkey.stamina),
      hidden: G.turkey.hidden,
      hides: G.hides,
      dashes: G.dashes,
    };
  },
});
window.__turkey = {
  forceCaught() {
    if (G.mode === 'playing') endRun('caught');
  },
  forceEscaped() {
    if (G.mode === 'playing') endRun('escaped');
  },
  start() {
    if (G.mode === 'title') resetRun();
  },
};

const status = document.getElementById('status');
if (status) status.textContent = 'Turkey Run 2: the turkey is running from the farmer.';
