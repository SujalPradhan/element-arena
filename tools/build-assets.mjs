import { loadSculta } from "sculta-3d";
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { humanReference } from "./human-reference.mjs";
const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.join(root, "assets/sculta"),
  target = path.join(root, "public/models");
mkdirSync(target, { recursive: true });
const references = humanReference();
const engine = await loadSculta(),
  assets = [];
for (const file of readdirSync(source).filter((f) => f.endsWith(".sculta"))) {
  const session = engine.createSession();
  try {
    for (const [name, bytes] of Object.entries(references)) session.insertAsset(name, bytes);
    const code = readFileSync(path.join(source, file), "utf8"),
      obs = session.eval(code, { strict: true });
    if (!obs.ok) throw new Error(obs.text);
    for (const part of Object.keys(obs.parts ?? {})) {
      const uv = session.eval(`${part} = ${part} | unwrap()`, { strict: true });
      if (!uv.ok) throw new Error(uv.text);
      if (file.startsWith("native-")) {
        const smooth = session.eval(`${part} = ${part} | smooth(angle=75)`, { strict: true });
        if (!smooth.ok) throw new Error(smooth.text);
      }
    }
    const bytes = session.exportSceneBytes("glb"),
      name = file.replace(".sculta", ".glb");
    writeFileSync(path.join(target, name), bytes);
    assets.push({
      file: name,
      source: `assets/sculta/${file}`,
      bytes: bytes.byteLength,
      sha256: createHash("sha256").update(bytes).digest("hex"),
      parts: Object.keys(obs.parts ?? {}),
      strict: true,
    });
    console.log(`${name}: ${bytes.byteLength} bytes`);
  } finally {
    session.free();
  }
}
writeFileSync(
  path.join(target, "manifest.json"),
  JSON.stringify(
    {
      generator: "sculta-3d 0.4.7",
      units: "metres",
      exportAxes: "Y-up",
      references: [{ file: "assets/sculta/makehuman-base.obj", sha256: "8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c", source: "https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj", license: "CC0-1.0", licenseFile: "assets/sculta/MAKEHUMAN-CC0.txt" }],
      assets,
    },
    null,
    2,
  ) + "\n",
);
