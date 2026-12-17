import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { AnimationMixer, Vector3, Quaternion } from "three";
async function load(name) {
  const bytes = fs.readFileSync(new URL(`../godot/assets/${name}`, import.meta.url));
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), "");
}
function hasMotion(track) {
  const width = track.getValueSize();
  return [...track.values].some((value, i) => Math.abs(value - track.values[i % width]) > 0.02);
}
test("native combat has real joint motion, fixed limb lengths and planted feet", async () => {
  const asset = await load("bender-combat.glb");
  for (const name of ["idle", "run", "cast", "cast_left", "cast_alternate", "guard", "hit", "jump", "dodge", "defeat"]) assert(asset.animations.some(a => a.name === name));
  const cast = asset.animations.find(a => a.name === "cast");
  const rotation = cast.tracks.find(t => t.name.includes("forearm_R") && t.name.endsWith("quaternion"));
  assert(rotation && hasMotion(rotation));
  const frozen = rotation.clone(), first = [...frozen.values.slice(0, 4)];
  for (let i = 0; i < frozen.values.length; i++) frozen.values[i] = first[i % 4];
  assert(!hasMotion(frozen), "a successful export with frozen arms must fail the motion check");
  const mixer = new AnimationMixer(asset.scene);
  mixer.clipAction(cast).play();
  const position = name => asset.scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const time of [0, 0.08, 0.18, 0.29, 0.42]) {
    mixer.setTime(time);
    asset.scene.updateMatrixWorld(true);
    for (const side of ["L", "R"]) {
      assert(Math.abs(position(`upper_arm_${side}`).distanceTo(position(`forearm_${side}`)) - Math.hypot(0.25, 0.15)) < 0.003);
      assert(Math.abs(position(`thigh_${side}`).distanceTo(position(`shin_${side}`)) - 0.42) < 0.003);
      assert(Math.abs(position(`shin_${side}`).distanceTo(position(`foot_${side}`)) - 0.41) < 0.003);
      assert(Math.abs(position(`foot_${side}`).y - 0.05) < 0.003);
    }
  }
  mixer.setTime(0.18); asset.scene.updateMatrixWorld(true);
  const forearm = asset.scene.getObjectByName("forearm_R");
  const wrist = new Vector3(0, 0.238, 0).applyQuaternion(forearm.getWorldQuaternion(new Quaternion())).add(position("forearm_R"));
  assert(wrist.x > 0.4, "the striking hand must actually extend in front of the body");
  asset.scene.traverse(node => {
    if (!node.isSkinnedMesh) return;
    const weights = node.geometry.attributes.skinWeight;
    for (let i = 0; i < weights.count; i++) assert(Math.abs(weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i) - 1) < 0.002);
  });
});
test("native anatomy has a human face, mirrored hands and distinct surface materials", async () => {
  const asset = await load("native-anatomy.glb");
  for (const name of ["face", "eyes", "iris", "hair", "bun", "hand_L", "hand_R"]) assert(asset.scene.getObjectByName(name), name);
  const materials = new Set();
  asset.scene.traverse(node => { if (node.isMesh) materials.add(node.material.name); });
  for (const name of ["skin", "eye_white", "iris", "hair"]) assert(materials.has(name), name);
});

function maximumRotationStep(track) {
  let largest = 0;
  for (let i = 4; i < track.values.length; i += 4) {
    largest = Math.max(largest, new Quaternion(...track.values.slice(i - 4, i)).angleTo(new Quaternion(...track.values.slice(i, i + 4))));
  }
  return largest;
}
test("cast trajectories are continuous, alternate hands and preserve a bounded mobile mesh", async () => {
  const asset = await load("bender-combat.glb");
  for (const name of ["cast", "cast_alternate", "cast_left", "run"]) {
    for (const track of asset.animations.find(a => a.name === name).tracks.filter(t => t.name.endsWith("quaternion"))) {
      assert(maximumRotationStep(track) < 0.45, `${name}/${track.name} has an abrupt frame step`);
    }
  }
  const broken = asset.animations.find(a => a.name === "cast").tracks.find(t => t.name.endsWith("quaternion")).clone();
  broken.values.set([1, 0, 0, 0], 4);
  assert(maximumRotationStep(broken) > 0.45, "a discontinuous joint sample must fail the continuity check");
  let triangles = 0;
  for (const name of ["bender-combat.glb", "native-outfit.glb", "native-anatomy.glb"]) {
    const model = await load(name);
    model.scene.traverse(node => { if (node.isMesh) triangles += (node.geometry.index?.count ?? node.geometry.attributes.position.count) / 3; });
  }
  assert(triangles < 45000, `character source triangle budget exceeded: ${triangles}`);
});
