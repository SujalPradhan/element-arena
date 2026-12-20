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
const [{ AssetLibrary }, { DEFAULT_PARAMS }, { buildHuman, textureFiles }, { Animator }, { clipById }, { exportGLB }, { default: sharp }, { qmul, qconj }] = await Promise.all([
  moduleAt("src/core/assets.ts"), moduleAt("src/core/params.ts"), moduleAt("src/core/human.ts"), moduleAt("src/core/anim/evaluate.ts"), moduleAt("src/core/anim/clips.ts"), moduleAt("src/export/glb.ts"), import(pathToFileURL(createRequire(join(source,"package.json")).resolve("sharp")).href), moduleAt("src/core/anim/quat.ts")
]);
async function library(inputs) {
  return await new AssetLibrary({ read: async path => {
  if (path.includes("..")) throw Error("Invalid source asset path");
  const bytes = new Uint8Array(await readFile(join(source, "public/assets", path)));
  inputs[path] = { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  return bytes;
}}).init();
}
function thinCards(mesh, material, keep) {
  const target = mesh.materials.findIndex(entry => entry.name === material);
  if (target < 0) throw Error(`No ${material} material to thin`);
  const parent = new Map(), find = v => { while (parent.get(v) !== v) { parent.set(v, parent.get(parent.get(v))); v = parent.get(v); } return v; };
  for (const group of mesh.groups.filter(g => g.material === target)) for (let i = 0; i < group.indices.length; i += 3) {
    const [a, b, c] = [group.indices[i], group.indices[i + 1], group.indices[i + 2]];
    for (const v of [a, b, c]) if (!parent.has(v)) parent.set(v, v);
    parent.set(find(b), find(a)); parent.set(find(c), find(a));
  }
  const kept = root => ((Math.imul(root, 2654435761) >>> 0) / 4294967296) < keep;
  for (const group of mesh.groups.filter(g => g.material === target)) {
    const indices = [];
    for (let i = 0; i < group.indices.length; i += 3) if (kept(find(group.indices[i]))) indices.push(group.indices[i], group.indices[i + 1], group.indices[i + 2]);
    group.indices = Uint32Array.from(indices);
  }
}
const FINGERS = { Index: [0.72, -6], Middle: [0.9, -1.5], Ring: [1.05, 4], Pinky: [1.2, 9] };
function relaxHands(sample, curl = 18, spread = 1, sides = ["Left", "Right"]) {
  for (const hand of sides) {
    for (const [finger, [weight, fan]] of Object.entries(FINGERS)) {
      sample.bones[`${hand}Hand${finger}1`] = [curl * weight * 1.15, 0, hand === "Left" ? fan * spread * 2 : 0];
      sample.bones[`${hand}Hand${finger}2`] = [curl * weight * 0.85, 0, 0];
      sample.bones[`${hand}Hand${finger}3`] = [curl * weight * 0.55, 0, 0];
    }
    sample.bones[`${hand}HandThumb2`] = [8 + curl * 0.25, 0, 0];
    sample.bones[`${hand}HandThumb3`] = [6 + curl * 0.35, 0, 0];
  }
  sample.thumbs = { Left: 0.05, Right: 0.05 };
  return sample;
}
const smooth = value => { const x = Math.max(0, Math.min(1, value)); return x * x * (3 - 2 * x); };
const mix = (a, b, x) => a.map((value, i) => value + (b[i] - value) * x);
const punch = clipById.get("punch");
const READY = {
  Right: { pos: [-0.1,-0.07,0.26], pole: [-0.45,-0.85,-0.2], dir: [0.2,0.4,0.9], palm: [0.8,-0.25,0.5] },
  Left: { pos: [0.15,-0.13,0.37], pole: [0.5,-0.85,-0.1], dir: [-0.15,0.55,0.82], palm: [-0.85,-0.2,0.45] }
};
const stance = t => {
  const sample = relaxHands(structuredClone(punch.sample(0)));
  const breath = Math.sin(t * Math.PI * 2 / 2.4);
  const settle = Math.sin(t * Math.PI * 2 / 4.8);
  sample.bones.Spine = [2 + breath * 0.4, -4, 0];
  sample.bones.Spine1 = [4 + breath * 0.7, -5, 0];
  sample.bones.Spine2 = [1 + breath * 0.5, -2, 0];
  sample.bones.Neck = [2, 4, 0];
  sample.bones.Head = [-6, 6 + settle * 1.5, 0];
  sample.bones.LeftShoulder = [0, 0, -2 - breath * 0.6];
  sample.bones.RightShoulder = [0, 0, -2 - breath * 0.6];
  sample.ik = {
    Right: { ...structuredClone(READY.Right), pos: [READY.Right.pos[0], READY.Right.pos[1] + breath * 0.004, READY.Right.pos[2]] },
    Left: { ...structuredClone(READY.Left), pos: [READY.Left.pos[0], READY.Left.pos[1] + breath * 0.004, READY.Left.pos[2]] }
  };
  return sample;
};
function palmCast(t, duration, side = "Right", double = false) {
  const phase = t / duration;
  const turn = side === "Right" ? 1 : -1;
  const body = phase < 0.12 ? 0 : phase < 0.42 ? smooth((phase - 0.12) / 0.3) : 1 - smooth((phase - 0.52) / 0.48);
  const reach = phase < 0.2 ? 0 : phase < 0.48 ? smooth((phase - 0.2) / 0.28) : 1 - smooth((phase - 0.56) / 0.44);
  const windup = smooth(phase / 0.2) * (1 - smooth((phase - 0.2) / 0.28));
  const sample = stance(0);
  sample.bones.Hips = [0, turn * (body * 9 - windup * 4), 0];
  sample.bones.Spine = [2 + body * 3, -4 + turn * (body * 5 - windup * 3), 0];
  sample.bones.Spine1 = [4 + reach * 5, -5 + turn * (reach * 9 - windup * 4), 0];
  sample.bones.Spine2 = [1 + reach * 2, -2 + turn * reach * 3, 0];
  sample.bones.Head = [-6 - reach * 3, 6 - turn * (body * 9 + reach * 6), 0];
  sample.bones[`${side}Shoulder`] = [0, turn * reach * 6, -2];
  for (const hand of double ? ["Right", "Left"] : [side]) {
    const target = sample.ik[hand], sign = hand === "Right" ? -1 : 1;
    const ready = target.pos;
    target.pos = mix(ready, [sign * (double ? 0.19 : 0.14), -0.12, 0.52], reach);
    target.pos[2] -= windup * 0.06;
    target.pos[1] -= windup * 0.025;
    target.pole = mix(target.pole, [sign * 0.75, -0.65, -0.1], reach);
    target.dir = mix(target.dir, [sign * -0.12,0.72,0.68], reach);
    target.palm = mix(target.palm, [sign * -0.15,-0.62,0.77], reach);
  }
  return relaxHands(sample, 18 + windup * 10 - reach * 22, 1 - reach * 0.7);
}
function flinch(t, duration) {
  const phase = t / duration;
  const impact = smooth(phase / 0.22) * (1 - smooth((phase - 0.3) / 0.7));
  const sample = stance(0);
  sample.bones.Spine = [2 - impact * 9, -4 + impact * 5, impact * 3];
  sample.bones.Spine1 = [4 - impact * 12, -5 + impact * 7, impact * 3];
  sample.bones.Neck = [2 - impact * 8, 4, 0];
  sample.bones.Head = [-6 - impact * 10, 6 + impact * 9, impact * 4];
  for (const hand of ["Right", "Left"]) {
    const target = sample.ik[hand];
    target.pos = [target.pos[0] * (1 - impact * 0.25), target.pos[1] + impact * 0.07, target.pos[2] - impact * 0.06];
  }
  sample.root = { ...sample.root, z: -impact * 0.05 };
  return relaxHands(sample, 18 + impact * 16, 1 + impact);
}
const definitions = [
  { name: "idle", duration: 2.4, loop: true, sample: stance },
  { name: "guard", duration: 2.4, loop: true, sample: t => {
    const s = stance(t);
    s.ik.Right = { pos: [-0.12,-0.05,0.29], pole: [-0.55,-0.8,-0.1], dir: [0.3,0.85,0.45], palm: [0.55,-0.25,0.8] };
    s.ik.Left = { pos: [0.13,-0.02,0.35], pole: [0.55,-0.8,-0.1], dir: [-0.3,0.85,0.45], palm: [-0.55,-0.25,0.8] };
    s.bones.Spine1 = [7, -3, 0];
    s.bones.Head = [-2, 3, 0];
    return relaxHands(s, 12, 1);
  } },
  { name: "cast", duration: 0.42, loop: false, sample: t => palmCast(t,0.42) },
  { name: "cast_alternate", duration: 0.42, loop: false, sample: t => palmCast(t,0.42,"Left") },
  { name: "cast_left", duration: 0.58, loop: false, sample: t => palmCast(t,0.58,"Right",true) }
];
definitions.push({ name: "hit", duration: 0.32, loop: false, sample: t => flinch(t, 0.32) });
for (const [name, id, duration, loop] of [["run", "run", 0.72, true], ["walk_back", "walk_back", 0.85, true], ["strafe_left", "strafe_left", 0.72, true], ["strafe_right", "strafe_right", 0.72, true], ["jump", "jump", 0.9, false], ["defeat", "death_forward", 1.7, false]]) {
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
const STYLE_READY = {
  fire: { Right: [-0.12,-0.10,0.27], Left: [0.16,-0.08,0.36] },
  water: { Right: [-0.22,-0.17,0.28], Left: [0.22,-0.13,0.35] },
  air: { Right: [-0.26,-0.40,0.10], Left: [0.25,-0.37,0.12] },
  earth: { Right: [-0.29,-0.28,0.30], Left: [0.29,-0.25,0.32] }
};
function styleReady(style,t=0) {
  const sample=stance(t);
  for(const hand of ["Right","Left"]) sample.ik[hand].pos=[...STYLE_READY[style][hand]];
  if(style==="water") {
    sample.bones.Spine=[0,-3,0]; sample.bones.Spine1=[2,-2,0]; sample.bones.Head=[-2,4,0];
  } else if(style==="air") {
    sample.bones.Spine=[-3,0,2]; sample.bones.Spine1=[-2,0,-2]; sample.bones.Head=[-3,0,0];
    for(const hand of ["Right","Left"]) sample.ik[hand].dir=[0,-0.8,0.5];
  } else if(style==="earth") {
    sample.bones.Spine=[9,-3,0]; sample.bones.Spine1=[10,-3,0]; sample.bones.Head=[-12,6,0];
    sample.bones.LeftUpLeg=[25,0,10]; sample.bones.RightUpLeg=[20,0,-10];
    sample.bones.LeftLeg=[-40,0,0]; sample.bones.RightLeg=[-35,0,0];
  }
  return relaxHands(sample,style==="fire" ? 42 : style==="earth" ? 30 : 16,0.7);
}
function envelope(p,start,peak,end) {
  return p<peak ? smooth((p-start)/(peak-start)) : 1-smooth((p-peak)/(end-peak));
}
function styleAction(style,t,duration,alternate=false,ultimate=false) {
  const p=t/duration, sample=styleReady(style), side=alternate ? "Left" : "Right", turn=alternate ? -1 : 1;
  const reach=envelope(p,0.16,0.49,0.98), windup=envelope(p,0,0.22,0.48);
  sample.bones.Hips=[0,turn*(reach*10-windup*5),0];
  sample.bones.Spine1[0]+=reach*8;
  sample.bones.Spine1[1]+=turn*(reach*10-windup*5);
  sample.bones.Head[1]-=turn*reach*14;
  if(style==="air") {
    sample.root={...sample.root,lift:Math.sin(p*Math.PI)*0.18};
    const chamber=envelope(p,0.08,0.37,0.95), extend=envelope(p,0.30,0.57,0.86);
    const leg=sample.bones[side+"UpLeg"], shin=sample.bones[side+"Leg"];
    leg[0]+=chamber*(ultimate ? 108 : 90);
    leg[1]+=turn*extend*(ultimate ? 28 : 18);
    leg[2]+=(side==="Left" ? 1 : -1)*chamber*20;
    shin[0]+=-80*chamber+70*extend;
    sample.bones[side+"Foot"][0]-=extend*20;
    sample.bones.Hips[1]+=turn*extend*20;
    sample.bones.Spine1[0]-=chamber*16;
    for(const hand of ["Right","Left"]) sample.ik[hand].pos=mix(sample.ik[hand].pos,[hand==="Right" ? -0.24 : 0.24,-0.16,0.28],chamber);
    return sample;
  }
  const both=style!=="fire" || ultimate;
  for(const hand of both ? ["Right","Left"] : [side]) {
    const target=sample.ik[hand], sign=hand==="Right" ? -1 : 1;
    let release=[sign*0.17,-0.12,0.49];
    let prepare=[sign*0.19,-0.20,0.21];
    if(style==="water") {
      prepare=[-sign*0.06,-0.10,hand==="Right" ? 0.37 : 0.26];
      release=[sign*0.25,-0.13,0.48];
      if(ultimate) prepare=[sign*0.25,0.09,0.25];
    } else if(style==="earth") {
      prepare=[sign*0.32,-0.35,0.20];
      release=ultimate ? [sign*0.27,-0.40,0.45] : [hand===side ? -sign*0.10 : sign*0.30,-0.32,0.40];
      if(ultimate) prepare=[sign*0.25,0.12,0.24];
    } else if(ultimate) prepare=[sign*0.23,0.14,0.23];
    target.pos=mix(mix(target.pos,prepare,windup),release,reach);
    target.pole=mix(target.pole,[sign*0.7,-0.7,-0.1],reach);
    target.dir=mix(target.dir,[sign*-0.12,0.72,0.68],reach);
    target.palm=mix(target.palm,[sign*-0.15,-0.62,0.77],reach);
  }
  if(style==="earth" && !ultimate) { sample.bones.Hips[1]+=turn*reach*12; sample.bones.Spine1[0]+=reach*8; }
  if(style==="earth" && ultimate) {
    sample.bones.LeftUpLeg[0]+=reach*25; sample.bones.RightUpLeg[0]+=reach*25;
    sample.bones.LeftLeg[0]-=reach*40; sample.bones.RightLeg[0]-=reach*40;
    sample.bones.Spine1[0]+=reach*15;
  }
  return relaxHands(sample,style==="fire" && !ultimate ? 42+reach*15 : 16+windup*8-reach*18,0.7);
}
for(const style of ["fire","water","air","earth"]) {
  definitions.push({name:style+"_idle",duration:2.4,loop:true,sample:t=>styleReady(style,t)});
  definitions.push({name:style+"_guard",duration:2.4,loop:true,sample:t=>{
    const sample=styleReady(style,t);
    for(const hand of ["Right","Left"]) sample.ik[hand].pos=mix(sample.ik[hand].pos,[hand==="Right" ? -0.16 : 0.16,-0.05,0.34],style==="earth" ? 0.45 : 0.8);
    return sample;
  }});
  for(const name of ["run","walk_back","strafe_left","strafe_right"]) {
    const original=definitions.find(d=>d.name===name);
    definitions.push({name:style+"_"+name,duration:original.duration,loop:true,sample:t=>{
      const gait=original.sample(t), ready=styleReady(style,t), rhythm=Math.sin(t/original.duration*Math.PI*2);
      if(style==="air") {
        ready.bones.Spine2=[0,rhythm*3,-rhythm*2];
        for(const hand of ["Right","Left"]) ready.ik[hand].pos[2]+=rhythm*(hand==="Right" ? 0.035 : -0.035);
      }
      for(const [name,rotation] of Object.entries(gait.bones)) if(/^(Left|Right)(UpLeg|Leg|Foot|ToeBase)$/.test(name))ready.bones[name]=rotation;
      ready.root=gait.root;
      return ready;
    }});
  }
  for(const [name,duration,alternate,ultimate] of [["cast",style==="air" ? 0.52 : 0.42,false,false],["cast_alternate",style==="air" ? 0.52 : 0.42,true,false],["cast_left",0.72,false,false],["ultimate",1.05,false,true]])
    definitions.push({name:style+"_"+name,duration,loop:false,sample:t=>styleAction(style,t,duration,alternate,ultimate)});
}
const only = process.argv.find(argument => argument.startsWith("--only="))?.slice(7).split(",");
for (const name of ["fighter", "fighter-air", "fighter-water", "fighter-earth", "fighter-fire"].filter(name => !only || only.includes(name))) {
  const inputs = {};
  const lib = await library(inputs);
  const params = { ...DEFAULT_PARAMS, ...JSON.parse(await readFile(join(project, `assets/animation/${name}.params.json`), "utf8")) };
  const character = await buildHuman(lib, params);
  {
    const { mesh, rig } = character, wrap = mesh.materials.findIndex(m => m.name === "Arm wraps"), names = rig.bones.map(b => b.name), moved = {};
    const vertices = new Set(mesh.groups.filter(g => g.material === wrap).flatMap(g => [...g.indices]));
    for (const v of vertices) for (let k = 0; k < 4; k++) {
      const name = names[mesh.joints[v * 4 + k]], side = name.match(/^(Left|Right)Hand/)?.[1];
      if (!side || !mesh.weights[v * 4 + k]) continue;
      const forearm = names.indexOf(`${side}ForeArm`), slot = [0, 1, 2, 3].find(j => j !== k && mesh.joints[v * 4 + j] === forearm && mesh.weights[v * 4 + j]);
      if (slot === undefined) mesh.joints[v * 4 + k] = forearm;
      else { mesh.weights[v * 4 + slot] += mesh.weights[v * 4 + k]; mesh.weights[v * 4 + k] = 0; }
      moved[name] = (moved[name] ?? 0) + 1;
    }
    console.error(JSON.stringify({ name, wrapVertices: vertices.size, moved }));
  }
  for (const [material, keep] of Object.entries(params.thinCards ?? {})) thinCards(character.mesh, material, keep);
  const textures = new Map();
  for (const name of textureFiles(character.mesh)) {
    const bytes = await lib.texture(name);
    const maximum = name.startsWith("skin_") ? params.textureLimit?.skin ?? 2048 : params.textureLimit?.other ?? 1024;
    let image = sharp(bytes).resize({ width: maximum, height: maximum, fit: "inside", withoutEnlargement: true });
    if (params.hairModulate && name.startsWith("hair_")) image = image.modulate(params.hairModulate);
    textures.set(name, new Uint8Array(await (name.endsWith(".png") ? image.png() : image.jpeg({ quality: 92, chromaSubsampling: "4:4:4" })).toBuffer()));
  }
  const animator = new Animator(character.rig);
  const bone = name => character.rig.bones.findIndex(entry => entry.name === name);
  const FOREARM_TWIST_SHARE = 0.5;
  const wristTwist = (frame, hand) => {
    const q = qmul(frame.rot[bone(`${hand}Hand`)], qconj(animator.restLocal[bone(`${hand}Hand`)]));
    return 2 * Math.atan2(q[1], q[3]);
  };
  const wristReport = {};
  function shareForearmTwist(clip) {
    const entry = wristReport[clip.name] = [0, 0];
    for (const frame of clip.frames) for (const hand of ["Left", "Right"]) {
      const forearm = bone(`${hand}ForeArm`), wrist = bone(`${hand}Hand`), twist = wristTwist(frame, hand);
      const turn = [0, Math.sin(twist * FOREARM_TWIST_SHARE / 2), 0, Math.cos(twist * FOREARM_TWIST_SHARE / 2)];
      frame.rot[forearm] = qmul(frame.rot[forearm], turn);
      frame.rot[wrist] = qmul(qconj(turn), frame.rot[wrist]);
      entry[0] = Math.max(entry[0], Math.round(Math.abs(twist) * 180 / Math.PI));
      entry[1] = Math.max(entry[1], Math.round(Math.abs(wristTwist(frame, hand)) * 180 / Math.PI));
    }
    clip.frames.forEach((frame, index) => {
      if (!index) return;
      const previous = clip.frames[index - 1];
      frame.rot = frame.rot.map((q, i) => previous.rot[i].reduce((sum, value, k) => sum + value * q[k], 0) < 0 ? q.map(value => -value) : q);
    });
    return clip;
  }
  const element = name === "fighter" ? null : name.slice("fighter-".length);
  const selected = definitions.filter(clip => !element || !/^(air|water|earth|fire)_/.test(clip.name) || clip.name.startsWith(element+"_"));
  const clips = selected.map(clip => shareForearmTwist({ name: clip.name, loop: clip.loop, ...animator.bake({ ...clip, id: clip.name, category: "Actions" }, 60, { rootMotion: false }) }));
  console.error(JSON.stringify({ name, wristReport }));
  const bytes = exportGLB(character.mesh, params.name, textures, character.rig, clips);
  await writeFile(join(project, `godot/assets/${name}.glb`), bytes);
  const report = { generator: "Ara 3D Gen", source: "https://github.com/TuriaArt/3d-gen-TU", revision, assetLicense: "CC0-1.0", codeLicense: "MIT", makehumanRevision: execFileSync("git", ["-C", join(source,"vendor/mh"), "rev-parse", "HEAD"], { encoding: "utf8" }).trim(), params, inputs, vertices: character.mesh.positions.length / 3, triangles: character.mesh.groups.reduce((sum,g) => sum + g.indices.length / 3, 0), bones: character.rig.bones.length, materials: character.mesh.materials.map(m => m.name), clips: clips.map(c => c.name), maximumTextureDimension: 2048, garmentTextureDimension: 1024, output: { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") } };
  await writeFile(join(project, `docs/evidence/${name}-source.json`), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ name, triangles: report.triangles, bones: report.bones, materials: report.materials.length, textures: textures.size, output: report.output }));
}
