import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneRig } from "three/addons/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const PALETTES = {
  air: { cloth: "#344e55", armor: "#62857c", glow: "#b9fff2" },
  water: { cloth: "#20506a", armor: "#3b7b8a", glow: "#51dcff" },
  earth: { cloth: "#4b5540", armor: "#85805a", glow: "#dce99b" },
  fire: { cloth: "#5d2830", armor: "#875044", glow: "#ff854a" },
};
const fract = (v) => v - Math.floor(v);
function noise(x, y) {
  return fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
}
export function stoneMaps(renderer) {
  const size = 512,
    c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d"),
    albedo = ctx.createImageData(size, size),
    normal = ctx.createImageData(size, size),
    rough = ctx.createImageData(size, size),
    height = new Float32Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const row = Math.floor(y / 64),
        col = Math.floor((x + (row % 2) * 32) / 64),
        px = (x + (row % 2) * 32) % 64,
        py = y % 64,
        edge = Math.min(px, py, 63 - px, 63 - py),
        grain = noise(x, y),
        rock = noise(col, row),
        mortar = Math.min(1, Math.max(0, edge - 0.3) / 1.2),
        weather =
          (Math.sin(x * 0.043) + Math.sin(y * 0.035 + x * 0.02)) * 0.012;
      const h =
        (0.5 + grain * 0.045 + Math.sin(x * 0.19 + y * 0.11) * 0.018) * mortar;
      height[y * size + x] = h;
      const p = (y * size + x) * 4,
        base =
          (0.23 + rock * 0.09 + grain * 0.055 + weather) *
          (0.62 + 0.38 * mortar);
      albedo.data[p] = base * 237;
      albedo.data[p + 1] = base * 255;
      albedo.data[p + 2] = base * 252;
      albedo.data[p + 3] = 255;
      rough.data[p] =
        rough.data[p + 1] =
        rough.data[p + 2] =
          170 + grain * 65 + (1 - mortar) * 15;
      rough.data[p + 3] = 255;
    }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx =
          (height[y * size + ((x + 1) % size)] -
            height[y * size + ((x + size - 1) % size)]) *
          2,
        dy =
          (height[((y + 1) % size) * size + x] -
            height[((y + size - 1) % size) * size + x]) *
          2,
        l = Math.hypot(dx, dy, 1),
        p = (y * size + x) * 4;
      normal.data[p] = 128 - (dx / l) * 127;
      normal.data[p + 1] = 128 + (dy / l) * 127;
      normal.data[p + 2] = 128 + 127 / l;
      normal.data[p + 3] = 255;
    }
  const texture = (data, color) => {
    const canvas = c.cloneNode();
    canvas.getContext("2d").putImageData(data, 0, 0);
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  return {
    map: texture(albedo, true),
    normalMap: texture(normal),
    roughnessMap: texture(rough),
  };
}
export function fabricMap() {
  const size = 128,
    data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4,
        v = 165 + ((x + y) % 2) * 45 + Math.sin(x * 1.6) * 12;
      data[i] = data[i + 1] = data[i + 2] = v;
      data[i + 3] = 255;
    }
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 8);
  t.needsUpdate = true;
  return t;
}
export async function loadAssets(onProgress) {
  const names = [
    "pillar",
    "gateway",
    "island",
    "brazier",
    "earth-wall",
    "ice-lance",
    "bender-costume",
    "bender",
  ];
  const loader = new GLTFLoader(),
    assets = {};
  let done = 0;
  await Promise.all(
    names.map(async (name) => {
      assets[name] = await loader.loadAsync(`/models/${name}.glb`);
      onProgress?.(++done / names.length, name);
    }),
  );
  return assets;
}
export function mergeAsset(asset, materials) {
  const group = new THREE.Group(),
    parts = new Map();
  asset.scene.updateMatrixWorld(true);
  asset.scene.traverse((m) => {
    if (!m.isMesh) return;
    const name = m.material.name;
    const geometry = m.geometry.clone();
    geometry.applyMatrix4(m.matrixWorld);
    parts.set(name, [...(parts.get(name) ?? []), geometry]);
  });
  for (const [name, geometries] of parts) {
    const geometry = mergeGeometries(geometries);
    geometries.forEach((g) => g.dispose());
    const material = materials[name] ?? materials.stone;
    const m = new THREE.Mesh(geometry, material);
    m.userData.ownedGeometry = true;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
export function createBender(assets, element) {
  const palette = PALETTES[element],
    root = new THREE.Group(),
    model = cloneRig(assets.bender.scene);
  model.rotation.y = -Math.PI / 2;
  model.scale.setScalar(1.2);
  root.add(model);
  const cloth = new THREE.MeshPhysicalMaterial({
    color: palette.cloth,
    roughness: 0.88,
    metalness: 0.05,
    bumpMap: fabricMap(),
    bumpScale: 0.018,
    sheen: 0.6,
    sheenColor: new THREE.Color(palette.cloth),
    sheenRoughness: 0.8,
  });
  model.traverse((n) => {
    if (n.isMesh) {
      n.castShadow = n.receiveShadow = true;
      n.material = cloth.clone();
      if (n.name === "cloth_mantle") {
        n.material.color.set(palette.armor);
        n.material.side = THREE.DoubleSide;
      }
    }
  });
  const bones = {};
  model.traverse((n) => {
    if (n.isBone) bones[n.name] = n;
  });
  const costume = assets["bender-costume"].scene;
  const attach = (part, bone) => {
    const original = costume.getObjectByName(part);
    if (!original || !bones[bone])
      throw new Error(`Character attachment missing: ${part}/${bone}`);
    const object = original.clone();
    object.traverse((n) => {
      if (!n.isMesh) return;
      n.material = n.material.clone();
      const key = n.material.name;
      if (key === "cloth") {
        n.material = cloth.clone();
        n.material.color.set(palette.armor);
      }
      if (key === "armor") n.material.color.set(palette.armor);
      if (key === "eye_glow") {
        n.material.emissive.set(palette.glow);
        n.material.color.set(palette.glow);
      }
      n.castShadow = n.receiveShadow = true;
    });
    bones[bone].add(object);
  };
  for (const part of ["hood", "mask", "eyes", "crest"]) attach(part, "head");
  for (const part of ["belt", "buckle", "tabard", "tabard_trim"])
    attach(part, "pelvis");
  for (const side of ["L", "R"]) {
    for (const part of ["shoulder", "shoulder_trim"])
      attach(part, `upper_arm_${side}`);
    for (const part of ["bracer", "bracer_rings"])
      attach(part, `forearm_${side}`);
    for (const part of ["greave", "greave_trim"]) attach(part, `shin_${side}`);
  }
  const mixer = new THREE.AnimationMixer(model),
    actions = {};
  for (const clip of assets.bender.animations) {
    const copy = clip.clone();
    copy.tracks = copy.tracks.filter(
      (track) => !track.name.includes("morphTargetInfluences"),
    );
    actions[copy.name] = mixer.clipAction(copy);
    if (!["idle", "run"].includes(copy.name)) {
      actions[copy.name].setLoop(THREE.LoopOnce, 1);
      actions[copy.name].clampWhenFinished = true;
    }
  }
  if (!actions.idle || !actions.run || !actions.cast)
    throw new Error("Required character clips missing");
  actions.idle.play();
  return {
    group: root,
    model,
    mixer,
    actions,
    current: "idle",
    element,
    lastAttack: 0,
    lastHealth: 100,
    motion: 0,
    bones,
    guardBlend: 0,
    wasAlive: true,
  };
}
export function animateBender(actor, p, dt, time) {
  const previous = actor.group.position.clone();
  actor.group.position.lerp(
    new THREE.Vector3(p.x, p.y, p.z),
    1 - Math.exp(-20 * dt),
  );
  const moved = previous.distanceTo(actor.group.position) / Math.max(0.001, dt);
  actor.motion = THREE.MathUtils.damp(actor.motion, moved, 8, dt);
  const delta = Math.atan2(
    Math.sin(p.aim - actor.group.rotation.y),
    Math.cos(p.aim - actor.group.rotation.y),
  );
  actor.group.rotation.y += delta * Math.min(1, dt * 14);
  let clip = !p.alive
    ? "defeat"
    : p.invulnerable > 0.05 && p.y < 0.2
      ? "dodge"
      : p.y > 0.2
        ? "jump"
        : p.attack > 0
          ? "cast"
          : p.health < actor.lastHealth
            ? "hit"
            : actor.motion > 0.7
              ? "run"
              : "idle";
  if (p.blocking) clip = "idle";
  const freshCast = p.attack > actor.lastAttack + 0.1;
  const action = actor.actions[clip] ?? actor.actions.idle;
  if (clip !== actor.current || freshCast) {
    const prev = actor.actions[actor.current];
    action
      .reset()
      .setEffectiveWeight(1)
      .setEffectiveTimeScale(
        clip === "run" ? Math.min(1.4, actor.motion / 5) : 1,
      )
      .play();
    if (prev && prev !== action) action.crossFadeFrom(prev, 0.12, true);
    actor.current = clip;
  }
  actor.mixer.update(dt);
  actor.guardBlend = THREE.MathUtils.damp(
    actor.guardBlend,
    p.blocking ? 1 : 0,
    12,
    dt,
  );
  for (const side of ["L", "R"]) {
    const arm = actor.bones[`upper_arm_${side}`],
      fore = actor.bones[`forearm_${side}`];
    if (actor.guardBlend > 0.01) {
      arm.rotation.z += actor.guardBlend * (side === "L" ? -0.8 : 0.8);
      fore.rotation.z += actor.guardBlend * 1.2;
    }
  }
  actor.model.rotation.z = THREE.MathUtils.damp(
    actor.model.rotation.z,
    p.alive ? 0 : 1.45,
    4,
    dt,
  );
  actor.model.position.y = p.alive ? 0 : -0.05;
  actor.lastAttack = p.attack;
  actor.lastHealth = p.health;
  actor.wasAlive = p.alive;
}
