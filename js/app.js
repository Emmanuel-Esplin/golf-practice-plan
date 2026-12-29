import * as P from "./plan.js";

const KEY = "golf-practice-plan";
const $ = id => document.getElementById(id);
const now = P.today();
const niceDate = iso => new Date(iso + "T12:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const pct = x => x == null ? "–" : Math.round(x * 100) + "%";

function h(spec, props = {}, ...kids) {
  const [tag, ...cls] = spec.split(".");
  const el = document.createElement(tag);
  if (cls.length) el.className = cls.join(" ");
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== "string") el[k] = v;
    else if (v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
function s(tag, attrs, parent, text) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  if (text != null) el.textContent = text;
  parent?.append(el);
  return el;
}

// ---------- State ----------
let state = load();
let week = Math.min(12, Math.max(1, P.weekOf(now, state.start)));
let testDate = null;

function load() {
  try {
    const text = localStorage.getItem(KEY);
    const saved = text && P.readBackup(text, now);
    if (!saved) return P.emptyState(now);
    // Unfinished work isn't part of a backup, but it should survive a reload.
    const raw = JSON.parse(text);
    if (Array.isArray(raw.draft?.holes) && typeof raw.draft.course === "string") saved.draft = raw.draft;
    for (const d in P.TESTS) if (Array.isArray(raw.marks?.[d])) saved.marks[d] = raw.marks[d].slice(0, P.TESTS[d].attempts - 1);
    return saved;
  } catch { return P.emptyState(now); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { toast("This browser isn't letting the page save. Download a backup before you close it."); }
}
let toastTimer;
function toast(text) {
  $("toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").textContent = ""; }, 5000);
}
// Re-drawing replaces buttons, so put keyboard focus back where it was.
function update() {
  save();
  const key = document.activeElement?.dataset?.key;
  renderScorecard(); renderWeek(); renderProgress(); renderHome();
  if (key) document.querySelector(`[data-key="${key}"]`)?.focus({ preventScroll: true });
}

// ---------- Scorecard ----------
function renderScorecard() {
  const current = P.weekOf(now, state.start);
  const best = Object.fromEntries(Object.keys(P.TESTS).map(d => [d, Math.max(...state.tests.filter(t => t.drill === d).map(t => t.made))]));
  const nine = weeks => {
    const cell = (w, content, tag = "td") => h(tag + (w === week ? ".on" : ""), {}, content);
    const phases = [...new Set(weeks.map(P.phaseOf))];
    return h("div.nine", {}, h("table", {},
      h("caption.skip", {}, `Weeks ${weeks[0]} to ${weeks.at(-1)}`),
      h("tbody", {},
        h("tr", {}, h("td", {}, ""), phases.map(p => h(`th.tee.${p.tee}`, { colSpan: 3, scope: "colgroup" }, p.name))),
        h("tr", {}, h("th", { scope: "row" }, "Week"), weeks.map(w => cell(w, h("button" + (w === current ? ".now" : ""), {
          type: "button", "data-key": `week-${w}`, "aria-pressed": String(w === week), "aria-label": `Week ${w}, ${P.phaseOf(w).name}${w === current ? ", current week" : ""}`,
          onclick: () => { week = w; testDate = null; update(); },
        }, String(w))))),
        h("tr", {}, h("th", { scope: "row" }, "Tasks"), weeks.map(w => {
          const total = P.TASKS[w - 1].length, done = P.TASKS[w - 1].filter((_, i) => state.ticks[`${w}-${i}`]).length;
          return cell(w, done ? `${done}/${total}` : "");
        })),
        Object.entries(P.TESTS).map(([d, t]) => h("tr", {}, h("th", { scope: "row" }, `${t.short} /${t.attempts}`), weeks.map(w => {
          const r = P.testResult(state, d, w);
          return cell(w, r ? (r.made === best[d] && r.made > 0 ? h("span.best", { title: "Your best" }, String(r.made)) : String(r.made)) : "");
        }))))));
  };
  $("scorecard").replaceChildren(nine([1, 2, 3, 4, 5, 6]), nine([7, 8, 9, 10, 11, 12]));
  $("scorecard").after(document.querySelector(".key") ?? h("p.key", {}, h("i"), "This week. Circled scores are your best."));
  $("start").value = state.start;
}
$("start").addEventListener("change", e => {
  const first = P.firstLogged(state), value = e.target.value;
  if (!P.isDate(value)) { e.target.value = state.start; return; }
  if (first && value > first) {
    e.target.value = state.start;
    toast(`Week 1 can't start after your first log entry, ${niceDate(first)}.`);
    return;
  }
  state.start = value;
  week = Math.min(12, Math.max(1, P.weekOf(now, value)));
  testDate = null;
  update();
});

// ---------- Selected week ----------
function renderWeek() {
  const phase = P.phaseOf(week), [from, to] = P.weekRange(week, state.start), sum = P.weekSummary(state, week);
  const weak = week > 1 ? P.weakestTest(state, week - 1) : null;
  const target = (name, value) => [h("div", {}, h("dt", {}, name), h("dd", {}, value))];
  const open = from <= now;
  if (!testDate || testDate < from || testDate > to) testDate = now < to ? now : to;

  $("week").replaceChildren(
    h("div.weekhead", {}, h("h2", {}, `Week ${week}: ${phase.name}`), h("p", {}, `${niceDate(from)} to ${niceDate(to)}`)),
    h("div.split", {},
      h("div.card", {}, h("h3", {}, "To do"),
        h("ul.tasks", {}, P.TASKS[week - 1].map((task, i) => h("li", {}, h("label", {},
          h("input", { type: "checkbox", checked: !!state.ticks[`${week}-${i}`], "data-key": `task-${i}`, onchange: e => {
            if (e.target.checked) state.ticks[`${week}-${i}`] = true; else delete state.ticks[`${week}-${i}`];
            update();
          } }), h("span", {}, task))))),
        h("dl.targets", {}, target("Range sessions", `${sum.range} of 2`), target("Short-game sessions", `${sum.shortSessions} of 1`),
          target("Home practice", `${sum.homeDays} of 7 days`), target("Short-game time", sum.share == null ? "Aim for 60%" : `${pct(sum.share)}, aim for 60%`)),
        weak && h("p.note", {}, `Your lowest test last week was ${P.TESTS[weak].name.toLowerCase()}. Give it extra time.`)),
      h("div.card", {}, h("h3", {}, "Vardon’s rules for this phase"),
        h("ul.rulelist", {}, phase.rules.map(r => h("li", {}, r))),
        h("div.drills", {}, phase.drills.map(d => h("div", {},
          h("h4", {}, d.name, d.from && h("span", {}, `, from ${d.from}`)), h("p", {}, d.text), d.tool && h("a", { href: `#${d.tool}` }, "Open the practice tool")))))),
    h("div.testhead", {}, h("div", {}, h("h2", {}, "Weekly tests"), h("p.lead", {}, open ? "Tap each ball as you play it. The result saves when you finish." : `This week starts on ${niceDate(from)}.`)),
      open && h("label.field", {}, "Test date", h("input", { type: "date", min: from, max: now < to ? now : to, value: testDate, "data-key": "test-date", onchange: e => {
        if (P.isDate(e.target.value) && e.target.value >= from && e.target.value <= to && e.target.value <= now) testDate = e.target.value;
        update();
      } }))),
    open ? h("div.tests", {}, Object.keys(P.TESTS).map(testCard)) : "");
}
function testCard(drill) {
  const t = P.TESTS[drill], result = P.testResult(state, drill, week), marks = state.marks[drill] ?? [], active = marks.length > 0;
  const finish = made => {
    P.saveTest(state, drill, made, testDate);
    delete state.marks[drill];
    toast(`${t.name}: ${made} out of ${t.attempts} saved to week ${week}.`);
  };
  const mark = hit => () => {
    const next = [...marks, hit];
    if (next.length === t.attempts) finish(next.filter(Boolean).length); else state.marks[drill] = next;
    update();
  };
  const shown = active ? marks.filter(Boolean).length : result?.made;
  return h("div.card", {}, h("h3", {}, t.name),
    h("p.score", {}, shown ?? "–", h("small", {}, active ? ` of ${marks.length} so far` : ` of ${t.attempts}`)),
    h("div.balls", { "aria-hidden": "true" }, Array.from({ length: t.attempts }, (_, i) => h("i" + (i < marks.length ? (marks[i] ? ".yes" : ".no") : "")))),
    h("div.seg", {}, h("button.primary", { type: "button", "data-key": `${drill}-yes`, onclick: mark(true) }, t.yes), h("button", { type: "button", "data-key": `${drill}-no`, onclick: mark(false) }, t.no)),
    h("div.row", {},
      active ? h("button.quiet", { type: "button", "data-key": `${drill}-undo`, onclick: () => { state.marks[drill] = marks.slice(0, -1); update(); } }, "Undo last ball")
        : h("label.field.grow", {}, "Or enter your total", h("input", { type: "number", min: 0, max: t.attempts, inputmode: "numeric", "data-key": `${drill}-total`, onchange: e => {
          const made = e.target.valueAsNumber;
          if (Number.isInteger(made) && made >= 0 && made <= t.attempts) finish(made); else toast(`Enter a whole number from 0 to ${t.attempts}.`);
          update();
        } })),
      result && !active && h("button.quiet", { type: "button", "data-key": `${drill}-clear`, onclick: () => { state.tests = state.tests.filter(x => x !== result); update(); } }, "Clear")));
}

// ---------- Swing figure ----------
// Seen from in front of a right-handed golfer. 0 is the arms hanging at 6 o'clock; the backswing goes to the viewer's left.
function golfer(label) {
  const svg = s("svg", { viewBox: "0 0 320 240", role: "img", "aria-label": label });
  s("rect", { x: -600, y: 206, width: 1520, height: 34, fill: "#8fbf87" }, svg);
  const face = s("g", {}, svg);
  const line = { stroke: "#17452f", "stroke-linecap": "round", "stroke-linejoin": "round", fill: "none" };
  s("path", { d: "M160 142L144 176L140 206M160 142L176 176L180 206", ...line, "stroke-width": 11 }, svg);
  s("path", { d: "M160 82V140", ...line, "stroke-width": 24 }, svg);
  s("circle", { cx: 160, cy: 52, r: 14, fill: "#17452f" }, svg);
  const ball = s("circle", { cx: 160, cy: 202, r: 4.5, fill: "#fff", stroke: "#15241b" }, svg);
  const club = s("path", { stroke: "#15241b", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round", fill: "none" }, svg);
  const arms = s("path", { ...line, stroke: "#c93a2a", "stroke-width": 8 }, svg);
  const point = (x, y, r, deg) => [x - r * Math.sin(deg * Math.PI / 180), y + r * Math.cos(deg * Math.PI / 180)];
  const pose = deg => {
    const [hx, hy] = point(160, 84, 56, deg), [cx, cy] = point(hx, hy, 60, deg * 2), [tx, ty] = point(cx, cy, 9, deg * 2 - 80);
    arms.setAttribute("d", `M146 82L${hx} ${hy}L174 82`);
    club.setAttribute("d", `M${hx} ${hy}L${cx} ${cy}L${tx} ${ty}`);
  };
  pose(0);
  return { svg, face, ball, pose };
}

// ---------- Tempo trainer ----------
{
  const fig = golfer("A golfer swinging in time with the count"), beats = [...document.querySelectorAll(".beats span")];
  $("tempoFigure").append(fig.svg);
  const PACES = [["Very slow", 1500], ["Slow", 1300], ["Medium", 1100], ["Brisk", 950], ["Fast", 800]];
  let frame = 0, begun = 0, lastBeat = -1, audio = null;
  const beep = hz => {
    if (!$("sound").checked || !audio) return;
    const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
    osc.frequency.value = hz; gain.gain.setValueAtTime(.25, t); gain.gain.exponentialRampToValueAtTime(.001, t + .12);
    osc.connect(gain).connect(audio.destination); osc.start(t); osc.stop(t + .13);
  };
  const ease = x => x * x * (3 - 2 * x);
  const tick = time => {
    // Two thirds of the swing goes back and one third comes down, then a pause to reset.
    const swing = PACES[$("pace").value - 1][1], cycle = swing * 2.6, x = ((time - begun) % cycle) / swing;
    const beat = x < 2 / 3 ? 0 : x < 1 ? 1 : x < 1.5 ? 2 : 3;
    if (beat !== lastBeat) {
      lastBeat = beat;
      beats.forEach((b, i) => b.classList.toggle("hit", i === beat));
      if (beat < 3) beep([440, 554, 880][beat]);
    }
    const down = Math.min(1, (x - 2 / 3) * 3);
    fig.pose(x < 2 / 3 ? 130 * ease(x * 1.5) : x < 1 ? 130 * (1 - down * down) : x < 1.5 ? -120 * ease((x - 1) * 2) : x < 2.1 ? -120 : -120 * (1 - ease(Math.min(1, (x - 2.1) * 2))));
    fig.ball.setAttribute("cx", x < 1 ? 160 : x < 1.4 ? 160 + (x - 1) * 450 : x < 2.3 ? 400 : 160);
    fig.ball.setAttribute("cy", x < 1 || x >= 2.3 ? 202 : 202 - (x - 1) * 260);
    frame = requestAnimationFrame(tick);
  };
  const stop = () => {
    cancelAnimationFrame(frame); frame = 0; fig.pose(0);
    fig.ball.setAttribute("cx", 160); fig.ball.setAttribute("cy", 202);
    beats.forEach(b => b.classList.remove("hit")); $("tempoGo").textContent = "Start";
  };
  $("tempoGo").addEventListener("click", () => {
    if (frame) return stop();
    try { audio ??= new AudioContext(); audio.resume(); } catch { /* No sound on this device: the figure still keeps time. */ }
    lastBeat = -1; begun = performance.now(); $("tempoGo").textContent = "Stop";
    frame = requestAnimationFrame(tick);
  });
  $("pace").addEventListener("input", e => e.target.setAttribute("aria-valuetext", PACES[e.target.value - 1][0]));
  document.addEventListener("visibilitychange", () => { if (document.hidden && frame) stop(); });
}

// ---------- Swing clock ----------
let clockAt = "9:00";
function renderClock() {
  const TIMES = { "7:30": 45, "9:00": 90, "10:30": 135 }, fig = golfer(`A golfer with the lead arm swung back to ${clockAt}`);
  for (const [t, deg] of Object.entries(TIMES)) {
    const at = r => [160 - r * Math.sin(deg * Math.PI / 180), 84 + r * Math.cos(deg * Math.PI / 180)], [x1, y1] = at(62), [x2, y2] = at(78), [x, y] = at(98), on = t === clockAt;
    s("line", { x1, y1, x2, y2, stroke: on ? "#c93a2a" : "#526158", "stroke-width": on ? 4 : 2 }, fig.face);
    s("text", { x, y: y + 5, "text-anchor": "middle", "font-size": 15, "font-weight": on ? 700 : 500, fill: "#15241b" }, fig.face, t);
  }
  fig.pose(TIMES[clockAt]);
  $("clock").replaceChildren(h("h3", {}, "Swing clock"), h("p", {}, "Pick how far back your lead arm goes, hit ten balls, and note the usual distance."),
    h("div.figure", {}, fig.svg),
    h("div.seg", { role: "group", "aria-label": "Arm position" }, Object.keys(TIMES).map(t => h("button", { type: "button", "aria-pressed": String(t === clockAt), "data-key": `clock-${t}`, onclick: () => { clockAt = t; renderClock(); document.querySelector(`[data-key="clock-${t}"]`).focus({ preventScroll: true }); } },
      state.clock[t] ? `${t} · ${state.clock[t]} m` : t))),
    h("label.distance", {}, `My ${clockAt} distance`, h("input", { type: "number", min: 1, max: 200, inputmode: "numeric", value: String(state.clock[clockAt] ?? ""), onchange: e => {
      const m = e.target.valueAsNumber;
      if (Number.isInteger(m) && m >= 1 && m <= 200) state.clock[clockAt] = m;
      else if (e.target.value === "" && !e.target.validity.badInput) delete state.clock[clockAt];
      else toast("Enter a whole number of metres from 1 to 200.");
      save(); renderClock();
    } }), "metres"));
}

// ---------- Circle drill ----------
let ring = { size: 6, holed: 0, tries: 0, won: false };
function renderCircle(focus) {
  const svg = s("svg", { viewBox: "0 0 320 240", role: "img", "aria-label": `${ring.holed} of ${ring.size} putts holed in a row` });
  s("rect", { x: -600, width: 1520, height: 240, fill: "#a9d39f" }, svg);
  s("circle", { cx: 160, cy: 120, r: 88, fill: "none", stroke: "#fff", "stroke-width": 1.5, opacity: .7 }, svg);
  s("circle", { cx: 160, cy: 120, r: 11, fill: "#15241b" }, svg);
  s("path", { d: "M160 120V52", stroke: "#fff", "stroke-width": 3 }, svg);
  s("path", { d: "M161 52l30 10-30 10z", fill: "#c93a2a" }, svg);
  for (let i = 0; i < ring.size; i++) {
    const a = (i / ring.size) * Math.PI * 2 - Math.PI / 2, x = 160 + 88 * Math.cos(a), y = 120 + 88 * Math.sin(a), done = i < ring.holed;
    if (i === ring.holed) s("circle", { cx: x, cy: y, r: 15, fill: "none", stroke: "#15241b", "stroke-width": 2 }, svg);
    s("circle", { cx: x, cy: y, r: 9, fill: done ? "#17452f" : "#fff", stroke: "#17452f", "stroke-width": 1.5 }, svg);
    if (done) s("path", { d: `M${x - 4} ${y}l3 3 5-6`, fill: "none", stroke: "#fff", "stroke-width": 2 }, svg);
  }
  const again = () => { ring = { size: ring.size, holed: 0, tries: 0, won: false }; renderCircle("circle-yes"); };
  const putt = hit => () => {
    ring.tries++; ring.holed = hit ? ring.holed + 1 : 0; ring.won = ring.holed === ring.size;
    renderCircle(ring.won ? "circle-again" : hit ? "circle-yes" : "circle-no");
  };
  const text = ring.won ? `All ${ring.size} in a row, in ${ring.tries} putts.` : ring.tries ? `${ring.holed} in a row. ${ring.size - ring.holed} to go.` : "A miss sends you back to the first ball.";
  $("circle").replaceChildren(h("h3", {}, "Circle drill"), h("p", {}, "Putt from each ball, 1 metre out. Hole them all in a row to finish."),
    h("div.figure", {}, svg), h("p", { role: "status" }, text),
    ring.won ? h("div.row", {}, h("button.primary", { type: "button", "data-key": "circle-again", onclick: again }, "Go again"))
      : h("div.row", {}, h("button.primary", { type: "button", "data-key": "circle-yes", onclick: putt(true) }, "Holed"), h("button", { type: "button", "data-key": "circle-no", onclick: putt(false) }, "Missed"),
        h("label.check", {}, "Balls", h("select", { "aria-label": "Balls in the ring", onchange: e => { ring.size = Number(e.target.value); again(); } }, [6, 7, 8].map(n => h("option", { value: String(n), selected: n === ring.size }, String(n)))))));
  if (focus) document.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
}

// ---------- Ten minutes at home ----------
// Uses the clock rather than counting ticks, so it stays right if the phone sleeps.
let home = { left: 600000, endsAt: 0, timer: 0, steps: null };
const homeLeft = () => home.endsAt ? Math.max(0, home.endsAt - Date.now()) : home.left;
function renderHome() {
  const steps = home.steps ?? P.phaseOf(week).home, gone = 600000 - homeLeft(), left = Math.ceil(homeLeft() / 1000), running = !!home.endsAt;
  let passed = 0;
  const items = steps.map(([name, min]) => {
    const from = passed; passed += min * 60000;
    const cls = gone >= passed ? ".past" : gone >= from && (running || gone) ? ".on" : "";
    return h("li" + cls, {}, h("span", {}, name), h("span", {}, `${min} min`));
  });
  const key = document.activeElement?.dataset?.key;
  $("home").replaceChildren(h("h3", {}, "Ten minutes at home"), h("p", {}, "The steps match the phase you have open above."),
    h("p.time", { role: "timer" }, `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`), h("ul.steps", {}, items),
    h("div.row", {}, h("button.primary", { type: "button", "data-key": "home-go", onclick: () => {
      if (running) { home.left = homeLeft(); home.endsAt = 0; clearInterval(home.timer); }
      else { home.steps = steps; home.endsAt = Date.now() + home.left; home.timer = setInterval(homeTick, 250); }
      renderHome();
    } }, running ? "Pause" : gone ? "Resume" : "Start"),
    gone > 0 && h("button", { type: "button", "data-key": "home-reset", onclick: () => { homeReset(); renderHome(); } }, "Reset")));
  if (key?.startsWith("home-")) (document.querySelector(`[data-key="${key}"]`) ?? document.querySelector('[data-key="home-go"]')).focus({ preventScroll: true });
}
function homeReset() { clearInterval(home.timer); home = { left: 600000, endsAt: 0, timer: 0, steps: null }; }
let homeShown = "";
function homeTick() {
  if (homeLeft() === 0) {
    const short = home.steps.filter(([n]) => /putt/i.test(n)).reduce((n, [, m]) => n + m, 0);
    homeReset();
    const date = P.today();
    if (date >= state.start) {
      state.sessions.push({ date, kind: "home", minutes: 10, short_game_minutes: short, notes: "" });
      toast("Ten minutes done and logged.");
    } else toast("Ten minutes done. It wasn't logged, because week 1 hasn't started.");
    return update();
  }
  const second = String(Math.ceil(homeLeft() / 1000));
  if (second !== homeShown) { homeShown = second; renderHome(); }
}

// ---------- Round ----------
const newDraft = n => ({ date: now, course: "", holes: Array.from({ length: n }, () => ({ par: 4, score: null, putts: null, penalties: null })) });
function renderRound() {
  state.draft ??= newDraft(9);
  const draft = state.draft, field = (i, key, name) => h("td", {}, h("input", { type: "number", min: 0, max: 30, inputmode: "numeric", "aria-label": `Hole ${i + 1} ${name}`, value: String(draft.holes[i][key] ?? ""), oninput: e => {
    draft.holes[i][key] = Number.isNaN(e.target.valueAsNumber) ? null : e.target.valueAsNumber; save();
  } }));
  const nine = from => h("div.scroll", {}, h("table.entry", {}, h("tbody", {},
    h("tr", {}, h("th", { scope: "row" }, "Hole"), draft.holes.slice(from, from + 9).map((_, i) => h("th", { scope: "col" }, String(from + i + 1)))),
    [["par", "Par"], ["score", "Score"], ["putts", "Putts"], ["penalties", "Penalties"]].map(([key, name]) => h("tr", {}, h("th", { scope: "row" }, name), draft.holes.slice(from, from + 9).map((_, i) => field(from + i, key, name.toLowerCase())))))));
  const error = h("p.error", { role: "alert" });
  $("round").replaceChildren(h("h2", {}, "Play a round"),
    h("p.lead", {}, "Vardon warned against adding up your score as you go, because one bad hole can spoil the rest. Your total appears when you finish."),
    h("div.card", { style: "margin-top:18px" },
      h("div.roundfields", {},
        h("label.field", {}, "Course", h("input", { type: "text", maxlength: 80, value: draft.course, oninput: e => { draft.course = e.target.value; save(); } })),
        h("label.field", {}, "Date", h("input", { type: "date", max: now, value: draft.date, onchange: e => { draft.date = e.target.value; save(); } })),
        h("label.field", {}, "Holes", h("select", { onchange: e => {
          const n = Number(e.target.value), blank = newDraft(n).holes;
          draft.holes = blank.map((x, i) => draft.holes[i] ?? x); save(); renderRound();
        } }, [9, 18].map(n => h("option", { value: String(n), selected: n === draft.holes.length }, String(n)))))),
      nine(0), draft.holes.length === 18 && nine(9), error,
      h("div.row", {}, h("button.primary", { type: "button", onclick: () => {
        const problem = P.roundProblem(draft) || (draft.date > P.today() ? "That date is in the future." : draft.date < state.start ? "That date is before week 1 starts." : "");
        error.textContent = problem;
        if (problem) return;
        const r = P.roundTotals(draft);
        state.rounds.push(r); state.draft = null;
        toast(`${r.score} at ${r.course}, ${overPar(r)}, with ${r.putts} putts.`);
        renderRound(); update();
      } }, "Finish and add up"))),
    h("div#rounds"));
  $("round").lastChild.id = "rounds";
  renderRounds();
}
const overPar = r => r.score === r.par ? "level par" : r.score > r.par ? `${r.score - r.par} over par` : `${r.par - r.score} under par`;
const removeButton = (list, item, label) => h("button.quiet", { type: "button", "aria-label": `Delete ${label}`, onclick: () => {
  if (!confirm(`Delete ${label}?`)) return;
  state[list] = state[list].filter(x => x !== item); update();
} }, "Delete");
function renderRounds() {
  if (!$("rounds")) return;
  $("rounds").replaceChildren(state.rounds.length ? h("div.card.scroll", { style: "margin-top:16px" }, h("h3", {}, "Your rounds"), h("table.list", {},
    h("thead", {}, h("tr", {}, ["Date", "Course", "Holes", "Score", "Putts", "Penalties", ""].map(x => h("th", { scope: "col" }, x)))),
    h("tbody", {}, [...state.rounds].sort((a, b) => b.date.localeCompare(a.date)).map(r => h("tr", {}, [niceDate(r.date), r.course, String(r.holes), `${r.score}, ${overPar(r)}`, String(r.putts), String(r.penalties)].map(x => h("td", {}, x)),
      h("td", {}, removeButton("rounds", r, `the round on ${niceDate(r.date)}`))))))) : "");
}

// ---------- Progress ----------
function hoverable(svg, x, y, w, ht, text) {
  const r = s("rect", { class: "bar", x, y, width: w, height: ht, tabindex: 0, role: "img", "aria-label": text.replaceAll("\n", ", ") }, svg);
  const show = () => {
    const tip = $("tip"), b = r.getBoundingClientRect();
    tip.textContent = text; tip.hidden = false;
    tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, b.left + b.width / 2 - tip.offsetWidth / 2)) + "px";
    tip.style.top = Math.max(8, b.top - tip.offsetHeight - 6) + "px";
  }, hide = () => { $("tip").hidden = true; };
  for (const e of ["pointerenter", "focus"]) r.addEventListener(e, show);
  for (const e of ["pointerleave", "blur"]) r.addEventListener(e, hide);
}
function testChart(drill) {
  const t = P.TESTS[drill], W = 320, H = 180, L = 36, R = 38, T = 14, B = 24, svg = s("svg", { viewBox: `0 0 ${W} ${H}` });
  const x = w => L + (w - 1) / 11 * (W - L - R), y = v => H - B - v * (H - T - B);
  for (const v of [0, .5, 1]) {
    s("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: v ? "#e2e8e1" : "#a9b8ac" }, svg);
    s("text", { x: L - 6, y: y(v) + 4, "text-anchor": "end" }, svg, pct(v));
  }
  for (const w of [1, 4, 7, 10]) s("text", { x: x(w), y: H - 6, "text-anchor": "middle" }, svg, w === 1 ? "Wk 1" : w);
  const rows = Array.from({ length: 12 }, (_, i) => [i + 1, P.testResult(state, drill, i + 1)]).filter(([, r]) => r);
  let d = "", prev = 0;
  for (const [w, r] of rows) { d += `${prev === w - 1 && prev ? "L" : "M"}${x(w)} ${y(r.made / r.attempts)}`; prev = w; }
  s("path", { d, fill: "none", stroke: "#0f7a55", "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
  for (const [w, r] of rows) s("circle", { cx: x(w), cy: y(r.made / r.attempts), r: 4.5, fill: "#0f7a55", stroke: "#fff", "stroke-width": 2 }, svg);
  if (rows.length) { const [w, r] = rows.at(-1); s("text", { class: "end", x: x(w) + 8, y: y(r.made / r.attempts) + 4 }, svg, pct(r.made / r.attempts)); }
  for (const [w, r] of rows) hoverable(svg, x(w) - 11, T, 22, H - T - B, `Week ${w}\n${r.made} of ${r.attempts}`);
  return h("div.card", {}, h("h3", {}, t.name), rows.length ? svg : h("p.note", {}, "Finish this test once and it appears here."));
}
function timeChart() {
  const weeks = Array.from({ length: 12 }, (_, i) => ({ week: i + 1, ...P.weekSummary(state, i + 1) }));
  const W = 1000, H = 250, L = 40, T = 10, B = 26, svg = s("svg", { viewBox: `0 0 ${W} ${H}` });
  const max = Math.max(...weeks.map(w => w.minutes)), step = [30, 60, 90, 120, 180, 300, 600].find(v => v * 4 >= max) ?? Math.ceil(max / 4), y = v => H - B - v / (step * 4) * (H - T - B), band = (W - L) / 12, bw = 24;
  for (let v = 0; v <= step * 4; v += step) {
    s("line", { x1: L, x2: W, y1: y(v), y2: y(v), stroke: v ? "#e2e8e1" : "#a9b8ac" }, svg);
    s("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end" }, svg, v);
  }
  const block = (x, top, bottom, fill, round) => {
    const ht = bottom - top, r = round ? Math.min(4, ht) : 0;
    if (ht > 0) s("path", { fill, d: `M${x} ${bottom}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + bw - r}Q${x + bw} ${top} ${x + bw} ${top + r}V${bottom}Z` }, svg);
  };
  weeks.forEach((w, i) => {
    const cx = L + band * (i + .5), rest = w.minutes - w.short, split = y(w.short);
    block(cx - bw / 2, split, y(0), "#0f7a55", !rest);
    block(cx - bw / 2, y(w.minutes), split - (w.short ? 2 : 0), "#f47230", true);
    s("text", { x: cx, y: H - 6, "text-anchor": "middle" }, svg, i ? w.week : "Wk 1");
    if (w.minutes) hoverable(svg, cx - band / 2, T, band, H - T - B, `Week ${w.week}: ${w.minutes} min\nShort game ${w.short} min (${pct(w.share)})\nEverything else ${rest} min`);
  });
  return h("div.card.time-chart", {}, h("h3", {}, "Practice minutes each week"),
    max ? [h("div.legend", {}, h("span", {}, h("i", { style: "background:#0f7a55" }), "Short game"), h("span", {}, h("i", { style: "background:#f47230" }), "Everything else")),
      h("div.scroll", {}, h("div", { style: "min-width:720px" }, svg)),
      h("details", {}, h("summary", {}, "Show as a table"), h("table.list", {}, h("thead", {}, h("tr", {}, ["Week", "Minutes", "Short game", "Share"].map(x => h("th", { scope: "col" }, x)))),
        h("tbody", {}, weeks.filter(w => w.minutes).map(w => h("tr", {}, [w.week, w.minutes, w.short, pct(w.share)].map(x => h("td", {}, String(x)))))))) ]
      : h("p.note", {}, "Log a session below to start this chart."));
}
function renderProgress() {
  const tableOpen = $("charts").querySelector("details")?.open;
  $("charts").replaceChildren(h("div.charts", {}, Object.keys(P.TESTS).map(testChart)), timeChart());
  if (tableOpen) { const d = $("charts").querySelector("details"); if (d) d.open = true; }
  $("tip").hidden = true;
  const recent = [...state.sessions].sort((a, b) => b.date.localeCompare(a.date));
  const row = x => h("tr", {}, h("td", {}, niceDate(x.date)), h("td", {}, P.KINDS[x.kind], x.notes && h("div.notes", {}, x.notes)), h("td", {}, `${x.minutes} min`), h("td", {}, removeButton("sessions", x, `the ${P.KINDS[x.kind].toLowerCase()} session on ${niceDate(x.date)}`)));
  const table = rows => h("table.list", {}, h("tbody", {}, rows.map(row)));
  $("log").replaceChildren(h("h3", {}, "Your sessions"), recent.length ? table(recent.slice(0, 6)) : h("p.note", {}, "Nothing logged yet."),
    recent.length > 6 && h("details", {}, h("summary", {}, `Show ${recent.length - 6} older`), table(recent.slice(6))));
  renderRounds();
}
{
  const f = $("sessionForm").elements;
  f.kind.append(...Object.entries(P.KINDS).map(([k, name]) => h("option", { value: k }, name)));
  f.date.value = now; f.date.max = now;
  // A short-game session is all short game unless you say otherwise.
  const fill = () => { if (!f.short.dataset.typed) f.short.value = f.kind.value === "short_game" ? f.minutes.value : ""; };
  f.kind.addEventListener("change", fill); f.minutes.addEventListener("input", fill);
  f.short.addEventListener("input", () => { f.short.dataset.typed = f.short.value === "" ? "" : "1"; });
  $("sessionForm").addEventListener("submit", e => {
    e.preventDefault();
    const x = { date: f.date.value, kind: f.kind.value, minutes: f.minutes.valueAsNumber, short_game_minutes: f.short.value === "" && !f.short.validity.badInput ? 0 : f.short.valueAsNumber, notes: f.notes.value.trim() };
    const problem = P.sessionProblem(x) || (x.date > P.today() ? "That date is in the future." : x.date < state.start ? `Week 1 starts on ${niceDate(state.start)}. Move the start date at the top to log earlier practice.` : "");
    $("sessionError").textContent = problem;
    if (problem) return;
    state.sessions.push(x);
    f.minutes.value = f.short.value = f.notes.value = ""; f.short.dataset.typed = "";
    toast(`${P.KINDS[x.kind]} session saved to week ${P.weekOf(x.date, state.start)}.`);
    update();
  });
}

// ---------- Rules and data ----------
$("rules").append(...P.VARDON.map(([title, why, how, source]) => h("details", {}, h("summary", {}, title), h("div", {}, h("p", {}, why), h("p", {}, h("strong", {}, "Practise it: "), how), h("p.src", {}, source)))));

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  h("a", { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
for (const b of document.querySelectorAll("[data-export]")) b.addEventListener("click", () => {
  const what = b.dataset.export;
  if (what !== "backup") return download(`${what}.csv`, P.toCsv(state, what), "text/csv");
  const { marks, draft, ...kept } = state;
  download(`golf-practice-${now}.json`, JSON.stringify(kept, null, 2), "application/json");
});
$("restore").addEventListener("change", async e => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  const read = P.readBackup(await file.text(), now);
  if (!read) { $("dataStatus").textContent = "That file isn't a backup from this page. Nothing was changed."; return; }
  if (P.firstLogged(state) && !confirm("Replace everything logged in this browser with the backup?")) return;
  state = read; week = Math.min(12, Math.max(1, P.weekOf(now, state.start))); testDate = null;
  renderClock(); renderRound(); update();
  $("dataStatus").textContent = `Backup restored: ${read.sessions.length} sessions, ${read.tests.length} tests and ${read.rounds.length} rounds.`;
});

renderClock(); renderCircle(); renderRound(); update();
