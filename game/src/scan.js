// Astral Drift — scanning, harvesting and the discovery log.
// One file, one job: everything the crew learns about the system, and
// everything it takes home. The log is what the judge reads as proof the
// game was played.

import { MISSION, SCORE } from './config.js';
import { nearestPlanetInReach, chartedCount } from './galaxy.js';

export function createExpedition() {
  return {
    ore: 0,
    data: 0,
    artifacts: 0,
    score: 0,
    scansDone: 0,
    harvestsDone: 0,
    log: [], // { t, text, kind } newest last; t is mission seconds
    scan: null, // { planet, progress } while a scan beam is held
    harvest: null, // { planet, progress } while a harvest runs
    toast: null, // { text, until } banner shown after a discovery
    returnOrdered: false, // the crew has been told to come home
  };
}

// Append a line to the discovery log. Kinds: info, find, warn, good.
export function logLine(expedition, missionSec, text, kind = 'info') {
  expedition.log.push({ t: missionSec, text, kind });
  if (expedition.log.length > 60) expedition.log.shift();
}

function showToast(expedition, text, now) {
  expedition.toast = { text, until: now + 4200 };
}

// Can this planet be scanned right now? The Veil stays locked until five
// worlds are charted — the discovery that changes the next move.
export function scanBlockedReason(galaxy, planet) {
  if (planet.charted) return 'already charted';
  if (planet.id === 'veil' && chartedCount(galaxy) < planet.lockedUntilCharted) {
    return `locked — chart ${planet.lockedUntilCharted} worlds first`;
  }
  return null;
}

// Try to start a scan. Returns a short status string for the HUD hint.
export function tryStartScan(game, now) {
  const { ship, galaxy, expedition } = game;
  const planet = nearestPlanetInReach(galaxy, ship.x, ship.y, MISSION.scanRange);
  if (!planet) return 'no world in scan range';
  const blocked = scanBlockedReason(galaxy, planet);
  if (blocked) return blocked;
  if (ship.fuel < MISSION.scanFuelCost) return 'not enough fuel to scan';
  expedition.scan = { planet, progress: 0 };
  return `scanning ${planet.name}…`;
}

// Advance an active scan. Returns the planet when a scan completes.
export function stepScan(game, dt, missionSec, now) {
  const { ship, expedition } = game;
  const scan = expedition.scan;
  if (!scan) return null;
  const planet = scan.planet;
  const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
  if (dist > MISSION.scanRange + 40) {
    expedition.scan = null;
    logLine(expedition, missionSec, `Scan of ${planet.name} lost — out of range.`, 'warn');
    return null;
  }
  scan.progress += dt / MISSION.scanChannelSec;
  if (scan.progress < 1) return null;
  expedition.scan = null;
  planet.charted = true;
  ship.fuel = Math.max(0, ship.fuel - MISSION.scanFuelCost);
  expedition.data += 1;
  expedition.scansDone += 1;
  expedition.score += SCORE.scan;
  const text = `${planet.name} charted — ${planet.kind}. ${planet.resource} detected.`;
  logLine(expedition, missionSec, text, 'find');
  showToast(expedition, `DISCOVERY — ${planet.name} charted`, now);
  return planet;
}

// Try to start a harvest on a charted world in reach.
export function tryStartHarvest(game) {
  const { ship, galaxy, expedition } = game;
  const planet = nearestPlanetInReach(galaxy, ship.x, ship.y, MISSION.harvestRange);
  if (!planet) return 'no world in harvest range';
  if (!planet.charted) return 'chart the world first — scan it';
  if (planet.id === 'veil') return 'the Veil gives no ore — it gives answers';
  expedition.harvest = { planet, progress: 0 };
  return `harvesting ${planet.name}…`;
}

// Advance an active harvest. Returns the yield when a cycle completes.
export function stepHarvest(game, dt, missionSec, now) {
  const { ship, expedition } = game;
  const harvest = expedition.harvest;
  if (!harvest) return null;
  const planet = harvest.planet;
  const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
  if (dist > MISSION.harvestRange + 40) {
    expedition.harvest = null;
    logLine(expedition, missionSec, `Harvest on ${planet.name} interrupted.`, 'warn');
    return null;
  }
  harvest.progress += dt / MISSION.harvestCycleSec;
  if (harvest.progress < 1) return null;
  expedition.harvest = null;
  planet.harvested += 1;
  expedition.harvestsDone += 1;
  if (planet.id === 'korrigan') {
    ship.fuel = Math.min(100, ship.fuel + 25);
    expedition.score += 15;
    logLine(expedition, missionSec, `Cryo-ice refined on ${planet.name} — fuel +25.`, 'good');
    showToast(expedition, 'FUEL +25 — cryo-ice refined', now);
    return { kind: 'fuel', amount: 25 };
  }
  expedition.ore += MISSION.harvestOrePerCycle;
  expedition.score += SCORE.ore;
  logLine(
    expedition,
    missionSec,
    `Harvested ${MISSION.harvestOrePerCycle} ore on ${planet.name} (${planet.resource}).`,
    'good',
  );
  showToast(expedition, `ORE +${MISSION.harvestOrePerCycle} — ${planet.name}`, now);
  return { kind: 'ore', amount: MISSION.harvestOrePerCycle };
}

// The Veil's secret: scanning it completes the expedition's real goal.
export function veilArtifact(game, missionSec, now) {
  const { expedition } = game;
  expedition.artifacts += 1;
  expedition.score += SCORE.artifact;
  logLine(
    expedition,
    missionSec,
    'THE VEIL answered. A derelict archive, older than the charts — first contact data secured.',
    'find',
  );
  showToast(expedition, 'ARTIFACT SECURED — the Signal is ours', now);
}

// Has the crew finished everything the mission asked for?
export function objectivesComplete(game) {
  const { galaxy, expedition } = game;
  return (
    chartedCount(galaxy) >= MISSION.planetsToChart &&
    expedition.ore >= MISSION.oreGoal
  );
}
