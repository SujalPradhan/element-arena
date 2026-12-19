import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
const origin = process.argv[2]?.replace(/\/$/, "");
const mediaOnly = process.argv.includes("--media-only");
const reportPath = process.argv.slice(3).find(value => value !== "--media-only");
assert(origin, "Usage: node tools/verify-downloads.mjs https://SERVICE_URL [report.json] [--media-only]");
const request = (path) => fetch(origin + path, { signal: AbortSignal.timeout(120000) });
const expected = JSON.parse(await readFile(new URL("../public/downloads/build.json", import.meta.url)));
const health = await (await request("/health")).json();
assert.equal(health.status, "ok");
const page = await request("/native.html");
assert.equal(page.status, 200);
assert.match(page.headers.get("content-type"), /text\/html/);
const pageText = await page.text();
assert.match(pageText, /Watch the graphics preview/);
assert(pageText.includes(`GODOT ${expected.build.split(".").slice(0, 2).join(".")} GRAPHICS PREVIEW`));
assert(pageText.includes("godot-motion-0.7.mp4"));
assert.equal((await request("/downloads/not-a-game.apk")).status, 404);
const actual = await (await request("/downloads/build.json")).json();
assert.deepEqual(actual, expected);
const artifacts = {};
for (const [name, info] of Object.entries(expected.artifacts)) {
  if (mediaOnly && !/\.(mp4|png)$/.test(name)) continue;
  const response = await request(`/downloads/${name}`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), name.endsWith(".apk") ? "application/vnd.android.package-archive" : name.endsWith(".mp4") ? "video/mp4" : name.endsWith(".png") ? "image/png" : "application/zip");
  const hash = createHash("sha256");
  let bytes = 0;
  for await (const part of response.body) {
    hash.update(part);
    bytes += part.length;
  }
  const sha256 = hash.digest("hex");
  assert.equal(bytes, info.bytes);
  assert.equal(sha256, info.sha256);
  artifacts[name] = { bytes, sha256, contentType: response.headers.get("content-type") };
}
const report = { checkedAt: new Date().toISOString(), kind: mediaOnly ? "Public graphics media full-file hashes only. APK and Mac downloads are excluded. Not physical-device or browser UI testing." : "Public HTTP download and SHA-256 checks against the locally verified native packages. Not Android installation or browser UI testing.", origin, revision: health.revision, missingApkRejected: true, artifacts, result: "passed" };
if (reportPath) await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
