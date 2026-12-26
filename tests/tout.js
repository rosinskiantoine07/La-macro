/* Lance tous les fichiers de tests, 3 à la fois, et résume. Lancer : node tests/tout.js
   Seulement certains : node tests/tout.js securite serveur */
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const choix = process.argv.slice(2), L = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && f !== 'tout.js' && (!choix.length || choix.includes(f.slice(0, -3)))).sort((a, b) => (b === 'run.js') - (a === 'run.js'));
const rates = []; let n = 0;
const un = f => new Promise(fin => { const t = Date.now(), p = spawn(process.execPath, [path.join(__dirname, f)], { cwd: path.dirname(__dirname) }); let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d);
 p.on('close', c => { n += (o.match(/^ +ok /gm) || []).length; console.log(`${c ? 'ÉCHEC' : 'ok   '}  ${f}  (${Math.round((Date.now() - t) / 1000)} s)`); if (c) { rates.push(f); console.log((o.match(/^.*ÉCHEC.*$/gm) || [o.slice(-1500)]).join('\n')); } fin(); }); });
(async () => { const q = [...L]; await Promise.all([1, 2, 3].map(async () => { while (q.length) await un(q.shift()); })); console.log(`\n${L.length - rates.length} fichiers sur ${L.length} passent, ${n} vérifications.` + (rates.length ? ` À reprendre : ${rates.join(', ')}` : '')); process.exit(rates.length ? 1 : 0); })();
