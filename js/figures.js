// The pictures in the practice tools: 3D where the device can draw it, flat drawings where it can't.
import { swingAt, ballAt, swingFor } from "./golfer.js";

const NS = "http://www.w3.org/2000/svg";
const svg = (tag, attrs, parent, text) => {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (text != null) el.textContent = text;
  parent?.append(el);
  return el;
};
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const figures = new Set();
let studio = null, failed = false, loading = null;

function load() {
  loading ??= import("./scene3d.js").then(m => m.createStudio()).then(s => { studio = s; }).catch(() => { failed = true; }).then(() => { for (const f of figures) f.start(); });
}

class Figure {
  constructor(kind, label, state, view, views = {}) {
    Object.assign(this, { kind, state, view: { ...view }, frame: 0 });
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("role", "img"); this.label = label;
    this.el = document.createElement("div"); this.el.className = "figure"; this.el.append(this.canvas);
    this.buttons = Object.entries(views).map(([name, v]) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = name; b.addEventListener("click", () => this.turnTo(v));
      return [b, v];
    });
    if (this.buttons.length) { const bar = document.createElement("div"); bar.className = "views"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "View"); bar.append(...this.buttons.map(([b]) => b)); this.el.append(bar); }
    this.canvas.addEventListener("pointerdown", e => { this.drag = [e.clientX, e.clientY]; this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener("pointermove", e => {
      if (!this.drag) return;
      this.view.az -= (e.clientX - this.drag[0]) * .5;
      this.view.el = Math.max(3, Math.min(75, this.view.el + (e.clientY - this.drag[1]) * .3));
      this.drag = [e.clientX, e.clientY]; cancelAnimationFrame(this.turning); this.draw();
    });
    for (const t of ["pointerup", "pointercancel"]) this.canvas.addEventListener(t, () => { this.drag = null; });
    figures.add(this);
    new ResizeObserver(() => this.draw()).observe(this.canvas);
    // Three.js is only fetched once a picture is close to the screen.
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); load(); } }, { rootMargin: "600px" });
    near.observe(this.el);
  }
  set label(text) { this.text = text; (this.flat ?? this.canvas).setAttribute("aria-label", text); }
  start() {
    if (failed) this.goFlat();
    this.draw();
  }
  goFlat() {
    if (this.flat) return;
    this.flat = svg("svg", { viewBox: "0 0 320 240", role: "img", "aria-label": this.text });
    this.el.replaceChildren(this.flat);
  }
  set(state) { this.state = { ...this.state, ...state }; this.draw(); }
  // Several changes in one frame still draw only once.
  draw() {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      if (studio?.lost) this.goFlat();
      if (this.flat) return (this.kind === "green" ? flatGreen : flatGolfer)(this.flat, this.state);
      if (studio) studio.render(this.canvas, this.kind, this.state, this.view);
      const same = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180) < 1;
      for (const [b, v] of this.buttons) b.setAttribute("aria-pressed", String(same(this.view.az, v.az) && Math.abs(this.view.el - v.el) < 1));
    });
  }
  /** Runs `step` from 0 to 1 over `ms`, or jumps to the end for people who prefer less motion. */
  play(name, ms, step, done) {
    cancelAnimationFrame(this[name]);
    if (calm.matches) { step(1); done?.(); return; }
    const begun = performance.now();
    const tick = now => {
      const t = Math.min(1, Math.max(0, (now - begun) / ms));
      step(t);
      if (t < 1) this[name] = requestAnimationFrame(tick); else done?.();
    };
    this[name] = requestAnimationFrame(tick);
  }
  turnTo({ az, el }) {
    const from = { ...this.view }, by = ((az - from.az) % 360 + 540) % 360 - 180;
    this.play("turning", 500, t => { const q = t * t * (3 - 2 * t); this.view = { az: from.az + by * q, el: from.el + (el - from.el) * q }; this.draw(); });
  }
}

const VIEWS = { Front: { az: 0, el: 8 }, "Down the line": { az: -90, el: 8 }, Above: { az: 0, el: 62 } };

/** The tempo golfer. `show(x)` takes the time in swings, or null for standing at address. */
export function tempoFigure() {
  const f = new Figure("golfer", "A golfer swinging in time with the count", { s: 0 }, { az: 24, el: 10 }, VIEWS);
  return { el: f.el, show: x => f.set(x == null ? { s: 0, lag: 0, part: "", ball: undefined } : { ...swingAt(x), ball: ballAt(x) }) };
}
/** The swing clock golfer, who swings back to the time you pick. */
export function clockFigure() {
  const ANGLES = { "7:30": 45, "9:00": 90, "10:30": 135 };
  const f = new Figure("golfer", "", { s: 0, part: "back" }, VIEWS.Front, VIEWS);
  return { el: f.el, show: time => {
    const from = f.state.s, to = swingFor(ANGLES[time]);
    f.label = `A golfer with the lead arm swung back to ${time}`;
    f.set({ clock: time });
    f.play("moving", 700, t => { const q = t * t * (3 - 2 * t); f.set({ s: from + (to - from) * q }); });
  } };
}
/** The circle drill. `putt` rolls one ball, then settles on the new score. */
export function greenFigure(size) {
  const f = new Figure("green", "", { size, holed: 0, putt: null }, { az: 14, el: 34 });
  const settle = (size, holed) => { cancelAnimationFrame(f.moving); f.label = `${holed} of ${size} putts holed in a row`; f.set({ size, holed, putt: null }); };
  return { el: f.el, settle, putt(hit, before, after, size) {
    settle(size, before);
    f.label = `${after} of ${size} putts holed in a row`;
    f.play("moving", hit ? 750 : 1000, t => f.set({ putt: { i: before, hit, t } }), () => settle(size, after));
  } };
}

// ---------- Flat drawings ----------
function flatGolfer(el, { s, clock, ball }) {
  el.replaceChildren();
  const deg = s * 130, line = { stroke: "#17452f", "stroke-linecap": "round", "stroke-linejoin": "round", fill: "none" };
  const point = (x, y, r, a) => [x - r * Math.sin(a * Math.PI / 180), y + r * Math.cos(a * Math.PI / 180)];
  svg("rect", { x: -600, y: 206, width: 1520, height: 34, fill: "#8fbf87" }, el);
  if (clock) for (const [t, a] of [["7:30", 45], ["9:00", 90], ["10:30", 135]]) {
    const [x1, y1] = point(160, 84, 62, a), [x2, y2] = point(160, 84, 76, a), [x, y] = point(160, 84, 98, a);
    svg("line", { x1, y1, x2, y2, stroke: "#15241b", "stroke-width": t === clock ? 4 : 2 }, el);
    svg("text", { x, y: y + 5, "text-anchor": "middle", "font-size": 15, "font-weight": t === clock ? 700 : 500, fill: "#15241b" }, el, t);
  }
  svg("path", { d: "M160 142L144 176L140 206M160 142L176 176L180 206", ...line, "stroke-width": 11 }, el);
  svg("path", { d: "M160 82V140", ...line, "stroke-width": 24 }, el);
  svg("circle", { cx: 160, cy: 52, r: 14, fill: "#17452f" }, el);
  if (ball !== null) svg("circle", { cx: 160 + (ball ? ball[0] : 0), cy: 202 - (ball ? ball[1] : 0), r: 4.5, fill: "#fff", stroke: "#15241b" }, el);
  const [hx, hy] = point(160, 84, 56, deg), [cx, cy] = point(hx, hy, 60, deg * 2), [tx, ty] = point(cx, cy, 9, deg * 2 - 80);
  svg("path", { d: `M${hx} ${hy}L${cx} ${cy}L${tx} ${ty}`, ...line, stroke: "#15241b", "stroke-width": 3 }, el);
  svg("path", { d: `M146 82L${hx} ${hy}L174 82`, ...line, stroke: "#c93a2a", "stroke-width": 8 }, el);
}
function flatGreen(el, { size, holed }) {
  el.replaceChildren();
  svg("rect", { x: -600, width: 1520, height: 240, fill: "#a9d39f" }, el);
  svg("circle", { cx: 160, cy: 120, r: 88, fill: "none", stroke: "#fff", "stroke-width": 1.5 }, el);
  svg("circle", { cx: 160, cy: 120, r: 11, fill: "#15241b" }, el);
  svg("path", { d: "M160 120V52", stroke: "#fff", "stroke-width": 3 }, el);
  svg("path", { d: "M161 52l30 10-30 10z", fill: "#c93a2a" }, el);
  for (let i = 0; i < size; i++) {
    const a = i / size * Math.PI * 2 + Math.PI / 2, x = 160 + 88 * Math.cos(a), y = 120 + 88 * Math.sin(a);
    if (i === holed) svg("circle", { cx: x, cy: y, r: 15, fill: "none", stroke: "#15241b", "stroke-width": 2 }, el);
    svg("circle", { cx: x, cy: y, r: 9, fill: i < holed ? "#17452f" : "#fff", stroke: "#17452f", "stroke-width": 1.5 }, el);
    if (i < holed) svg("path", { d: `M${x - 4} ${y}l3 3 5-6`, fill: "none", stroke: "#fff", "stroke-width": 2 }, el);
  }
}
