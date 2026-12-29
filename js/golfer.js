// Works out where every joint of the golfer is in 3D. Pure maths, so Node can test it.
// Centimetres. x points at the target, y is up, z points from the golfer to the ball.
export const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(...a),
  norm: a => V.mul(a, 1 / (Math.hypot(...a) || 1)),
  mix: (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
};
const { add, sub, mul, dot, cross, len, norm, mix } = V;
const RAD = Math.PI / 180;
export const UPPER = 28, FORE = 27, LEG = 40, SHAFT = 84;
const SHOULDER = 17, HIP = 8.5, ARM = 50, TORSO = 50, TILT = 33 * RAD;
const SPINE = [0, Math.cos(TILT), Math.sin(TILT)], CHEST = [0, -Math.sin(TILT), Math.cos(TILT)], TRAIL = [-1, 0, 0];
const PELVIS = [0, 84, -15], TOP = 135;
/** The lead arm's angle at address: not zero, because it hangs from a shoulder to the middle. */
export const ADDRESS = Math.asin(SHOULDER / ARM) / RAD;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** How far through the swing the lead arm is when it points to a given angle, 90 being 9 o'clock. */
export const swingFor = armAngle => (armAngle - ADDRESS) / (TOP - ADDRESS);

/** Two bones from a to b, bending towards `pole`. */
function limb(a, b, l1, l2, pole) {
  const dir = norm(sub(b, a)), d = Math.min(len(sub(b, a)), (l1 + l2) * .9995), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const side = norm(sub(pole, mul(dir, dot(pole, dir))));
  return { from: a, mid: add(add(a, dir, k), side, Math.sqrt(Math.max(0, l1 * l1 - k * k))), to: add(a, dir, d) };
}

const shoulderY = PELVIS[1] + (TORSO - 4) * SPINE[1];
const gripY = shoulderY - ARM * Math.cos(ADDRESS * RAD) * norm([0, -1, .2])[1] * -1;
const lie = (gripY - 1.2) / SHAFT, CLUB_DOWN = [0, -lie, Math.sqrt(1 - lie * lie)];
/** Points out of the swing plane, the way the toe of the club does. */
export const TOE = [0, CLUB_DOWN[2], lie];

/**
 * The whole figure at one moment. `s` is 0 at address and impact, 1 at the top, -1 at the finish.
 * `lag` (0 to 1) holds the wrists back, as happens on the way down.
 */
export function golfer(s, lag = 0) {
  const a = Math.abs(s), through = s < 0, arc = Math.sin(clamp(a) * Math.PI / 2);
  const turn = (through ? -100 : 92) * arc * RAD, hipTurn = (through ? -78 : 42) * arc * RAD;
  const shift = [through ? 9 * smooth(a, 0, 1) : -2.5 * smooth(a, 0, 1), 0, 0];
  const facing = q => add(mul(CHEST, Math.cos(q)), TRAIL, Math.sin(q));
  const trailSide = q => add(mul(TRAIL, Math.cos(q)), CHEST, -Math.sin(q));

  // One straight arm swings from its shoulder: the lead arm going back, the trail arm going through.
  // The way through is worked out as a mirror image, so both halves meet exactly at the ball.
  const middle = add(PELVIS, SPINE, TORSO - 4), angle = (ADDRESS + (TOP - ADDRESS) * a) * RAD;
  const root = add(middle, trailSide(Math.abs(turn)), -SHOULDER), down = norm([0, -1, .2 + .4 * clamp(a)]);
  const reach = ARM * (through ? 1 - .24 * smooth(a, .15, 1) : 1);
  let grip = add(add(root, down, Math.cos(angle) * reach), TRAIL, Math.sin(angle) * reach);
  const hinge = 270 * a * (1 + (.45 + 1.1 * (through ? 0 : lag)) * (1 - clamp(a)) ** 2) * RAD;
  let club = add(mul(CLUB_DOWN, Math.cos(hinge)), TRAIL, Math.sin(hinge));
  if (through) { grip = [-grip[0], grip[1], grip[2]]; club = [-club[0], club[1], club[2]]; }
  grip = add(grip, shift);

  const pelvis = add(PELVIS, shift), neck = add(pelvis, SPINE, TORSO), chest = add(pelvis, SPINE, TORSO - 4);
  const lead = limb(add(chest, trailSide(turn), -SHOULDER), add(grip, club, -4), UPPER, FORE, [.25, -1, -.1]);
  const trail = limb(add(chest, trailSide(turn), SHOULDER), add(grip, club, 4), UPPER, FORE, [-.25, -1, -.1]);

  // The trail heel comes up and the foot turns to the target as the weight moves across.
  const lift = through ? 58 * smooth(a, .15, .95) * RAD : 0, spin = through ? 48 * smooth(a, .2, 1) * RAD : 0;
  const foot = (x, flare, up) => {
    const flat = [Math.sin(flare), 0, Math.cos(flare)], pad = add([x, 0, -4], flat, 11);
    const toe = add(mul(flat, Math.cos(up)), [0, -1, 0], Math.sin(up)), sole = add([0, Math.cos(up), 0], flat, Math.sin(up));
    return { toe, sole, ankle: add(add(pad, toe, -11), sole, 8) };
  };
  const leadFoot = foot(21, 20 * RAD, 0), trailFoot = foot(-21, -6 * RAD + spin, lift);
  const hipSide = add(mul(TRAIL, Math.cos(hipTurn)), [0, 0, 1], -Math.sin(hipTurn)), knee = k => norm([k * .25 + Math.max(0, -Math.sin(hipTurn)) * .8, 0, 1]);
  const legs = {
    lead: { ...limb(add(pelvis, hipSide, -HIP), leadFoot.ankle, LEG, LEG, knee(1)), ...leadFoot },
    trail: { ...limb(add(pelvis, hipSide, HIP), trailFoot.ankle, LEG, LEG, knee(-1)), ...trailFoot },
  };

  // The head stays put until the ball has gone, then comes up to watch it.
  const watch = through ? smooth(a, .3, 1) : 0, look = norm(mix([0, -.72, .69], [1, -.02, .28], watch));
  const headUp = norm(sub([0, .72, .69], mul(look, dot([0, .72, .69], look))));
  const head = add(add(add(PELVIS, SPINE, TORSO + 17), shift, .55), [0, 3 * watch, -4 * watch]);
  return { pelvis, neck, spine: SPINE, turn, hipTurn, facing, trailSide, arms: { lead, trail }, legs, head, look, headUp, grip, club, face: cross(TOE, club), tip: add(grip, club, SHAFT), knee };
}

const START = golfer(0);
/** Middle of the ball. The clubface meets it 4 cm out from the heel. */
export const BALL = [2.6, 2.1, START.tip[2] + 4.2];

/** Where the swing is at time x, counted in swings: "and" at two thirds, "two" at 1, ready again at 2.6. */
export function swingAt(x) {
  if (x < 2 / 3) { const q = x * 1.5; return { s: q * q * (3 - 2 * q), lag: 0, part: "back" }; }
  if (x < 1) { const q = (x - 2 / 3) * 3; return { s: 1 - q * q, lag: smooth(q, 0, .5), part: "down" }; }
  // Leaves the ball as fast as it arrived, so the club never stalls at impact.
  if (x < 1.5) { const q = (x - 1) * 2; return { s: -(1 - (1 - q) ** 3), lag: 0, part: "through" }; }
  if (x < 1.95) return { s: -1, lag: 0, part: "through" };
  return { s: -1 + smooth(x, 1.95, 2.55), lag: 0, part: "reset" };
}
/** The ball's position at time x, or null once it is out of the picture. */
export function ballAt(x) {
  if (x < 1 || x > 2.2) return BALL;
  const t = x - 1;
  return t > .5 ? null : add(BALL, [900 * t, 420 * t - 260 * t * t, 0]);
}
