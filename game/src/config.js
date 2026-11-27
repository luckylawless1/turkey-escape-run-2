// Turkey Run 2 — every tuning number in one place.
// The breakout: three stages from the farmyard to the forest gate, 1000 metres.
export const GAME = {
  title: 'TURKEY RUN 2',
  subtitle: 'The Great Thanksgiving Breakout',
  width: 1280,
  height: 720,
  groundY: 600,
  turkeyX: 300,
  goalDistance: 1000, // metres to the forest gate
  pxPerMetre: 12,
  bestKey: 'turkeyRun2Best',
};

// The three stages of the escape. Each has its own palette, hazards and pace.
export const STAGES = [
  {
    name: 'STAGE 1 — THE FARMYARD',
    tip: 'Jump the fences. Grab the corn. Mind the farmer.',
    from: 0,
    to: 350,
    skyTop: '#2b1a4e',
    skyMid: '#c65a3a',
    skyLow: '#f2a65a',
    sun: '#ffd27a',
    ground: '#5a3a22',
    grass: '#7a9a3a',
    accent: '#e8b23a',
    baseSpeed: 9.0,
    density: 1.0,
    knifeEvery: 4.2,
    rain: false,
  },
  {
    name: 'STAGE 2 — BARN & KITCHEN YARD',
    tip: 'The ovens are lit! Time your jumps past the fire bursts.',
    from: 350,
    to: 700,
    skyTop: '#1c1038',
    skyMid: '#8a2f4d',
    skyLow: '#e07840',
    sun: '#ffb35c',
    ground: '#4a2c1c',
    grass: '#6a7a2e',
    accent: '#ff7a3c',
    baseSpeed: 11.5,
    density: 1.25,
    knifeEvery: 3.1,
    rain: true,
  },
  {
    name: 'STAGE 3 — THE FOREST EDGE',
    tip: 'The gate is close. Pumpkins roll, knives fall — dash through!',
    from: 700,
    to: 1000,
    skyTop: '#0e1a2e',
    skyMid: '#274a5e',
    skyLow: '#c98a4a',
    sun: '#ffe9a8',
    ground: '#2e3a1e',
    grass: '#4a6a2e',
    accent: '#9ad65a',
    baseSpeed: 13.5,
    density: 1.5,
    knifeEvery: 2.4,
    rain: true,
  },
];

export const TURKEY = {
  maxHearts: 3,
  jumpVelocity: 980, // px/s upward
  flapVelocity: 760, // second jump mid-air
  gravity: 2600, // px/s^2
  maxFall: 1200,
  dashCost: 35, // stamina
  dashTime: 0.45, // s of burst speed
  dashBoost: 6.5, // extra m/s while dashing
  staminaMax: 100,
  staminaRegen: 16, // per s
  staminaSprintDrain: 10, // per s while holding Right
  staminaEaseBonus: 10, // extra regen while holding Left
  sprintFactor: 1.2,
  easeFactor: 0.7,
  stumbleTime: 0.7,
  invulnTime: 1.0,
  hideSneakBonus: 150,
};

export const FARMER = {
  startGap: 18, // metres behind the turkey
  catchGap: 0, // gap at or below this means caught
  warnGap: 7, // closer than this: red warning + heartbeat
  noticeGap: 12, // hiding inside this gap: he saw you dive in
  suspicionTime: 1.2, // s of "?" before he searches the haystack
  searchTime: 0.9, // s of searching before he grabs you
  chaseTime: 4.0, // s of sprinting after you burst out
  chaseThrowEvery: 1.4,
  hiddenGain: 5, // m/s of gap regained while he loses the trail
  maxGap: 32,
};

export const POINTS = {
  perMetre: 2,
  corn: 50,
  feather: 25,
  pie: 100,
  wishbone: 500,
  stageBonus: 1000,
  escapeBonus: 2000,
  heartBonus: 500,
  sneak: 150,
};

export const HAZARDS = {
  fence: { w: 1.6, h: 62 },
  bale: { w: 2.2, h: 78 },
  oven: { w: 2.6, h: 74, burstEvery: 2.2, warnTime: 0.5, burstTime: 0.6 },
  pumpkin: { w: 1.8, h: 44, rollSpeed: 3.0 },
  mud: { w: 3.2, slow: 0.55 },
  haystack: { w: 2.8, h: 86 },
};

export const COMBO = {
  window: 4, // s between pickups to keep the chain
  max: 5,
};
