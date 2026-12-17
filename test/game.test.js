import test from "node:test";
import assert from "node:assert/strict";
import {
  createWorld,
  makePlayer,
  cleanInput,
  act,
  stepWorld,
  hit,
  publicPlayer,
} from "../shared/game.js";
function duel(element = "air") {
  const w = createWorld(),
    a = makePlayer("a", "A", element, 0),
    b = makePlayer("b", "B", "earth", 1);
  a.x = 0;
  a.z = 0;
  a.aim = 0;
  b.x = 0;
  b.z = 7;
  w.players = [a, b];
  return { w, a, b };
}
test("invalid and inherited actions cannot poison energy or create projectiles", () => {
  const { w, a } = duel();
  for (const input of [
    "toString",
    "constructor",
    "__proto__",
    "health",
    {},
    null,
    undefined,
  ])
    assert.equal(act(w, a, input), false);
  assert.equal(a.energy, 100);
  assert.equal(w.projectiles.length, 0);
  assert.equal(act(w, a, "primary"), true);
  assert.equal(act(w, a, "primary"), false);
});
test("server input is finite and movement is bounded independently of client coordinates", () => {
  const p = cleanInput({
    x: 1e300,
    z: -1e300,
    aim: NaN,
    primary: "yes",
    health: 999,
  });
  assert(Number.isFinite(p.x) && Number.isFinite(p.z));
  assert(Math.hypot(p.x, p.z) <= 1);
  assert.equal(p.aim, 0);
  assert.equal(p.primary, false);
  const { w, a } = duel();
  a.input = cleanInput({ x: 1, z: 1, health: 999 });
  for (let i = 0; i < 30; i++) stepWorld(w, 1 / 30);
  assert(Math.hypot(a.x, a.z) < 7.4);
  assert.equal(a.health, 100);
});
test("aimed projectile damages a rival while an off-axis projectile misses", () => {
  const good = duel();
  act(good.w, good.a, "primary");
  for (let i = 0; i < 15; i++) stepWorld(good.w, 1 / 30);
  assert(good.b.health < 100);
  assert.equal(good.a.health, 100);
  const wrong = duel();
  wrong.a.aim = Math.PI / 2;
  act(wrong.w, wrong.a, "primary");
  for (let i = 0; i < 30; i++) stepWorld(wrong.w, 1 / 30);
  assert.equal(wrong.b.health, 100);
});
test("guard direction and dodge immunity prevent different classes of hits", () => {
  const { w, a, b } = duel();
  b.blocking = true;
  b.aim = Math.PI;
  hit(w, b, a, 20, 0, 1, 4);
  const front = b.health;
  b.health = 100;
  b.aim = 0;
  hit(w, b, a, 20, 0, 1, 4);
  assert(front > b.health);
  b.invulnerable = 0.3;
  const before = b.health;
  assert.equal(hit(w, b, a, 20, 0, 1), false);
  assert.equal(b.health, before);
});
test("barrier blocks incoming projectiles and has a finite lifetime", () => {
  const { w, a, b } = duel();
  b.aim = Math.PI;
  assert.equal(act(w, b, "skill"), true);
  act(w, a, "primary");
  for (let i = 0; i < 30; i++) stepWorld(w, 1 / 30);
  assert.equal(b.health, 100);
  assert.equal(w.walls.length, 1);
  for (let i = 0; i < 190; i++) stepWorld(w, 1 / 30);
  assert.equal(w.walls.length, 0);
});
test("chi, ultimate threshold and arena boundary are authoritative", () => {
  const { w, a } = duel("fire");
  a.energy = 0;
  assert.equal(act(w, a, "heavy"), false);
  assert.equal(act(w, a, "ultimate"), false);
  a.energy = 100;
  a.charge = 100;
  assert.equal(act(w, a, "ultimate"), true);
  assert.equal(a.charge, 0);
  a.x = 18;
  stepWorld(w, 1 / 30);
  assert.equal(a.alive, false);
});
test("public player snapshots omit reconnect secrets", () => {
  const p = makePlayer("a", "A", "air", 0);
  p.token = "private";
  p.lastInput = 123;
  p.disconnectedAt = 456;
  const safe = publicPlayer(p);
  for (const key of ["token", "input", "lastInput", "disconnectedAt"])
    assert(!Object.hasOwn(safe, key));
  assert.equal(safe.name, "A");
});
