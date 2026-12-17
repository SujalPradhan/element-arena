import { readFileSync } from "node:fs";
import { Vector3 } from "three";
export function humanReference() {
  const vertices = [], groups = new Map();
  let group = "";
  for (const line of readFileSync(new URL("../assets/sculta/makehuman-base.obj", import.meta.url), "utf8").split("\n")) {
    if (line.startsWith("v ")) vertices.push(new Vector3(...line.slice(2).trim().split(/\s+/).map(Number)));
    if (line.startsWith("g ")) { group = line.slice(2); if (!groups.has(group)) groups.set(group, []); }
    if (line.startsWith("f ")) groups.get(group).push(line.slice(2).trim().split(/\s+/).map(v => Number(v.split("/")[0]) - 1));
  }
  const center = name => {
    const indices = [...new Set(groups.get(name).flat())];
    return indices.reduce((sum, i) => sum.add(vertices[i]), new Vector3()).divideScalar(indices.length);
  };
  const body = groups.get("body");
  const mesh = transform => {
    const indices = [...new Set(body.flat())].sort((a, b) => a - b), lookup = new Map(indices.map((v, i) => [v, i + 1]));
    return new TextEncoder().encode(indices.map(i => `v ${transform(vertices[i].clone()).toArray().join(" ")}`).concat(body.map(face => `f ${face.map(i => lookup.get(i)).join(" ")}`)).join("\n"));
  };
  const wrist = center("joint-l-hand"), longitudinal = center("joint-l-finger-3-1").sub(wrist).normalize();
  const width = center("joint-l-finger-2-1").sub(center("joint-l-finger-5-1"));
  width.addScaledVector(longitudinal, -width.dot(longitudinal)).normalize();
  const normal = longitudinal.clone().cross(width).normalize();
  return {
    "human-body.obj": mesh(p => new Vector3(p.z * 0.1, p.x * 0.1, p.y * 0.1 + 0.84488)),
    "human-hand.obj": mesh(p => { p.sub(wrist).multiplyScalar(0.1); return new Vector3(p.dot(width), p.dot(normal), p.dot(longitudinal)); })
  };
}
