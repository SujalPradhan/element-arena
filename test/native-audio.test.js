import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
function validateWav(bytes) {
  assert(bytes.length > 44);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
  assert.equal(bytes.readUInt16LE(22), 1);
  assert.equal(bytes.readUInt32LE(24), 22050);
  assert.equal(bytes.readUInt16LE(34), 16);
  let energy = 0, peak = 0;
  for (let i = 44; i < bytes.length; i += 2) {
    const sample = bytes.readInt16LE(i) / 32768;
    energy += sample * sample;
    peak = Math.max(peak, Math.abs(sample));
  }
  assert(peak < 0.81 && peak > 0.05);
  assert(Math.sqrt(energy / ((bytes.length - 44) / 2)) > 0.005);
}
test("native effect audio is valid, non-silent mono PCM with headroom", () => {
  for (const name of ["air", "water", "earth", "fire", "lightning", "hit"]) {
    const bytes = fs.readFileSync(new URL(`../godot/assets/audio/${name}.wav`, import.meta.url));
    validateWav(bytes);
    const silence = Buffer.from(bytes);
    silence.fill(0, 44);
    assert.throws(() => validateWav(silence));
  }
  assert.throws(() => validateWav(Buffer.from("not a WAV")));
});
