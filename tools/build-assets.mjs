import { loadSculta } from "sculta-3d";
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.join(root, "assets/sculta"),
  target = path.join(root, "public/models");
mkdirSync(target, { recursive: true });
const engine = await loadSculta(),
  assets = [];
for (const file of readdirSync(source).filter((f) => f.endsWith(".sculta"))) {
  const session = engine.createSession();
  try {
    const code = readFileSync(path.join(source, file), "utf8"),
      obs = session.eval(code, { strict: true });
    if (!obs.ok) throw new Error(obs.text);
    for (const part of Object.keys(obs.parts ?? {}))
      session.eval(`${part} = ${part} | unwrap()`, { strict: true });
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
      assets,
    },
    null,
    2,
  ) + "\n",
);
