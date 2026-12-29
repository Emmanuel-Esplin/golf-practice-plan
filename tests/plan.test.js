import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../js/plan.js";

const START = "2026-01-05";
const fresh = () => ({ ...P.emptyState("2026-01-07"), start: START });

test("the plan covers 12 weeks in four phases", () => {
  assert.equal(P.TASKS.length, 12);
  assert.deepEqual(P.PHASES.flatMap(p => p.weeks), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const p of P.PHASES) {
    assert.equal(p.home.reduce((n, [, m]) => n + m, 0), 10, `${p.name} home practice is 10 minutes`);
    for (const w of p.weeks) assert.equal(P.phaseOf(w), p);
  }
});
test("weeks change on the right day, including across a clock change", () => {
  assert.equal(P.weekOf("2026-01-04", START), 0);
  assert.equal(P.weekOf("2026-01-11", START), 1);
  assert.equal(P.weekOf("2026-01-12", START), 2);
  assert.equal(P.weekOf("2026-03-30", "2026-03-23"), 2);
  assert.deepEqual(P.weekRange(2, START), ["2026-01-12", "2026-01-18"]);
});
test("dates", () => {
  assert.equal(P.mondayOf("2026-01-11"), START);
  assert.equal(P.mondayOf(START), START);
  assert.equal(P.isDate("2026-02-30"), false);
  assert.equal(P.isDate("2026-02-28"), true);
  assert.equal(P.today(new Date(2026, 0, 5, 23, 59)), START);
});
test("doing a test again in the same week replaces the result", () => {
  const s = fresh();
  P.saveTest(s, "putts_1m", 4, "2026-01-05");
  P.saveTest(s, "putts_1m", 7, "2026-01-08");
  P.saveTest(s, "putts_1m", 8, "2026-01-12");
  assert.deepEqual(s.tests.map(t => t.made), [7, 8]);
});
test("week summary counts home days once and splits minutes", () => {
  const s = fresh();
  const add = (date, kind, minutes, short_game_minutes) => s.sessions.push({ date, kind, minutes, short_game_minutes, notes: "" });
  add("2026-01-05", "home", 10, 10); add("2026-01-05", "home", 10, 10); add("2026-01-06", "range", 60, 20); add("2026-01-12", "range", 60, 0);
  assert.deepEqual(P.weekSummary(s, 1), { minutes: 80, short: 40, share: .5, range: 1, shortSessions: 0, homeDays: 1, tests: 0 });
  assert.equal(P.weekSummary(s, 3).share, null);
});
test("weakest test needs all three and a clear lowest", () => {
  const s = fresh();
  P.saveTest(s, "putts_1m", 5, START); P.saveTest(s, "chips_3m", 3, START);
  assert.equal(P.weakestTest(s, 1), null);
  P.saveTest(s, "solid_strikes", 8, START);
  assert.equal(P.weakestTest(s, 1), "chips_3m");
  P.saveTest(s, "solid_strikes", 6, START);
  assert.equal(P.weakestTest(s, 1), null);
});
test("session and round checks", () => {
  const ok = { date: START, kind: "range", minutes: 60, short_game_minutes: 20 };
  assert.equal(P.sessionProblem(ok), "");
  assert.match(P.sessionProblem({ ...ok, short_game_minutes: 61 }), /Short-game/);
  assert.match(P.sessionProblem({ ...ok, minutes: NaN }), /minutes/);
  const holes = Array.from({ length: 9 }, () => ({ par: 4, score: 6, putts: 2, penalties: null }));
  const draft = { date: START, course: "Links", holes };
  assert.equal(P.roundProblem(draft), "");
  assert.deepEqual(P.roundTotals(draft), { date: START, course: "Links", holes: 9, par: 36, score: 54, putts: 18, penalties: 0 });
  holes[4] = { par: 4, score: 3, putts: 2, penalties: 2 };
  assert.match(P.roundProblem(draft), /Hole 5/);
});
test("CSV has fixed columns and quotes awkward text", () => {
  const s = fresh();
  s.sessions.push({ date: START, kind: "range", minutes: 60, short_game_minutes: 20, notes: 'slow, "one-and-two"' });
  P.saveTest(s, "putts_1m", 7, START);
  assert.equal(P.toCsv(s, "sessions"), 'date,kind,minutes,short_game_minutes,notes\n2026-01-05,range,60,20,"slow, ""one-and-two"""\n');
  assert.equal(P.toCsv(s, "drills"), "date,drill,made,attempts\n2026-01-05,putts_1m,7,10\n");
  assert.equal(P.toCsv(s, "rounds"), "date,course,holes,par,score,putts,penalties\n");
});
test("a backup round-trips, and damaged parts are dropped", () => {
  const s = fresh();
  s.ticks["1-0"] = true; s.clock["9:00"] = 30;
  P.saveTest(s, "putts_1m", 7, START);
  s.sessions.push({ date: START, kind: "home", minutes: 10, short_game_minutes: 5, notes: "" });
  assert.deepEqual(P.readBackup(JSON.stringify(s), "2026-01-07"), s);
  const bad = { ...s, sessions: [{ date: "soon" }], tests: [{ date: START, drill: "toString", made: 1 }, null], ticks: { "99-9": true } };
  const read = P.readBackup(JSON.stringify(bad), "2026-01-07");
  assert.deepEqual([read.sessions, read.tests, read.ticks], [[], [], {}]);
  assert.equal(P.readBackup("nope", START), null);
  assert.equal(P.readBackup("{}", START), null);
});
