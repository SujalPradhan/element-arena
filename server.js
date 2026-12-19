import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { randomBytes, randomUUID } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import {
  createWorld,
  makePlayer,
  resetPlayers,
  cleanInput,
  stepWorld,
  act,
  publicPlayer,
  ELEMENTS,
} from "./shared/game.js";
const root = path.dirname(fileURLToPath(import.meta.url));
export async function createGameServer({
  port = Number(process.env.PORT) || 3000,
  production = process.env.NODE_ENV === "production",
  listen = true,
  countdownMs = 3000,
  roundMs = 120000,
  intermissionMs = 6500,
  reconnectMs = 20000,
} = {}) {
  const rooms = new Map(),
    clients = new Set();
  const vite = production
    ? null
    : await (
        await import("vite")
      ).createServer({
        root,
        server: { middlewareMode: true },
        appType: "spa",
      });
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(
        JSON.stringify({
          status: "ok",
          rooms: rooms.size,
          revision: process.env.APP_REVISION ?? "local",
        }),
      );
    }
    if (url.pathname === "/api/network") {
      const addresses = Object.values(os.networkInterfaces())
        .flat()
        .filter((n) => n.family === "IPv4" && !n.internal)
        .map((n) => `http://${n.address}:${server.address().port}`);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(
        JSON.stringify({ local: production ? null : (addresses[0] ?? null) }),
      );
    }
    if (vite) return vite.middlewares(req, res);
    const base = path.join(root, "dist");
    let decoded;
    try {
      decoded = decodeURIComponent(url.pathname);
    } catch {
      res.writeHead(400);
      return res.end();
    }
    const resolved = path.resolve(base, "." + decoded);
    if (!resolved.startsWith(base + path.sep) && resolved !== base) {
      res.writeHead(403);
      return res.end();
    }
    let file = resolved;
    if (url.pathname === "/") file = path.join(base, "index.html");
    else if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404);
      return res.end("File not found");
    }
    const mime =
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".woff2": "font/woff2",
        ".glb": "model/gltf-binary",
        ".json": "application/json",
        ".jpg": "image/jpeg",
        ".apk": "application/vnd.android.package-archive",
        ".zip": "application/zip",
        ".mp4": "video/mp4",
      }[path.extname(file)] ?? "application/octet-stream";
    if (!fs.existsSync(file)) {
      res.writeHead(503);
      return res.end("Build the game first: npm run build");
    }
    const original = file;
    let encoding;
    const accept = req.headers["accept-encoding"] ?? "";
    if (accept.includes("br") && fs.existsSync(file + ".br")) {
      file += ".br";
      encoding = "br";
    } else if (accept.includes("gzip") && fs.existsSync(file + ".gz")) {
      file += ".gz";
      encoding = "gzip";
    }
    res.writeHead(200, {
      "Content-Type": mime,
      "Cache-Control": original.endsWith("index.html")
        ? "no-cache"
        : original.includes("/assets/")
          ? "public, max-age=31536000, immutable"
          : "public, max-age=0, must-revalidate",
      "X-Content-Type-Options": "nosniff",
      Vary: "Accept-Encoding",
      ...(encoding ? { "Content-Encoding": encoding } : {}),
      ...(fs.statSync(file).size > 32 * 1024 * 1024
        ? { "Transfer-Encoding": "chunked" }
        : { "Content-Length": fs.statSync(file).size }),
    });
    fs.createReadStream(file).pipe(res);
  });
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  server.on("upgrade", (req, socket, head) => {
    if (new URL(req.url, "http://localhost").pathname !== "/socket") {
      if (!vite) socket.destroy();
      return;
    }
    if (req.headers.origin) {
      try {
        if (new URL(req.headers.origin).host !== req.headers.host)
          return socket.destroy();
      } catch {
        return socket.destroy();
      }
    }
    wss.handleUpgrade(req, socket, head, (ws) =>
      wss.emit("connection", ws, req),
    );
  });
  const send = (ws, m) => {
    if (ws?.readyState === WebSocket.OPEN && ws.bufferedAmount < 256000)
      ws.send(JSON.stringify(m));
  };
  const error = (ws, message, code = "invalid") =>
    send(ws, { type: "error", message, code });
  const broadcast = (room, message) => {
    for (const c of clients) if (c.room === room.code) send(c.ws, message);
  };
  const roomState = (room) => ({
    type: "state",
    code: room.code,
    host: room.host,
    phase: room.phase,
    round: room.round,
    deadline: room.deadline,
    now: Date.now(),
    winner: room.winner ?? null,
    champion: room.champion ?? null,
    players: room.world.players.map(publicPlayer),
    projectiles: room.world.projectiles,
    effects: room.world.effects,
    walls: room.world.walls,
    zones: room.world.zones,
    events: room.world.events.slice(-30),
  });
  const push = (room) => broadcast(room, roomState(room));
  function newRound(room) {
    room.round++;
    room.phase = "countdown";
    room.deadline = Date.now() + countdownMs;
    room.winner = null;
    room.world.projectiles = [];
    room.world.walls = [];
    room.world.zones = [];
    room.world.effects = [];
    resetPlayers(room.world.players);
    push(room);
  }
  function release(client, immediate = false) {
    const room = rooms.get(client.room);
    if (!room) return;
    const p = room.world.players.find((p) => p.id === client.id);
    if (!p) return;
    p.connected = false;
    p.input = cleanInput();
    p.blocking = false;
    p.disconnectedAt = Date.now();
    if (immediate)
      room.world.players = room.world.players.filter((p) => p.id !== client.id);
    if (room.host === client.id)
      room.host = room.world.players.find((p) => p.connected)?.id ?? null;
    if (!room.world.players.some((p) => p.connected)) room.emptyAt = Date.now();
    client.room = null;
    push(room);
  }
  wss.on("connection", (ws) => {
    if (clients.size >= 500) {
      ws.close(1013, "Server full");
      return;
    }
    const c = {
      ws,
      id: null,
      room: null,
      tokens: 120,
      lastRefill: Date.now(),
      alive: true,
    };
    clients.add(c);
    ws.on("pong", () => {
      c.alive = true;
    });
    ws.on("message", (raw) => {
      const now = Date.now();
      c.tokens = Math.min(120, c.tokens + (now - c.lastRefill) * 0.07);
      c.lastRefill = now;
      if (--c.tokens < 0) return;
      let m;
      try {
        m = JSON.parse(raw);
      } catch {
        return error(ws, "Invalid message.");
      }
      if (!m || typeof m !== "object") return;
      let room = rooms.get(c.room),
        p = room?.world.players.find((p) => p.id === c.id);
      if (m.type === "ping") return send(ws, { type: "pong", time: m.time });
      if (m.type === "leave") {
        release(c, true);
        return send(ws, { type: "left" });
      }
      if (m.type === "create" || m.type === "join") {
        if (c.room) return error(ws, "Leave your current room first.");
        if (m.type === "create") {
          if (rooms.size >= 150)
            return error(ws, "The server is busy. Try again shortly.");
          let code;
          do {
            code = randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
          } while (rooms.has(code));
          room = {
            code,
            host: null,
            world: createWorld(),
            phase: "lobby",
            round: 0,
            deadline: 0,
            createdAt: now,
          };
          rooms.set(code, room);
        } else
          room = rooms.get(
            String(m.code ?? "")
              .toUpperCase()
              .replace(/[^A-F0-9]/g, "")
              .slice(0, 6),
          );
        if (!room)
          return error(
            ws,
            "That room was not found. Check the code or create a new room.",
            "not_found",
          );
        const reconnect =
          typeof m.token === "string" &&
          room.world.players.find(
            (p) =>
              p.token === m.token &&
              (p.connected || now - p.disconnectedAt <= reconnectMs),
          );
        if (reconnect) {
          if (reconnect.connected)
            return error(
              ws,
              "This player is already connected in another tab.",
            );
          p = reconnect;
          p.connected = true;
          p.input = cleanInput({ aim: p.aim });
          delete p.disconnectedAt;
        } else {
          if (room.world.players.length >= 4)
            return error(ws, "This room already has four players.", "full");
          if (room.phase !== "lobby")
            return error(
              ws,
              "A match is underway. Ask your friend to return to the lobby.",
              "started",
            );
          const name =
            String(m.name ?? "Bender")
              .replace(/[<>\x00-\x1f]/g, "")
              .trim()
              .slice(0, 18) || "Bender";
          const element = Object.hasOwn(ELEMENTS, m.element)
            ? m.element
            : "air";
          const slot = [0, 1, 2, 3].find(
            (s) => !room.world.players.some((p) => p.slot === s),
          );
          p = makePlayer(randomUUID(), name, element, slot);
          p.token = randomBytes(24).toString("hex");
          room.world.players.push(p);
          resetPlayers(room.world.players);
        }
        c.id = p.id;
        c.room = room.code;
        room.emptyAt = null;
        if (!room.host) room.host = p.id;
        send(ws, { type: "joined", id: p.id, token: p.token, code: room.code });
        push(room);
        return;
      }
      if (!room || !p) return error(ws, "Join a room first.");
      if (
        m.type === "select" &&
        room.phase === "lobby" &&
        Object.hasOwn(ELEMENTS, m.element)
      ) {
        p.element = m.element;
        return push(room);
      }
      if (m.type === "start") {
        if (room.host !== p.id)
          return error(ws, "Only the host can start the match.");
        if (room.phase !== "lobby") return;
        if (room.world.players.filter((p) => p.connected).length < 2)
          return error(ws, "Invite at least one friend to start.");
        room.world.players.forEach((p) => {
          p.wins = 0;
          p.kills = 0;
          p.damage = 0;
        });
        room.round = 0;
        room.champion = null;
        newRound(room);
        return;
      }
      if (m.type === "lobby" && room.host === p.id) {
        room.phase = "lobby";
        room.deadline = 0;
        room.world.players = room.world.players.filter((p) => p.connected);
        resetPlayers(room.world.players);
        room.champion = null;
        room.winner = null;
        return push(room);
      }
      if (m.type === "input") {
        p.input = cleanInput(m);
        p.lastInput = now;
        return;
      }
      if (m.type === "action" && room.phase === "playing") {
        if (typeof m.aim === "number" && Number.isFinite(m.aim)) {
          p.aim = m.aim;
          p.input.aim = m.aim;
        }
        act(room.world, p, m.action);
      }
    });
    ws.on("close", () => {
      release(c);
      clients.delete(c);
    });
    ws.on("error", () => {});
  });
  const tick = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
      if (room.emptyAt && now - room.emptyAt > 60000) {
        rooms.delete(code);
        continue;
      }
      for (const p of room.world.players) {
        if (now - (p.lastInput ?? 0) > 350)
          p.input = cleanInput({ aim: p.aim });
        if (!p.connected && now - p.disconnectedAt > reconnectMs) {
          p.alive = false;
          p.health = 0;
        }
      }
      if (room.phase === "lobby")
        room.world.players = room.world.players.filter(
          (p) => p.connected || now - p.disconnectedAt <= reconnectMs,
        );
      if (room.phase === "countdown" && now >= room.deadline) {
        room.phase = "playing";
        room.deadline = now + roundMs;
      }
      if (room.phase === "playing") {
        stepWorld(room.world, 1 / 30);
        const alive = room.world.players.filter((p) => p.alive);
        const connected = room.world.players.filter((p) => p.connected);
        if (alive.length <= 1 || now >= room.deadline) {
          const ranked = alive.sort((a, b) => b.health - a.health);
          const winner =
            connected.length >= 1 &&
            (ranked.length === 1 ||
              (ranked.length > 1 && ranked[0].health > ranked[1].health))
              ? ranked[0]
              : null;
          room.winner = winner?.id ?? null;
          if (winner) winner.wins++;
          room.phase = "roundEnd";
          room.deadline = now + intermissionMs;
          if (winner?.wins >= 3 || connected.length < 2) {
            room.champion = winner?.wins >= 3 ? winner.id : null;
            room.phase = "finished";
            room.deadline = 0;
          }
        }
      } else if (room.phase === "roundEnd" && now >= room.deadline) {
        room.world.players = room.world.players.filter(
          (p) => p.connected || now - p.disconnectedAt <= reconnectMs,
        );
        if (room.world.players.filter((p) => p.connected).length >= 2)
          newRound(room);
        else {
          room.phase = "finished";
          room.deadline = 0;
        }
      }
      push(room);
    }
  }, 1000 / 30);
  const heartbeat = setInterval(() => {
    for (const c of clients) {
      if (!c.alive) {
        c.ws.terminate();
        continue;
      }
      c.alive = false;
      c.ws.ping();
    }
  }, 15000);
  if (listen)
    await new Promise((resolve) => server.listen(port, "0.0.0.0", resolve));
  return {
    server,
    rooms,
    port: server.address()?.port,
    async close() {
      clearInterval(tick);
      clearInterval(heartbeat);
      for (const c of clients) c.ws.terminate();
      wss.close();
      await vite?.close();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const app = await createGameServer();
  console.log(`Element Arena is ready: http://localhost:${app.port}`);
  for (const n of Object.values(os.networkInterfaces()).flat())
    if (n.family === "IPv4" && !n.internal)
      console.log(`Same Wi-Fi: http://${n.address}:${app.port}`);
}
