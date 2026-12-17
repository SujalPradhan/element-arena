import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { Vector3, Quaternion, Matrix4 } from "three";
const root = fileURLToPath(new URL("../", import.meta.url));
const binary = process.env.BONEDRY_BIN ?? "bonedry";
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "element-arena-rig-"));
try {
  const source = path.join(temporary, "base.glb");
  const result = spawnSync(binary, ["eval", "--strict", "--deny-warnings", path.join(root, "assets/animation/native-bender.bd"), "--out", source], { stdio: "inherit" });
  if (result.error || result.status !== 0) throw result.error ?? new Error("Native rig export failed");
  const base = fs.readFileSync(source), jsonLength = base.readUInt32LE(12);
  const gltf = JSON.parse(base.subarray(20, 20 + jsonLength).toString());
  const binaryStart = 28 + jsonLength;
  let data = Buffer.from(base.subarray(binaryStart, binaryStart + base.readUInt32LE(20 + jsonLength)));
  const nodes = new Map(gltf.nodes.map((node, index) => [node.name, { ...node, index }]));
  const primitive = gltf.meshes.find(m => m.name === "biped_body").primitives[0];
  const positionAccessor = gltf.accessors[primitive.attributes.POSITION];
  const positionView = gltf.bufferViews[positionAccessor.bufferView];
  const positionOffset = (positionView.byteOffset ?? 0) + (positionAccessor.byteOffset ?? 0);
  const vertexY = index => data.readFloatLE(positionOffset + index * (positionView.byteStride ?? 12) + 4);
  const indexAccessor = gltf.accessors[primitive.indices], indexView = gltf.bufferViews[indexAccessor.bufferView];
  const indexOffset = (indexView.byteOffset ?? 0) + (indexAccessor.byteOffset ?? 0), width = indexAccessor.componentType === 5123 ? 2 : 4;
  const readIndex = index => width === 2 ? data.readUInt16LE(indexOffset + index * width) : data.readUInt32LE(indexOffset + index * width);
  const retained = [];
  const insideTunic = index => {
    const at = positionOffset + index * (positionView.byteStride ?? 12);
    return vertexY(index) > 0.89 && Math.abs(data.readFloatLE(at + 8)) < 0.2 && Math.abs(data.readFloatLE(at)) < 0.24;
  };
  for (let i = 0; i < indexAccessor.count; i += 3) {
    const triangle = [readIndex(i), readIndex(i + 1), readIndex(i + 2)];
    if (triangle.every(v => vertexY(v) < 1.445) && !triangle.every(insideTunic)) retained.push(...triangle);
  }
  const replacement = Buffer.from(new Uint32Array(retained).buffer), replacementView = gltf.bufferViews.length;
  const padding = (4 - data.length % 4) % 4;
  data = Buffer.concat([data, Buffer.alloc(padding)]);
  gltf.bufferViews.push({ buffer: 0, byteOffset: data.length, byteLength: replacement.length });
  gltf.accessors.push({ bufferView: replacementView, componentType: 5125, count: retained.length, type: "SCALAR" });
  primitive.indices = gltf.accessors.length - 1;
  data = Buffer.concat([data, replacement]);
  const poses = JSON.parse(fs.readFileSync(path.join(root, "assets/animation/native-combat.json")));
  const alternate = structuredClone(poses.cast);
  for (const pose of alternate.poses) {
    const right = pose.right;
    pose.right = [pose.left[0], pose.left[1], -pose.left[2]];
    pose.left = [right[0], right[1], -right[2]];
    pose.yaw *= -1;
  }
  poses.cast_alternate = alternate;
  poses.run = { duration: 0.68, loop: true, gait: true, poses: poses.idle.poses };
  const up = new Vector3(0, 1, 0), origin = new Vector3(0, 0.88, 0);
  function append(values, width, type) {
    const padding = (4 - data.length % 4) % 4;
    if (padding) data = Buffer.concat([data, Buffer.alloc(padding)]);
    const bytes = Buffer.from(new Float32Array(values).buffer);
    const view = gltf.bufferViews.length;
    gltf.bufferViews.push({ buffer: 0, byteOffset: data.length, byteLength: bytes.length });
    data = Buffer.concat([data, bytes]);
    const accessor = gltf.accessors.length;
    const info = { bufferView: view, componentType: 5126, count: values.length / width, type };
    if (width === 1) { info.min = [Math.min(...values)]; info.max = [Math.max(...values)]; }
    gltf.accessors.push(info);
    return accessor;
  }
  function interpolate(a, b, t) {
    const smooth = t * t * (3 - 2 * t);
    const lerp = (x, y) => x + (y - x) * smooth;
    return { right: a.right.map((v, i) => lerp(v, b.right[i])), left: a.left.map((v, i) => lerp(v, b.left[i])), drop: lerp(a.drop, b.drop), yaw: lerp(a.yaw, b.yaw) };
  }
  function solve(start, end, lengthA, lengthB, bend) {
    const delta = end.clone().sub(start), distance = Math.min(lengthA + lengthB - 0.001, Math.max(0.04, delta.length()));
    const direction = delta.normalize(), normal = bend.clone().addScaledVector(direction, -bend.dot(direction)).normalize();
    const cosine = Math.max(-1, Math.min(1, (lengthA * lengthA + distance * distance - lengthB * lengthB) / (2 * lengthA * distance)));
    const joint = start.clone().addScaledVector(direction, lengthA * cosine).addScaledVector(normal, lengthA * Math.sqrt(1 - cosine * cosine));
    return [joint, start.clone().addScaledVector(direction, distance)];
  }
  function orientation(name, direction) {
    if (name.startsWith("upper_arm") || name.startsWith("forearm")) {
      const y = direction.clone().normalize(), x = new Vector3(0, 0, 1);
      x.addScaledVector(y, -x.dot(y)).normalize();
      const z = x.clone().cross(y).normalize();
      return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z)).normalize();
    }
    const rest = new Quaternion(...nodes.get(name).rotation);
    const restAxis = up.clone().applyQuaternion(rest);
    return new Quaternion().setFromUnitVectors(restAxis, direction.clone().normalize()).multiply(rest).normalize();
  }
  for (const [name, config] of Object.entries(poses)) {
    const times = [], tracks = new Map();
    const frameCount = Math.ceil(config.duration * 60);
    const set = (bone, position, rotation) => {
      if (!tracks.has(bone)) tracks.set(bone, { position: [], rotation: [] });
      const track = tracks.get(bone), previous = track.rotation.slice(-4);
      if (previous.length && rotation.dot(new Quaternion(...previous)) < 0) rotation.set(-rotation.x, -rotation.y, -rotation.z, -rotation.w);
      track.position.push(...position.toArray()); track.rotation.push(...rotation.toArray());
    };
    for (let frame = 0; frame <= frameCount; frame++) {
      const t = frame / frameCount;
      let index = config.poses.findIndex(p => p.t >= t);
      if (index <= 0) index = 1;
      const a = config.poses[index - 1], b = config.poses[index];
      const pose = interpolate(a, b, (t - a.t) / (b.t - a.t));
      const twist = new Quaternion().setFromAxisAngle(up, pose.yaw);
      const transformed = value => new Vector3(...value).sub(origin).applyQuaternion(twist).add(origin).add(new Vector3(0, -pose.drop, 0));
      times.push(t * config.duration);
      for (const bone of ["pelvis", "spine", "chest", "head", "tail_1", "tail_2"]) {
        const node = nodes.get(bone);
        set(bone, transformed(node.translation), twist.clone().multiply(new Quaternion(...node.rotation)));
      }
      for (const side of ["R", "L"]) {
        const upper = `upper_arm_${side}`, lower = `forearm_${side}`;
        const start = transformed(nodes.get(upper).translation), hand = transformed(side === "R" ? pose.right : pose.left);
        if (config.gait) {
          const swing = Math.sin(t * Math.PI * 2 + (side === "R" ? 0 : Math.PI));
          hand.x += swing * 0.14; hand.y -= 0.05;
        }
        const lengthA = new Vector3(...nodes.get(upper).translation).distanceTo(new Vector3(...nodes.get(lower).translation));
        const [elbow, wrist] = solve(start, hand, lengthA, 0.238, new Vector3(0, -1, side === "R" ? 0.3 : -0.3));
        set(upper, start, orientation(upper, elbow.clone().sub(start)));
        set(lower, elbow, orientation(lower, wrist.clone().sub(elbow)));
        const thigh = `thigh_${side}`, shin = `shin_${side}`, foot = `foot_${side}`;
        const hip = new Vector3(...nodes.get(thigh).translation).add(new Vector3(0, -pose.drop, 0));
        const ankle = new Vector3(side === "L" ? 0.09 : -0.08, 0.05, side === "L" ? -0.18 : 0.18);
        if (config.gait) {
          const phase = t * Math.PI * 2 + (side === "R" ? 0 : Math.PI);
          ankle.x += Math.cos(phase) * 0.29;
          ankle.y += Math.max(0, Math.sin(phase)) * 0.13;
          hip.y += Math.sin(t * Math.PI * 4) * 0.012;
        }
        const [knee, planted] = solve(hip, ankle, 0.42, 0.41, new Vector3(1, 0, 0));
        set(thigh, hip, orientation(thigh, knee.clone().sub(hip)));
        set(shin, knee, orientation(shin, planted.clone().sub(knee)));
        set(foot, planted, new Quaternion(...nodes.get(foot).rotation));
      }
    }
    const animation = { name, samplers: [], channels: [], extras: { loop: config.loop, authoring: "native-combat.json" } };
    const input = append(times, 1, "SCALAR");
    for (const [bone, track] of tracks) {
      for (const [kind, values, width, type] of [["translation", track.position, 3, "VEC3"], ["rotation", track.rotation, 4, "VEC4"]]) {
        const sampler = animation.samplers.length;
        animation.samplers.push({ input, output: append(values, width, type), interpolation: "LINEAR" });
        animation.channels.push({ sampler, target: { node: nodes.get(bone).index, path: kind } });
      }
    }
    gltf.animations = gltf.animations.filter(a => a.name !== name);
    gltf.animations.push(animation);
  }
  gltf.buffers[0].byteLength = data.length;
  let json = Buffer.from(JSON.stringify(gltf));
  json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
  data = Buffer.concat([data, Buffer.alloc((4 - data.length % 4) % 4)]);
  const header = Buffer.alloc(20), binHeader = Buffer.alloc(8);
  header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + json.length + data.length, 8);
  header.writeUInt32LE(json.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
  binHeader.writeUInt32LE(data.length, 0); binHeader.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(path.join(root, "godot/assets/bender-combat.glb"), Buffer.concat([header, json, binHeader, data]));
  console.log("Native combat asset built with verified-length arm/leg chains and ten clips.");
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
