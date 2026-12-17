import test from "node:test";
import assert from "node:assert/strict";
import { WebSocket } from "ws";
import { createGameServer } from "../server.js";
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function client(url) {
  const ws = new WebSocket(url);
  const history = [];
  ws.on("message", (raw) => history.push(JSON.parse(raw)));
  await new Promise((resolve, reject) => {
    ws.once("open", resolve);
    ws.once("error", reject);
  });
  return {
    ws,
    history,
    send(m) {
      ws.send(JSON.stringify(m));
    },
    async wait(predicate, timeout = 3000) {
      const start = Date.now();
      let index = 0;
      while (Date.now() - start < timeout) {
        for (; index < history.length; index++)
          if (predicate(history[index])) return history[index];
        await pause(10);
      }
      throw new Error("Timed out waiting for protocol state");
    },
    latest() {
      return history.findLast((m) => m.type === "state");
    },
  };
}
function noSecrets(state) {
  for (const p of state.players) assert.equal(Object.hasOwn(p, "token"), false);
}
test("four clients join, room cap/host authority hold, public combat and reconnect work", async (t) => {
  const app = await createGameServer({
    port: 0,
    production: true,
    countdownMs: 50,
    reconnectMs: 1200,
    roundMs: 12000,
    intermissionMs: 100,
  });
  t.after(() => app.close());
  const url = `ws://127.0.0.1:${app.port}/socket`,
    a = await client(url);
  a.send({ type: "create", name: "Host", element: "air" });
  const joined = await a.wait((m) => m.type === "joined"),
    code = joined.code,
    others = [];
  for (const [i, element] of ["water", "earth", "fire"].entries()) {
    const c = await client(url);
    c.send({ type: "join", code, name: "Friend " + i, element });
    await c.wait((m) => m.type === "joined");
    others.push(c);
  }
  await a.wait((m) => m.type === "state" && m.players.length === 4);
  assert.throws(() => noSecrets({ players: [{ token: "wrong" }] }));
  noSecrets(a.latest());
  const fifth = await client(url);
  fifth.send({ type: "join", code, name: "Fifth" });
  assert.equal((await fifth.wait((m) => m.type === "error")).code, "full");
  fifth.ws.close();
  others[0].send({ type: "start" });
  assert.match(
    (await others[0].wait((m) => m.type === "error")).message,
    /host/i,
  );
  a.send({ type: "start" });
  await a.wait((m) => m.type === "state" && m.phase === "playing");
  for (const c of [a, ...others])
    c.send({ type: "action", action: "toString" });
  a.send({
    type: "input",
    x: 0,
    z: 0,
    aim: (3 * Math.PI) / 4,
    primary: true,
    health: 999,
    xPosition: 999,
  });
  const beat = setInterval(
    () =>
      a.send({
        type: "input",
        x: 0,
        z: 0,
        aim: (3 * Math.PI) / 4,
        primary: true,
      }),
    100,
  );
  t.after(() => clearInterval(beat));
  await a.wait(
    (m) =>
      m.type === "state" &&
      m.players.some((p) => p.id !== joined.id && p.health < 100),
  );
  clearInterval(beat);
  assert(a.latest().players.find((p) => p.id === joined.id).health <= 100);
  assert(a.latest().players.every((p) => Number.isFinite(p.energy)));
  const old = others[1],
    identity = old.history.find((m) => m.type === "joined");
  old.ws.terminate();
  await a.wait(
    (m) =>
      m.type === "state" &&
      m.players.some((p) => p.id === identity.id && !p.connected),
  );
  const back = await client(url);
  back.send({ type: "join", code, token: identity.token, name: "Restored" });
  const returned = await back.wait((m) => m.type === "joined");
  assert.equal(returned.id, identity.id);
  const restored = await back.wait(
    (m) => m.type === "state" && m.players.every((p) => p.connected),
  );
  assert.equal(restored.players.length, 4);
  noSecrets(restored);
  const originalHost = joined.id;
  a.ws.close();
  await back.wait(
    (m) => m.type === "state" && m.host !== originalHost && m.host !== null,
  );
  back.send({ type: "input", x: 0, z: 0, aim: 0 });
  for (const c of [...others, back]) c.ws.close();
});
test("two-player disconnect reserves the slot and a reconnect does not end the match", async (t) => {
  const app = await createGameServer({
    port: 0,
    production: true,
    countdownMs: 50,
    reconnectMs: 1200,
  });
  t.after(() => app.close());
  const url = `ws://127.0.0.1:${app.port}/socket`,
    a = await client(url),
    b = await client(url);
  a.send({ type: "create", name: "A" });
  const room = await a.wait((m) => m.type === "joined");
  b.send({ type: "join", code: room.code, name: "B" });
  const id = await b.wait((m) => m.type === "joined");
  a.send({ type: "start" });
  await a.wait((m) => m.type === "state" && m.phase === "playing");
  b.ws.terminate();
  await pause(220);
  assert.equal(a.latest().phase, "playing");
  const c = await client(url);
  c.send({ type: "join", code: room.code, token: id.token });
  assert.equal((await c.wait((m) => m.type === "joined")).id, id.id);
  await c.wait(
    (m) =>
      m.type === "state" && m.phase === "playing" && m.players.length === 2,
  );
  a.ws.close();
  c.ws.close();
});
test("missing room, forged token, malformed messages and missing assets fail safely", async (t) => {
  const app = await createGameServer({
    port: 0,
    production: true,
    countdownMs: 40,
  });
  t.after(() => app.close());
  const origin = `http://127.0.0.1:${app.port}`,
    url = origin.replace("http", "ws") + "/socket",
    a = await client(url);
  a.send({ type: "join", code: "ABCDEF", token: "forged" });
  assert.equal((await a.wait((m) => m.type === "error")).code, "not_found");
  a.ws.send("not json");
  await a.wait((m) => m.type === "error" && m.message === "Invalid message.");
  assert.equal((await fetch(origin + "/models/missing.glb")).status, 404);
  assert.equal((await fetch(origin + "/health")).status, 200);
  assert.equal(
    (await (await fetch(origin + "/api/network")).json()).local,
    null,
  );
  a.ws.close();
});
