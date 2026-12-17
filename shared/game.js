export const ARENA_RADIUS = 17;
export const ELEMENTS = {
  air: {
    name: "Air",
    title: "The wandering wind",
    color: "#d8f3df",
    accent: "#94c5af",
    primary: "Wind slice",
    heavy: "Cyclone",
    skill: "Updraft",
    ultimate: "Tempest",
    description:
      "Stay light on your feet. Bend the wind into sweeping arcs and send rivals flying.",
    damage: 10,
    speed: 24,
    knock: 3.8,
  },
  water: {
    name: "Water",
    title: "The restless tide",
    color: "#8bdeee",
    accent: "#66b9db",
    primary: "Water whip",
    heavy: "Ice lance",
    skill: "Tidal surge",
    ultimate: "Deep freeze",
    description:
      "Turn a flowing tide into piercing ice. Slow your opponents and control the distance.",
    damage: 12,
    speed: 21,
    knock: 2.8,
  },
  earth: {
    name: "Earth",
    title: "The unbroken mountain",
    color: "#dec08a",
    accent: "#b49b64",
    primary: "Boulder",
    heavy: "Rock barrage",
    skill: "Stone wall",
    ultimate: "Earthquake",
    description:
      "Stand your ground. Hurl heavy stone, raise a barrier, and shake the arena.",
    damage: 16,
    speed: 17,
    knock: 4.8,
  },
  fire: {
    name: "Fire",
    title: "The living flame",
    color: "#ffb080",
    accent: "#e28c60",
    primary: "Fire bolt",
    heavy: "Lightning",
    skill: "Flame ring",
    ultimate: "Inferno",
    description:
      "Keep the pressure on. Cast quick flames and channel a searing bolt of lightning.",
    damage: 11,
    speed: 29,
    knock: 2.5,
  },
};
export const PILLARS = Array.from({ length: 8 }, (_, i) => ({
  x: Math.sin((i * Math.PI) / 4) * 14.5,
  z: Math.cos((i * Math.PI) / 4) * 14.5,
  radius: 0.8,
}));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);
export function cleanInput(raw = {}) {
  let x = clamp(finite(raw.x), -1, 1),
    z = clamp(finite(raw.z), -1, 1);
  const d = Math.hypot(x, z);
  if (d > 1) {
    x /= d;
    z /= d;
  }
  return {
    x,
    z,
    aim: finite(raw.aim),
    block: raw.block === true,
    primary: raw.primary === true,
  };
}
export function makePlayer(id, name, element, slot) {
  return {
    id,
    name,
    element,
    slot,
    x: 0,
    z: 0,
    y: 0,
    vy: 0,
    vx: 0,
    vz: 0,
    aim: 0,
    health: 100,
    energy: 100,
    charge: 0,
    alive: true,
    connected: true,
    wins: 0,
    kills: 0,
    damage: 0,
    slow: 0,
    invulnerable: 0,
    attack: 0,
    blocking: false,
    cooldowns: { primary: 0, heavy: 0, skill: 0, dash: 0, ultimate: 0 },
    input: cleanInput(),
  };
}
export function resetPlayers(players) {
  players.forEach((p) => {
    const angle = (p.slot * Math.PI) / 2;
    Object.assign(p, {
      x: Math.sin(angle) * 9,
      z: Math.cos(angle) * 9,
      y: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      aim: angle + Math.PI,
      health: 100,
      energy: 100,
      charge: 0,
      alive: true,
      slow: 0,
      invulnerable: 0,
      attack: 0,
      blocking: false,
      input: cleanInput(),
      cooldowns: { primary: 0, heavy: 0, skill: 0, dash: 0, ultimate: 0 },
    });
  });
}
export function createWorld() {
  return {
    players: [],
    projectiles: [],
    effects: [],
    walls: [],
    zones: [],
    events: [],
    time: 0,
    seq: 0,
  };
}
function event(w, type, data) {
  w.events.push({ id: ++w.seq, type, ...data });
  if (w.events.length > 90) w.events.shift();
}
function effect(w, type, p, extra = {}) {
  const e = {
    id: ++w.seq,
    type,
    x: p.x,
    y: p.y ?? 0,
    z: p.z,
    element: p.element,
    aim: p.aim ?? 0,
    life: 1,
    maxLife: 1,
    ...extra,
  };
  w.effects.push(e);
  return e;
}
export function pointSegmentDistance(px, pz, ax, az, bx, bz) {
  const dx = bx - ax,
    dz = bz - az,
    t = clamp(
      ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1),
      0,
      1,
    );
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
export function hit(w, target, owner, damage, dx, dz, knock = 0, slow = 0) {
  if (!target.alive || target.invulnerable > 0 || target.id === owner.id)
    return false;
  let blocked = false;
  if (target.blocking && target.energy > 0) {
    const direction = Math.atan2(-dx, -dz);
    const facing = Math.cos(target.aim - direction);
    if (facing > 0.05) {
      blocked = true;
      damage *= 0.15;
      knock *= 0.2;
      target.energy = Math.max(0, target.energy - 13);
    }
  }
  target.health = Math.max(0, target.health - damage);
  target.vx += dx * knock;
  target.vz += dz * knock;
  target.slow = Math.max(target.slow, slow);
  owner.charge = Math.min(100, owner.charge + damage * 1.05);
  owner.damage += damage;
  effect(
    w,
    blocked ? "block" : "hit",
    { ...target, element: owner.element },
    { life: 0.45, maxLife: 0.45, damage: Math.round(damage) },
  );
  event(w, "hit", { target: target.id, owner: owner.id, blocked, damage });
  if (target.health <= 0) eliminate(w, target, owner);
  return true;
}
function eliminate(w, target, owner) {
  target.alive = false;
  target.health = 0;
  target.blocking = false;
  if (owner) owner.kills++;
  effect(w, "defeat", target, { life: 1.8, maxLife: 1.8 });
  event(w, "eliminated", { target: target.id, owner: owner?.id ?? null });
}
function projectile(w, p, kind, opts = {}) {
  const el = ELEMENTS[p.element],
    a = p.aim + (opts.spread ?? 0),
    dx = Math.sin(a),
    dz = Math.cos(a);
  const q = {
    id: ++w.seq,
    owner: p.id,
    element: p.element,
    kind,
    x: p.x + dx * 1.1,
    z: p.z + dz * 1.1,
    y: p.y + 1.1,
    vx: dx * (opts.speed ?? el.speed),
    vz: dz * (opts.speed ?? el.speed),
    radius: 0.48,
    damage: el.damage,
    knock: el.knock,
    slow: 0,
    life: 1.6,
    hitIds: [],
    ...opts,
  };
  w.projectiles.push(q);
}
export function act(w, p, action) {
  if (!p?.alive || !p.connected) return false;
  if (action === "jump") {
    if (p.y < 0.03) {
      p.vy = 7.2;
      effect(w, "jump", p, { life: 0.5, maxLife: 0.5 });
      return true;
    }
    return false;
  }
  const costs = { primary: 6, heavy: 24, skill: 30, dash: 17, ultimate: 0 };
  if (typeof action !== "string" || !Object.hasOwn(costs, action)) return false;
  const cost = costs[action];
  if (
    cost === undefined ||
    p.cooldowns[action] > 0 ||
    p.energy < cost ||
    (action === "ultimate" && p.charge < 100)
  )
    return false;
  p.energy -= cost;
  p.blocking = false;
  p.cooldowns[action] = {
    primary: p.element === "earth" ? 0.7 : 0.42,
    heavy: 3.2,
    skill: 7,
    dash: 1.5,
    ultimate: 12,
  }[action];
  p.attack = 0.45;
  const dx = Math.sin(p.aim),
    dz = Math.cos(p.aim);
  event(w, "cast", { owner: p.id, action, element: p.element });
  if (action === "dash") {
    let mx = p.input.x,
      mz = p.input.z;
    if (Math.hypot(mx, mz) < 0.1) {
      mx = dx;
      mz = dz;
    }
    p.vx = mx * 24;
    p.vz = mz * 24;
    p.invulnerable = 0.3;
    effect(w, "dash", p, { life: 0.5, maxLife: 0.5 });
    return true;
  }
  if (action === "primary") projectile(w, p, "primary");
  if (action === "heavy") {
    if (p.element === "fire") {
      const tx = p.x + dx * 25,
        tz = p.z + dz * 25;
      const wall = w.walls.some(
        (b) =>
          b.owner !== p.id &&
          pointSegmentDistance(b.x, b.z, p.x, p.z, tx, tz) < b.radius,
      );
      effect(w, "lightning", p, { tx, tz, life: 0.32, maxLife: 0.32 });
      if (!wall)
        w.players.forEach((t) => {
          if (
            Math.abs(t.y - p.y) < 3 &&
            pointSegmentDistance(t.x, t.z, p.x, p.z, tx, tz) < 0.9
          )
            hit(w, t, p, 26, dx, dz, 4);
        });
    } else if (p.element === "air")
      projectile(w, p, "cyclone", {
        speed: 9,
        radius: 1.3,
        damage: 25,
        knock: 9,
        life: 2.6,
      });
    else if (p.element === "water")
      projectile(w, p, "ice", {
        speed: 30,
        radius: 0.6,
        damage: 27,
        knock: 4,
        slow: 2.5,
      });
    else
      for (let i = -1; i <= 1; i++)
        projectile(w, p, "rock", {
          spread: i * 0.15,
          damage: 15,
          radius: 0.65,
          speed: 19,
          knock: 5,
        });
  }
  if (action === "skill") {
    if (p.element === "earth") {
      const wall = {
        id: ++w.seq,
        owner: p.id,
        x: p.x + dx * 3,
        z: p.z + dz * 3,
        aim: p.aim,
        radius: 2,
        life: 6,
        maxLife: 6,
        element: "earth",
      };
      w.walls.push(wall);
      effect(w, "eruption", wall);
    }
    if (p.element === "air") {
      p.vy = 10;
      p.invulnerable = 0.25;
      effect(w, "nova", p, { life: 0.9, maxLife: 0.9, radius: 5 });
      w.players.forEach((t) => {
        const d = Math.hypot(t.x - p.x, t.z - p.z);
        if (d < 5)
          hit(w, t, p, 15, (t.x - p.x) / (d || 1), (t.z - p.z) / (d || 1), 12);
      });
    }
    if (p.element === "water")
      for (let i = -2; i <= 2; i++)
        projectile(w, p, "wave", {
          spread: i * 0.2,
          speed: 15,
          radius: 1,
          damage: 11,
          knock: 7,
          slow: 1.5,
        });
    if (p.element === "fire")
      w.zones.push({
        id: ++w.seq,
        owner: p.id,
        element: "fire",
        x: p.x,
        z: p.z,
        radius: 4,
        life: 4,
        pulse: 0,
        kind: "flame",
      });
  }
  if (action === "ultimate") {
    effect(w, "nova", p, { life: 1.4, maxLife: 1.4, radius: 10 });
    w.players.forEach((t) => {
      const d = Math.hypot(t.x - p.x, t.z - p.z);
      if (d < 10)
        hit(
          w,
          t,
          p,
          42,
          (t.x - p.x) / (d || 1),
          (t.z - p.z) / (d || 1),
          p.element === "air" ? 18 : 9,
          p.element === "water" ? 3 : 0,
        );
    });
    p.charge = 0;
  }
  return true;
}
export function stepWorld(w, dt) {
  w.time += dt;
  for (const p of w.players) {
    if (!p.alive || !p.connected) continue;
    for (const key in p.cooldowns)
      p.cooldowns[key] = Math.max(0, p.cooldowns[key] - dt);
    p.slow = Math.max(0, p.slow - dt);
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.attack = Math.max(0, p.attack - dt);
    p.blocking = p.input.block && p.energy > 3 && p.attack <= 0;
    p.energy = clamp(p.energy + (p.blocking ? -8 : 14) * dt, 0, 100);
    p.aim = p.input.aim;
    if (p.input.primary && !p.input.block) act(w, p, "primary");
    const speed =
      (p.blocking ? 2.1 : p.element === "air" ? 7.3 : 6.4) *
      (p.slow > 0 ? 0.55 : 1);
    p.x += (p.input.x * speed + p.vx) * dt;
    p.z += (p.input.z * speed + p.vz) * dt;
    p.vx *= Math.exp(-7 * dt);
    p.vz *= Math.exp(-7 * dt);
    p.vy -= 19 * dt;
    p.y += p.vy * dt;
    if (p.y < 0) {
      p.y = 0;
      p.vy = 0;
    }
    for (const b of [...PILLARS, ...w.walls]) {
      if (p.y > 3) continue;
      const d = Math.hypot(p.x - b.x, p.z - b.z);
      const radius = b.radius + 0.4;
      if (d < radius) {
        const angle =
          d > 0.001 ? Math.atan2(p.x - b.x, p.z - b.z) : p.aim + Math.PI;
        p.x = b.x + Math.sin(angle) * radius;
        p.z = b.z + Math.cos(angle) * radius;
      }
    }
    if (Math.hypot(p.x, p.z) > ARENA_RADIUS + 0.7) eliminate(w, p, null);
  }
  for (let i = 0; i < w.players.length; i++)
    for (let j = i + 1; j < w.players.length; j++) {
      const a = w.players[i],
        b = w.players[j];
      if (!a.alive || !b.alive || Math.abs(a.y - b.y) > 1.8) continue;
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d > 0.01 && d < 0.9) {
        const push = (0.9 - d) / 2,
          dx = (a.x - b.x) / d,
          dz = (a.z - b.z) / d;
        a.x += dx * push;
        a.z += dz * push;
        b.x -= dx * push;
        b.z -= dz * push;
      }
    }
  for (const q of w.projectiles) {
    const ox = q.x,
      oz = q.z;
    q.x += q.vx * dt;
    q.z += q.vz * dt;
    q.life -= dt;
    if (
      [...PILLARS, ...w.walls.filter((b) => b.owner !== q.owner)].some(
        (b) =>
          pointSegmentDistance(b.x, b.z, ox, oz, q.x, q.z) <
            b.radius + q.radius && q.y < 3.5,
      )
    ) {
      q.life = 0;
      effect(w, "hit", q, { life: 0.4, maxLife: 0.4 });
      continue;
    }
    const owner = w.players.find((p) => p.id === q.owner);
    if (!owner) {
      q.life = 0;
      continue;
    }
    for (const t of w.players) {
      if (
        !t.alive ||
        t.id === q.owner ||
        q.hitIds.includes(t.id) ||
        Math.abs(t.y + 1 - q.y) > 1.6
      )
        continue;
      if (pointSegmentDistance(t.x, t.z, ox, oz, q.x, q.z) < q.radius + 0.45) {
        const speed = Math.hypot(q.vx, q.vz);
        if (
          hit(
            w,
            t,
            owner,
            q.damage,
            q.vx / speed,
            q.vz / speed,
            q.knock,
            q.slow,
          )
        ) {
          q.hitIds.push(t.id);
          q.life = 0;
          break;
        }
      }
    }
  }
  for (const z of w.zones) {
    z.life -= dt;
    z.pulse -= dt;
    if (z.pulse <= 0) {
      z.pulse = 0.6;
      const owner = w.players.find((p) => p.id === z.owner);
      if (owner)
        w.players.forEach((t) => {
          const d = Math.hypot(t.x - z.x, t.z - z.z);
          if (d < z.radius && t.y < 2)
            hit(
              w,
              t,
              owner,
              7,
              (t.x - z.x) / (d || 1),
              (t.z - z.z) / (d || 1),
              1,
            );
        });
    }
  }
  w.projectiles = w.projectiles.filter((q) => q.life > 0);
  w.zones = w.zones.filter((z) => z.life > 0);
  w.walls = w.walls.filter((b) => (b.life -= dt) > 0);
  w.effects = w.effects.filter((e) => (e.life -= dt) > 0);
}
export function publicPlayer(p) {
  const { input, token, lastInput, disconnectedAt, ...safe } = p;
  return safe;
}
