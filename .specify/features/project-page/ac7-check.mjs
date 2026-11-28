// S21 AC7 under ruling C1: `/` and `/projects` markup equals the pre-S21 export once the shared
// stylesheet name and the Item A link changes are normalised; sitemap has 5 <loc>; OG files unchanged.
// Both exports must be built with the fixed build id (cross-project/build-fixed.sh).
// usage: node ac7-check.mjs <baseOut> <headOut>
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const [, , base, head] = process.argv;
if (!base || !head) {
  console.error('usage: node ac7-check.mjs <baseOut> <headOut>');
  process.exit(2);
}
const normalise = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/\/_next\/static\/chunks\/[A-Za-z0-9_-]+\.css/g, 'SHARED.css')
    .replaceAll(' target="_blank" rel="noopener noreferrer"', '')
    .replaceAll('<span class="sr-only"> (opens in a new tab)</span>', '')
    .replace(/ aria-label="(GitHub|LinkedIn)"/g, '')
    .replace(/<span class="sr-only">(GitHub|LinkedIn)<\/span>/g, '');
const hashes = (root) =>
  Object.fromEntries(
    readdirSync(join(root, 'og'), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => {
        const path = join(entry.parentPath, entry.name);
        return [path.slice(root.length), createHash('sha256').update(readFileSync(path)).digest('hex')];
      }),
  );
let ok = true;
for (const file of ['index.html', 'projects.html']) {
  const same = normalise(readFileSync(join(base, file), 'utf8')) === normalise(readFileSync(join(head, file), 'utf8'));
  console.log(`${file}: ${same ? 'identical' : 'DIFFERS'} after C1 + Item A normalisation`);
  ok &&= same;
}
const locs = (readFileSync(join(head, 'sitemap.xml'), 'utf8').match(/<loc>/g) ?? []).length;
console.log(`sitemap <loc>: ${locs}`);
const a = hashes(base);
const b = hashes(head);
const ogSame = JSON.stringify(a) === JSON.stringify(b);
console.log(`og files: ${Object.keys(b).length}, ${ogSame ? 'hashes unchanged' : 'HASHES DIFFER'}`);
ok &&= locs === 5 && ogSame;
console.log(ok ? 'AC7-OK' : 'AC7-FAIL');
process.exit(ok ? 0 : 6);
