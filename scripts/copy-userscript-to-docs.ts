import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const src = 'dist/retube.user.js';
const dst = 'docs/public/retube.user.js';

if (!existsSync(src)) {
  console.error(`Missing ${src}. Run "bun run build" first.`);
  process.exit(1);
}

mkdirSync(dirname(dst), { recursive: true });
copyFileSync(src, dst);
console.log(`Copied ${src} to ${dst}`);
