// Astral Drift — the ship.
// One file, one job: position, inertia, thrust, autopilot and collisions.
// The ship never reads the DOM; main.js feeds it input, render.js draws it.

import { SHIP, WORLD } from './config.js';

export function createShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    thrusting: false,
    thrustLevel: 0,
    autopilot: null, // { x, y } waypoint, or null
    trail: [], // engine exhaust particles, newest last
    invulnerableUntil: 0, // ms timestamp, brief mercy after a hit
    docked: false,
  };
}

// One physics step. `input` is { thrust, left, right, aimX, aimY } in
// world space; `now` is the performance clock in ms; `dt` seconds.
export function stepShip(ship, input, galaxy, dt, now) {
  ship.thrusting = false;
  ship.thrustLevel = 0;

  if (ship.fuel > 0) {
    // Aim the nose at the mouse; A/D (or arrows) rotate it too.
    if (input.aimX !== null && input.aimY !== null) {
      const want = Math.atan2(input.aimY - ship.y, input.aimX - ship.x);
      ship.angle = turnToward(ship.angle, want, SHIP.turnRate * dt);
    }
    if (input.left) ship.angle -= SHIP.turnRate * dt;
    if (input.right) ship.angle += SHIP.turnRate * dt;

    if (input.thrust) {
      ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
      ship.thrusting = true;
      ship.thrustLevel = 1;
      ship.fuel = Math.max(0, ship.fuel - 5 * dt);
      spawnExhaust(ship);
    }
  }

  // Autopilot: steer toward the waypoint and burn when roughly aligned.
  if (ship.autopilot && ship.fuel > 0) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 40) {
      // Arrival burn: kill the drift so the ship parks at the waypoint
      // instead of sailing past it and out of scan range.
      ship.vx *= 0.1;
      ship.vy *= 0.1;
      ship.autopilot = null;
    } else {
      const want = Math.atan2(dy, dx);
      ship.angle = turnToward(ship.angle, want, SHIP.turnRate * dt);
      const facing = Math.abs(angleDiff(ship.angle, want));
      const speed = Math.hypot(ship.vx, ship.vy);
      // Brake the approach: come in slow when close, or the ship
      // overshoots the waypoint at full speed.
      const approachCap = dist < 220 ? 130 : SHIP.maxSpeed * 0.9;
      if (facing < 0.5 && speed < approachCap) {
        ship.vx += Math.cos(ship.angle) * SHIP.thrust * 0.8 * dt;
        ship.vy += Math.sin(ship.angle) * SHIP.thrust * 0.8 * dt;
        ship.thrusting = true;
        ship.thrustLevel = 0.8;
        ship.fuel = Math.max(0, ship.fuel - 5 * dt);
        spawnExhaust(ship);
      }
    }
  }

  // Idle systems sip fuel; drag bleeds speed; clamp to the speed limit.
  ship.fuel = Math.max(0, ship.fuel - 0.25 * dt);
  const dragFactor = Math.exp(-SHIP.drag * dt);
  ship.vx *= dragFactor;
  ship.vy *= dragFactor;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The system has an edge: the star's gravity well turns the ship back.
  const edge = Math.hypot(ship.x, ship.y);
  const limit = Math.min(WORLD.width, WORLD.height) / 2 - 60;
  if (edge > limit) {
    const nx = ship.x / edge;
    const ny = ship.y / edge;
    ship.x = nx * limit;
    ship.y = ny * limit;
    const outward = ship.vx * nx + ship.vy * ny;
    if (outward > 0) {
      ship.vx -= outward * nx * 1.6;
      ship.vy -= outward * ny * 1.6;
    }
  }

  // Planets are solid: the ship bounces off their surface instead of
  // flying through them, and never takes damage from the touch.
  for (const planet of galaxy.planets) {
    const dx = ship.x - planet.x;
    const dy = ship.y - planet.y;
    const d = Math.hypot(dx, dy);
    const minDist = planet.radius + SHIP.radius;
    if (d < minDist && d > 0) {
      const nx = dx / d;
      const ny = dy / d;
      ship.x = planet.x + nx * minDist;
      ship.y = planet.y + ny * minDist;
      const outward = ship.vx * nx + ship.vy * ny;
      if (outward < 0) {
        ship.vx -= outward * nx * 1.5;
        ship.vy -= outward * ny * 1.5;
      }
      if (ship.autopilot) ship.autopilot = null;
    }
  }

  // Asteroid hits: damage, bounce, brief invulnerability, sparks.
  for (const rock of galaxy.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const d = Math.hypot(dx, dy);
    if (d < SHIP.radius + rock.r && now > ship.invulnerableUntil) {
      ship.hull = Math.max(0, ship.hull - SHIP.asteroidHitDamage);
      ship.invulnerableUntil = now + 900;
      const nx = dx / (d || 1);
      const ny = dy / (d || 1);
      ship.vx = nx * 190 + rock.drift * Math.cos(rock.driftAngle);
      ship.vy = ny * 190 + rock.drift * Math.sin(rock.driftAngle);
      ship.hitFlash = now;
      return 'asteroid';
    }
  }

  // The star burns: drift too close and the hull cooks.
  const starDist = Math.hypot(ship.x, ship.y);
  if (starDist < WORLD.starRadius + 60 && now > ship.invulnerableUntil) {
    ship.hull = Math.max(0, ship.hull - 8);
    ship.invulnerableUntil = now + 900;
    ship.hitFlash = now;
    const nx = ship.x / (starDist || 1);
    const ny = ship.y / (starDist || 1);
    ship.vx += nx * 220;
    ship.vy += ny * 220;
    return 'star';
  }

  // Age the exhaust trail.
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  return null;
}

function spawnExhaust(ship) {
  const back = ship.angle + Math.PI;
  ship.trail.push({
    x: ship.x + Math.cos(back) * 16,
    y: ship.y + Math.sin(back) * 16,
    vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 30,
    vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 30,
    life: 0.45,
    maxLife: 0.45,
  });
  if (ship.trail.length > 60) ship.trail.shift();
  for (const p of ship.trail) {
    p.x += p.vx * 0.016;
    p.y += p.vy * 0.016;
  }
}

// Shortest signed turn from `from` toward `to`, capped at `maxStep`.
export function turnToward(from, to, maxStep) {
  const diff = angleDiff(from, to);
  if (Math.abs(diff) <= maxStep) return to;
  return from + Math.sign(diff) * maxStep;
}

export function angleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
