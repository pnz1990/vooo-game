// Physics and gameplay tuning. World units are "pixels" in a 960x540 view, y points up.
// The simulation runs at a fixed 60 Hz so behaviour is identical on every machine.

export const DT = 1 / 60;

export const PHYS = {
  gravityUp: 1850, // rising while jump is held
  gravityUpCut: 3900, // rising after jump is released (variable jump height)
  gravityDown: 2500,
  apexHangGravityScale: 0.62, // softer gravity near the apex while holding jump
  apexHangSpeed: 70,
  maxFall: 950,

  runMax: 275,
  groundAccel: 2300,
  groundDecel: 2900,
  turnAccel: 4400,
  airAccel: 1700,
  airDecel: 820,

  jumpVel: 720, // apex about 140 units
  doubleJumpVel: 650, // adds about 114 units
  coyoteTime: 0.1,
  jumpBuffer: 0.13,

  stompBounce: 520,
  stompBounceHeld: 770,

  syrupSpeedScale: 0.45,
  syrupJumpScale: 0.84,
  slipperyAccel: 520,
  slipperyDecel: 110,

  dropThroughHold: 0.12,
  cornerCorrection: 10,
  maxSubstepMove: 6,
} as const;

export const PLAYER = {
  w: 34,
  h: 58,
  respawnInvuln: 2.0,
  deathTime: 1.45,
  startLives: 3,
  cheatLives: 999,
  coinsPerLife: 100,
} as const;

export const SCORE = {
  stomp: 100,
  comboCap: 1600,
  coin: 10,
  bossHit: 200,
  bossDefeat: 1000,
  barrelSmash: 50,
  heart: 500,
  timeBonusPerSecond: 10,
  timeBonusSeconds: 240,
} as const;

export const WORLD = {
  viewHeight: 540,
  deathY: -320,
  activationRange: 1100, // enemies wake up when the player is this close
} as const;
