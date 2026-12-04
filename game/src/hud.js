// Astral Drift — the HUD.
// One file, one job: the DOM around the canvas — resource figures, the
// mission clock, the discovery log, the screens, and the buttons. The
// canvas draws the world; this file tells the crew what it means.

import { MISSION, SHIP } from './config.js';
import { chartedCount, distanceToStation, nearestPlanetInReach } from './galaxy.js';
import { scanBlockedReason, objectivesComplete } from './scan.js';

function $(id) {
  return document.getElementById(id);
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function fmtLogTime(seconds) {
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

// Refresh every HUD figure from the live game state. Cheap enough to run
// every frame; the log list only re-renders when it grows.
export function updateHud(game) {
  const { ship, galaxy, expedition } = game;
  $('hud-fuel-fill').style.width = `${(ship.fuel / SHIP.fuelMax) * 100}%`;
  $('hud-fuel-num').textContent = `${Math.round(ship.fuel)}`;
  $('hud-fuel-fill').classList.toggle('low', ship.fuel < 25);
  $('hud-hull-fill').style.width = `${(ship.hull / SHIP.hullMax) * 100}%`;
  $('hud-hull-num').textContent = `${Math.round(ship.hull)}`;
  $('hud-hull-fill').classList.toggle('low', ship.hull < 30);
  $('hud-ore').textContent = `${expedition.ore} / ${MISSION.oreGoal}`;
  $('hud-data').textContent = String(expedition.data);
  $('hud-artifact').textContent = String(expedition.artifacts);
  $('hud-charted').textContent = `${chartedCount(galaxy)} / ${MISSION.planetsToChart}`;
  $('hud-score').textContent = String(expedition.score);
  $('hud-clock').textContent = fmtClock(game.timeLeft);
  $('hud-clock').classList.toggle('low', game.timeLeft < 60);
  $('hud-coords').textContent = `X ${Math.round(ship.x)} · Y ${Math.round(ship.y)}`;
  $('hud-speed').textContent = `${Math.round(Math.hypot(ship.vx, ship.vy))} m/s`;

  // The contextual hint: what the ship can do from exactly here.
  $('hud-hint').textContent = hintFor(game);

  // Scan / harvest buttons enable only when they would do something.
  const nearScan = nearestPlanetInReach(galaxy, ship.x, ship.y, MISSION.scanRange);
  const nearHarvest = nearestPlanetInReach(galaxy, ship.x, ship.y, MISSION.harvestRange);
  $('btn-scan').disabled = !nearScan || !!scanBlockedReason(galaxy, nearScan) || !!expedition.scan;
  $('btn-harvest').disabled =
    !nearHarvest || !nearHarvest.charted || nearHarvest.id === 'veil' || !!expedition.harvest;

  // The discovery log, newest at the bottom, auto-scrolled.
  const list = $('log-list');
  if (list.dataset.count !== String(expedition.log.length)) {
    list.dataset.count = String(expedition.log.length);
    list.innerHTML = '';
    for (const entry of expedition.log.slice(-14)) {
      const li = document.createElement('li');
      li.className = `log-${entry.kind}`;
      li.textContent = `[${fmtLogTime(entry.t)}] ${entry.text}`;
      list.appendChild(li);
    }
    list.scrollTop = list.scrollHeight;
  }

  // Return-home banner once the objectives are done.
  $('hud-return').classList.toggle('show', objectivesComplete(game) && game.state === 'playing');
}

function hintFor(game) {
  const { ship, galaxy, expedition } = game;
  if (ship.fuel <= 0) return 'OUT OF FUEL — drift… the mission ends stranded.';
  if (expedition.scan) return `Scanning ${expedition.scan.planet.name} — hold position…`;
  if (expedition.harvest) return `Harvesting ${expedition.harvest.planet.name} — hold position…`;
  const stationDist = distanceToStation(galaxy, ship.x, ship.y);
  if (stationDist < 200 && ship.fuel < SHIP.fuelMax) {
    return objectivesComplete(game)
      ? 'Docked range — press DOCK to finish the expedition.'
      : 'Near Meridian Station — refuelling…';
  }
  const near = nearestPlanetInReach(galaxy, ship.x, ship.y, MISSION.scanRange);
  if (near) {
    const blocked = scanBlockedReason(galaxy, near);
    if (blocked) return `${near.name}: ${blocked}.`;
    if (near.charted) {
      return near.id === 'veil'
        ? `${near.name} charted — the Signal is secured.`
        : `${near.name} charted — press HARVEST (E) for ${near.resource}.`;
    }
    return `${near.name} in range — press SCAN (Q) to chart it.`;
  }
  const far = nearestPlanetInReach(galaxy, ship.x, ship.y, 700);
  if (far) return `Approaching ${far.name} — ${Math.round(Math.hypot(far.x - ship.x, far.y - ship.y))} km out.`;
  return 'WASD / arrows thrust · click a world to autopilot · Q scan · E harvest';
}

// Screens: title, pause and the end screen. Only one is visible at a time.
export function showScreen(game, name) {
  for (const id of ['screen-title', 'screen-pause', 'screen-end']) {
    $(id).classList.toggle('show', id === `screen-${name}`);
  }
  if (name === 'end') fillEndScreen(game);
}

function fillEndScreen(game) {
  const { expedition, galaxy } = game;
  $('end-title').textContent = game.endKind === 'win' ? 'EXPEDITION COMPLETE' : 'EXPEDITION LOST';
  $('end-title').className = game.endKind === 'win' ? 'end-win' : 'end-lose';
  $('end-reason').textContent = game.endReason || '';
  $('end-charted').textContent = `${chartedCount(galaxy)} / ${MISSION.planetsToChart} worlds charted`;
  $('end-ore').textContent = `${expedition.ore} ore · ${expedition.data} scans · ${expedition.artifacts} artifact`;
  $('end-time').textContent = `Mission time ${fmtClock(game.missionElapsed)} · score ${expedition.score}`;
  const list = $('end-log');
  list.innerHTML = '';
  for (const entry of expedition.log) {
    const li = document.createElement('li');
    li.className = `log-${entry.kind}`;
    li.textContent = `[${fmtLogTime(entry.t)}] ${entry.text}`;
    list.appendChild(li);
  }
}

// The title screen's mission briefing, filled from the config.
export function fillTitleScreen() {
  $('title-planets').textContent = String(MISSION.planetsToChart);
  $('title-ore').textContent = String(MISSION.oreGoal);
  $('title-time').textContent = `${Math.round(MISSION.timeLimitSec / 60)}:00`;
}
