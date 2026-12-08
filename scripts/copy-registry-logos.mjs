// Copies the logos of the registry package into public/, at their registry paths
// (chains/<chain>/logo.svg, deployments/warp_routes/<symbol>/logo.svg), so that the site
// serves them itself. Run before `next dev` and `next build`; the copies are not committed.
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGE_EXTENSIONS = ['.svg', '.png', '.jpg', '.jpeg', '.webp'];
// The registry's directories that hold logos; public/ has each of them whole
const LOGO_DIRECTORIES = ['chains', 'deployments'];

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const require = createRequire(import.meta.url);
const registryDist = path.dirname(require.resolve('@humanode-hyperlane/registry'));

let copied = 0;
for (const directory of LOGO_DIRECTORIES) {
  const from = path.join(registryDist, directory);
  const to = path.join(root, 'public', directory);
  rmSync(to, { recursive: true, force: true });
  if (!existsSync(from)) continue;
  for (const entry of readdirSync(from, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !IMAGE_EXTENSIONS.includes(path.extname(entry.name).toLowerCase()))
      continue;
    const file = path.join(entry.parentPath, entry.name);
    cpSync(file, path.join(to, path.relative(from, file)));
    copied += 1;
  }
}
if (!copied) throw new Error(`No logos found in the registry package at ${registryDist}`);
console.log(`Copied ${copied} logos from the registry package into public/`);
