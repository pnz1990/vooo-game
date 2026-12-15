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
  sprintScale: 1.4, // top speed while running (a direction double-tapped and held)
  /** walking with the Acorn Shield held up */
  guardSpeedScale: 0.36,
  groundAccel: 2300,
  groundDecel: 2900,
  turnAccel: 4400,
  airAccel: 1700,
  airDecel: 820,

  jumpVel: 720, // apex about 140 units
  doubleJumpVel: 650, // adds about 114 units
  tripleJumpVel: 700, // Wind Boots: a strong third burst
  coyoteTime: 0.1,
  jumpBuffer: 0.13,

  stompBounce: 520,
  stompBounceHeld: 770,
  /** spring traps launch higher than any jump; marshmallow cushions bounce back, higher with jump held */
  springVel: 1180,
  /** underwater: slow sinking, a stroke on every jump press, a slower drift and a leap at the surface */
  swimGravity: 520,
  swimDiveGravity: 1500,
  swimMaxSink: 170,
  swimMaxDive: 380,
  swimStroke: 340,
  swimMaxRise: 420,
  swimKick: 430,
  swimLeap: 700,
  swimStrokeCd: 0.16,
  swimSpeedScale: 0.74,
  swimAccel: 1100,
  swimDecel: 520,
  /** a plain bounce clears more than a jump (~173); Jump held or pressed on landing: ~219 */
  bouncyLow: 800,
  bouncyHigh: 900,
  /** after a plain bounce, a Jump press this soon still makes it big */
  bounceGrace: 0.15,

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
  startHearts: 3,
  hurtInvuln: 1.6,
  hurtStun: 0.28,
  hurtKnockX: 300,
  hurtKnockY: 430,
  bubbleInvuln: 1.0,
  fallTime: 0.75, // pit or lava: time before Vooo is put back on safe ground
  respawnInvuln: 1.6,
  deathTime: 1.6, // knocked out: time before the Try again screen
  containerTime: 2.6,
  itemTime: 3.6, // Heart Container pickup cutscene
} as const;

export const SCORE = {
  stomp: 100,
  comboCap: 1600,
  coin: 10,
  bossHit: 200,
  bossDefeat: 1000,
  barrelSmash: 50,
  heart: 100,
  heartFull: 50,
  container: 2000,
  starSeed: 1000,
  timeBonusPerSecond: 10,
  timeBonusSeconds: 240,
} as const;

export const WORLD = {
  viewHeight: 540,
  deathY: -320,
  activationRange: 1100, // enemies wake up when the player is this close
} as const;
