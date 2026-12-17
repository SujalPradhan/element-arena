import { copyFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const names = ["pillar", "gateway", "island", "brazier", "boulder", "earth-wall", "ice-lance", "bender-costume", "native-outfit", "native-anatomy", "bender"];
for (const name of names) {
  const source = new URL(`../public/models/${name}.glb`, import.meta.url);
  const target = new URL(`../godot/assets/${name}.glb`, import.meta.url);
  await copyFile(source, target);
  const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
  assert.equal(hash(await readFile(source)), hash(await readFile(target)));
  console.log(`${name}: identical source and Godot asset`);
}
