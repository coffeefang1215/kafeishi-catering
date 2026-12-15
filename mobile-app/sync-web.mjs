import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_SRC = path.resolve(__dirname, '..', 'admin');
const ASSETS_SRC = path.resolve(__dirname, '..', 'src', 'assets');
const WWW_DIR = path.join(__dirname, 'www');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

fs.rmSync(WWW_DIR, { recursive: true, force: true });
fs.mkdirSync(WWW_DIR, { recursive: true });

copyDir(ADMIN_SRC, path.join(WWW_DIR, 'admin'));
fs.copyFileSync(path.join(ADMIN_SRC, 'index.html'), path.join(WWW_DIR, 'index.html'));

if (fs.existsSync(ASSETS_SRC)) {
  copyDir(ASSETS_SRC, path.join(WWW_DIR, 'assets'));
}

console.log('[sync-web] Synced admin + assets into', WWW_DIR);
