// Tests για τη λογική των events. Τρέχουν με: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../js/events.js");

const H = 3600e3;
const ev = (o) => ({ id: o.id || "e", type: "party", title: "T", date: "2026-12-11", time: "21:30", ...o });
const quietly = (fn) => { const w = console.warn; const msgs = []; console.warn = (m) => msgs.push(m); try { return [fn(), msgs]; } finally { console.warn = w; } };

test("athensDate: χειμερινή ώρα", () => {
  assert.equal(C.athensDate("2026-12-11", "21:30").toISOString(), "2026-12-11T19:30:00.000Z");
});

test("dst: θερινή ώρα μετά την αλλαγή", () => {
  assert.equal(C.athensDate("2027-03-28", "21:00").toISOString(), "2027-03-28T18:00:00.000Z");
});

test("athensDate: λάθος μορφή δίνει null", () => {
  assert.equal(C.athensDate("15/01/2027", "21:00"), null);
  assert.equal(C.athensDate("2027-01-15", "9pm"), null);
  assert.equal(C.athensDate("2027-02-30", "21:00"), null);
});

test("skips invalid", () => {
  const [out, msgs] = quietly(() => C.prepare([ev({ id: "a", date: "15/01/2027" }), ev({ id: "b" }), { id: "c" }]));
  assert.deepEqual(out.map((e) => e.id), ["b"]);
  assert.equal(msgs.length, 2);
});

test("duplicate id", () => {
  const [out, msgs] = quietly(() => C.prepare([ev({ id: "x", title: "first" }), ev({ id: "x", title: "second" })]));
  assert.equal(out.length, 1);
  assert.equal(out[0].title, "first");
  assert.equal(msgs.length, 1);
});

test("prepare: ταξινόμηση και διάρκεια", () => {
  const out = C.prepare([ev({ id: "b", date: "2027-01-02" }), ev({ id: "a", date: "2027-01-01", durationHours: 5 })]);
  assert.deepEqual(out.map((e) => e.id), ["a", "b"]);
  assert.equal(out[0].end - out[0].start, 5 * H);
  assert.equal(out[1].end - out[1].start, 3 * H);
});

test("status στα όρια", () => {
  const [e] = C.prepare([ev({})]);
  assert.equal(C.status(e, e.start - 1), "upcoming");
  assert.equal(C.status(e, +e.start), "live");
  assert.equal(C.status(e, e.start.getTime() + 3 * H), "ended");
});

test("cancelled stays until end", () => {
  const evs = C.prepare([ev({ id: "c", cancelled: true })]);
  const before = C.split(evs, evs[0].start - H);
  assert.deepEqual(before.upcoming.map((e) => e.id), ["c"]);
  const after = C.split(evs, evs[0].end.getTime());
  assert.equal(after.upcoming.length, 0);
});

test("winners order", () => {
  const evs = C.prepare([
    ev({ id: "q1", type: "quiz", date: "2026-11-27", winner: "Α" }),
    ev({ id: "q2", type: "quiz", date: "2026-12-04", winner: "Β" }),
    ev({ id: "q3", type: "quiz", date: "2026-12-11", winner: "" }),
    ev({ id: "p1", type: "party", date: "2026-12-05", winner: "όχι quiz" }),
    ev({ id: "q4", type: "quiz", date: "2027-01-08", winner: "μέλλον" }),
  ]);
  const s = C.split(evs, Date.parse("2026-12-19T12:00:00Z"));
  assert.deepEqual(s.winners.map((e) => e.id), ["q2", "q1"]);
  assert.deepEqual(s.upcoming.map((e) => e.id), ["q4"]);
});

test("win counts normalise", () => {
  const evs = C.prepare([
    ev({ id: "q1", type: "quiz", date: "2026-11-20", winner: " οι  σοφοί " }),
    ev({ id: "q2", type: "quiz", date: "2026-11-27", winner: "Ζήτα" }),
    ev({ id: "q3", type: "quiz", date: "2026-12-04", winner: "Οι Σοφοί" }),
    ev({ id: "q4", type: "quiz", date: "2026-12-11", winner: "Άλφα" }),
  ]);
  const s = C.split(evs, Date.parse("2026-12-19T12:00:00Z"));
  assert.deepEqual(s.wins, [
    { team: "Οι Σοφοί", count: 2 },
    { team: "Άλφα", count: 1 },
    { team: "Ζήτα", count: 1 },
  ]);
});
