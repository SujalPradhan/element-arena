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
function openHands(sample, curl = 13) {
  for (const key of Object.keys(sample.bones)) if (/Hand(Index|Middle|Ring|Pinky|Thumb)/.test(key)) {
    const joint = Number(key.at(-1));
    sample.bones[key] = [curl * [0, 0.7, 1, 0.65][joint], 0, 0];
  }
  sample.thumbs = { Left: 0.08, Right: 0.08 };
  return sample;
}
const smooth = value => { const x = Math.max(0, Math.min(1, value)); return x * x * (3 - 2 * x); };
const mix = (a, b, x) => a.map((value, i) => value + (b[i] - value) * x);
const punch = clipById.get("punch");
const stance = t => {
  const sample = openHands(structuredClone(punch.sample(0)));
  const breath = Math.sin(t * Math.PI * 2 / 2.4);
  sample.bones.Spine1 = [4 + breath * 0.7, -3, 0];
  sample.bones.Head = [-4, 3, 0];
  sample.ik = {
    Right: { pos: [-0.22,-0.25 + breath * 0.003,0.28], pole: [-0.6,-0.7,-0.15], dir: [0,0.85,0.45], palm: [0,-0.45,0.85] },
    Left: { pos: [0.23,-0.16 + breath * 0.003,0.35], pole: [0.6,-0.8,-0.15], dir: [-0.12,0.85,0.45], palm: [0,-0.45,0.85] }
  };
  return sample;
};
function palmCast(t, duration, side = "Right", double = false) {
  const phase = t / duration;
  const reach = phase < 0.2 ? 0 : phase < 0.48 ? smooth((phase - 0.2) / 0.28) : 1 - smooth((phase - 0.55) / 0.45);
  const windup = smooth(phase / 0.2) * (1 - smooth((phase - 0.2) / 0.28));
  const sample = stance(0);
  sample.bones.Hips = [0, (side === "Right" ? 1 : -1) * (reach * 5 - windup * 3), 0];
  sample.bones.Spine1 = [4 + reach * 6, -3 + (side === "Right" ? 1 : -1) * reach * 8, 0];
  sample.bones.Head = [-4 - reach * 3, 3 - (side === "Right" ? 1 : -1) * reach * 8, 0];
  for (const hand of double ? ["Right", "Left"] : [side]) {
    const target = sample.ik[hand], sign = hand === "Right" ? -1 : 1;
    const ready = target.pos;
    target.pos = mix(ready, [sign * (double ? 0.19 : 0.16), -0.12, 0.51], reach);
    target.pos[2] -= windup * 0.065;
    target.pos[1] -= windup * 0.025;
    target.dir = mix(target.dir, [0,0.97,0.2], reach);
    target.palm = mix(target.palm, [0,-0.2,0.97], reach);
  }
  return openHands(sample, 13 + windup * 12 - reach * 5);
}
const definitions = [
  { name: "idle", duration: 2.4, loop: true, sample: stance },
  { name: "guard", duration: 2.4, loop: true, sample: t => { const s = stance(t); s.ik.Right.pos = [-0.20,-0.12,0.35]; s.ik.Left.pos = [0.20,-0.08,0.38]; return s; } },
  { name: "cast", duration: 0.42, loop: false, sample: t => palmCast(t,0.42) },
  { name: "cast_alternate", duration: 0.42, loop: false, sample: t => palmCast(t,0.42,"Left") },
  { name: "cast_left", duration: 0.58, loop: false, sample: t => palmCast(t,0.58,"Right",true) }
];
for (const [name, id, duration, loop] of [["run", "run", 0.72, true], ["walk_back", "walk_back", 0.85, true], ["strafe_left", "strafe_left", 0.72, true], ["strafe_right", "strafe_right", 0.72, true], ["jump", "jump", 0.9, false], ["hit", "hit", 0.32, false], ["defeat", "death_forward", 1.7, false]]) {
  const original = clipById.get(id);
  definitions.push({ name, duration, loop, sample: t => {
    const s = structuredClone(original.sample(t * original.duration / duration));
    if (name === "jump") { s.root.lift = 0; s.ik = stance(t).ik; }
    return s;
  }});
}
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
