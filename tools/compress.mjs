import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { brotliCompressSync, gzipSync, constants } from "node:zlib";
function visit(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) visit(file);
    else if (/\.(js|css|html|json|glb|svg)$/.test(file)) {
      const bytes = readFileSync(file);
      if (bytes.length < 512) continue;
      writeFileSync(
        file + ".br",
        brotliCompressSync(bytes, {
          params: { [constants.BROTLI_PARAM_QUALITY]: 9 },
        }),
      );
      writeFileSync(file + ".gz", gzipSync(bytes, { level: 9 }));
    }
  }
}
visit("dist");
