// Draws the golfer and the putting green with Three.js. One WebGL context serves every
// picture on the page: each is rendered in turn and copied to its own canvas.
import * as T from "../vendor/three.module.min.js";
import { golfer, swingAt, swingFor, V, BALL, TOE, SHAFT } from "./golfer.js";

const C = { sky: "#dcebf3", grass: "#7fb877", rim: "#6aa564", skin: "#b4744e", shirt: "#c93a2a", trousers: "#2b3a4a", shoe: "#f7f9f8", sole: "#2b3a4a", hair: "#2b1712", cap: "#f7f9f8", ink: "#15241b", steel: "#c9d0d4", rubber: "#22282b", flag: "#c93a2a", path: "#ffffff", hit: "#e0a100" };
const RADIAL = 32, v3 = a => new T.Vector3(...a), UP = new T.Vector3(0, 1, 0);
const bump = (x, at, w) => Math.exp(-(((x - at) / w) ** 2));
const material = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .72, metalness: 0, ...o });
const shade = o => { o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };

// ---------- Body parts: rings of [along, depth radius, width radius, forward offset] ----------
function resample(rings, n) {
  const at = q => rings[Math.max(0, Math.min(rings.length - 1, q))];
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n * (rings.length - 1), k = Math.min(rings.length - 2, Math.floor(u)), f = u - k;
    return [0, 1, 2, 3].map(c => {
      const [a, b, d, e] = [at(k - 1), at(k), at(k + 1), at(k + 2)].map(r => r[c] ?? 0);
      return b + f * (d - a) / 2 + f * f * (a - 2.5 * b + 2 * d - e / 2) + f * f * f * (1.5 * (b - d) + (e - a) / 2);
    });
  });
}
class Part extends T.Mesh {
  constructor(rings, color, { rows = 26, shape = () => 1 } = {}) {
    const rr = resample(rings, rows), pos = [], idx = [];
    for (const [y, rf, rs, ox] of rr) for (let k = 0; k < RADIAL; k++) {
      const a = k / RADIAL * Math.PI * 2, m = shape(y, a);
      pos.push(ox + Math.max(.01, rf) * m * Math.cos(a), y, Math.max(.01, rs) * m * Math.sin(a));
    }
    for (let i = 0; i < rows; i++) for (let k = 0; k < RADIAL; k++) {
      const a = i * RADIAL + k, b = i * RADIAL + (k + 1) % RADIAL, c = a + RADIAL, d = b + RADIAL;
      idx.push(a, c, b, b, c, d);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    super(g, material(color));
    Object.assign(this, { rings: rr, shape, matrixAutoUpdate: false, frustumCulled: false });
  }
  /** Put the part at `from`, running towards `to`, with its front facing `front`. */
  place(from, to, front) {
    const y = V.norm(V.sub(to, from)), x = V.norm(V.sub(front, V.mul(y, V.dot(front, y))));
    basis(this, x, y, V.cross(x, y), from);
  }
}
function basis(o, x, y, z, at) { o.matrix.set(x[0], y[0], z[0], at[0], x[1], y[1], z[1], at[1], x[2], y[2], z[2], at[2], 0, 0, 0, 1); o.matrixWorldNeedsUpdate = true; }

const THIGH = [[-8, .1, .1], [-6, 5.6, 5.2], [0, 8.8, 7.6], [10, 8.9, 7.8, .4], [22, 8, 7.4, .4], [32, 7, 6.8, .2], [40, 6.5, 6.4], [44, 5.4, 5.4], [46.4, .1, .1]];
const SHIN = [[-6.4, .1, .1], [-4, 5.3, 5.3], [0, 6.5, 6.4], [8, 6.4, 6.3, -.3], [16, 6.2, 6.1, -.6], [28, 5.8, 5.7, -.4], [36, 5.7, 5.6, -.2], [37.4, 5.3, 5.2, -.2], [36, 4.4, 4.4]];
const UPPER_ARM = [[-4.6, .1, .1], [-2, 4.2, 4.2], [4, 4.8, 4.6], [11, 4.7, 4.3], [20, 4.1, 3.9], [28, 3.8, 3.8], [31, 2.6, 2.6], [32, .1, .1]];
const FOREARM = [[-4, .1, .1], [-2, 3.2, 3.2], [3, 4.2, 4.1], [9, 4.1, 3.9], [18, 3.1, 2.9], [25, 2.5, 2.7], [28, .1, .1]];
const SLEEVE = [[-6.2, .1, .1], [-4.6, 4, 3.9], [0, 6.3, 6], [7, 6.2, 5.9], [15, 6, 5.7], [15.8, 5.6, 5.3], [15, 4.4, 4.2]];
const SHIRT = [[3, 9.4, 13.6], [6, 9.8, 14], [10, 10, 14.2], [18, 9.8, 14], [27, 10.2, 15.4, .3], [35, 10.4, 17.4, .3], [41, 9.6, 19.2, .1], [45, 8.2, 19.4], [48, 6.8, 16, -.1], [50.6, 5.6, 10, -.1], [53, 5.3, 6.4, -.1], [53.4, 4.4, 5]];
const SEAT = [[-12, .1, .1], [-10.5, 6.5, 9.5, -.4], [-6, 10.4, 14.6, -.4], [0, 11, 15.6, -.3], [6, 10.8, 15.2, -.1], [10, 10.5, 14.8], [10.4, 9.6, 13.8]];
const BELT = [[7.6, 9.6, 13.8], [7.7, 11.1, 15.4], [10.3, 11, 15.3], [10.4, 9.6, 13.8]];
const chestShape = (y, a) => 1 + .05 * bump(y, 38, 6) * (bump(a, .55, .4) + bump(a, 5.73, .4));
const seatShape = (y, a) => 1 + .08 * bump(y, -4, 5) * (bump(a, 2.6, .45) + bump(a, 3.68, .45));

function headMesh() {
  const g = new T.Group(), skin = material(C.skin), white = material(C.cap, { side: T.DoubleSide });
  const ball = (mat, x, y, z, sx, sy, sz) => { const m = new T.Mesh(new T.SphereGeometry(1, 40, 30), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const skull = ball(skin, 0, 0, 0, 1, 1, 1), p = skull.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), jaw = Math.max(0, -y);
    p.setXYZ(i, x * (9.3 - (x < 0 ? 2.4 : .3) * jaw) + jaw * 1.3, y * 11, z * (7.9 - 2.5 * jaw * jaw));
  }
  skull.geometry.computeVertexNormals();
  ball(material(C.hair, { roughness: .95 }), -1.8, 1.6, 0, 8.9, 8.6, 8.4);
  ball(skin, 9.4, -1.6, 0, 1.6, 1.8, 1.3);
  for (const s of [-1, 1]) { ball(material(C.hair), 8.3, .6, 3.1 * s, .6, 1, .8); ball(skin, -.4, -.8, 8 * s, 1.7, 2.5, .9); }
  const crown = new T.Mesh(new T.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), white);
  crown.scale.set(10.2, 9.6, 9.3); crown.position.set(-.5, 2.9, 0); g.add(crown);
  const s = new T.Shape(); s.moveTo(4, -8); s.bezierCurveTo(13, -9, 18, -5, 18, 0); s.bezierCurveTo(18, 5, 13, 9, 4, 8); s.lineTo(4, -8);
  const brim = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .5, bevelSize: .25, bevelThickness: .25, curveSegments: 24 }), white);
  brim.rotation.set(-Math.PI / 2, .12, 0); brim.position.set(0, 3.4, 0); g.add(brim);
  g.matrixAutoUpdate = false;
  return g;
}
function shoeMesh() {
  const g = new T.Group();
  const s = new T.Shape(), w = 4.5, a = -6.1, b = 16.5;
  s.moveTo(a, 0); s.bezierCurveTo(a, w, a + 3, w, 3, w * .86); s.bezierCurveTo(8, w * 1.15, b, w * 1.4, b, .3); s.bezierCurveTo(b, -w * 1.2, 8, -w, 3, -w * .86); s.bezierCurveTo(a + 3, -w, a, -w, a, 0);
  const slab = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 1.2, bevelSize: .3, bevelThickness: .3, curveSegments: 24 }), material(C.sole));
  slab.rotation.x = -Math.PI / 2; slab.position.y = -7.7; g.add(slab);
  const shell = new T.SphereGeometry(1, 40, 28), p = shell.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = (x + 1) / 2, top = 9.4 - 6 * T.MathUtils.smoothstep(u, .42, .95);
    p.setXYZ(i, -5.6 + 21.4 * u, y > 0 ? -6.4 + y * top : -6.4, z * (4.2 + .9 * u) * (1 - .28 * Math.max(0, y) * (1 - u)));
  }
  shell.computeVertexNormals(); g.add(new T.Mesh(shell, material(C.shoe)));
  g.matrixAutoUpdate = false;
  return g;
}
// A closed hand: the club runs along z, the forearm comes in along y.
function handMesh() {
  const g = new T.Group(), skin = material(C.skin);
  const ball = (x, y, z, sx, sy, sz) => { const m = new T.Mesh(new T.SphereGeometry(1, 24, 18), skin); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); };
  ball(-.9, -.6, 0, 2.7, 3.4, 4);
  for (let i = 0; i < 4; i++) ball(1.1, .7, -2.9 + i * 1.9, 1.9, 2.4, 1.08);
  g.matrixAutoUpdate = false;
  return g;
}
// An iron. y runs down the shaft, z towards the toe, x out of the face.
function clubMesh() {
  const g = new T.Group(), steel = material(C.steel, { roughness: .3, metalness: .55 });
  const rod = (r1, r2, from, to, mat) => { const m = new T.Mesh(new T.CylinderGeometry(r2, r1, to - from, 20), mat); m.position.y = (from + to) / 2; g.add(m); };
  rod(1.35, 1.05, -11, 17, material(C.rubber, { roughness: .9 })); rod(.75, .55, 17, SHAFT - 4, steel); rod(.8, .9, SHAFT - 7, SHAFT, steel);
  // The sole sits flat on the ground at address, so it is tipped from the shaft by the lie angle.
  const s = new T.Shape(); s.moveTo(-.8, 3.4); s.lineTo(-.6, .5); s.quadraticCurveTo(-.4, 0, .4, 0); s.lineTo(7, 0); s.quadraticCurveTo(8.7, .2, 8.6, 2); s.quadraticCurveTo(8.5, 5.6, 6.8, 5.7); s.quadraticCurveTo(6, 5.7, .9, 3.2); s.lineTo(-.8, 3.4);
  const blade = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .9, bevelSize: .15, bevelThickness: .15, curveSegments: 16 }), steel);
  const head = new T.Group(), sole = new T.Vector3(0, TOE[1], TOE[2]), up = new T.Vector3(0, -TOE[2], TOE[1]);
  blade.position.z = -.6;
  const loft = new T.Group(); loft.add(blade); loft.rotation.x = -.5;
  head.add(loft); head.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(sole, up, new T.Vector3().crossVectors(sole, up)));
  head.position.y = SHAFT; g.add(head);
  g.matrixAutoUpdate = false;
  return g;
}
const golfBall = r => new T.Mesh(new T.SphereGeometry(r, 32, 24), material("#ffffff", { roughness: .35 }));
function textSprite(text, back, ink) {
  const c = document.createElement("canvas"), w = text.length * 44 + 60;
  c.width = w; c.height = 112;
  const x = c.getContext("2d"); x.font = "700 72px Archivo, system-ui, sans-serif"; x.fillStyle = back; x.beginPath(); x.roundRect(2, 2, w - 4, 108, 30); x.fill();
  x.fillStyle = ink; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, w / 2, 60);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  const s = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false })); s.scale.set(w / 112 * 15, 15, 1); s.renderOrder = 5;
  return s;
}
function makeScene() {
  const scene = new T.Scene(); scene.background = new T.Color(C.sky);
  scene.add(new T.HemisphereLight("#ffffff", "#d5e0d2", 2.5));
  const sun = new T.DirectionalLight("#fff8ec", 1.9); sun.position.set(-110, 280, 170); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0005; sun.shadow.normalBias = .6;
  Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 40, far: 640 });
  const back = new T.DirectionalLight("#dff0ff", .9); back.position.set(140, 120, -180); scene.add(sun, back);
  return scene;
}
function turf(radius) {
  const m = new T.Mesh(new T.CylinderGeometry(radius, radius, 5, 128), [material(C.rim), material(C.grass, { roughness: 1 }), material(C.rim)]);
  m.position.y = -2.5; m.receiveShadow = true;
  return m;
}

// ---------- The golfer ----------
function golferScene() {
  const scene = makeScene(), body = new T.Group();
  scene.add(turf(112), body);
  const pair = make => { const p = { lead: make(), trail: make() }; body.add(p.lead, p.trail); return p; };
  const thigh = pair(() => new Part(THIGH, C.trousers)), shin = pair(() => new Part(SHIN, C.trousers)), shoe = pair(shoeMesh);
  const upper = pair(() => new Part(UPPER_ARM, C.skin)), fore = pair(() => new Part(FOREARM, C.skin)), sleeve = pair(() => new Part(SLEEVE, C.shirt)), hand = pair(handMesh);
  const seat = new Part(SEAT, C.trousers, { shape: seatShape }), shirt = new Part(SHIRT, C.shirt, { rows: 36, shape: chestShape }), belt = new Part(BELT, C.cap, { rows: 12 });
  const neck = new Part([[-3, 5, 5.4], [2, 4.6, 4.8], [9, 4.5, 4.6], [16, 4.5, 4.5]], C.skin, { rows: 10 }), head = headMesh(), club = clubMesh();
  body.add(seat, belt, shirt, neck, head, club);
  // The figure throws a shadow on the grass but not on itself, which keeps the clothes clean.
  body.traverse(m => { m.castShadow = true; });
  const ball = shade(golfBall(2.1)); scene.add(ball);

  // The line to the target, on the grass behind and beyond the ball.
  const line = (from, to) => { const m = new T.Mesh(new T.BoxGeometry(to - from, .1, 1.1), new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: .75 })); m.position.set((from + to) / 2, .08, BALL[2]); scene.add(m); };
  line(-70, -14); line(18, 74);
  const tri = new T.Shape(); tri.moveTo(0, 4.5); tri.lineTo(10, 0); tri.lineTo(0, -4.5);
  const arrow = new T.Mesh(new T.ShapeGeometry(tri), new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: .75 })); arrow.rotation.x = -Math.PI / 2; arrow.position.set(74, .1, BALL[2]); scene.add(arrow);

  // The club head's path, drawn up to where the club is now.
  const SEGMENTS = 240, SIDES = 8;
  const path = fn => {
    const curve = new T.CatmullRomCurve3(Array.from({ length: 241 }, (_, i) => v3(fn(i / 240).tip)));
    curve.getPoint = (u, out = new T.Vector3()) => { const f = u * 240, i = Math.min(239, Math.floor(f)); return out.copy(curve.points[i]).lerp(curve.points[i + 1], f - i); };
    curve.getPointAt = curve.getPoint;
    const m = new T.Mesh(new T.TubeGeometry(curve, SEGMENTS, .8, SIDES), new T.MeshBasicMaterial({ color: C.path, transparent: true, opacity: .85 }));
    m.visible = false; m.frustumCulled = false; scene.add(m);
    return u => { m.visible = u > .01; m.geometry.setDrawRange(0, Math.round(Math.min(1, u) * SEGMENTS) * SIDES * 6); };
  };
  const at = x => { const p = swingAt(x); return golfer(p.s, p.lag); };
  const paths = { back: path(u => golfer(u)), down: path(u => at(2 / 3 + u / 3 - 1e-9)), through: path(u => at(1 + u / 2)) };

  const marks = new T.Group(); scene.add(marks);
  const times = Object.fromEntries([["7:30", 45], ["9:00", 90], ["10:30", 135]].map(([name, angle]) => {
    const g = golfer(swingFor(angle)), { from, to } = g.arms.lead, dir = V.norm(V.sub(to, from)), start = V.add(to, dir, 9);
    const off = textSprite(name, "#ffffff", C.ink), on = textSprite(name, C.ink, "#ffffff");
    const tick = new T.Mesh(new T.CapsuleGeometry(.9, 8, 6, 12), new T.MeshBasicMaterial({ color: C.ink }));
    tick.position.set(...V.add(start, dir, 5)); tick.quaternion.setFromUnitVectors(UP, v3(dir));
    for (const s of [off, on]) { s.position.set(...V.add(start, dir, 27)); marks.add(s); }
    marks.add(tick);
    return [name, { on, off }];
  }));

  function bendShirt(g) {
    const p = shirt.geometry.attributes.position;
    let n = 0;
    for (const [y, rf, rs, ox] of shirt.rings) {
      const q = g.hipTurn + (g.turn - g.hipTurn) * T.MathUtils.smoothstep(y / 50, .05, .8), f = g.facing(q), side = g.trailSide(q), at = V.add(g.pelvis, g.spine, y);
      for (let k = 0; k < RADIAL; k++) {
        const a = k / RADIAL * Math.PI * 2, m = chestShape(y, a), u = ox + rf * m * Math.cos(a), w = rs * m * Math.sin(a);
        p.setXYZ(n++, at[0] + f[0] * u + side[0] * w, at[1] + f[1] * u + side[1] * w, at[2] + f[2] * u + side[2] * w);
      }
    }
    p.needsUpdate = true; shirt.geometry.computeVertexNormals();
  }
  const identity = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]]; basis(shirt, ...identity);

  /** state: { s, lag, part, ball, clock } */
  function pose({ s = 0, lag = 0, part = "", ball: at = BALL, clock = null }) {
    const g = golfer(s, lag);
    bendShirt(g);
    for (const m of [seat, belt]) m.place(g.pelvis, V.add(g.pelvis, g.spine), g.facing(g.hipTurn));
    neck.place(V.add(g.neck, g.spine, -1), V.add(g.head, g.headUp, -3), g.look);
    basis(head, g.look, g.headUp, V.cross(g.look, g.headUp), g.head);
    for (const k of ["lead", "trail"]) {
      const l = g.legs[k], a = g.arms[k], front = g.knee(k === "lead" ? 1 : -1);
      thigh[k].place(l.from, l.mid, front); shin[k].place(l.mid, l.to, front);
      basis(shoe[k], l.toe, l.sole, V.cross(l.toe, l.sole), l.ankle);
      const face = [0, .3, 1];
      upper[k].place(a.from, a.mid, face); sleeve[k].place(a.from, a.mid, face); fore[k].place(a.mid, a.to, face);
      const along = V.norm(V.sub(a.to, a.mid)), z = V.mul(g.club, k === "lead" ? -1 : 1), y = V.norm(V.sub(along, V.mul(z, V.dot(along, z))));
      basis(hand[k], V.cross(y, z), y, z, a.to);
    }
    basis(club, g.face, g.club, V.cross(g.face, g.club), g.grip);
    ball.visible = !!at; if (at) ball.position.set(...at);
    paths.back(part === "back" ? s : 0); paths.down(part === "down" ? 1 - s : 0); paths.through(part === "through" ? 1 : 0);
    if (part === "down") paths.down(Math.sqrt(1 - s)); if (part === "through") paths.through(1 - Math.cbrt(1 + s));
    marks.visible = !!clock;
    if (clock) for (const [name, t] of Object.entries(times)) { t.on.visible = name === clock; t.off.visible = name !== clock; }
  }
  return { scene, pose, target: [0, 88, 18], half: [140, 115], marks };
}

// ---------- The putting green ----------
const RING = 100, CUP = 7;
function greenScene() {
  const scene = makeScene();
  scene.add(turf(150));
  for (let i = -2; i <= 2; i++) { // Mowing stripes, trimmed to the round green.
    const x = i * 60, w = 15, s = new T.Shape(), y = q => Math.sqrt(149 * 149 - q * q);
    for (let k = 0; k <= 16; k++) { const q = Math.max(-149, Math.min(149, x - w + k / 16 * w * 2)); k ? s.lineTo(q, y(q)) : s.moveTo(q, y(q)); }
    for (let k = 16; k >= 0; k--) { const q = Math.max(-149, Math.min(149, x - w + k / 16 * w * 2)); s.lineTo(q, -y(q)); }
    const m = new T.Mesh(new T.ShapeGeometry(s), material("#8cc484", { roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = .05; m.receiveShadow = true; scene.add(m);
  }
  const flat = (geo, color, y, opacity = 1) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity })); m.rotation.x = -Math.PI / 2; m.position.y = y; scene.add(m); return m; };
  flat(new T.RingGeometry(RING - .6, RING + .6, 128), "#fff", .12, .7);
  flat(new T.CircleGeometry(CUP, 48), "#10190f", .16); flat(new T.RingGeometry(CUP, CUP + 1, 48), "#fff", .18);
  const pole = new T.Mesh(new T.CylinderGeometry(1, 1, 112, 16), material("#fff")); pole.position.y = 56;
  const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(38, -12); s.lineTo(0, -24);
  const flag = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .8, bevelEnabled: false }), material(C.flag)); flag.position.set(1, 111, -.4);
  scene.add(shade(pole), shade(flag));
  const balls = Array.from({ length: 8 }, () => { const m = shade(golfBall(5)); scene.add(m); return m; });
  const done = Array.from({ length: 8 }, () => {
    const g = new T.Group(), disc = new T.Mesh(new T.CircleGeometry(8, 40), new T.MeshBasicMaterial({ color: "#17452f" })), c = new T.MeshBasicMaterial({ color: "#fff" });
    const bar = (x, y, l, a) => { const m = new T.Mesh(new T.PlaneGeometry(l, 1.9), c); m.position.set(x, y, .1); m.rotation.z = a; g.add(m); };
    g.add(disc); bar(-2.2, -1, 5, -Math.PI / 4); bar(1.6, .4, 8.4, Math.PI / 4 + .1);
    g.rotation.x = -Math.PI / 2; g.position.y = .3; scene.add(g); return g;
  });
  const next = flat(new T.RingGeometry(10, 12, 48), C.hit, .25);
  const spot = (i, size) => { const a = i / size * Math.PI * 2 + Math.PI / 2; return [RING * Math.cos(a), RING * Math.sin(a)]; };
  /** state: { size, holed, putt: null or { i, hit, t } }. `holed` leaves out a putt that is still rolling. */
  function pose({ size, holed, putt }) {
    next.visible = holed < size && !putt;
    for (let i = 0; i < 8; i++) {
      const [x, z] = spot(i, size); balls[i].visible = i < size && i >= holed; done[i].visible = i < size && i < holed;
      balls[i].position.set(x, 5, z); done[i].position.set(x, .3, z);
      if (i === holed) next.position.set(x, .25, z);
    }
    if (!putt) return;
    const [x, z] = spot(putt.i, size), r = [z / RING, -x / RING], b = balls[putt.i], roll = 1 - (1 - putt.t) ** 2;
    if (putt.hit) { const k = Math.min(1, putt.t / .8), q = 1 - (1 - k) ** 2; b.position.set(x * (1 - q), 5 - Math.max(0, putt.t - .74) / .26 * 14, z * (1 - q)); b.visible = putt.t < .98; }
    else { const k = 1 - roll * 1.35, off = 15 * T.MathUtils.smoothstep(roll, 0, .8); b.position.set(x * k + r[0] * off, 5, z * k + r[1] * off); }
    b.rotation.set(-z * roll / 20, 0, x * roll / 20);
  }
  return { scene, pose, target: [0, 4, 0], half: [165, 122] };
}

export async function createStudio() {
  await document.fonts?.load("700 72px Archivo").catch(() => {});
  const gl = new T.WebGLRenderer({ antialias: true });
  gl.setPixelRatio(1); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.setScissorTest(true);
  const camera = new T.PerspectiveCamera(26, 1, 20, 3000), scenes = { golfer: golferScene(), green: greenScene() };
  let size = [0, 0], lost = false;
  gl.domElement.addEventListener("webglcontextlost", () => { lost = true; });
  return {
    get lost() { return lost; },
    render(canvas, kind, state, { az, el }) {
      const scale = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * scale), h = Math.round(canvas.clientHeight * scale);
      if (!w || !h || lost) return false;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      if (w > size[0] || h > size[1]) { size = [Math.max(w, size[0]), Math.max(h, size[1])]; gl.setSize(...size, false); }
      const { scene, pose, target, half, marks } = scenes[kind], A = az * Math.PI / 180, E = el * Math.PI / 180;
      pose(state);
      // The clock numbers only make sense from somewhere near the front.
      if (marks && Math.cos(A) < .5) marks.visible = false;
      const tv = Math.tan(camera.fov * Math.PI / 360), dist = Math.max(half[1] / tv, half[0] / (tv * w / h)) + 40;
      camera.aspect = w / h; camera.position.set(target[0] + Math.sin(A) * Math.cos(E) * dist, target[1] + Math.sin(E) * dist, target[2] + Math.cos(A) * Math.cos(E) * dist);
      camera.lookAt(...target); camera.updateProjectionMatrix();
      gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.render(scene, camera);
      canvas.getContext("2d").drawImage(gl.domElement, 0, size[1] - h, w, h, 0, 0, w, h);
      return true;
    },
  };
}
