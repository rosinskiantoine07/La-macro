// Copie l'app web (racine du dépôt) dans ios-app/www, le dossier que Capacitor embarque dans l'app iOS.
// Le service worker n'est pas copié : dans l'app, les fichiers sont déjà sur le téléphone.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const out = join(root, 'ios-app', 'www');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
// Tous les fichiers web de la racine (sauf le service worker) : un nouveau fichier est embarqué sans toucher à ce script
const files = readdirSync(root).filter(f => (/\.(js|html|css|webmanifest)$/.test(f)) && f !== 'sw.js');
for (const f of files) cpSync(join(root, f), join(out, f));
for (const d of ['fonts', 'icons', 'vendor', 'anims', 'cours']) cpSync(join(root, d), join(out, d), { recursive: true });
// garde-fou : tout ce qu'index.html charge doit être dans l'app, sinon on arrête ici plutôt que d'avoir un écran vide sur le téléphone
for (const [, f] of readFileSync(join(out, 'index.html'), 'utf8').matchAll(/(?:src|href)="([^"?#:]+)[^"]*"/g)) {
  if (!existsSync(join(out, f))) throw new Error('Fichier manquant dans www : ' + f);
}
// marqueur lu par native.js / app.js : on tourne dans l'app iOS
const idx = join(out, 'index.html');
writeFileSync(idx, readFileSync(idx, 'utf8').replace('<html lang="fr">', '<html lang="fr" data-native="ios">'));
console.log('www prêt :', files.length, 'fichiers + fonts/ + icons/ + vendor/ + anims/ + cours/');
