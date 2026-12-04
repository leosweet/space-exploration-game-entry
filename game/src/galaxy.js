// Astral Drift — the star system.
// One file, one job: turn the seed into planets, a station, an asteroid
// belt, a starfield and nebula clouds. Nothing here moves; physics lives
// in ship.js and discovery in scan.js.

import { PLANETS, WORLD } from './config.js';
import { mulberry32, range, rangeInt } from './random.js';

// Build the whole system from the fixed seed. Same seed, same system.
export function buildGalaxy(seed) {
  const random = mulberry32(seed);

  const planets = PLANETS.map((def) => {
    const x = Math.cos(def.orbitAngle) * def.orbitRadius;
    const y = Math.sin(def.orbitAngle) * def.orbitRadius;
    return {
      ...def,
      x,
      y,
      charted: false,
      harvested: 0, // cycles already taken from this world
      spin: range(random, 0, Math.PI * 2),
      spinSpeed: range(random, 0.02, 0.12),
      craters: buildCraters(random, def.radius),
    };
  });

  // Meridian Station sits in a low orbit near Aurelia, the first world.
  const station = {
    name: 'Meridian Station',
    x: Math.cos(0.6) * 300,
    y: Math.sin(0.6) * 300,
    radius: 26,
    angle: 0,
  };

  // An asteroid belt between Vesk and Nyx-9: the hazard that makes a
  // straight line a bad route.
  const asteroids = [];
  for (let i = 0; i < 110; i++) {
    const angle = random() * Math.PI * 2;
    const radius = range(random, 1680, 1840);
    asteroids.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      r: range(random, 6, 20),
      rot: range(random, 0, Math.PI * 2),
      rotSpeed: range(random, -0.4, 0.4),
      drift: range(random, 2, 9),
      driftAngle: angle + Math.PI / 2,
      verts: buildRockVerts(random),
    });
  }

  // Background starfield in world space, three parallax depths.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [260, 150, 70][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: range(random, -WORLD.width / 2, WORLD.width / 2),
        y: range(random, -WORLD.height / 2, WORLD.height / 2),
        r: range(random, 0.6, 1.4 + layer * 0.5),
        twinkle: range(random, 0, Math.PI * 2),
        layer,
      });
    }
  }

  // Soft nebula clouds for depth: big, faint, coloured blobs.
  const nebulas = [];
  const nebulaColors = ['86, 92, 180', '140, 70, 160', '40, 120, 150', '170, 90, 70'];
  for (let i = 0; i < 9; i++) {
    nebulas.push({
      x: range(random, -2400, 2400),
      y: range(random, -1800, 1800),
      r: range(random, 420, 900),
      color: nebulaColors[i % nebulaColors.length],
      alpha: range(random, 0.05, 0.11),
    });
  }

  return { seed, planets, station, asteroids, stars, nebulas };
}

function buildCraters(random, planetRadius) {
  const craters = [];
  const count = rangeInt(random, 4, 8);
  for (let i = 0; i < count; i++) {
    const a = random() * Math.PI * 2;
    const d = random() * planetRadius * 0.55;
    craters.push({
      x: Math.cos(a) * d,
      y: Math.sin(a) * d,
      r: range(random, planetRadius * 0.08, planetRadius * 0.22),
    });
  }
  return craters;
}

function buildRockVerts(random) {
  const verts = [];
  const n = rangeInt(random, 7, 10);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    verts.push({ a, d: range(random, 0.7, 1.15) });
  }
  return verts;
}

// The planet the ship is closest to, when it is inside that planet's
// interaction radius (scan or harvest reach).
export function nearestPlanetInReach(galaxy, x, y, reach) {
  let best = null;
  let bestDist = Infinity;
  for (const planet of galaxy.planets) {
    const d = Math.hypot(planet.x - x, planet.y - y) - planet.radius;
    if (d < reach && d < bestDist) {
      best = planet;
      bestDist = d;
    }
  }
  return best;
}

// Distance from the ship to the station's dock ring.
export function distanceToStation(galaxy, x, y) {
  return Math.hypot(galaxy.station.x - x, galaxy.station.y - y);
}

// How far along the mission the crew is: charted worlds over the goal.
export function chartedCount(galaxy) {
  return galaxy.planets.filter((p) => p.charted).length;
}
