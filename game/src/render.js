// Astral Drift — rendering.
// One file, one job: everything the canvas shows. World space is centred
// on the star; the camera follows the ship. No game logic lives here.

import { WORLD, SHIP, MISSION, PALETTE } from './config.js';

export function createCamera() {
  return { x: 0, y: 0, zoom: 1 };
}

// Fit the canvas to its element and the device pixel ratio.
export function fitCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  return { w, h, dpr };
}

export function drawGame(ctx, view, game, now) {
  const { w, h, dpr } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, w, h);

  const cam = game.camera;
  const scale = cam.zoom;
  const ox = w / 2 - cam.x * scale;
  const oy = h / 2 - cam.y * scale;

  drawNebulas(ctx, game.galaxy, ox, oy, scale, cam);
  drawStars(ctx, game.galaxy, ox, oy, scale, cam, now);
  drawStar(ctx, ox, oy, scale, now);
  drawOrbits(ctx, game.galaxy, ox, oy, scale);
  drawStation(ctx, game.galaxy, ox, oy, scale, now);
  for (const planet of game.galaxy.planets) drawPlanet(ctx, planet, ox, oy, scale, now, game);
  drawAsteroids(ctx, game.galaxy, ox, oy, scale, now);
  drawWaypoint(ctx, game.ship, ox, oy, scale);
  drawShip(ctx, game.ship, ox, oy, scale, now);
  drawScanBeam(ctx, game, ox, oy, scale, now);
  drawToast(ctx, game, w, now);
}

function drawNebulas(ctx, galaxy, ox, oy, scale, cam) {
  for (const n of galaxy.nebulas) {
    const sx = n.x * scale * 0.92 + ox + cam.x * scale * 0.08;
    const sy = n.y * scale * 0.92 + oy + cam.y * scale * 0.08;
    const r = n.r * scale;
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    grad.addColorStop(0, `rgba(${n.color}, ${n.alpha})`);
    grad.addColorStop(1, `rgba(${n.color}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStars(ctx, galaxy, ox, oy, scale, cam, now) {
  for (const star of galaxy.stars) {
    const parallax = 1 - star.layer * 0.12;
    const sx = star.x * scale * parallax + ox + cam.x * scale * (1 - parallax);
    const sy = star.y * scale * parallax + oy + cam.y * scale * (1 - parallax);
    if (sx < -10 || sx > ctx.canvas.width + 10 || sy < -10 || sy > ctx.canvas.height + 10) continue;
    const tw = 0.55 + 0.45 * Math.sin(now / 700 + star.twinkle);
    ctx.globalAlpha = tw * (0.5 + star.layer * 0.2);
    ctx.fillStyle = star.layer === 2 ? '#cfe4ff' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, star.r * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, ox, oy, scale, now) {
  const sx = ox;
  const sy = oy;
  const r = WORLD.starRadius * scale;
  const pulse = 1 + 0.03 * Math.sin(now / 900);
  const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 3.2);
  grad.addColorStop(0, 'rgba(255, 214, 120, 0.95)');
  grad.addColorStop(0.25, 'rgba(255, 150, 60, 0.55)');
  grad.addColorStop(0.6, 'rgba(255, 110, 40, 0.12)');
  grad.addColorStop(1, 'rgba(255, 110, 40, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, 0, sx, sy, r * pulse);
  body.addColorStop(0, '#fff6c9');
  body.addColorStop(0.5, '#ffd66e');
  body.addColorStop(1, '#ff8a2a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 201, 0.9)';
  ctx.font = `600 ${Math.max(11, 13 * scale)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('HELIOS PRIME', sx, sy + r + 20);
}

function drawOrbits(ctx, galaxy, ox, oy, scale) {
  ctx.strokeStyle = 'rgba(143, 163, 189, 0.16)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 8]);
  for (const planet of galaxy.planets) {
    ctx.beginPath();
    ctx.arc(ox, oy, planet.orbitRadius * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawStation(ctx, galaxy, ox, oy, scale, now) {
  const s = galaxy.station;
  const sx = s.x * scale + ox;
  const sy = s.y * scale + oy;
  const r = s.radius * scale;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(now / 6000);
  ctx.strokeStyle = '#9fb6d8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1b2c49';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.moveTo(0, -r);
  ctx.lineTo(0, r);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `600 ${Math.max(11, 12 * scale)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('MERIDIAN STATION', sx, sy + r + 18);
}

function drawPlanet(ctx, planet, ox, oy, scale, now, game) {
  const sx = planet.x * scale + ox;
  const sy = planet.y * scale + oy;
  const r = planet.radius * scale;

  // Atmosphere halo.
  const halo = ctx.createRadialGradient(sx, sy, r * 0.8, sx, sy, r * 1.45);
  halo.addColorStop(0, planet.atmo);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sx, sy, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Rings for the giant.
  if (planet.rings) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(201, 184, 242, 0.55)';
    ctx.lineWidth = Math.max(2, 5 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.9, r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(201, 184, 242, 0.3)';
    ctx.lineWidth = Math.max(1, 2.5 * scale);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 2.2, r * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Body with a light-side gradient and craters.
  const body = ctx.createRadialGradient(
    sx - r * 0.4, sy - r * 0.4, r * 0.1, sx, sy, r,
  );
  body.addColorStop(0, planet.light);
  body.addColorStop(0.45, planet.body);
  body.addColorStop(1, planet.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  for (const c of planet.craters) {
    ctx.beginPath();
    ctx.arc(sx + c.x * scale, sy + c.y * scale, Math.max(1, c.r * scale), 0, Math.PI * 2);
    ctx.fill();
  }

  // The Veil shimmers: an anomaly, not a rock.
  if (planet.id === 'veil') {
    ctx.strokeStyle = `rgba(180, 154, 255, ${0.5 + 0.4 * Math.sin(now / 400)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 1.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, r * 1.5, now / 1500, now / 1500 + Math.PI * 1.2);
    ctx.stroke();
  }

  // Charted marker and name label.
  ctx.textAlign = 'center';
  if (planet.charted) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = `700 ${Math.max(11, 12 * scale)}px sans-serif`;
    ctx.fillText(`✓ ${planet.name}`, sx, sy - r - 10);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(11, 12 * scale)}px sans-serif`;
    ctx.fillText(planet.name, sx, sy - r - 10);
    ctx.fillStyle = PALETTE.dim;
    ctx.font = `${Math.max(10, 11 * scale)}px sans-serif`;
    ctx.fillText(planet.kind, sx, sy - r + 5);
  }

  // Scan-range hint when the ship is close.
  const ship = game.ship;
  const dist = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.radius;
  if (dist < 320 && !planet.charted) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx, sy, (planet.radius + 190) * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawAsteroids(ctx, galaxy, ox, oy, scale, now) {
  ctx.fillStyle = '#6b5a4a';
  ctx.strokeStyle = '#3d3227';
  ctx.lineWidth = 1.5;
  for (const rock of galaxy.asteroids) {
    const sx = rock.x * scale + ox;
    const sy = rock.y * scale + oy;
    if (sx < -40 || sx > ctx.canvas.width + 40 || sy < -40 || sy > ctx.canvas.height + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.rot + now * rock.rotSpeed * 0.0004);
    ctx.beginPath();
    rock.verts.forEach((v, i) => {
      const px = Math.cos(v.a) * v.d * rock.r * scale;
      const py = Math.sin(v.a) * v.d * rock.r * scale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawWaypoint(ctx, ship, ox, oy, scale) {
  if (!ship.autopilot) return;
  const sx = ship.autopilot.x * scale + ox;
  const sy = ship.autopilot.y * scale + oy;
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx - 16, sy);
  ctx.lineTo(sx + 16, sy);
  ctx.moveTo(sx, sy - 16);
  ctx.lineTo(sx, sy + 16);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.35)';
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.moveTo(ship.x * scale + ox, ship.y * scale + oy);
  ctx.lineTo(sx, sy);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawShip(ctx, ship, ox, oy, scale, now) {
  const sx = ship.x * scale + ox;
  const sy = ship.y * scale + oy;

  // Exhaust trail.
  for (const p of ship.trail) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = `rgba(255, ${Math.floor(140 + 80 * a)}, 60, ${a * 0.7})`;
    ctx.beginPath();
    ctx.arc(p.x * scale + ox, p.y * scale + oy, Math.max(1, 5 * a * scale), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flick = 14 + Math.random() * 10;
    const flame = ctx.createLinearGradient(0, 10, 0, 10 + flick * 1.6);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(0.5, 'rgba(255, 140, 50, 0.8)');
    flame.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + flick * 1.6);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a dart silhouette the eye knows at a glance.
  const flashing = ship.hitFlash && now - ship.hitFlash < 300;
  ctx.fillStyle = flashing ? '#ff8a8a' : '#e8eef7';
  ctx.strokeStyle = '#33465f';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(12, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(0, 12);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(0, -6, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Docked ring at the station.
  if (ship.docked) {
    ctx.strokeStyle = PALETTE.good;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawScanBeam(ctx, game, ox, oy, scale, now) {
  const { expedition } = game;
  const target = expedition.scan?.planet || expedition.harvest?.planet;
  if (!target) return;
  const progress = expedition.scan ? expedition.scan.progress : expedition.harvest.progress;
  const sx = target.x * scale + ox;
  const sy = target.y * scale + oy;
  const ship = game.ship;
  const shx = ship.x * scale + ox;
  const shy = ship.y * scale + oy;
  const active = expedition.scan ? 'rgba(87, 200, 255, 0.8)' : 'rgba(110, 231, 160, 0.8)';

  // Beam from ship to world.
  ctx.strokeStyle = active;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(shx, shy);
  ctx.lineTo(sx, sy);
  ctx.stroke();

  // Expanding ring on the world, closing as the channel completes.
  const maxR = (target.radius + 190) * scale;
  const ringR = maxR * (1 - progress * 0.85);
  ctx.strokeStyle = active;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(sx, sy, Math.max(4, ringR), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = active;
  ctx.font = '700 13px sans-serif';
  ctx.textAlign = 'center';
  const label = expedition.scan
    ? `SCANNING ${target.name} — ${Math.round(progress * 100)}%`
    : `HARVESTING ${target.name} — ${Math.round(progress * 100)}%`;
  ctx.fillText(label, sx, sy - target.radius * scale - 26);
}

// A toast banner after each discovery, drawn over the canvas.
function drawToast(ctx, game, w, now) {
  const toast = game.expedition.toast;
  if (!toast || now > toast.until) return;
  const fade = Math.min(1, (toast.until - now) / 600);
  ctx.globalAlpha = fade;
  ctx.font = '700 16px sans-serif';
  const tw = ctx.measureText(toast.text).width + 36;
  const x = (w - tw) / 2;
  const y = 76;
  ctx.fillStyle = 'rgba(8, 16, 32, 0.85)';
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, tw, 34, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.textAlign = 'center';
  ctx.fillText(toast.text, w / 2, y + 22);
  ctx.globalAlpha = 1;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Minimap: the whole system, the ship, the station and the charted worlds.
export function drawMinimap(canvas, game) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const scale = Math.min(w / 5200, h / 3800);
  const ox = w / 2;
  const oy = h / 2;
  const px = (x) => x * scale + ox;
  const py = (y) => y * scale + oy;

  ctx.fillStyle = 'rgba(4, 6, 15, 0.9)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.arc(px(0), py(0), 5, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of game.galaxy.planets) {
    ctx.fillStyle = planet.charted ? PALETTE.good : planet.body;
    ctx.beginPath();
    ctx.arc(px(planet.x), py(planet.y), planet.charted ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#9fb6d8';
  ctx.fillRect(px(game.galaxy.station.x) - 3, py(game.galaxy.station.y) - 3, 6, 6);
  // Viewport rectangle.
  const view = game.view;
  if (view) {
    ctx.strokeStyle = 'rgba(223, 233, 245, 0.5)';
    ctx.strokeRect(
      px(game.camera.x - view.w / 2),
      py(game.camera.y - view.h / 2),
      view.w * scale,
      view.h * scale,
    );
  }
  // The ship, bright and unmistakable.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px(game.ship.x), py(game.ship.y), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
  ctx.beginPath();
  ctx.arc(px(game.ship.x), py(game.ship.y), 7, 0, Math.PI * 2);
  ctx.stroke();
}
