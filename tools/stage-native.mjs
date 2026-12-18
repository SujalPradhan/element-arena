import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const target = new URL("../public/downloads/", import.meta.url);
await mkdir(target, { recursive: true });
const report = { build: "0.6.0-preview", engine: "4.8.stable.official.6b1d9928d", kind: "Android debug-signed arm64 APK and unsigned Apple Silicon Mac preview; no physical-phone installation verified.", artifacts: {} };
for (const name of ["element-arena-android.apk", "element-arena-macos.zip", "godot-motion-0.6.mp4", "godot-character-comparison-0.6.png", "godot-character-detail-0.6.png"]) {
  const source = new URL((name.endsWith(".mp4") || name.endsWith(".png")) ? `../docs/evidence/${name}` : `../godot/builds/${name}`, import.meta.url);
  const bytes = await readFile(source);
  const signature = name.endsWith(".png") ? bytes.subarray(1, 4).toString() === "PNG"
    : name.endsWith(".mp4") ? bytes.subarray(4, 8).toString() === "ftyp" : bytes.subarray(0, 2).toString() === "PK";
  assert(bytes.length > (name.endsWith(".png") ? 10000 : 1000000) && signature, `Missing or invalid preview artifact: ${name}`);
  await copyFile(source, new URL(name, target));
  report.artifacts[name] = { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
}
await copyFile(new URL("../docs/evidence/godot-explore.png", import.meta.url), new URL("godot-explore.png", target));
const licenses = await Promise.all(["../LICENSE", "../godot/GODOT-LICENSE.txt", "../godot/MAKEHUMAN-CC0.txt", "../godot/ARA-LICENSE.txt"].map((path) => readFile(new URL(path, import.meta.url), "utf8")));
await writeFile(new URL("THIRD-PARTY-NOTICES.txt", target), licenses.join(""));
const metadata = JSON.stringify(report, null, 2) + "\n";
await writeFile(new URL("build.json", target), metadata);
await writeFile(new URL("../docs/evidence/godot-build.json", import.meta.url), metadata);
console.log(metadata);
