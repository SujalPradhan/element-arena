import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Quaternion } from "three";
const ELEMENTS=["fire","air","water","earth"];
function read(name) {
 const bytes=fs.readFileSync(new URL(`../godot/assets/${name}.glb`,import.meta.url));
 const length=bytes.readUInt32LE(12);
 return {bytes,document:JSON.parse(bytes.subarray(20,20+length)),binary:bytes.subarray(28+length)};
}
async function geometryOnly({document,binary}) {
 const model=structuredClone(document);
 delete model.images; delete model.textures; delete model.samplers;
 model.materials=[{pbrMetallicRoughness:{baseColorFactor:[1,1,1,1]}}];
 for(const mesh of model.meshes)for(const primitive of mesh.primitives)primitive.material=0;
 let json=Buffer.from(JSON.stringify(model));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
 const head=Buffer.alloc(20), binHead=Buffer.alloc(8);
 head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+json.length+binary.length,8);head.writeUInt32LE(json.length,12);head.writeUInt32LE(0x4e4f534a,16);
 binHead.writeUInt32LE(binary.length,0);binHead.writeUInt32LE(0x004e4942,4);
 const file=Buffer.concat([head,json,binHead,binary]);
 return new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),"");
}
const base=read("fighter");
const jointNames=({document})=>document.skins[0].joints.map(index=>document.nodes[index].name);
const clipNames=({document})=>document.animations.map(animation=>animation.name).sort();
for(const element of ELEMENTS)test(`${element} fighter keeps the shared rig, clips and mobile budget`,async()=>{
 const model=read(`fighter-${element}`);
 const report=JSON.parse(fs.readFileSync(new URL(`../docs/evidence/fighter-${element}-source.json`,import.meta.url)));
 assert.equal(createHash("sha256").update(model.bytes).digest("hex"),report.output.sha256);
 assert.equal(report.revision,"3d78dcad462feeeb64db7fe667a7c34105a10a45");
 assert(report.triangles<50000&&report.triangles>20000,`${element} has ${report.triangles} triangles`);
 assert(model.bytes.length<12e6);
 assert.deepEqual(jointNames(model),jointNames(base));
 const expectedClips=clipNames(base).filter(name=>!/^(air|water|earth|fire)_/.test(name)||name.startsWith(element+"_"));
 assert.deepEqual(clipNames(model),expectedClips);
 assert(model.document.materials.filter(m=>m.pbrMetallicRoughness?.baseColorTexture).length>=8);
 const asset=await geometryOnly(model);let skins=0;
 asset.scene.traverse(node=>{
  if(!node.isSkinnedMesh)return;
  skins++;const weights=node.geometry.attributes.skinWeight;
  for(let i=0;i<weights.count;i++)assert(Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1)<0.003);
 });
 assert(skins>0);
 const ready=asset.animations.find(clip=>clip.name===element+"_idle");
 for(const action of ["cast","cast_alternate","cast_left","ultimate"])for(const hand of ["LeftHand","RightHand"]) {
  const track=asset.animations.find(clip=>clip.name===element+"_"+action).tracks.find(track=>track.name===hand+".quaternion");
  const idle=ready.tracks.find(track=>track.name===hand+".quaternion");
  for(const sample of [track.values.slice(0,4),track.values.slice(-4)])assert(new Quaternion(...sample).angleTo(new Quaternion(...idle.values.slice(0,4)))<0.035,element+" returns to its ready hands");
 }
 for(const clip of asset.animations)for(const track of clip.tracks.filter(t=>t.name.endsWith("quaternion")))for(let i=4;i<track.values.length;i+=4){
  const a=new Quaternion(...track.values.slice(i-4,i)),b=new Quaternion(...track.values.slice(i,i+4));
  assert(a.angleTo(b)<0.7,`${element} ${clip.name}/${track.name} flips between frames`);
 }
});
test("each element fighter has its own body, hair and outfit",()=>{
 const looks=ELEMENTS.map(element=>JSON.parse(fs.readFileSync(new URL(`../assets/animation/fighter-${element}.params.json`,import.meta.url))));
 for(const key of ["skin","hair"])assert.equal(new Set(looks.map(look=>look[key])).size,ELEMENTS.length,key);
 const outfits=looks.map(look=>[look.top,look.bottom,look.shoes,...look.accessories].join("/"));
 assert.equal(new Set(outfits).size,ELEMENTS.length);
 const bodies=looks.map(look=>[look.gender,look.muscle,look.weight,look.height].join("/"));
 assert.equal(new Set(bodies).size,ELEMENTS.length);
});
