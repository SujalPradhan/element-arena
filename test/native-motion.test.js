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
  for (const name of ["idle", "run", "cast", "cast_left", "guard", "hit", "jump", "dodge", "defeat"]) assert(asset.animations.some(a => a.name === name));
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
test("native outfit has an unmasked face, hands, clothing and distinct surface materials", async () => {
  const asset = await load("native-outfit.glb");
  for (const name of ["face", "nose", "ears", "eyes", "iris", "hair", "brows", "lips", "hand", "boot", "tabard", "collar"]) assert(asset.scene.getObjectByName(name), name);
  const materials = new Set();
  asset.scene.traverse(node => { if (node.isMesh) materials.add(node.material.name); });
  for (const name of ["skin", "eye_white", "iris", "hair", "cloth", "leather", "wrap"]) assert(materials.has(name), name);
});
