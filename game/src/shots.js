// Astral Drift — screenshot scenes.
// One file, one job: deterministic demo states for the game's own
// screenshots. Each scene drives the real game into a real state — a
// title, a flight, a scan, a victory — and freezes the simulation so the
// frame stays still for the camera. Nothing here draws; render.js does.

import { logLine } from './scan.js';

// Apply a scene by name. Returns true when a scene was applied.
export function applyScene(game, name, now) {
  const { ship, galaxy, expedition } = game;
  const planetById = (id) => galaxy.planets.find((p) => p.id === id);
  game.frozen = true;

  if (name === 'title') {
    game.state = 'title';
    parkNearStation(game);
    return true;
  }

  if (name === 'explore') {
    game.state = 'playing';
    const aurelia = planetById('aurelia');
    const thalea = planetById('thalea');
    aurelia.charted = true;
    thalea.charted = true;
    expedition.data = 2;
    expedition.scansDone = 2;
    expedition.ore = 16;
    expedition.score = 66;
    expedition.log.length = 0;
    logLine(expedition, 12, 'Departed Meridian Station. Fuel full, hull sound.', 'info');
    logLine(expedition, 48, 'AURELIA charted — Desert world. Ferrite ore detected.', 'find');
    logLine(expedition, 96, 'Harvested 8 ore on AURELIA (Ferrite ore).', 'good');
    logLine(expedition, 141, 'THALEA charted — Ocean world. Xenospores detected.', 'find');
    logLine(expedition, 148, 'Harvested 8 ore on THALEA (Xenospores).', 'good');
    // Mid-flight between Thalea and Korrigan, engines lit.
    ship.x = thalea.x + 420;
    ship.y = thalea.y - 260;
    ship.vx = 190;
    ship.vy = -70;
    ship.angle = Math.atan2(-70, 190);
    ship.thrusting = true;
    ship.thrustLevel = 1;
    ship.fuel = 72;
    game.timeLeft = 282;
    game.missionElapsed = 78;
    game.camera.x = ship.x;
    game.camera.y = ship.y;
    return true;
  }

  if (name === 'scan') {
    game.state = 'playing';
    const aurelia = planetById('aurelia');
    const thalea = planetById('thalea');
    const korrigan = planetById('korrigan');
    const vesk = planetById('vesk');
    aurelia.charted = true;
    thalea.charted = true;
    korrigan.charted = true;
    expedition.data = 3;
    expedition.scansDone = 3;
    expedition.ore = 24;
    expedition.score = 107;
    expedition.log.length = 0;
    logLine(expedition, 12, 'Departed Meridian Station. Fuel full, hull sound.', 'info');
    logLine(expedition, 48, 'AURELIA charted — Desert world. Ferrite ore detected.', 'find');
    logLine(expedition, 141, 'THALEA charted — Ocean world. Xenospores detected.', 'find');
    logLine(expedition, 203, 'KORRIGAN charted — Ice world. Cryo-ice detected.', 'find');
    logLine(expedition, 214, 'Cryo-ice refined on KORRIGAN — fuel +25.', 'good');
    // Parked in Vesk's scan ring, beam halfway through.
    ship.x = vesk.x - (vesk.radius + 120);
    ship.y = vesk.y + 60;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = Math.atan2(vesk.y - ship.y, vesk.x - ship.x);
    ship.fuel = 81;
    expedition.scan = { planet: vesk, progress: 0.55 };
    game.timeLeft = 214;
    game.missionElapsed = 146;
    game.camera.x = (ship.x + vesk.x) / 2;
    game.camera.y = (ship.y + vesk.y) / 2;
    return true;
  }

  if (name === 'victory') {
    game.state = 'end';
    game.endKind = 'win';
    game.endReason = 'All six worlds charted, 48 ore aboard, docked at Meridian Station with 2:41 to spare.';
    for (const planet of galaxy.planets) planet.charted = true;
    expedition.data = 6;
    expedition.scansDone = 6;
    expedition.artifacts = 1;
    expedition.ore = 48;
    expedition.score = 742;
    expedition.log.length = 0;
    logLine(expedition, 12, 'Departed Meridian Station. Fuel full, hull sound.', 'info');
    logLine(expedition, 48, 'AURELIA charted — Desert world. Ferrite ore detected.', 'find');
    logLine(expedition, 141, 'THALEA charted — Ocean world. Xenospores detected.', 'find');
    logLine(expedition, 203, 'KORRIGAN charted — Ice world. Cryo-ice detected.', 'find');
    logLine(expedition, 260, 'VESK charted — Volcanic world. Obsidian glass detected.', 'find');
    logLine(expedition, 288, 'NYX-9 charted — Ringed giant. Helium-3 detected.', 'find');
    logLine(expedition, 312, 'THE VEIL answered. A derelict archive, older than the charts — first contact data secured.', 'find');
    logLine(expedition, 319, 'Docked at Meridian Station. Expedition complete.', 'good');
    parkNearStation(game);
    ship.fuel = 64;
    game.timeLeft = 161;
    game.missionElapsed = 199;
    game.camera.x = ship.x;
    game.camera.y = ship.y;
    return true;
  }

  game.frozen = false;
  return false;
}

function parkNearStation(game) {
  const { ship, galaxy } = game;
  ship.x = galaxy.station.x + 90;
  ship.y = galaxy.station.y + 40;
  ship.vx = 0;
  ship.vy = 0;
  ship.angle = -Math.PI / 2;
  ship.thrusting = false;
  game.camera.x = ship.x;
  game.camera.y = ship.y;
}

// The log line the HUD shows when a scene is a fresh flight.
export function seedDepartureLog(game) {
  const { expedition } = game;
  logLine(expedition, 0, 'Departed Meridian Station. Fuel full, hull sound.', 'info');
  logLine(expedition, 0, 'Mission: chart 6 worlds, bring home 40 ore, dock before the clock runs out.', 'info');
}
