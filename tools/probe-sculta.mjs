import { loadSculta } from 'sculta-3d';
import { readFileSync, writeFileSync, statSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Vector3 } from 'three';
const out = new URL('../docs/evidence/sculta-probe/', import.meta.url);
const code = `units("m")
base = box(2.4, 2.4, 0.35, z0=0) | bevel(vertical, 0.1) | mat("sandstone", color=(0.6,0.57,0.44), roughness=0.85)
shaft = cyl(0.65, 3.2, segs=16, z0=0.35) | mat("stone", color=(0.7,0.68,0.55), roughness=0.8)
capital = box(1.8,1.8,0.3,z0=3.55) | bevel(vertical,0.07) | mat("bronze",color=(0.7,0.53,0.27),metallic=0.65,roughness=0.4)
wall = box(3,0.5,2.5,at=(4,0,1.25)) | cut(cyl(0.4,1,axis=y,at=(4,0,1.5))) | mat("wall_stone",color=(0.56,0.58,0.48),roughness=0.9)
`;
const started=performance.now(); const engine=await loadSculta(); const loadedMs=performance.now()-started; const session=engine.createSession();
const t0=performance.now(),obs=session.eval(code,{strict:true});assert.equal(obs.ok,true,obs.text);
const evalMs=performance.now()-t0,glb=session.exportSceneBytes('glb'), png=session.exportViewPngBytes({scene:true,size:640,view:'iso'});
writeFileSync(new URL('scene.sculta',out),code);writeFileSync(new URL('scene.glb',out),glb);writeFileSync(new URL('preview.png',out),png);
const bytes=Buffer.from(glb);assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);const jsonLength=bytes.readUInt32LE(12);const json=JSON.parse(bytes.subarray(20,20+jsonLength).toString('utf8'));const binStart=20+jsonLength+8;
let positions=[];
for(const acc of json.accessors.filter(a=>a.type==='VEC3'&&a.min&&a.max&&a.componentType===5126)){const view=json.bufferViews[acc.bufferView];const start=binStart+(view.byteOffset??0)+(acc.byteOffset??0),stride=view.byteStride??12;for(let i=0;i<acc.count;i++){const p=[0,1,2].map(j=>bytes.readFloatLE(start+i*stride+j*4));assert(p.every(Number.isFinite));positions.push(p);}}
assert(positions.length>0);const min=[0,1,2].map(i=>Math.min(...positions.map(p=>p[i]))),max=[0,1,2].map(i=>Math.max(...positions.map(p=>p[i]))),size=max.map((x,i)=>x-min[i]);
function verifySize(expected){assert(size.every((x,i)=>Math.abs(x-expected[i])<.002),`dimensions ${size} differ from ${expected}`);}
verifySize([6.7,3.85,2.4]);let wrongRejected=false;try{verifySize([6.7,2.4,3.85]);}catch{wrongRejected=true;}assert(wrongRejected,'axis-swapped negative control must fail');
let bad;try{bad=session.eval('bad = nonexistent_operation(1)',{strict:true});}catch(error){bad={ok:false,error:error.message.split('\n')[0]};}assert.equal(bad.ok,false);const afterBad=session.exportSceneBytes('glb');assert.deepEqual(Buffer.from(afterBad),bytes,'failed strict eval must leave export unchanged');
assert.equal(json.meshes.length,4);assert(json.materials.some(m=>m.name==='bronze'&&m.pbrMetallicRoughness.metallicFactor>.6));
const parsed=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'');const loadedSize=new Box3().setFromObject(parsed.scene).getSize(new Vector3());assert(Math.abs(loadedSize.y-3.85)<.002);let loadedMeshes=0;parsed.scene.traverse(o=>{if(o.isMesh)loadedMeshes++;});assert.equal(loadedMeshes,4);
const require=createRequire(import.meta.url),pkg=JSON.parse(readFileSync(require.resolve('sculta-3d').replace(/lib\/index.mjs$/,'package.json'),'utf8'));const wasmFile=require.resolve('sculta-3d/sculta.wasm');
const report={checkedAt:new Date().toISOString(),package:pkg.name,version:pkg.version,license:pkg.license,wasmBytes:statSync(wasmFile).size,loadMs:Math.round(loadedMs*100)/100,evalMs:Math.round(evalMs*100)/100,glbBytes:glb.byteLength,previewBytes:png.byteLength,nodes:json.nodes.length,meshes:json.meshes.length,materials:json.materials.map(m=>m.name),yUpBounds:{min,max,size},checks:{threeGLTFLoader:true,threeLoadedMeshes:loadedMeshes,strictModel:true,glbContainer:true,finitePositions:true,fourParts:true,materialPreserved:true,expectedYUpDimensions:true,wrongAxisNegativeControlRejected:wrongRejected,invalidOperationRejected:!bad.ok,transactionRollbackUnchanged:true},observation:obs.text,limitation:'Single local modeling/export probe. Does not establish rendering quality, animation, browser performance, or combat suitability.'};writeFileSync(new URL('result.json',out),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));session.free();
