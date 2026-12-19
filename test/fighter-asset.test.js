import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { AnimationMixer, Quaternion } from "three";
const bytes=fs.readFileSync(new URL("../godot/assets/fighter.glb",import.meta.url));
const length=bytes.readUInt32LE(12), document=JSON.parse(bytes.subarray(20,20+length)), binary=bytes.subarray(28+length);
function dimensions(image) {
 const view=document.bufferViews[image.bufferView], data=binary.subarray(view.byteOffset,view.byteOffset+view.byteLength);
 if(image.mimeType==="image/png")return [data.readUInt32BE(16),data.readUInt32BE(20)];
 for(let i=2;i<data.length;) {
  assert.equal(data[i++],255);
  const marker=data[i++], size=data.readUInt16BE(i);
  if([192,193,194].includes(marker))return [data.readUInt16BE(i+5),data.readUInt16BE(i+3)];
  i+=size;
 }
 throw Error("Missing image dimensions");
}
async function geometryOnly() {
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
function moves(track) {
 const size=track.getValueSize();
 return [...track.values].some((value,i)=>Math.abs(value-track.values[i%size])>0.05);
}
test("replacement uses bounded textured PBR geometry and a coherent full body skin",async()=>{
 const report=JSON.parse(fs.readFileSync(new URL("../docs/evidence/fighter-source.json",import.meta.url)));
 assert.equal(createHash("sha256").update(bytes).digest("hex"),report.output.sha256);
 assert.equal(report.revision,"3d78dcad462feeeb64db7fe667a7c34105a10a45");
 assert(report.triangles<50000&&report.triangles>20000);
 assert(document.materials.filter(m=>m.pbrMetallicRoughness?.baseColorTexture).length>=8);
 assert(document.materials.filter(m=>m.normalTexture).length>=4);
 for(const image of document.images)for(const dimension of dimensions(image))assert(dimension>0&&dimension<=(image.name.startsWith("skin_") ? 2048 : 1024));
 const asset=await geometryOnly();let skins=0;
 asset.scene.traverse(node=>{
  if(!node.isSkinnedMesh)return;
  skins++;const weights=node.geometry.attributes.skinWeight;
  for(let i=0;i<weights.count;i++)assert(Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1)<0.003);
 });
 assert(skins>0);assert(document.skins[0].joints.length>=60);
 for(const bone of ["Hips","Spine","Head","LeftHandIndex3","RightHandIndex3","LeftFoot","RightFoot"])assert(asset.scene.getObjectByName(bone));
});
test("new arm and finger animation moves without quaternion flips",async()=>{
 const asset=await geometryOnly();
 for(const name of ["idle","run","walk_back","strafe_left","strafe_right","cast","cast_alternate","cast_left","guard","hit","jump","dodge","defeat"])assert(asset.animations.some(a=>a.name===name));
 const cast=asset.animations.find(a=>a.name==="cast");
 for(const bone of ["RightForeArm","RightHandIndex3"]) {
  const track=cast.tracks.find(t=>t.name===bone+".quaternion");assert(track&&moves(track));
  const frozen=track.clone();for(let i=0;i<frozen.values.length;i++)frozen.values[i]=track.values[i%4];assert(!moves(frozen));
 }
 for(const clip of asset.animations)for(const track of clip.tracks.filter(t=>t.name.endsWith("quaternion")))for(let i=4;i<track.values.length;i+=4){
  const a=new Quaternion(...track.values.slice(i-4,i)),b=new Quaternion(...track.values.slice(i,i+4));
  assert(Number.isFinite(a.length())&&Math.abs(a.length()-1)<0.003);
  assert(a.angleTo(b)<0.7,clip.name+"/"+track.name+" flips between frames");
 }
 for(const name of ["cast","cast_alternate","cast_left"]) {
  const clip=asset.animations.find(a=>a.name===name),idle=asset.animations.find(a=>a.name==="idle");
  for(const bone of ["RightForeArm","LeftForeArm","RightHand","LeftHand"]) {
   const track=clip.tracks.find(t=>t.name===bone+".quaternion"),ready=idle.tracks.find(t=>t.name===bone+".quaternion");
   const first=new Quaternion(...track.values.slice(0,4)),last=new Quaternion(...track.values.slice(-4));
   assert(first.angleTo(last)<0.035,name+" returns to ready hands");
   assert(first.angleTo(new Quaternion(...ready.values.slice(0,4)))<0.035,name+" starts at ready hands");
  }
 }
 for(const style of ["fire","water","air","earth"]) {
  const ready=asset.animations.find(a=>a.name===style+"_idle");assert(ready);
  for(const name of ["guard","run","walk_back","strafe_left","strafe_right","cast","cast_alternate","cast_left","ultimate"])assert(asset.animations.some(a=>a.name===style+"_"+name));
  for(const action of ["cast","cast_alternate","cast_left","ultimate"])for(const bone of ["RightHand","LeftHand"]) {
   const track=asset.animations.find(a=>a.name===style+"_"+action).tracks.find(t=>t.name===bone+".quaternion");
   const idle=ready.tracks.find(t=>t.name===bone+".quaternion");
   assert(new Quaternion(...track.values.slice(0,4)).angleTo(new Quaternion(...idle.values.slice(0,4)))<0.035,style+" starts at its own ready pose");
   assert(new Quaternion(...track.values.slice(-4)).angleTo(new Quaternion(...idle.values.slice(0,4)))<0.035,style+" recovers to its own ready pose");
  }
 }
 const mixer=new AnimationMixer(asset.scene);mixer.clipAction(cast).play();mixer.setTime(0.17);asset.scene.updateMatrixWorld(true);
 assert(asset.scene.getObjectByName("RightHand").matrixWorld.elements.every(Number.isFinite));
});
