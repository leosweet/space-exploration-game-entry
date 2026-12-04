// Astral Drift — the game itself.
// One file, one job: own the game object, the loop and the state machine,
// and wire input to the modules that do the work. Canvas drawing lives in
// render.js, the HUD in hud.js, physics in ship.js, discovery in scan.js.

import { GAME_TITLE, GAME_SUBTITLE, SHIP_NAME, STATION_NAME, MISSION, SHIP, WORLD, SCORE } from './config.js';
import { buildGalaxy, distanceToStation } from './galaxy.js';
import { createShip, stepShip } from './ship.js';
import {
  createExpedition,
  tryStartScan,
  stepScan,
  tryStartHarvest,
  stepHarvest,
  veilArtifact,
  objectivesComplete,
  logLine,
} from './scan.js';
import { drawGame, drawMinimap, fitCanvas, createCamera } from './render.js';
import { updateHud, showScreen, fillTitleScreen } from './hud.js';
import {
  createAudio,
  playTone,
  playScanPing,
  playDiscovery,
  playHarvest,
  playAlarm,
  playClick,
  setThrustHum,
  toggleMute,
} from './audio.js';
import { applyScene, seedDepartureLog } from './shots.js';

const canvas = document.getElementById('game-canvas');
const minimapCanvas = document.getElementById('minimap');
const ctx = canvas.getContext('2d');

function newGame() {
  const galaxy = buildGalaxy(WORLD.seed);
  const ship = createShip(galaxy.station.x + 90, galaxy.station.y + 40);
  const expedition = createExpedition();
  return {
    galaxy,
    ship,
    expedition,
    camera: createCamera(),
    audio: createAudio(),
    state: 'title', // title | playing | paused | end
    timeLeft: MISSION.timeLimitSec,
    missionElapsed: 0,
    endKind: null, // win | lose
    endReason: '',
    frozen: false, // screenshot scenes freeze the simulation
    view: null,
    input: {
      thrust: false,
      left: false,
      right: false,
      aimX: null,
      aimY: null,
      mouseX: 0,
      mouseY: 0,
    },
  };
}

let game = newGame();
window.__game = game; // the play-test hook: console and CDP read this.

// Report boot errors into the DOM so a headless smoke test can see them.
window.addEventListener('error', (event) => {
  document.title = `ERROR: ${event.message}`;
  const badge = document.getElementById('smoke-badge');
  if (badge) badge.textContent = `ERROR: ${event.message}`;
});

// ---- input ---------------------------------------------------------------

const keys = new Set();

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  keys.add(event.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
  if (event.code === 'Enter' && (game.state === 'title' || game.state === 'end')) startGame();
  if (event.code === 'KeyP' || event.code === 'Escape') togglePause();
  if (event.code === 'KeyM') {
    const muted = toggleMute(game.audio);
    document.getElementById('btn-mute').textContent = muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
  }
  if (event.code === 'KeyR' && game.state === 'end') startGame();
  if (game.state !== 'playing') return;
  if (event.code === 'KeyQ') {
    const status = tryStartScan(game, performance.now());
    if (game.expedition.scan) playScanPing(game.audio);
    else flashHint(status);
  }
  if (event.code === 'KeyE') {
    const status = tryStartHarvest(game);
    if (!game.expedition.harvest) flashHint(status);
  }
  if (event.code === 'KeyF') tryDock();
});

window.addEventListener('keyup', (event) => keys.delete(event.code));

canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  game.input.mouseX = event.clientX - rect.left;
  game.input.mouseY = event.clientY - rect.top;
});

// Click: set an autopilot waypoint in world space. Clicking a world in
// scan range starts a scan instead — the mouse does what you meant.
canvas.addEventListener('click', (event) => {
  if (game.state !== 'playing') return;
  const rect = canvas.getBoundingClientRect();
  const sx = event.clientX - rect.left;
  const sy = event.clientY - rect.top;
  const world = screenToWorld(game, sx, sy);
  game.input.aimX = world.x;
  game.input.aimY = world.y;
  const near = game.galaxy.planets.find(
    (p) => Math.hypot(p.x - world.x, p.y - world.y) < p.radius + 40,
  );
  if (near && Math.hypot(near.x - game.ship.x, near.y - game.ship.y) - near.radius < MISSION.scanRange) {
    const status = tryStartScan(game, performance.now());
    if (game.expedition.scan) playScanPing(game.audio);
    else flashHint(status);
    return;
  }
  if (near) {
    // Autopilot to a standoff point off the planet's shoulder, inside
    // scan range but clear of the surface, so the ship parks to work.
    const dx = game.ship.x - near.x;
    const dy = game.ship.y - near.y;
    const d = Math.hypot(dx, dy) || 1;
    const stand = near.radius + 100;
    game.ship.autopilot = {
      x: near.x + (dx / d) * stand,
      y: near.y + (dy / d) * stand,
    };
    game.input.aimX = game.ship.autopilot.x;
    game.input.aimY = game.ship.autopilot.y;
    playClick(game.audio);
    return;
  }
  game.ship.autopilot = { x: world.x, y: world.y };
  playClick(game.audio);
});

function screenToWorld(g, sx, sy) {
  const view = g.view || { w: canvas.clientWidth, h: canvas.clientHeight };
  return {
    x: g.camera.x + (sx - view.w / 2) / g.camera.zoom,
    y: g.camera.y + (sy - view.h / 2) / g.camera.zoom,
  };
}

// ---- buttons -------------------------------------------------------------

document.getElementById('btn-start').addEventListener('click', () => {
  playClick(game.audio);
  startGame();
});
document.getElementById('btn-resume').addEventListener('click', () => togglePause());
document.getElementById('btn-restart').addEventListener('click', () => {
  playClick(game.audio);
  startGame();
});
document.getElementById('btn-scan').addEventListener('click', () => {
  if (game.state !== 'playing') return;
  const status = tryStartScan(game, performance.now());
  if (game.expedition.scan) playScanPing(game.audio);
  else flashHint(status);
});
document.getElementById('btn-harvest').addEventListener('click', () => {
  if (game.state !== 'playing') return;
  const status = tryStartHarvest(game);
  if (!game.expedition.harvest) flashHint(status);
});
document.getElementById('btn-dock').addEventListener('click', () => tryDock());
document.getElementById('btn-pause').addEventListener('click', () => togglePause());
document.getElementById('btn-mute').addEventListener('click', (event) => {
  const muted = toggleMute(game.audio);
  event.currentTarget.textContent = muted ? '🔇 SOUND OFF' : '🔊 SOUND ON';
});

let hintTimer = null;
function flashHint(text) {
  const hint = document.getElementById('hud-hint');
  hint.textContent = text;
  hint.classList.add('flash');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => hint.classList.remove('flash'), 1600);
}

// ---- state changes --------------------------------------------------------

function startGame() {
  const keepAudio = game.audio;
  const keepMuted = keepAudio.muted;
  game = newGame();
  game.audio = keepAudio;
  game.audio.muted = keepMuted;
  window.__game = game;
  game.state = 'playing';
  seedDepartureLog(game);
  showScreen(game, null);
  playTone(game.audio, { from: 330, to: 660, dur: 0.3, type: 'triangle', gain: 0.1 });
}

function togglePause() {
  if (game.state === 'playing') {
    game.state = 'paused';
    showScreen(game, 'pause');
    setThrustHum(game.audio, false);
  } else if (game.state === 'paused') {
    game.state = 'playing';
    showScreen(game, null);
  }
}

function tryDock() {
  if (game.state !== 'playing') return;
  const dist = distanceToStation(game.galaxy, game.ship.x, game.ship.y);
  if (dist > MISSION.stationDockRange) {
    flashHint('Too far from Meridian Station to dock.');
    return;
  }
  if (!objectivesComplete(game)) {
    flashHint('Docking is for the end: chart 6 worlds and bring home 40 ore first.');
    return;
  }
  endGame('win', 'All six worlds charted, ore aboard, docked at Meridian Station.');
}

function endGame(kind, reason) {
  game.state = 'end';
  game.endKind = kind;
  game.endReason = reason;
  if (kind === 'win') {
    game.expedition.score += Math.round(game.timeLeft) * SCORE.timeBonusPerSec;
    playDiscovery(game.audio);
  } else {
    playAlarm(game.audio);
  }
  setThrustHum(game.audio, false);
  showScreen(game, 'end');
}

// ---- the loop -------------------------------------------------------------

let last = performance.now();
let frames = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frames += 1;

  if (!game.frozen && game.state === 'playing') {
    stepPlaying(game, dt, now);
  }

  // Camera eases toward the ship.
  const cam = game.camera;
  cam.x += (game.ship.x - cam.x) * Math.min(1, dt * 4);
  cam.y += (game.ship.y - cam.y) * Math.min(1, dt * 4);

  game.view = fitCanvas(canvas);
  drawGame(ctx, game.view, game, now);
  drawMinimap(minimapCanvas, game);
  updateHud(game);

  if (frames === 90) {
    document.title = `${GAME_TITLE} — ready`;
    const badge = document.getElementById('smoke-badge');
    if (badge) badge.textContent = 'READY';
  }
}

function stepPlaying(g, dt, now) {
  const input = g.input;
  input.thrust = keys.has('KeyW') || keys.has('ArrowUp');
  input.left = keys.has('KeyA') || keys.has('ArrowLeft');
  input.right = keys.has('KeyD') || keys.has('ArrowRight');
  if (input.thrust || input.left || input.right) g.ship.autopilot = null;

  const hit = stepShip(g.ship, input, g.galaxy, dt, now);
  if (hit === 'asteroid') {
    playAlarm(g.audio);
    logLine(g.expedition, g.missionElapsed, 'Hull strike — asteroid impact. Hull -12.', 'warn');
  } else if (hit === 'star') {
    playAlarm(g.audio);
    logLine(g.expedition, g.missionElapsed, 'Too close to Helios Prime — hull scorching!', 'warn');
  }
  setThrustHum(g.audio, g.ship.thrusting);

  // Scan and harvest channels advance while the ship holds position.
  const scanned = stepScan(g, dt, g.missionElapsed, now);
  if (scanned) {
    playDiscovery(g.audio);
    if (scanned.id === 'veil') veilArtifact(g, g.missionElapsed, now);
  }
  const yielded = stepHarvest(g, dt, g.missionElapsed, now);
  if (yielded) playHarvest(g.audio);

  // Refuel at the station, free and fast — the safe harbour.
  const stationDist = distanceToStation(g.galaxy, g.ship.x, g.ship.y);
  g.ship.docked = stationDist < MISSION.stationDockRange;
  if (g.ship.docked && g.ship.fuel < SHIP.fuelMax) {
    g.ship.fuel = Math.min(SHIP.fuelMax, g.ship.fuel + MISSION.stationRefuelPerSec * dt);
  }

  // The clock is the mission: it only runs while playing.
  g.missionElapsed += dt;
  g.timeLeft -= dt;

  if (g.ship.hull <= 0) {
    endGame('lose', 'Hull integrity zero — the Wayfarer broke apart in the belt.');
  } else if (g.ship.fuel <= 0) {
    endGame('lose', 'Fuel exhausted, drifting cold — rescue beacon sent, expedition over.');
  } else if (g.timeLeft <= 0) {
    endGame('lose', 'The window closed — the clock ran out before the crew came home.');
  }
}

// ---- boot ----------------------------------------------------------------

document.getElementById('game-title').textContent = GAME_TITLE;
document.getElementById('game-subtitle').textContent = GAME_SUBTITLE;
document.getElementById('ship-name').textContent = SHIP_NAME;
document.getElementById('station-name').textContent = STATION_NAME;
fillTitleScreen();
showScreen(game, 'title');

// A screenshot scene (?scene=title|explore|scan|victory) drives the real
// game into that state and freezes it for the camera.
const scene = new URLSearchParams(window.location.search).get('scene');
if (scene) {
  applyScene(game, scene, performance.now());
  if (game.state === 'end') showScreen(game, 'end');
  else if (game.state === 'title') showScreen(game, 'title');
  else showScreen(game, null);
  updateHud(game);
}

requestAnimationFrame(frame);
