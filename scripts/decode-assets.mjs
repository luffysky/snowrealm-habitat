// Assets are stored as base64 text (assets-b64/) because the current push
// route only accepts UTF-8 files. This restores the real binaries into
// public/assets/ before dev/build. Remove once binaries can be pushed
// directly: commit public/assets, delete assets-b64 and this script.
import { mkdirSync, readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "assets-b64");
const dst = join(root, "public", "assets");
let count = 0;

function walk(dir, rel) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      walk(p, join(rel, name));
    } else if (name.endsWith(".b64")) {
      // assets-b64/app/** and assets-b64/public/** restore to those roots
      // (favicon / PWA icons); everything else is public/assets art.
      const relPath = join(rel, name.slice(0, -4));
      const out =
        relPath.startsWith("app/") || relPath.startsWith("public/")
          ? join(root, relPath)
          : join(dst, relPath);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, Buffer.from(readFileSync(p, "utf8"), "base64"));
      count++;
    }
  }
}

walk(src, "");
console.log(`decode-assets: restored ${count} files to public/assets`);
