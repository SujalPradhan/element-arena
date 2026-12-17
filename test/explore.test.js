import test from "node:test";
import assert from "node:assert/strict";
import { createExploreSession } from "../shared/explore.js";
test("solo exploration has one local player, no room identity, movement and all elemental effects", () => {
  const session = createExploreSession("air", "Explorer");
  assert.equal(session.snapshot().mode, "explore");
  assert.equal(session.snapshot().players.length, 1);
  assert.equal(session.snapshot().host, null);
  assert.equal(session.snapshot().players[0].token, undefined);
  session.input({ type: "input", x: 1, z: 0, aim: 0 });
  for (let i = 0; i < 30; i++) session.step(1 / 30);
  assert(session.player.x > 6);
  for (const element of ["air", "water", "earth", "fire"]) {
    session.input({ type: "select", element });
    assert.equal(session.player.element, element);
    session.player.energy = 100;
    assert.equal(
      session.input({ type: "action", action: "skill", aim: 0 }),
      true,
    );
    session.step(1 / 30);
  }
  assert(session.world.projectiles.length > 0);
  assert(session.world.walls.length > 0);
  assert(session.world.zones.length > 0);
});
test("exploration respawns after falling and does not accept invalid elements or actions", () => {
  const session = createExploreSession("missing");
  assert.equal(session.player.element, "air");
  assert.equal(session.input({ type: "action", action: "toString" }), false);
  session.input({ type: "select", element: "missing" });
  assert.equal(session.player.element, "air");
  session.player.x = 100;
  session.step(1 / 30);
  assert.equal(session.player.alive, false);
  session.step(1 / 30);
  assert.equal(session.player.alive, true);
  assert(Math.hypot(session.player.x, session.player.z) < 17);
});
