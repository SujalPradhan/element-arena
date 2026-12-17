import "./style.css";
import { ArenaScene } from "./scene.js";
import { createExploreSession } from "../shared/explore.js";
import { ELEMENTS, clamp } from "../shared/game.js";
const $ = (id) => document.getElementById(id);
const ICONS = {
  air: '<path d="M5 10c2-5 11-5 12 0 1 4-5 6-7 3-2-3 2-6 5-3M4 18c3 4 9 4 12 1 4-4 7-2 7 1M5 24c2-2 7-2 9 0"/>',
  water:
    '<path d="M16 3c-2 5-9 10-9 16a9 9 0 0 0 18 0c0-6-7-11-9-16Z"/><path d="M11 19c0 4 4 6 7 4M7 18c4-3 12-3 18 0"/>',
  earth: '<path d="m4 25 6-17h12l6 17H4Zm6-17 6 17 6-17M7 17h18M13 3h6"/>',
  fire: '<path d="M17 3c3 7-4 9 1 13 2 1 4-1 5-4 8 11 0 17-7 17S3 22 8 15c-1 7 5 5 4 1-1-5 3-6 5-13Z"/><path d="M16 20c-5 5-3 8 1 8s6-4 2-7c1 4-4 4-3-1Z"/>',
  heavy: '<path d="m19 2-12 16h9l-3 12 13-18h-10l3-10Z"/>',
  skill:
    '<path d="m16 3 4 9 9 4-9 4-4 9-4-9-9-4 9-4 4-9Z"/><circle cx="16" cy="16" r="3"/>',
  dash: '<path d="M4 16h23m-7-7 7 7-7 7M3 9h8M3 23h8"/>',
  block:
    '<path d="m16 3 11 5v10c-2 6-7 9-11 12C12 27 7 24 5 18V8l11-5Z"/><path d="M16 7v18M8 11h16"/>',
  ultimate:
    '<circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="5"/><path d="M16 1v7m0 17v6M1 16h7m17 0h6M5 5l5 5m12 12 5 5M5 27l5-5M22 10l5-5"/>',
};
const svg = (key) =>
  `<svg viewBox="0 0 32 32" aria-hidden="true">${ICONS[key] ?? ICONS.skill}</svg>`;
let selected = localStorage.getItem("arena-element");
if (!Object.hasOwn(ELEMENTS, selected)) selected = "air";
$("player-name").value = localStorage.getItem("arena-name") ?? "";
let scene;
try {
  scene = new ArenaScene($("world"));
} catch {
  $("loading").innerHTML =
    '<span class="brand-symbol">✧</span><span>3D graphics are unavailable</span><p>Enable hardware acceleration or use a browser with WebGL support.</p>';
  throw new Error("WebGL unavailable");
}
scene.setElement(selected);
let socket = null,
  state = null,
  myId = null,
  roomCode = null,
  pending = null,
  reconnectTimer = null,
  reconnectDelay = 700,
  intentionalClose = false,
  joining = false,
  localUrl = null,
  roomToken = null,
  serverOffset = 0,
  previousPhase = null,
  phaseBegan = 0,
  seenEvent = 0,
  keys = new Set(),
  primary = false,
  block = false,
  yaw = Math.PI,
  pitch = 0.4,
  locked = null,
  lockEnabled = true,
  mobileMove = { x: 0, z: 0 },
  rosterSignature = "",
  lobbySignature = "",
  lastTick = 0,
  ping = 0;
let resultsShown = false;
let exploration = null;
const touch = matchMedia("(pointer:coarse)").matches;
document.body.classList.toggle("touch-device", touch);
const roomQuery = new URLSearchParams(location.search).get("room");
const soundIcon = (on) =>
  `<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4V9Z"/>${on ? '<path d="M16 8c3 2 3 6 0 8m2-11c5 4 5 10 0 14"/>' : '<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`;
$("sound-button").innerHTML = soundIcon(false);
$("fullscreen-button").innerHTML =
  '<svg viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>';
let audio = null,
  sound = false;
function tone(kind, element, own = false) {
  if (!sound) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const o = audio.createOscillator(),
      gain = audio.createGain(),
      filter = audio.createBiquadFilter();
    const now = audio.currentTime;
    o.type =
      kind === "hit" ? "triangle" : element === "fire" ? "sawtooth" : "sine";
    o.frequency.setValueAtTime(
      kind === "hit"
        ? 85
        : kind === "count"
          ? 440
          : ({ air: 400, water: 280, earth: 95, fire: 180 }[element] ?? 300),
      now,
    );
    o.frequency.exponentialRampToValueAtTime(
      kind === "count" ? 320 : 45,
      now + 0.23,
    );
    filter.type = "lowpass";
    filter.frequency.value = 900;
    gain.gain.setValueAtTime(own ? 0.1 : 0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    o.connect(filter).connect(gain).connect(audio.destination);
    o.start();
    o.stop(now + 0.28);
  } catch {}
}
function setSound(value) {
  sound = value;
  $("sound-button").innerHTML = soundIcon(sound);
  $("sound-button").setAttribute(
    "aria-label",
    sound ? "Mute sound" : "Enable sound",
  );
  $("sound-button").title = sound ? "Mute sound" : "Enable sound";
  if (sound) tone("cast", selected, true);
}
$("sound-button").onclick = () => setSound(!sound);
$("fullscreen-button").onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    toast("Fullscreen is unavailable in this browser.");
  }
};
function toast(text) {
  $("toast").textContent = text;
  $("toast").classList.add("visible");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("toast").classList.remove("visible"), 3300);
}
function elementButtons(container, compact = false) {
  container.innerHTML = "";
  Object.entries(ELEMENTS).forEach(([key, el], i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `element-button ${key === selected ? "selected" : ""}`;
    b.setAttribute("aria-label", `Choose ${el.name}`);
    b.setAttribute("aria-pressed", String(key === selected));
    b.dataset.element = key;
    b.innerHTML = `${svg(key)}<span>${el.name.toUpperCase()}</span>`;
    b.onclick = () => {
      selected = key;
      localStorage.setItem("arena-element", key);
      scene.setElement(key);
      updateElements();
      if (state?.phase === "lobby") send({ type: "select", element: key });
    };
    container.appendChild(b);
  });
}
function updateElements() {
  for (const container of [$("home-elements"), $("lobby-elements")])
    elementButtons(container);
  $("element-number").textContent =
    `0${Object.keys(ELEMENTS).indexOf(selected) + 1} / 04`;
  $("element-description").textContent = ELEMENTS[selected].description;
  document.documentElement.style.setProperty(
    "--element",
    ELEMENTS[selected].color,
  );
}
updateElements();
fetch("/api/network")
  .then((r) => r.json())
  .then((data) => (localUrl = data.local))
  .catch(() => {});
function send(data) {
  if (exploration) {
    exploration.input(data);
    return;
  }
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
}
function setBusy(value) {
  joining = value;
  $("create-button").disabled = value;
  $("create-button").innerHTML = value
    ? "Opening the arena…"
    : "Create a room <span>↗</span>";
  for (const b of $("join-form").querySelectorAll("button")) b.disabled = value;
}
function displayError(message) {
  setBusy(false);
  if (state) $("lobby-error").textContent = message;
  else $("home-error").textContent = message;
}
function connect(command) {
  if (command) pending = command;
  intentionalClose = false;
  if (socket?.readyState === WebSocket.OPEN) {
    if (pending) {
      send(pending);
      pending = null;
    }
    return;
  }
  if (socket?.readyState === WebSocket.CONNECTING) return;
  socket = new WebSocket(
    `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/socket`,
  );
  socket.onopen = () => {
    clearTimeout(reconnectTimer);
    reconnectDelay = 700;
    $("connection").hidden = true;
    if (roomCode && roomToken) {
      send({
        type: "join",
        code: roomCode,
        token: roomToken,
        name: $("player-name").value || "Bender",
        element: selected,
      });
    } else if (pending) {
      send(pending);
      pending = null;
    }
  };
  socket.onmessage = (e) => {
    let m;
    try {
      m = JSON.parse(e.data);
    } catch {
      return;
    }
    if (m.type === "joined") {
      myId = m.id;
      roomCode = m.code;
      roomToken = m.token;
      sessionStorage.setItem(`arena-token-${m.code}`, m.token);
      history.replaceState(null, "", `?room=${m.code}`);
      setBusy(false);
      $("home-error").textContent = "";
      $("lobby-error").textContent = "";
      $("connection").hidden = true;
    }
    if (m.type === "state") {
      state = m;
      serverOffset = m.now - Date.now();
      const mine = m.players.find((p) => p.id === myId);
      if (!mine) return;
      if (m.phase !== previousPhase) {
        if (m.phase === "lobby") {
          resultsShown = false;
          $("modal").hidden = true;
        }
        phaseBegan = Date.now();
        if (m.phase === "countdown") {
          yaw = mine.aim;
          lockEnabled = true;
          locked = null;
          keys.clear();
          primary = false;
          block = false;
          tone("count", mine.element, true);
        }
        previousPhase = m.phase;
      }
      scene.setState(m, myId);
      renderState();
      handleEvents(m.events);
    }
    if (m.type === "error") {
      if (roomCode && ["not_found", "started", "full"].includes(m.code)) {
        goHome(false);
        displayError(
          m.code === "not_found"
            ? "This room expired. Create a new room and send a fresh invite."
            : m.message,
        );
        return;
      }
      displayError(m.message);
      if (roomCode && !myId) {
        roomCode = null;
        roomToken = null;
        toast(m.message);
        $("connection").hidden = true;
      } else if (roomCode && m.code === "started" && myId) {
        goHome(false);
        displayError(
          "The reconnect window expired. Ask the host to return to the lobby.",
        );
      }
    }
    if (m.type === "left") goHome(false);
    if (m.type === "pong") ping = Date.now() - m.time;
  };
  socket.onclose = () => {
    if (intentionalClose) return;
    if (roomCode) {
      $("connection").hidden = false;
      reconnectTimer = setTimeout(() => connect(), reconnectDelay);
      reconnectDelay = Math.min(5000, reconnectDelay * 1.6);
    } else {
      displayError(
        "Could not reach the arena server. Make sure the host is running, then try again.",
      );
    }
  };
  socket.onerror = () => {};
}
function joinRoom(code, create = false) {
  if (joining) return;
  const name = $("player-name").value.trim();
  if (!name) {
    $("player-name").focus();
    $("home-error").textContent = "Choose a name before entering the arena.";
    return;
  }
  localStorage.setItem("arena-name", name);
  $("home-error").textContent = "";
  if (!create && !/^[A-F0-9]{6}$/i.test(code)) {
    displayError("Enter the six-character room code from your friend.");
    return;
  }
  setBusy(true);
  const token = !create
    ? sessionStorage.getItem(`arena-token-${code.toUpperCase()}`)
    : null;
  connect({
    type: create ? "create" : "join",
    code: code?.toUpperCase(),
    name,
    element: selected,
    ...(token ? { token } : {}),
  });
}
$("create-form").onsubmit = (e) => {
  e.preventDefault();
  joinRoom(null, true);
};
$("show-join").onclick = () => {
  $("join-form").hidden = !$("join-form").hidden;
  if (!$("join-form").hidden) $("room-code").focus();
};
$("join-form").onsubmit = (e) => {
  e.preventDefault();
  joinRoom($("room-code").value.toUpperCase());
};
$("room-code").addEventListener("input", () => {
  $("room-code").value = $("room-code")
    .value.toUpperCase()
    .replace(/[^A-F0-9]/g, "");
});
if (roomQuery && /^[a-f0-9]{6}$/i.test(roomQuery)) {
  $("join-form").hidden = false;
  $("room-code").value = roomQuery.toUpperCase();
  $("show-join").textContent = "Your invite is ready";
  if ($("player-name").value) {
    joinRoom(roomQuery);
  } else {
    $("home-error").textContent =
      "Your friend invited you. Choose a name, then press Join.";
  }
}
function goHome(notify = true) {
  if (notify) send({ type: "leave" });
  intentionalClose = true;
  clearTimeout(reconnectTimer);
  socket?.close();
  socket = null;
  exploration = null;
  state = null;
  myId = null;
  roomCode = null;
  roomToken = null;
  pending = null;
  previousPhase = null;
  seenEvent = 0;
  rosterSignature = "";
  lobbySignature = "";
  keys.clear();
  primary = false;
  block = false;
  mobileMove = { x: 0, z: 0 };
  $("home").hidden = false;
  $("lobby").hidden = true;
  $("hud").hidden = true;
  $("touch-controls").hidden = true;
  $("connection").hidden = true;
  $("modal").hidden = true;
  document.body.classList.remove("in-match");
  scene.reset();
  setBusy(false);
  history.replaceState(null, "", location.pathname);
}
$("leave-lobby").onclick = () => goHome();
$("start-match").onclick = () => send({ type: "start" });
function inviteUrl() {
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  return `${local && localUrl ? localUrl : location.origin}/?room=${roomCode}`;
}
async function copyInvite() {
  const link = inviteUrl();
  try {
    await navigator.clipboard.writeText(link);
    toast(
      ["localhost", "127.0.0.1"].includes(location.hostname)
        ? "Invite copied. Friends on your Wi-Fi can join."
        : "Invite link copied. Send it to your friends.",
    );
  } catch {
    showModal(
      `<span class="eyebrow">INVITE YOUR FRIENDS</span><h2>Share the <em>arena.</em></h2><p>Copy this address and send it to your friends.</p><input aria-label="Invite link" readonly id="manual-invite" style="width:100%;padding:13px;background:#14271f;border:1px solid #9caa7a;color:#dfd4b3"/><p>${localUrl && location.hostname === "localhost" ? "This address works on the same Wi-Fi. Publish the server to play over the internet." : ""}</p>`,
    );
    $("manual-invite").value = link;
    $("manual-invite").select();
  }
}
$("copy-invite").onclick = copyInvite;
$("copy-match-invite").onclick = copyInvite;
function renderLobby() {
  const signature = JSON.stringify([
    state.players.map((p) => [p.id, p.name, p.element, p.connected]),
    state.host,
  ]);
  if (signature !== lobbySignature) {
    lobbySignature = signature;
    const container = $("player-slots");
    container.innerHTML = "";
    for (let slot = 0; slot < 4; slot++) {
      const p = state.players.find((p) => p.slot === slot);
      const row = document.createElement("div");
      row.className = `slot ${!p ? "slot-empty" : ""}`;
      if (p) {
        row.style.setProperty("--slot-color", ELEMENTS[p.element].color);
        row.innerHTML = `<div class="slot-symbol">${svg(p.element)}</div><div class="slot-info"><span class="slot-name"></span><span class="slot-element">${ELEMENTS[p.element].title.toUpperCase()}</span></div><span class="slot-badge">${p.id === myId ? "YOU" : p.id === state.host ? "HOST" : p.connected ? "JOINED" : "RECONNECTING"}</span>`;
        row.querySelector(".slot-name").textContent =
          p.name + (p.id === myId && p.id === state.host ? " · Host" : "");
      } else
        row.innerHTML =
          '<div class="slot-symbol">+</div><div class="slot-info"><span class="slot-name">Waiting for a friend</span><span class="slot-element">AN ELEMENT IS MISSING</span></div>';
      container.appendChild(row);
    }
  }
  $("lobby-code").textContent = state.code;
  $("match-code").textContent = state.code;
  const n = state.players.filter((p) => p.connected).length;
  const host = state.host === myId;
  $("start-match").disabled = !host || n < 2;
  $("start-match").innerHTML = host
    ? "Enter the arena <span>→</span>"
    : "Waiting for the host…";
  $("lobby-status").textContent =
    n < 2
      ? "Invite at least one friend to begin."
      : host
        ? `${n} of 4 benders joined. Start whenever you’re ready.`
        : `${n} of 4 benders joined. The host starts the match.`;
  $("network-hint").textContent =
    location.hostname === "localhost" || location.hostname === "127.0.0.1"
      ? "Local server · Invite links work on your Wi-Fi. Publish to play from anywhere."
      : "Anyone with your link can join this room.";
}
let currentElement = null;
function makeAbilities(element) {
  const el = ELEMENTS[element],
    data = [
      ["primary", "LMB", el.primary, element],
      ["heavy", "Q", el.heavy, "heavy"],
      ["skill", "E", el.skill, "skill"],
      ["dash", "SHIFT", "Dodge", "dash"],
      ["block", "RMB", "Guard", "block"],
      ["ultimate", "R", el.ultimate, "ultimate"],
    ];
  $("abilities").innerHTML = "";
  for (const [key, binding, name, icon] of data) {
    const b = document.createElement("button");
    b.className = `ability ${key === "ultimate" ? "ultimate" : ""}`;
    b.dataset.ability = key;
    b.setAttribute("aria-label", `${name} (${binding})`);
    b.innerHTML = `<span class="ability-circle">${svg(icon)}${key === "ultimate" ? '<i class="charge"></i>' : ""}<span class="cooldown"></span></span><span class="ability-key">${binding}</span><span class="ability-name">${name}</span>`;
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (key === "block") {
        block = true;
        b.setPointerCapture(e.pointerId);
      } else if (key === "primary") {
        primary = true;
        b.setPointerCapture(e.pointerId);
      } else action(key);
    });
    b.addEventListener("pointerup", () => {
      if (key === "block") block = false;
      if (key === "primary") primary = false;
    });
    b.addEventListener("pointercancel", () => {
      if (key === "block") block = false;
      if (key === "primary") primary = false;
    });
    $("abilities").appendChild(b);
  }
  currentElement = element;
}
function renderState() {
  const lobby = state.phase === "lobby",
    me = state.players.find((p) => p.id === myId);
  $("home").hidden = true;
  $("lobby").hidden = !lobby;
  $("hud").hidden = lobby;
  $("touch-controls").hidden = lobby || !touch;
  document.body.classList.toggle("in-match", !lobby);
  if (lobby) {
    if (selected !== me.element) {
      selected = me.element;
      updateElements();
    }
    renderLobby();
    return;
  }
  if (currentElement !== me.element) makeAbilities(me.element);
  document.documentElement.style.setProperty(
    "--element",
    ELEMENTS[me.element].color,
  );
  const sig = state.players
    .map((p) => [p.id, p.element, p.name, p.wins])
    .join("|");
  if (sig !== rosterSignature) {
    rosterSignature = sig;
    $("roster").innerHTML = "";
    state.players.forEach((p) => {
      const div = document.createElement("div");
      div.className = "roster-player";
      div.dataset.player = p.id;
      div.style.setProperty("--p-color", ELEMENTS[p.element].color);
      div.innerHTML =
        '<div class="roster-heading"><span></span><b></b></div><div class="roster-meter"><i></i></div><div class="roster-element"></div>';
      div.querySelector(".roster-heading span").textContent =
        p.id === myId ? `${p.name} · YOU` : p.name;
      div.querySelector("b").textContent = Array.from({ length: 3 }, (_, i) =>
        i < p.wins ? "◆" : "◇",
      ).join("");
      div.querySelector(".roster-element").textContent =
        ELEMENTS[p.element].name.toUpperCase();
      $("roster").appendChild(div);
    });
  }
  state.players.forEach((p) => {
    const row = $("roster").querySelector(`[data-player="${p.id}"]`);
    if (row) {
      row.classList.toggle("dead", !p.alive || !p.connected);
      row.querySelector("i").style.width = `${p.health}%`;
      row.querySelector(".roster-element").textContent = !p.connected
        ? "RECONNECTING"
        : !p.alive
          ? "FALLEN"
          : ELEMENTS[p.element].name.toUpperCase();
    }
  });
  $("local-name").textContent = me.name;
  $("local-element").textContent =
    `${ELEMENTS[me.element].name.toUpperCase()} BENDER`;
  $("local-element-icon").innerHTML = svg(me.element);
  $("health-number").textContent = Math.ceil(me.health);
  $("health-fill").style.width = `${me.health}%`;
  $("energy-fill").style.width = `${me.energy}%`;
  $("energy-number").textContent = Math.floor(me.energy);
  $("round-number").textContent = exploration
    ? "1 AIR · 2 WATER · 3 EARTH · 4 FIRE"
    : `ROUND ${state.round} · FIRST TO 3`;
  $("copy-match-invite").hidden = !!exploration;
  $("spectator").hidden = me.alive || state.phase !== "playing";
  for (const b of $("abilities").children) {
    const key = b.dataset.ability,
      cd = me.cooldowns[key] ?? 0;
    const disabled =
      !me.alive ||
      state.phase !== "playing" ||
      (key === "ultimate" && me.charge < 100);
    b.disabled = disabled;
    b.classList.toggle("disabled", disabled);
    b.querySelector(".cooldown").textContent =
      cd > 0.05
        ? cd.toFixed(1)
        : key === "ultimate" && me.charge < 100
          ? `${Math.floor(me.charge)}%`
          : "";
    if (key === "ultimate")
      b.querySelector(".charge").style.setProperty("--charge", `${me.charge}%`);
  }
  if (state.phase === "finished" && !resultsShown) {
    resultsShown = true;
    showResults();
  }
}
function handleEvents(events) {
  for (const event of events) {
    if (event.id <= seenEvent) continue;
    seenEvent = Math.max(seenEvent, event.id);
    if (event.type === "cast")
      tone("cast", event.element, event.owner === myId);
    if (event.type === "hit") {
      if (event.target === myId) {
        scene.shake = 0.22;
        tone("hit", "earth", true);
      } else if (event.owner === myId) tone("hit", selected, true);
    }
    if (event.type === "eliminated") {
      const p = state.players.find((p) => p.id === event.target),
        owner = state.players.find((p) => p.id === event.owner);
      const div = document.createElement("div");
      div.textContent = owner
        ? `${owner.name}  ✧  ${p?.name ?? "Bender"}`
        : `${p?.name ?? "Bender"} fell from the arena`;
      $("kill-feed").appendChild(div);
      setTimeout(() => div.remove(), 4500);
    }
  }
}
function action(name) {
  if (!state || state.phase !== "playing" || !$("modal").hidden) return;
  const me = state.players.find((p) => p.id === myId);
  if (!me?.alive) return;
  send({ type: "action", action: name, aim: yaw });
}
function resetControls() {
  keys.clear();
  primary = false;
  block = false;
  mobileMove = { x: 0, z: 0 };
  const knob = $("joystick").querySelector("i");
  knob.style.transform = "";
  send({ type: "input", x: 0, z: 0, aim: yaw, block: false, primary: false });
}
window.addEventListener("keydown", (e) => {
  if (!state || state.phase === "lobby") return;
  if (
    [
      "Tab",
      "Space",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
    ].includes(e.code)
  )
    e.preventDefault();
  if (e.code === "Escape") {
    if ($("modal").hidden) showMenu();
    else closeModal();
    return;
  }
  if (!$("modal").hidden) return;
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === "Tab") cycleTarget();
  if (e.code === "Space") action("jump");
  if (e.code === "ShiftLeft" || e.code === "ShiftRight") action("dash");
  if (e.code === "KeyQ") action("heavy");
  if (e.code === "KeyE") action("skill");
  if (e.code === "KeyR") action("ultimate");
  if (exploration && /^Digit[1-4]$/.test(e.code)) {
    selected = ["air", "water", "earth", "fire"][Number(e.code.slice(-1)) - 1];
    exploration.input({ type: "select", element: selected });
    updateElements();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", resetControls);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) resetControls();
});
let drag = null;
$("world").addEventListener("contextmenu", (e) => e.preventDefault());
$("world").addEventListener("pointerdown", (e) => {
  if (!state || state.phase === "lobby" || !$("modal").hidden) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  $("world").setPointerCapture(e.pointerId);
  if (e.pointerType !== "touch") {
    if (e.button === 0) primary = true;
    if (e.button === 2) block = true;
  }
});
$("world").addEventListener("pointermove", (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 1) {
    lockEnabled = false;
    locked = null;
    yaw -= dx * 0.005;
    pitch = clamp(pitch + dy * 0.003, 0.14, 0.85);
  }
  drag.x = e.clientX;
  drag.y = e.clientY;
});
const endDrag = () => {
  drag = null;
  primary = false;
  block = false;
};
$("world").addEventListener("pointerup", endDrag);
$("world").addEventListener("pointercancel", endDrag);
function cycleTarget() {
  if (!state) return;
  const me = state.players.find((p) => p.id === myId),
    targets = state.players
      .filter((p) => p.id !== myId && p.alive && p.connected)
      .sort((a, b) => a.slot - b.slot);
  if (!targets.length) return;
  const idx = targets.findIndex((p) => p.id === locked);
  locked = targets[(idx + 1) % targets.length].id;
  lockEnabled = true;
  toast(`Target: ${targets[(idx + 1) % targets.length].name}`);
}
const stick = $("joystick"),
  knob = stick.querySelector("i");
let stickId = null;
function moveStick(e) {
  const r = stick.getBoundingClientRect(),
    dx = e.clientX - r.left - r.width / 2,
    dy = e.clientY - r.top - r.height / 2,
    max = r.width * 0.34,
    d = Math.hypot(dx, dy),
    factor = d > max ? max / d : 1;
  mobileMove = { x: (dx * factor) / max, z: (-dy * factor) / max };
  knob.style.transform = `translate(${dx * factor}px,${dy * factor}px)`;
}
stick.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  stickId = e.pointerId;
  stick.setPointerCapture(e.pointerId);
  moveStick(e);
});
stick.addEventListener("pointermove", (e) => {
  if (e.pointerId === stickId) moveStick(e);
});
for (const type of ["pointerup", "pointercancel"])
  stick.addEventListener(type, () => {
    stickId = null;
    mobileMove = { x: 0, z: 0 };
    knob.style.transform = "";
  });
document.querySelectorAll(".touch-actions [data-action]").forEach((b) =>
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    action(b.dataset.action);
  }),
);
for (const [id, key] of [
  ["touch-cast", "primary"],
  ["touch-block", "block"],
]) {
  const b = $(id);
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    if (key === "primary") primary = true;
    else block = true;
  });
  for (const type of ["pointerup", "pointercancel"])
    b.addEventListener(type, () => {
      if (key === "primary") primary = false;
      else block = false;
    });
}
function showModal(html) {
  resetControls();
  $("modal-content").innerHTML = html;
  $("modal").hidden = false;
  $("close-modal").focus();
}
function closeModal() {
  $("modal").hidden = true;
  resetControls();
}
$("close-modal").onclick = closeModal;
$("modal").addEventListener("pointerdown", (e) => {
  if (e.target === $("modal")) closeModal();
});
$("help-button").onclick = showHelp;
function showHelp() {
  showModal(
    `<span class="eyebrow">FIND YOUR BALANCE</span><h2>Learn the <em>elements.</em></h2><p>Create a room and share the invite with up to three friends. The last bender standing wins the round. Win three rounds to claim the arena.</p><h3>Simple moves. Endless possibilities.</h3><div class="instructions"><div><kbd>WASD</kbd> Move</div><div><kbd>LMB</kbd> Hold to cast</div><div><kbd>Q</kbd> Heavy attack</div><div><kbd>E</kbd> Element skill</div><div><kbd>RMB</kbd> Hold to guard</div><div><kbd>SHIFT</kbd> Dodge</div><div><kbd>SPACE</kbd> Jump</div><div><kbd>R</kbd> Ultimate at 100%</div><div><kbd>TAB</kbd> Lock next target</div><div><kbd>DRAG</kbd> Free camera & aim</div></div><p>Your camera locks onto a rival automatically. Drag the arena to aim freely. Press Tab to lock again. Guard faces your aim and drains chi. Dodge to evade attacks. Watch the edge: getting knocked off ends your round.</p><p>On a phone, use the left thumbstick to move and the right buttons to fight. Swipe the arena to look. Tap an ability along the bottom to use your ultimate.</p><p>Attacks cost chi, which regenerates. Deal damage to charge your ultimate. Heavy attacks and skills have cooldowns.</p><button class="button primary" id="help-done">Find my balance <span>→</span></button>`,
  );
  $("help-done").onclick = closeModal;
}
function showMenu() {
  if (!state) return;
  showModal(
    `<span class="eyebrow">${exploration ? "SOLO EXPLORATION" : "THE ARENA IS STILL LIVE"}</span><h2>Take a <em>breath.</em></h2><p>${exploration ? "Walk the temple and try every element. Keys 1–4 switch your element." : "Multiplayer matches keep playing while this menu is open."}</p><button class="button primary" id="resume-game">Return to the arena <span>→</span></button><label class="quality-label">Graphics<select id="menu-quality"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="ultra">Ultra</option></select></label><button class="button subtle" id="menu-sound">${sound ? "Mute sound" : "Enable sound"}</button><button class="button subtle" id="menu-help">How to play</button>${state.host === myId ? '<button class="button subtle" id="return-lobby">Bring everyone to the lobby</button>' : ""}<button class="button subtle" id="leave-game">${exploration ? "Exit exploration" : "Leave room"}</button>`,
  );
  $("resume-game").onclick = closeModal;
  $("menu-help").onclick = showHelp;
  $("menu-quality").value = scene.quality;
  $("menu-quality").onchange = (e) => applyQuality(e.target.value);
  $("menu-sound").onclick = () => {
    setSound(!sound);
    $("menu-sound").textContent = sound ? "Mute sound" : "Enable sound";
  };
  if ($("return-lobby"))
    $("return-lobby").onclick = () => {
      closeModal();
      send({ type: "lobby" });
    };
  $("leave-game").onclick = () => goHome();
}
$("menu-button").onclick = showMenu;
function showResults() {
  const champ = state.players.find((p) => p.id === state.champion);
  showModal(
    `<span class="eyebrow">${champ ? "BALANCE RESTORED" : "THE MATCH HAS ENDED"}</span><h2>${champ ? "An arena. <em>A champion.</em>" : "Gather your <em>friends.</em>"}</h2><p id="champion-message"></p><table class="score-table"><thead><tr><th>BENDER</th><th>ROUNDS</th><th>KOs</th><th>DAMAGE</th></tr></thead><tbody id="scores"></tbody></table>${state.host === myId ? '<button class="button primary" id="play-again">Back to the lobby <span>→</span></button>' : "<p>Waiting for the host to return to the lobby.</p>"}<button class="button subtle" id="leave-results">Leave room</button>`,
  );
  $("champion-message").textContent = champ
    ? `${champ.name} mastered the arena. Ready for a rematch?`
    : "Not enough connected players remain to continue. Invite your friends for another match.";
  [...state.players]
    .sort((a, b) => b.wins - a.wins || b.damage - a.damage)
    .forEach((p) => {
      const tr = document.createElement("tr");
      for (const text of [p.name, p.wins, p.kills, Math.round(p.damage)]) {
        const td = document.createElement("td");
        td.textContent = text;
        tr.appendChild(td);
      }
      $("scores").appendChild(tr);
    });
  if ($("play-again"))
    $("play-again").onclick = () => {
      closeModal();
      send({ type: "lobby" });
    };
  $("leave-results").onclick = () => goHome();
}
let lastCountdown = null;
scene.onFrame = (dt, t) => {
  if (exploration) {
    exploration.step(dt);
    state = exploration.snapshot();
    scene.setState(state, myId);
    handleEvents(state.events);
  }
  if (!state || state.phase === "lobby") return;
  const me = state.players.find((p) => p.id === myId);
  if (!me) return;
  const targets = state.players.filter(
    (p) => p.id !== myId && p.alive && p.connected,
  );
  if (lockEnabled) {
    let target = targets.find((p) => p.id === locked);
    if (!target) {
      target = targets.sort(
        (a, b) =>
          Math.hypot(a.x - me.x, a.z - me.z) -
          Math.hypot(b.x - me.x, b.z - me.z),
      )[0];
      locked = target?.id ?? null;
    }
    if (target) {
      const desired = Math.atan2(target.x - me.x, target.z - me.z),
        delta = Math.atan2(Math.sin(desired - yaw), Math.cos(desired - yaw));
      yaw += delta * Math.min(1, dt * 8);
      $("target-label").textContent = `◇ ${target.name.toUpperCase()}`;
    } else $("target-label").textContent = "";
  } else $("target-label").textContent = "FREE AIM · TAB TO LOCK";
  scene.setCameraAim(yaw, pitch);
  const remaining = Math.max(
    0,
    (state.deadline - Date.now() - serverOffset) / 1000,
  );
  $("timer").textContent =
    state.phase === "playing" && !exploration
      ? `${Math.floor(remaining / 60)}:${String(Math.floor(remaining % 60)).padStart(2, "0")}`
      : "";
  const ann = $("announcement");
  if (exploration) {
    ann.innerHTML = "";
    $("target-label").textContent = "EXPLORE · DRAG TO LOOK · 1–4 ELEMENTS";
  } else if (state.phase === "countdown") {
    const value = Math.ceil(remaining);
    ann.innerHTML = `${value > 0 ? value : "Fight"}<small>LET THE ELEMENTS SPEAK</small>`;
    if (value !== lastCountdown) {
      tone("count", selected, true);
      lastCountdown = value;
    }
  } else if (state.phase === "playing") {
    ann.innerHTML =
      Date.now() - phaseBegan < 1100
        ? "FIGHT<small>LAST BENDER STANDING</small>"
        : "";
  } else if (state.phase === "roundEnd") {
    const winner = state.players.find((p) => p.id === state.winner);
    ann.innerHTML = "";
    const label = document.createElement("div");
    label.textContent = winner ? `${winner.name} wins` : "A balanced draw";
    const sub = document.createElement("small");
    sub.textContent = `NEXT ROUND IN ${Math.ceil(remaining)}`;
    ann.append(label, sub);
  } else if (state.phase === "finished") {
    ann.innerHTML = "";
  }
  if (t - lastTick > 1 / 30) {
    lastTick = t;
    if (exploration) renderState();
    const forward =
      (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0) -
      (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) +
      mobileMove.z;
    const right =
      (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
      (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) +
      mobileMove.x;
    let x = Math.sin(yaw) * forward + Math.cos(yaw) * right,
      z = Math.cos(yaw) * forward - Math.sin(yaw) * right;
    const d = Math.hypot(x, z);
    if (d > 1) {
      x /= d;
      z /= d;
    }
    const active = $("modal").hidden && me.alive;
    send({
      type: "input",
      x: active ? x : 0,
      z: active ? z : 0,
      aim: yaw,
      block: active && block,
      primary: active && primary,
    });
  }
};
setInterval(() => {
  if (socket?.readyState === WebSocket.OPEN)
    send({ type: "ping", time: Date.now() });
}, 5000);
$("quality-select").value = scene.quality;
$("quality-select").onchange = (e) => applyQuality(e.target.value);
function applyQuality(name) {
  scene.setQuality(name);
  $("quality-select").value = name;
  if ($("menu-quality")) $("menu-quality").value = name;
}
function startExplore() {
  goHome();
  exploration = createExploreSession(
    selected,
    $("player-name").value.trim() || "Explorer",
  );
  myId = exploration.player.id;
  state = exploration.snapshot();
  previousPhase = "playing";
  phaseBegan = 0;
  yaw = exploration.player.aim;
  pitch = 0.38;
  lockEnabled = false;
  scene.setState(state, myId);
  renderState();
  history.replaceState(null, "", "?explore=1");
  toast("Explore freely · WASD move · drag to look · 1–4 change element");
}
$("explore-button").onclick = () => scene.ready.then(startExplore);
scene.ready
  .then(() => {
    if (new URLSearchParams(location.search).has("explore")) startExplore();
    $("loading").style.opacity = "0";
    setTimeout(() => ($("loading").hidden = true), 450);
  })
  .catch((error) => {
    $("loading").innerHTML =
      '<span class="brand-symbol">✧</span><span>The temple could not load</span><p>Check your connection, then reload to try again.</p><button class="button primary" id="reload-assets">Reload</button>';
    $("reload-assets").onclick = () => location.reload();
    console.error("Arena asset loading failed:", error.message);
  });
