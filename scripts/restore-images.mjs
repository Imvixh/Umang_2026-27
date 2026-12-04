// Restore the site's images after `git pull`.
//
// WHY: the images under public/ are binary files, and Muse's GitHub push
// can only send text. So the images travel as text (.b64) files inside
// image-pack/. Run this ONCE after pulling:
//
//     node scripts/restore-images.mjs
//
// It decodes every packed file back into public/ (original bytes, original
// names) and then deletes the image-pack folder. Safe to run again — if
// there is nothing packed, it simply says so.

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const packDir = join(root, "image-pack");
const publicDir = join(root, "public");

if (!existsSync(packDir)) {
  console.log("image-pack/ not found — images already restored, nothing to do.");
  process.exit(0);
}

let count = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      walk(p);
    } else if (name.endsWith(".b64")) {
      const rel = relative(packDir, p).slice(0, -".b64".length);
      const out = join(publicDir, rel);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, Buffer.from(readFileSync(p, "utf8").trim(), "base64"));
      count++;
    }
  }
}
walk(packDir);
rmSync(packDir, { recursive: true, force: true });
console.log(`Restored ${count} images into public/. Refresh the site — images will load now.`);
