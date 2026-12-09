// Copie l'app web (racine du dépôt) dans ios-app/www, le dossier que Capacitor embarque dans l'app iOS.
// Le service worker n'est pas copié : dans l'app, les fichiers sont déjà sur le téléphone.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = join(root, 'ios-app', 'www');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const files = ['index.html', 'style.css', 'app.js', 'macros.js', 'drive.js', 'figures.js', 'muscu.js', 'native.js', 'premium.js', 'manifest.webmanifest', 'confidentialite.html', 'conditions.html'];
for (const f of files) { try { cpSync(join(root, f), join(out, f)); } catch (e) { if (e.code !== 'ENOENT') throw e; } }
for (const d of ['fonts', 'icons']) cpSync(join(root, d), join(out, d), { recursive: true });
// marqueur lu par native.js / app.js : on tourne dans l'app iOS
const idx = join(out, 'index.html');
writeFileSync(idx, readFileSync(idx, 'utf8').replace('<html lang="fr">', '<html lang="fr" data-native="ios">'));
console.log('www prêt :', files.length, 'fichiers + fonts/ + icons/');
