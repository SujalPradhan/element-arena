import { WebSocket } from "ws";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
const origin = process.argv[2]?.replace(/\/$/, "");
if (!origin)
  throw new Error(
    "Usage: node tools/smoke-live.mjs https://SERVICE_URL [report.json]",
  );
const wsUrl = origin.replace(/^http/, "ws") + "/socket",
  pause = (ms) => new Promise((r) => setTimeout(r, ms)),
  clients = [];
async function until(predicate, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = predicate();
    if (value) return value;
    await pause(25);
  }
  throw new Error("Live smoke check timed out");
}
async function open(name) {
  const ws = new WebSocket(wsUrl, { headers: { Origin: origin } }),
    client = {
      name,
      ws,
      state: null,
      joined: null,
      errors: [],
      send(m) {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
      },
    };
  clients.push(client);
  ws.on("message", (raw) => {
    const m = JSON.parse(raw);
    if (m.type === "joined") client.joined = m;
    if (m.type === "state") client.state = m;
    if (m.type === "error") client.errors.push(m);
  });
  await new Promise((resolve, reject) => {
    ws.once("open", resolve);
    ws.once("error", reject);
  });
  return client;
}
const report = {
  checkedAt: new Date().toISOString(),
  origin,
  kind: "Four independent automated WebSocket clients over the public production endpoint; not four physical devices.",
  checks: {},
};
let driver;
try {
  const health = await (await fetch(origin + "/health")).json();
  assert.equal(health.status, "ok");
  report.revision = health.revision;
  report.checks.health = true;
  assert.equal((await fetch(origin + "/models/missing.glb")).status, 404);
  const asset = await fetch(origin + "/models/pillar.glb", {
    headers: { "Accept-Encoding": "br" },
  });
  assert.equal(asset.status, 200);
  assert.equal(asset.headers.get("content-type"), "model/gltf-binary");
  assert.equal(asset.headers.get("content-encoding"), "br");
  report.checks.compressedAssetsAndMissingAsset = true;
  const host = await open("Host");
  host.send({ type: "create", name: "Preview Host", element: "air" });
  await until(() => host.joined);
  const code = host.joined.code;
  for (const [i, element] of ["water", "earth", "fire"].entries()) {
    const c = await open(`Friend ${i + 1}`);
    c.send({ type: "join", code, name: `Preview ${i + 1}`, element });
    await until(() => c.joined);
  }
  await until(() => host.state?.players.length === 4);
  report.checks.fourPlayers = true;
  for (const c of clients) {
    const publicState = JSON.stringify(host.state);
    assert(!publicState.includes(c.joined.token));
  }
  report.checks.noTokenLeak = true;
  const fifth = await open("Fifth");
  fifth.send({ type: "join", code, name: "Overflow" });
  await until(() => fifth.errors.length);
  assert.equal(fifth.errors.at(-1).code, "full");
  fifth.ws.close();
  report.checks.fifthRejected = true;
  const guest = clients[1];
  guest.send({ type: "start" });
  await until(() => guest.errors.length);
  assert.match(guest.errors.at(-1).message, /host/i);
  report.checks.hostAuthority = true;
  host.send({ type: "start" });
  await until(() => host.state?.phase === "playing");
  const target = host.state.players.find((p) => p.id === guest.joined.id),
    me = host.state.players.find((p) => p.id === host.joined.id),
    aim = Math.atan2(target.x - me.x, target.z - me.z);
  driver = setInterval(
    () => host.send({ type: "input", x: 0, z: 0, aim, primary: true }),
    100,
  );
  await until(
    () => host.state.players.find((p) => p.id === guest.joined.id).health < 100,
    5000,
  );
  clearInterval(driver);
  host.send({ type: "input", x: 0, z: 0, aim, primary: false });
  report.checks.authoritativeDamage = true;
  const departing = clients[2],
    identity = departing.joined;
  departing.ws.terminate();
  await until(() =>
    host.state.players.some((p) => p.id === identity.id && !p.connected),
  );
  const back = await open("Reconnected");
  back.send({ type: "join", code, token: identity.token });
  await until(() => back.joined);
  assert.equal(back.joined.id, identity.id);
  await until(
    () =>
      host.state.players.length === 4 &&
      host.state.players.every((p) => p.connected),
  );
  report.checks.reconnectSameSlot = true;
  const playing = [host, guest, back, clients[3]];
  driver = setInterval(() => {
    if (host.state?.phase !== "playing") return;
    for (const c of playing) {
      if (c === host) {
        c.send({ type: "input", x: 0, z: 0, aim: 0 });
        continue;
      }
      const p = host.state.players.find((p) => p.id === c.joined.id);
      if (!p?.alive) continue;
      const length = Math.hypot(p.x, p.z) || 1;
      c.send({
        type: "input",
        x: (p.x * Math.cos(0.3) + p.z * Math.sin(0.3)) / length,
        z: (p.z * Math.cos(0.3) - p.x * Math.sin(0.3)) / length,
        aim: 0,
        primary: false,
      });
    }
  }, 90);
  await until(
    () =>
      host.state?.phase === "finished" &&
      host.state.champion === host.joined.id,
    60000,
  );
  clearInterval(driver);
  const final = host.state;
  assert.equal(final.players.find((p) => p.id === host.joined.id).wins, 3);
  for (const c of playing)
    await until(() => c.state?.champion === host.joined.id);
  report.checks.threeRoundMatchAndSharedChampion = true;
  host.ws.close();
  await until(() => back.state?.host && back.state.host !== host.joined.id);
  const successor = playing.find((c) => c.joined.id === back.state.host);
  assert(successor);
  successor.send({ type: "lobby" });
  await until(() => back.state?.phase === "lobby");
  successor.send({ type: "start" });
  await until(
    () => back.state?.phase === "countdown" && back.state.round === 1,
  );
  report.checks.hostMigrationLobbyAndRematch = true;
  report.result = "passed";
  console.log(JSON.stringify(report, null, 2));
  if (process.argv[3])
    writeFileSync(process.argv[3], JSON.stringify(report, null, 2) + "\n");
} catch (error) {
  report.result = "failed";
  report.error = error.message;
  console.error(JSON.stringify(report, null, 2));
  if (process.argv[3])
    writeFileSync(process.argv[3], JSON.stringify(report, null, 2) + "\n");
  process.exitCode = 1;
} finally {
  clearInterval(driver);
  for (const c of clients) c.ws.terminate();
}
