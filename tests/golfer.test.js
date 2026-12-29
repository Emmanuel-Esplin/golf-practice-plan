import test from "node:test";
import assert from "node:assert/strict";
import { golfer, swingAt, swingFor, ballAt, V, UPPER, FORE, LEG, SHAFT, BALL } from "../js/golfer.js";

const near = (a, b, d, text) => assert.ok(Math.abs(a - b) <= d, `${text}: ${a} is not within ${d} of ${b}`);
const dist = (a, b) => V.len(V.sub(a, b));
const times = Array.from({ length: 521 }, (_, i) => i / 200);

test("limbs keep their length and the hands stay on the club", () => {
  for (const x of times) {
    const { s, lag } = swingAt(x), g = golfer(s, lag);
    for (const [name, a] of Object.entries(g.arms)) {
      near(dist(a.from, a.mid), UPPER, .05, `${name} upper arm at ${x}`);
      near(dist(a.mid, a.to), FORE, .05, `${name} forearm at ${x}`);
      near(dist(a.to, V.add(g.grip, g.club, name === "lead" ? -4 : 4)), 0, .6, `${name} hand on the grip at ${x}`);
    }
    for (const [name, l] of Object.entries(g.legs)) {
      near(dist(l.from, l.mid), LEG, .05, `${name} thigh at ${x}`);
      near(dist(l.to, l.ankle), 0, .6, `${name} foot on the leg at ${x}`);
    }
    near(dist(g.grip, g.tip), SHAFT, .01, "shaft");
  }
});
test("the club never goes into the ground and meets the ball at 'two'", () => {
  for (const x of times) { const { s, lag } = swingAt(x); assert.ok(golfer(s, lag).tip[1] > .5, `club height at ${x}`); }
  const hit = golfer(swingAt(1).s);
  near(hit.tip[0], 0, .2, "club at impact");
  near(hit.face[0], 1, .001, "face points at the target");
  near(BALL[2] - hit.tip[2], 4.2, .01, "ball in front of the face");
});
test("the swing is smooth, with no jumps between frames", () => {
  for (let x = .005; x < 2.6; x += .005) {
    const a = swingAt(x - .005), b = swingAt(x), p = golfer(a.s, a.lag), q = golfer(b.s, b.lag);
    assert.ok(dist(p.tip, q.tip) < 35, `club head jumps ${dist(p.tip, q.tip)} at ${x}`);
    assert.ok(dist(p.head, q.head) < 1, `head jumps at ${x}`);
  }
});
test("the head is still until the ball has gone", () => {
  for (const x of times.filter(t => t <= 1)) assert.ok(dist(golfer(swingAt(x).s).head, golfer(0).head) < 1.6);
});
test("clock positions put the lead arm where the label says", () => {
  for (const angle of [45, 90, 135]) {
    const { from, to } = golfer(swingFor(angle)).arms.lead, d = V.sub(to, from);
    // Seen from the front: 0 is straight down and 90 is level, away from the target.
    near(Math.atan2(-d[0], -d[1]) * 180 / Math.PI, angle, 9, `arm at ${angle}`);
  }
});
test("the ball waits, flies towards the target, then comes back", () => {
  assert.equal(ballAt(.9), BALL);
  assert.ok(ballAt(1.2)[0] > 100);
  assert.equal(ballAt(1.8), null);
  assert.equal(ballAt(2.5), BALL);
});
