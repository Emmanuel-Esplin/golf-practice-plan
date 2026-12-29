// The plan itself, and the rules that turn a log into weeks. No page code here, so Node can test it.

export const PHASES = [
  { name: "Foundations", tee: "red", weeks: [1, 2, 3],
    rules: ["Swing without a ball before you swing at one.", "Grip about equally firmly with both hands.", "Look at the grass just behind the ball."],
    drills: [
      { name: "Grip", from: "Ben Hogan", text: "Hold the club in your fingers, not your palm. The V between thumb and forefinger on each hand should point toward your right shoulder." },
      { name: "Setup", from: "Jack Nicklaus", text: "Most bad shots start before the swing. Check posture, ball position and aim, with alignment sticks on the ground." },
      { name: "Hip-to-hip swings", from: "", text: "With a 7-iron, swing back to hip height and through to hip height. Stay here until most shots are clean.", tool: "clock" },
    ],
    home: [["Form your grip, let go, start again", 3], ["Setup in front of a mirror", 3], ["Slow swings with no ball", 4]] },
  { name: "Short game", tee: "yellow", weeks: [4, 5, 6],
    rules: ["Swing the putter like a pendulum.", "Give every putt enough to reach the hole.", "Let the club lift the ball."],
    drills: [
      { name: "Putting gate", from: "Tiger Woods", text: "Set two tees just wider than the putter head and stroke through them. Add some one-handed putts for feel." },
      { name: "Circle drill", from: "Phil Mickelson", text: "Set 6 to 8 balls in a ring 1 metre from the hole. Keep going until you hole them all in a row.", tool: "circle" },
      { name: "Swing clock", from: "Dave Pelz, short-game coach", text: "Swing your lead arm back to 7:30, 9:00 or 10:30 to control how far the ball goes.", tool: "clock" },
    ],
    home: [["Putt through a gate", 4], ["One-handed putts", 3], ["Putts to a coaster, never short", 3]] },
  { name: "Full swing", tee: "blue", weeks: [7, 8, 9],
    rules: ["Go back slowly and gain speed gradually.", "Keep your head steady until the ball has gone.", "Don't try to beat your last shot for distance."],
    drills: [
      { name: "Tempo", from: "Ernie Els and Fred Couples", text: "Both are known for smooth, unhurried swings. Count \u201cone-and-two\u201d to keep your rhythm steady.", tool: "tempo" },
      { name: "Contact first", from: "", text: "Count solid strikes and ignore how far the ball goes." },
    ],
    home: [["Slow swings to the count, no ball", 5], ["Putt through a gate", 5]] },
  { name: "Playing", tee: "black", weeks: [10, 11, 12],
    rules: ["Decide on the shot before you take your stance.", "Take more club instead of forcing it.", "In a bunker, get out in one shot."],
    drills: [
      { name: "Think box, play box", from: "Annika S\u00f6renstam", text: "Decide on the shot in a think box behind the ball. Then step into the play box, commit and swing." },
      { name: "Go to the movies", from: "Jack Nicklaus", text: "Picture the shot before you hit it: where it flies, where it lands, how it rolls." },
    ],
    home: [["Full routine, one imagined shot at a time", 5], ["Putts to a coaster, never short", 5]] },
];

export const TASKS = [
  ["Practise grip and slow swings for 5 minutes a day, no ball", "Do your first set of tests", "Book a lesson with a PGA professional"],
  ["Add your setup, using alignment sticks", "Make 10 swings without a ball before you hit any", "Hit hip-to-hip 7-irons"],
  ["Hit hip-to-hip 7-irons", "Check grip and aim before every ball"],
  ["Putt through the gate, then one-handed", "Hit longer putts and count how many reach the hole"],
  ["Finish the circle drill", "Chip with 7:30 swings to a towel on your landing spot"],
  ["Finish the circle drill", "Chip with all three clock positions and note each distance"],
  ["Hit full 7-irons to the \u201cone-and-two\u201d count"],
  ["Keep the same tempo with your 7-iron", "Add a second, longer club once the 7-iron is reliable"],
  ["Mix clubs, changing every few balls", "Spend half an hour on whichever club misbehaves"],
  ["Use your full routine on every range ball", "Drop some balls and play them as they lie", "Play your first 9 holes from the forward tees"],
  ["Work on whatever cost you the most shots", "Play 9 holes"],
  ["Play again, 18 holes if you feel ready", "Compare your numbers with week 1"],
];

// The drill names double as the values in the exported CSV files.
export const TESTS = {
  putts_1m: { name: "Putts from 1 m", short: "Putts", attempts: 10, yes: "Holed", no: "Missed" },
  chips_3m: { name: "Chips within 3 m", short: "Chips", attempts: 10, yes: "Inside", no: "Outside" },
  solid_strikes: { name: "Solid strikes", short: "Strikes", attempts: 20, yes: "Solid", no: "Not solid" },
};
export const KINDS = { range: "Range", short_game: "Short game", home: "Home", lesson: "Lesson" };

// Quotes are checked against the Project Gutenberg text of The Complete Golfer (1905).
export const VARDON = [
  ["Swing without a ball first", "With a ball in front of you, all you think about is hitting it, and the swing you were taught disappears.", "Make 10 slow swings with no ball at the start of every range session.", "Chapter III"],
  ["Make both hands work as one", "His little finger of the right hand rides on the first finger of the left, so \u201cboth hands feel and act like one\u201d. He grips as firmly with the right hand as the left.", "Form your grip 10 times a day, letting go completely each time.", "Chapter V"],
  ["Keep your head still", "He thought moving the head ruined far more drives than taking your eye off the ball. Aim for steady, not rigid.", "Swing with your shadow in front of you and watch whether its head moves.", "Chapter VI"],
  ["Look just behind the ball", "Watching the top of the ball is, he says, the main reason beginners top it so often.", "Pick a blade of grass behind the ball and look at that.", "Chapters V and XV"],
  ["Go back slowly", "\u201cGo slowly back, but be quick on the ball.\u201d Not too slowly, though, or you lose control of the club.", "Use the tempo trainer on this page.", "Chapters VI and XV"],
  ["Don\u2019t chase distance", "Trying to outdo your last drive is \u201cnatural but very harmful\u201d. Length comes as the swing becomes natural.", "Count solid strikes, never metres.", "Chapter III"],
  ["Let the club lift the ball", "The club is built to do it. Trying to help the ball up is how it ends in the bunker in front of you.", "Lay a towel on your landing spot and count the chips that hit it.", "Chapter XI"],
  ["Get out of the bunker in one", "\u201cDistance is positively no object whatever.\u201d Look at a spot about two inches behind the ball and hit the sand there. With a modern sand wedge, swing through to a finish.", "Draw a line in the practice bunker and strike the sand on it.", "Chapter XII"],
  ["Never up, never in", "A putt that stops short can\u2019t go in.", "On longer putts, count how many reach the hole, not just how many drop.", "Chapter XIII"],
  ["Practise what troubles you", "\u201cWhen practising, use the club that gives you the most trouble.\u201d", "Give extra time to whichever test scored lowest last week.", "Chapter XV"],
];

const DAY = 86400000;
const utc = iso => Date.parse(iso + "T00:00:00Z");
export const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s)) && new Date(utc(s)).toISOString().startsWith(s);
export const addDays = (iso, n) => new Date(utc(iso) + n * DAY).toISOString().slice(0, 10);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const mondayOf = iso => addDays(iso, -((new Date(utc(iso)).getUTCDay() + 6) % 7));
export const weekOf = (iso, start) => Math.floor((utc(iso) - utc(start)) / DAY / 7) + 1;
export const phaseOf = week => PHASES[Math.min(3, Math.floor((week - 1) / 3))];
export const weekRange = (week, start) => [addDays(start, (week - 1) * 7), addDays(start, week * 7 - 1)];

export const emptyState = now => ({ version: 1, start: mondayOf(now), ticks: {}, tests: [], sessions: [], rounds: [], clock: {}, marks: {}, draft: null });

export function testResult(state, drill, week) {
  return state.tests.find(t => t.drill === drill && weekOf(t.date, state.start) === week);
}
// One result per test per week: doing it again replaces the earlier one.
export function saveTest(state, drill, made, date) {
  const week = weekOf(date, state.start);
  state.tests = state.tests.filter(t => !(t.drill === drill && weekOf(t.date, state.start) === week));
  state.tests.push({ date, drill, made, attempts: TESTS[drill].attempts });
}
export function weekSummary(state, week) {
  const list = state.sessions.filter(s => weekOf(s.date, state.start) === week);
  const sum = key => list.reduce((n, s) => n + s[key], 0);
  const minutes = sum("minutes"), short = sum("short_game_minutes");
  return {
    minutes, short, share: minutes ? short / minutes : null,
    range: list.filter(s => s.kind === "range").length,
    shortSessions: list.filter(s => s.kind === "short_game").length,
    homeDays: new Set(list.filter(s => s.kind === "home").map(s => s.date)).size,
    tests: Object.keys(TESTS).filter(d => testResult(state, d, week)).length,
  };
}
export function weakestTest(state, week) {
  const done = Object.keys(TESTS).map(d => testResult(state, d, week)).filter(Boolean);
  if (done.length < 3) return null;
  const low = Math.min(...done.map(t => t.made / t.attempts));
  const lowest = done.filter(t => t.made / t.attempts === low);
  return lowest.length === 1 ? lowest[0].drill : null;
}
export const firstLogged = state => [...state.tests, ...state.sessions, ...state.rounds].map(x => x.date).sort()[0];

const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
export function sessionProblem(s) {
  if (!isDate(s.date)) return "Choose a date.";
  if (!Object.hasOwn(KINDS, s.kind)) return "Choose what you practised.";
  if (!whole(s.minutes, 1, 600)) return "Enter the minutes as a whole number from 1 to 600.";
  if (!whole(s.short_game_minutes, 0, s.minutes)) return "Short-game minutes can't be more than the whole session.";
  return "";
}
export function roundTotals(draft) {
  const sum = key => draft.holes.reduce((n, h) => n + (h[key] ?? 0), 0);
  return { date: draft.date, course: draft.course.trim(), holes: draft.holes.length, par: sum("par"), score: sum("score"), putts: sum("putts"), penalties: sum("penalties") };
}
export function roundProblem(draft) {
  if (!isDate(draft.date)) return "Choose the date you played.";
  if (!draft.course.trim()) return "Add the course name.";
  for (const [i, h] of draft.holes.entries()) {
    if (!whole(h.par, 3, 5)) return `Hole ${i + 1}: par must be 3, 4 or 5.`;
    if (!whole(h.score, 1, 30)) return `Hole ${i + 1}: enter your score.`;
    if (!whole(h.putts, 0, 30)) return `Hole ${i + 1}: enter your putts.`;
    if (!whole(h.penalties ?? 0, 0, 30)) return `Hole ${i + 1}: penalties must be a whole number.`;
    if (h.putts + (h.penalties ?? 0) > h.score) return `Hole ${i + 1}: putts and penalties add up to more than the score.`;
  }
  return "";
}

const COLUMNS = {
  sessions: ["date", "kind", "minutes", "short_game_minutes", "notes"],
  drills: ["date", "drill", "made", "attempts"],
  rounds: ["date", "course", "holes", "par", "score", "putts", "penalties"],
};
export function toCsv(state, table) {
  const rows = [...(table === "drills" ? state.tests : state[table])].sort((a, b) => a.date.localeCompare(b.date));
  const cell = v => /[",\r\n]/.test(v = String(v ?? "")) ? `"${v.replaceAll('"', '""')}"` : v;
  return [COLUMNS[table], ...rows.map(r => COLUMNS[table].map(c => cell(r[c])))].map(r => r.join(",")).join("\n") + "\n";
}

// A backup is a file someone chose, so check every part instead of trusting it.
export function readBackup(text, now) {
  let raw;
  try { raw = JSON.parse(text); } catch { return null; }
  if (!raw || raw.version !== 1 || !isDate(raw.start) || !["tests", "sessions", "rounds"].every(k => Array.isArray(raw[k]))) return null;
  const state = emptyState(now);
  const dated = x => x && isDate(x.date) && x.date >= raw.start;
  state.start = raw.start;
  for (const t of raw.tests) if (dated(t) && Object.hasOwn(TESTS, t.drill) && whole(t.made, 0, TESTS[t.drill].attempts)) saveTest(state, t.drill, t.made, t.date);
  state.sessions = raw.sessions.filter(s => dated(s) && !sessionProblem(s))
    .map(s => ({ date: s.date, kind: s.kind, minutes: s.minutes, short_game_minutes: s.short_game_minutes, notes: String(s.notes ?? "") }));
  state.rounds = raw.rounds.filter(r => dated(r) && typeof r.course === "string" && (r.holes === 9 || r.holes === 18) && ["par", "score", "putts", "penalties"].every(k => whole(r[k], 0, 600)))
    .map(r => ({ date: r.date, course: r.course, holes: r.holes, par: r.par, score: r.score, putts: r.putts, penalties: r.penalties }));
  TASKS.forEach((tasks, w) => tasks.forEach((_, i) => { if (raw.ticks?.[`${w + 1}-${i}`] === true) state.ticks[`${w + 1}-${i}`] = true; }));
  for (const k of ["7:30", "9:00", "10:30"]) if (whole(raw.clock?.[k], 1, 200)) state.clock[k] = raw.clock[k];
  return state;
}
