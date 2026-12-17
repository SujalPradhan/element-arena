import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const binary = process.env.BONEDRY_BIN ?? "bonedry";
const result = spawnSync(
  binary,
  [
    "eval",
    "--strict",
    path.join(root, "assets/animation/bender.bd"),
    "--out",
    path.join(root, "public/models/bender.glb"),
  ],
  { stdio: "inherit" },
);
if (result.error)
  throw new Error(
    "Set BONEDRY_BIN to a checksum-verified BoneDry v0.2.0 executable.",
  );
process.exit(result.status ?? 1);
