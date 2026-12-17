import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Box3, Vector3 } from "three";
const loader = new GLTFLoader();
async function load(name) {
  const bytes = fs.readFileSync(
    new URL(`../public/models/${name}`, import.meta.url),
  );
  return loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    "",
  );
}
test("every Sculta asset matches its manifest and imports with finite geometry and UVs", async () => {
  const manifest = JSON.parse(
    fs.readFileSync(new URL("../public/models/manifest.json", import.meta.url)),
  );
  assert.equal(manifest.generator, "sculta-3d 0.4.7");
  assert(manifest.assets.length >= 7);
  for (const asset of manifest.assets) {
    const bytes = fs.readFileSync(
      new URL(`../public/models/${asset.file}`, import.meta.url),
    );
    assert.equal(
      createHash("sha256").update(bytes).digest("hex"),
      asset.sha256,
    );
    const gltf = await load(asset.file);
    let meshes = 0;
    gltf.scene.traverse((n) => {
      if (!n.isMesh) return;
      meshes++;
      assert(n.geometry.attributes.uv, `${asset.file} needs UVs`);
      assert([...n.geometry.attributes.position.array].every(Number.isFinite));
    });
    assert(meshes > 0);
    const box = new Box3().setFromObject(gltf.scene);
    assert(box.getSize(new Vector3()).length() < 60);
  }
});
test("bender has a real skin, normalized weights, required clips and costume attachment names", async () => {
  const model = await load("bender.glb"),
    required = [
      "idle",
      "run",
      "cast",
      "cast_left",
      "hit",
      "jump",
      "dodge",
      "defeat",
    ];
  for (const name of required) {
    const clip = model.animations.find((a) => a.name === name);
    assert(clip && clip.duration > 0, `missing ${name}`);
  }
  let skins = 0;
  model.scene.traverse((n) => {
    if (!n.isSkinnedMesh) return;
    skins++;
    const weights = n.geometry.attributes.skinWeight;
    for (let i = 0; i < weights.count; i++) {
      const sum =
        weights.getX(i) + weights.getY(i) + weights.getZ(i) + weights.getW(i);
      assert(Math.abs(sum - 1) < 0.002);
    }
  });
  assert(skins > 0);
  const costume = await load("bender-costume.glb");
  for (const name of [
    "hood",
    "mask",
    "eyes",
    "crest",
    "shoulder",
    "bracer",
    "belt",
    "tabard",
    "greave",
  ])
    assert(costume.scene.getObjectByName(name), name);
  assert.equal(costume.scene.getObjectByName("missing_attachment"), undefined);
  await assert.rejects(() =>
    loader.parseAsync(new Uint8Array([1, 2, 3, 4]).buffer, ""),
  );
});
