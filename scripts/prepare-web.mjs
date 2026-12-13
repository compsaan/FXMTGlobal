// Copies the existing platform files into www/ for Capacitor.
// The platform itself stays at the repo root (GitHub Pages) unchanged;
// www/ is generated at build time and gitignored, so the large
// index.html is not duplicated in git.
import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const www = join(root, "www");
const files = [
  "index.html",
  "manifest.webmanifest",
  "sw.js",
  "fxmt-192.png",
  "fxmt-512.png",
  "platform-version.json",
];

await rm(www, { recursive: true, force: true });
await mkdir(www, { recursive: true });
for (const file of files) {
  await cp(join(root, file), join(www, file));
  console.log(`copied ${file}`);
}
