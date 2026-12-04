// Astral Drift — mission configuration.
// One file, one job: every number that tunes the game lives here.

export const GAME_TITLE = 'ASTRAL DRIFT';
export const GAME_SUBTITLE = 'Expedition to the Veil Nebula';
export const SHIP_NAME = 'SS Wayfarer';
export const STATION_NAME = 'Meridian Station';

// World: a single star system, centred on the star at (0, 0).
export const WORLD = {
  seed: 20261204,
  width: 5600,
  height: 4200,
  starRadius: 150,
};

// Ship handling.
export const SHIP = {
  radius: 14,
  thrust: 260, // px / s^2
  maxSpeed: 330, // px / s
  drag: 0.35, // velocity retained per second factor
  turnRate: 4.2, // rad / s, mouse-aimed
  fuelMax: 100,
  thrustFuelPerSec: 5,
  idleFuelPerSec: 0.25,
  scanFuelCost: 2,
  hullMax: 100,
  asteroidHitDamage: 12,
};

// Mission clock and goals.
export const MISSION = {
  timeLimitSec: 360, // six minutes on the clock
  oreGoal: 40,
  planetsToChart: 6,
  scanRange: 190, // px from a planet centre to scan it
  scanChannelSec: 2.2, // seconds the scan beam must hold
  harvestRange: 150,
  harvestCycleSec: 3.0,
  harvestOrePerCycle: 8,
  stationDockRange: 110,
  stationRefuelPerSec: 22,
};

// Planets of the Veil system. Each one is a place worth reaching:
// a distinct look, a distinct resource, and a line in the discovery log.
export const PLANETS = [
  {
    id: 'aurelia',
    name: 'AURELIA',
    kind: 'Desert world',
    orbitRadius: 430,
    orbitAngle: 0.6,
    radius: 52,
    body: '#c98a3d',
    dark: '#7a4d1d',
    light: '#f2c078',
    atmo: 'rgba(242, 192, 120, 0.35)',
    resource: 'Ferrite ore',
    blurb: 'Dune seas hide ferrite veins under a thin, amber sky.',
  },
  {
    id: 'thalea',
    name: 'THALEA',
    kind: 'Ocean world',
    orbitRadius: 780,
    orbitAngle: 2.4,
    radius: 58,
    body: '#2e7fa8',
    dark: '#123f5c',
    light: '#7fd0e8',
    atmo: 'rgba(127, 208, 232, 0.4)',
    resource: 'Xenospores',
    blurb: 'A world ocean. Something glows beneath the cloud breaks.',
  },
  {
    id: 'korrigan',
    name: 'KORRIGAN',
    kind: 'Ice world',
    orbitRadius: 1150,
    orbitAngle: 4.1,
    radius: 46,
    body: '#bcd8e8',
    dark: '#5d8296',
    light: '#ffffff',
    atmo: 'rgba(255, 255, 255, 0.35)',
    resource: 'Cryo-ice',
    blurb: 'Cryo-ice here refines straight into ship fuel. Worth the cold.',
  },
  {
    id: 'vesk',
    name: 'VESK',
    kind: 'Volcanic world',
    orbitRadius: 1520,
    orbitAngle: 1.2,
    radius: 50,
    body: '#8a2f22',
    dark: '#3d130c',
    light: '#ff9a4d',
    atmo: 'rgba(255, 122, 61, 0.35)',
    resource: 'Obsidian glass',
    blurb: 'Lava rivers cut black glass plains. Landing is not advised.',
  },
  {
    id: 'nyx9',
    name: 'NYX-9',
    kind: 'Ringed giant',
    orbitRadius: 1950,
    orbitAngle: 5.3,
    radius: 84,
    body: '#7a6aa8',
    dark: '#3d3460',
    light: '#c9b8f2',
    atmo: 'rgba(201, 184, 242, 0.35)',
    resource: 'Helium-3',
    blurb: 'A ringed giant, humming with trapped helium-3.',
    rings: true,
  },
  {
    id: 'veil',
    name: 'THE VEIL',
    kind: 'Anomaly',
    orbitRadius: 2380,
    orbitAngle: 3.3,
    radius: 40,
    body: '#3d2b63',
    dark: '#140d2b',
    light: '#b49aff',
    atmo: 'rgba(180, 154, 255, 0.5)',
    resource: 'The Signal',
    blurb: 'A derelict ring, older than the charts. It is broadcasting.',
    lockedUntilCharted: 5, // opens only after five worlds are charted
  },
];

// Score values.
export const SCORE = {
  ore: 10,
  scan: 25,
  artifact: 100,
  timeBonusPerSec: 2,
};

// Colours used by the HUD and canvas chrome.
export const PALETTE = {
  ink: '#dfe9f5',
  dim: '#8fa3bd',
  accent: '#ffd166',
  danger: '#ff5d5d',
  good: '#6ee7a0',
  panel: 'rgba(8, 16, 32, 0.78)',
  panelBorder: 'rgba(143, 163, 189, 0.35)',
};
