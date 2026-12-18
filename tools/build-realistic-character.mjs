import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
const project = fileURLToPath(new URL("../", import.meta.url));
const source = resolve(process.env.ARA_ROOT ?? "../../work/graphics-references/ara");
const revision = "3d78dcad462feeeb64db7fe667a7c34105a10a45";
if (execFileSync("git", ["-C", source, "rev-parse", "HEAD"], { encoding: "utf8" }).trim() !== revision) throw Error("Ara source revision differs from the reviewed version");
const moduleAt = path => import(pathToFileURL(join(source, path)).href);
const [{ AssetLibrary }, { DEFAULT_PARAMS }, { buildHuman, textureFiles }, { Animator }, { clipById }, { exportGLB }, { default: sharp }] = await Promise.all([
  moduleAt("src/core/assets.ts"), moduleAt("src/core/params.ts"), moduleAt("src/core/human.ts"), moduleAt("src/core/anim/evaluate.ts"), moduleAt("src/core/anim/clips.ts"), moduleAt("src/export/glb.ts"), import(pathToFileURL(createRequire(join(source,"package.json")).resolve("sharp")).href)
]);
const inputs = {};
const lib = await new AssetLibrary({ read: async path => {
  if (path.includes("..")) throw Error("Invalid source asset path");
  const bytes = new Uint8Array(await readFile(join(source, "public/assets", path)));
  inputs[path] = { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  return bytes;
}}).init();
const params = { ...DEFAULT_PARAMS, ...JSON.parse(await readFile(join(project, "assets/animation/fighter.params.json"), "utf8")) };
const character = await buildHuman(lib, params);
const textures = new Map();
for (const name of textureFiles(character.mesh)) {
  const bytes = await lib.texture(name);
  const maximum = name.startsWith("skin_") ? 2048 : 1024;
  const image = sharp(bytes).resize({ width: maximum, height: maximum, fit: "inside", withoutEnlargement: true });
  textures.set(name, new Uint8Array(await (name.endsWith(".png") ? image.png() : image.jpeg({ quality: 92, chromaSubsampling: "4:4:4" })).toBuffer()));
}
function openHands(sample, curl = 12) {
  for (const key of Object.keys(sample.bones)) if (/Hand(Index|Middle|Ring|Pinky|Thumb)/.test(key)) sample.bones[key] = [curl, 0, 0];
  sample.thumbs = { Left: 0, Right: 0 };
  return sample;
}
function mirror(sample) {
  sample.bones = Object.fromEntries(Object.entries(sample.bones).map(([key, value]) => [key.startsWith("Left") ? key.replace("Left", "Right") : key.startsWith("Right") ? key.replace("Right", "Left") : key, [value[0], -value[1], -value[2]]]));
  return sample;
}
const punch = clipById.get("punch");
const stance = t => {
  const sample = openHands(structuredClone(punch.sample(0)));
  sample.bones.Spine1 = [4 + Math.sin(t * Math.PI * 2 / 2.4) * 0.6, -3, 0];
  sample.bones.Head = [-4, 3, 0];
  sample.ik = {
    Right: { pos: [-0.22,-0.30,0.29], pole: [-0.6,-0.7,-0.15], dir: [0,0.4,0.9], palm: [0,0.9,-0.4] },
    Left: { pos: [0.24,-0.23,0.34], pole: [0.6,-0.8,-0.15], dir: [-0.2,0.55,0.8], palm: [0,0.8,-0.55] }
  };
  return sample;
};
const definitions = [
  { name: "idle", duration: 2.4, loop: true, sample: stance },
  { name: "guard", duration: 2.4, loop: true, sample: t => { const s = stance(t); s.bones.LeftForeArm = [135, 0, 0]; s.bones.RightForeArm = [135, 0, 0]; s.ik.Right.pos[1]=-0.18; s.ik.Left.pos[1]=-0.15; return s; } },
  { name: "cast", duration: 0.42, loop: false, sample: t => openHands(structuredClone(punch.sample(t * punch.duration / 0.42)), 10 + 20 * Math.exp(-Math.pow((t - 0.075) / 0.055, 2))) },
  { name: "cast_alternate", duration: 0.42, loop: false, sample: t => mirror(openHands(structuredClone(punch.sample(t * punch.duration / 0.42)), 10 + 20 * Math.exp(-Math.pow((t - 0.075) / 0.055, 2)))) }
];
for (const [name, id, duration, loop] of [["run", "run", 0.72, true], ["jump", "jump", 0.9, false], ["hit", "hit", 0.32, false], ["defeat", "death_forward", 1.7, false]]) {
  const original = clipById.get(id);
  definitions.push({ name, duration, loop, sample: t => {
    const s = structuredClone(original.sample(t * original.duration / duration));
    if (name === "jump") { s.root.lift = 0; s.ik = stance(t).ik; }
    return s;
  }});
}
definitions.push({ name: "cast_left", duration: 0.58, loop: false, sample: t => {
  const s = openHands(structuredClone(punch.sample(t * punch.duration / 0.58)), 10 + 18 * Math.exp(-Math.pow((t - 0.10) / 0.07, 2)));
  const arm = s.bones.RightArm, forearm = s.bones.RightForeArm;
  s.bones.LeftArm = [arm[0], -arm[1], -arm[2]];
  s.bones.LeftForeArm = [forearm[0], -forearm[1], -forearm[2]];
  return s;
}});
definitions.push({ name: "dodge", duration: 0.55, loop: false, sample: t => {
  const sample = stance(t), dip = Math.sin(t / 0.55 * Math.PI);
  sample.bones.LeftUpLeg = [14 + dip * 30, 0, 4]; sample.bones.RightUpLeg = [-6 + dip * 30, 0, -4];
  sample.bones.LeftLeg = [-20 - dip * 45, 0, 0]; sample.bones.RightLeg = [-8 - dip * 45, 0, 0];
  sample.bones.Spine1 = [4 + dip * 18, -3, 0];
  return sample;
}});
const animator = new Animator(character.rig);
const clips = definitions.map(clip => ({ name: clip.name, loop: clip.loop, ...animator.bake({ ...clip, id: clip.name, category: "Actions" }, 60, { rootMotion: false }) }));
const bytes = exportGLB(character.mesh, params.name, textures, character.rig, clips);
await writeFile(join(project, "godot/assets/fighter.glb"), bytes);
const report = { generator: "Ara 3D Gen", source: "https://github.com/TuriaArt/3d-gen-TU", revision, assetLicense: "CC0-1.0", codeLicense: "MIT", makehumanRevision: execFileSync("git", ["-C", join(source,"vendor/mh"), "rev-parse", "HEAD"], { encoding: "utf8" }).trim(), params, inputs, vertices: character.mesh.positions.length / 3, triangles: character.mesh.groups.reduce((sum,g) => sum + g.indices.length / 3, 0), bones: character.rig.bones.length, materials: character.mesh.materials.map(m => m.name), clips: clips.map(c => c.name), maximumTextureDimension: 2048, garmentTextureDimension: 1024, output: { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") } };
await writeFile(join(project, "docs/evidence/fighter-source.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ triangles: report.triangles, bones: report.bones, output: report.output }));
