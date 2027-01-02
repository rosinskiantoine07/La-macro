/* Droits du serveur : installe server/supabase/*.sql dans une base PostgreSQL locale jetable, puis rejoue des attaques.
   Aucune connexion à la vraie base. Lancer : node tests/serveur.js   (il faut PostgreSQL 14 ou plus : apt install postgresql)
   Tester la migration sur une ancienne version : SQL_BASE=<dossier des anciens .sql> SQL_MIGRATION=<fichier.sql> node tests/serveur.js */
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync, spawnSync } = require('child_process');
let ok = 0, ko = 0; const check = (nom, vrai, info = '') => { if (vrai) { ok++; console.log('  ok  ' + nom); } else { ko++; console.log('  ÉCHEC  ' + nom + (info ? ' : ' + info : '')); } };
const DIR = process.env.SQL_BASE || path.resolve(__dirname, '../server/supabase');
const ORDRE = ['schema', 'membres', 'coach_limites', 'coach_messages', 'coach_rdv', 'notifications', 'coach_resa', 'coach_fiches', 'annuaire', 'recettes_publiques', 'suivre_seances', 'profil_prive', 'avis', 'essai', 'repas_photo', 'toqui', 'mesure', 'acces', 'filtre'];
/* Fonctions appelables sans compte, voulues : aperçu d'un partage (type, prénom, titre). Tout ajout ici doit être décidé. */
const PUBLIQUES = ['tf_share_peek(text)', 'tf_acces_verif(text)'];

const vers = fs.existsSync('/usr/lib/postgresql') ? fs.readdirSync('/usr/lib/postgresql').sort((a, b) => b - a) : [];
const BIN = vers.length ? `/usr/lib/postgresql/${vers[0]}/bin/` : '';
if (spawnSync(BIN + 'initdb', ['--version']).status !== 0) { console.log('ÉCHEC  PostgreSQL est introuvable : ce test est obligatoire avant de publier.'); process.exit(1); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tfpg-')), root = process.getuid?.() === 0;
if (root) execFileSync('chown', ['postgres', tmp]);
const pg = (cmd, args) => execFileSync(root ? 'su' : BIN + cmd, root ? ['postgres', '-s', '/bin/sh', '-c', [BIN + cmd, ...args].map(x => `'${x}'`).join(' ')] : args, { stdio: 'ignore', cwd: tmp });
const run = (sql, db = 'postgres') => { const r = spawnSync(BIN + 'psql', ['-h', tmp, '-U', 'postgres', '-d', db, '-qAtX', '-v', 'ON_ERROR_STOP=1'], { input: sql, encoding: 'utf8' }); return { ok: r.status === 0, out: r.stdout.trim(), err: r.stderr.trim() }; };
const admin = sql => { const r = run(sql); if (!r.ok) throw new Error(r.err); return r.out; };
/* Exécute comme le ferait l'app : connecté avec ce compte (ou sans compte si uid est vide) */
const comme = (uid, sql) => run(`set role ${uid ? 'authenticated' : 'anon'}; select set_config('request.jwt.claim.sub', '${uid || ''}', false) \\g /dev/null\n${sql}`);
const U = n => `00000000-0000-0000-0000-0000000000${String(n).padStart(2, '0')}`;
const lignes = s => admin(s).split('\n').filter(Boolean);

try {
 pg('initdb', ['-D', tmp + '/d', '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--locale=C']);
 pg('pg_ctl', ['-D', tmp + '/d', '-w', '-o', `-k ${tmp} -c listen_addresses=`, '-l', tmp + '/log', 'start']);
 // comme Supabase : tout nouvel objet est ouvert par défaut à anon et authenticated, donc un « revoke » oublié se voit
 admin(`create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; create table auth.users(id uuid primary key default gen_random_uuid(), email text, raw_user_meta_data jsonb, email_confirmed_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
 const connus = fs.readdirSync(DIR).filter(f => f.endsWith('.sql')).map(f => f.slice(0, -4));
 check('chaque fichier SQL est testé', connus.every(f => ORDRE.includes(f)), connus.filter(f => !ORDRE.includes(f)).join(', '));
 for (const f of ORDRE.filter(f => connus.includes(f))) {
  const sql = fs.readFileSync(path.join(DIR, f + '.sql'), 'utf8').replace(/^create extension.*$/gm, '').replace(/^select cron\.schedule[\s\S]*?\$cron\$\);/m, '');
  const r = run(sql); check(`${f}.sql s’installe`, r.ok, r.err.split('\n').slice(0, 2).join(' '));
 }
 // chaque migration doit aussi passer sur une base qui contient déjà des données, même mauvaises (dans une copie, pour ne rien masquer ici)
 const mig = process.env.SQL_MIGRATION || (!process.env.SQL_BASE && path.join(DIR, 'migrations/2026-12-26-corrections.sql'));
 if (mig) {
  admin('create database copie template postgres');
  const r = run(`alter table tf_pub drop constraint if exists tf_pub_photo_jpeg; insert into auth.users(id) values ('${U(90)}');
   insert into tf_pub(auteur, nom, data, photo) values ('${U(90)}', 'Vide', '{}', ''), ('${U(90)}', 'Piégée', '{}', 'data:image/jpeg;base64,/9j/4AAQ" onerror="x'), ('${U(90)}', 'Vraie', '{}', 'data:image/jpeg;base64,/9j/4AAQ');
   ${fs.readFileSync(mig, 'utf8')}
   select count(*) || '/' || count(photo) from tf_pub;`, 'copie');
  check('la migration passe sur des données déjà mauvaises et garde les recettes', r.ok && r.out.split('\n').pop() === '3/1', r.err || r.out);
 }
 if (process.env.SQL_MIGRATION) for (const n of [1, 2]) { const r = run(fs.readFileSync(process.env.SQL_MIGRATION, 'utf8')); check(`la migration passe (fois ${n})`, r.ok, r.err); }

 { // Accès sur invitation : testé dans une copie, pour laisser les inscriptions libres ailleurs
  admin('create database acces template postgres');
  const id = n => 'ac000000-0000-4000-8000-' + String(n).padStart(12, '0'), nouveau = (n, code) => run(`insert into auth.users(id, email, raw_user_meta_data) values ('${id(n)}', 'a${n}@exemple.fr', ${code ? `'{"tf_code":"${code}"}'` : 'null'});`, 'acces');
  check('sans code actif, les inscriptions restent libres', nouveau(1).ok);
  check('un code avec tiret ne peut pas être enregistré', !run(`insert into tf_acces(code) values ('TEST-2026');`, 'acces').ok);
  run(`insert into tf_acces(code, max) values ('TEST2026', 3);`, 'acces');
  check('sans code ou avec un faux code, pas de compte', !nouveau(2).ok && !nouveau(2, 'FAUX').ok);
  check('le code (avec tiret, minuscules) ouvre un compte', nouveau(2, 'test-2026').ok && nouveau(3, 'TEST2026').ok);
  run(`insert into tf_foyers(id) values ('${id(90)}'); insert into tf_invitations(code, foyer_id, created_by) values ('FOYER12345', '${id(90)}', '${id(2)}');`, 'acces');
  check('une invitation de foyer ouvre un compte sans code de test', nouveau(4, 'FOYER-12345').ok);
  check('toutes les places sont communes : au-delà, ni code ni invitation', !nouveau(5, 'TEST2026').ok && !nouveau(5, 'FOYER12345').ok);
  run(`delete from auth.users where id = '${id(3)}';`, 'acces');
  check('un compte supprimé rend sa place', nouveau(5, 'TEST2026').ok && !nouveau(6, 'TEST2026').ok);
  run(`update tf_acces_pris set cree = now() - interval '2 days';`, 'acces');
  check('un compte jamais confirmé libère sa place après 24 h', nouveau(6, 'TEST2026').ok);
  const anon = run(`set role anon; select * from tf_acces;`, 'acces');
  check('les codes ne sont pas lisibles', !anon.ok);
 }

 { // Filtre des insultes : même liste que l'app, appliqué par le serveur
  const liste = s => s.match(/\(\^\|\[\^a-z0-9-\]\).*\(\?!\[a-z0-9-\]\)/)[0];
  check('le serveur et l’app ont la même liste d’insultes', liste(fs.readFileSync(path.join(DIR, 'filtre.sql'), 'utf8')) === liste(fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8')));
  admin('create database filtre template postgres');
  const v = sql => run(sql, 'filtre'), u = 'f1000000-0000-4000-8000-000000000001', propre = t => v(`select tf_propre($x$${t}$x$)`).out === 't';
  check('insulte refusée, même avec accents, majuscules ou à la ligne', !propre('Gros CONNARD') && !propre('espèce\nd’enculé') && !propre('Pédé'));
  check('les mots de cuisine passent', propre('Pique-nique, pain bâtard, poulet con carne, cul de poule, concombre'));
  v(`insert into auth.users(id) values ('${u}')`);
  const pub = (nom, data) => v(`insert into tf_pub(auteur, nom, data) values ('${u}', '${nom}', '${data}')`);
  check('une recette propre est publiée', pub('Gratin', '{"ing":{"Pommes de terre":200},"etapes":["Couper"]}').ok);
  check('insulte dans une étape ou un nom d’ingrédient : refusée', [pub('Gratin', '{"etapes":["bande de connards"]}'), pub('Gratin', '{"ing":{"salope":1}}')].every(r => !r.ok && /contenu_refuse/.test(r.err)));
  check('un profil ou un avis insultant est refusé', !v(`insert into tf_prof(user_id, pseudo) values ('${u}', 'connard75')  ; insert into tf_prof(user_id, pseudo, bio) values ('${u}', 'Julie', 'va te faire enculer')`).ok && !v(`insert into tf_avis(plat, user_id, nom, etoiles, diff, texte) values ('x', '${u}', 'Julie', 5, 1, 'fuck')`).ok);
  check('les compteurs d’une recette restent modifiables', v(`update tf_pub set n_ajouts = n_ajouts + 1`).ok);
 }

 console.log('Règles valables pour toutes les tables et fonctions');
 let l = lignes(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity`);
 check('toutes les tables sont fermées (RLS)', !l.length, l.join(', '));
 l = lignes(`select distinct c.relname || ' (' || r || ')' from pg_class c, unnest(array['anon', 'authenticated']) r, unnest(array['select', 'insert', 'update', 'delete']) p where relnamespace = 'public'::regnamespace and relkind in ('r', 'p', 'v', 'm') and has_table_privilege(r, c.oid, p)`);
 check('aucune table lisible ou modifiable directement', !l.length, l.join(', '));
 l = lignes(`select p.oid::regprocedure from pg_proc p where pronamespace = 'public'::regnamespace and prorettype <> 'trigger'::regtype and has_function_privilege('anon', p.oid, 'execute')`).filter(f => !PUBLIQUES.includes(f));
 check('aucune fonction ouverte sans compte, sauf l’aperçu d’un partage', !l.length, l.join(', '));
 l = lignes(`select p.oid::regprocedure from pg_proc p where pronamespace = 'public'::regnamespace and prosecdef and not coalesce(proconfig::text, '') like '%search_path%'`);
 check('chaque fonction privilégiée fixe son search_path', !l.length, l.join(', '));
 l = lignes(`select p.oid::regprocedure from pg_proc p where pronamespace = 'public'::regnamespace and prosecdef and prorettype <> 'trigger'::regtype and has_function_privilege('authenticated', p.oid, 'execute') and prosrc !~ 'auth\\.uid\\(\\)|tf_is_member|tf_coach_role'`).filter(f => !PUBLIQUES.includes(f));
 check('chaque fonction appelable vérifie qui appelle', !l.length, l.join(', '));
 l = lignes(`select conrelid::regclass || '.' || conname from pg_constraint where contype = 'f' and connamespace = 'public'::regnamespace and confdeltype not in ('c', 'n')`);
 check('aucun lien entre tables ne peut bloquer une suppression de compte', !l.length, l.join(', '));

 console.log('Coach et élève');
 const [coach, eleve, tiers, chef, invite] = [1, 2, 3, 4, 5].map(U);
 admin([1, 2, 3, 4, 5].map(n => `insert into auth.users(id, email) values ('${U(n)}', 'u${n}@exemple.fr');`).join('\n'));
 const [lien, l2] = [1, 2].map(n => admin(`insert into tf_coach_liens(code, coach, coach_nom, eleve, eleve_nom, joined_at) values ('TESTCODE${n}', '${coach}', 'Coach', '${eleve}', 'Élève', now()) returning id`));
 const msgs = uid => comme(uid, `select tf_coach_msg_liste('${lien}')`);
 comme(eleve, `select tf_coach_chat_ok('${lien}')`);
 const jpg = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
 const env = comme(eleve, `select tf_coach_msg_envoyer('${lien}', 'privé', '${jpg}')`);
 check('l’élève écrit, le coach lit', env.ok && /privé/.test(msgs(coach).out), env.err);
 check('un autre compte ne lit pas les messages', !msgs(tiers).ok);
 check('une photo piégée est refusée dans les messages', !comme(eleve, `select tf_coach_msg_envoyer('${lien}', null, '${jpg}" x="')`).ok);
 comme(coach, `select tf_coach_rdv_save(null, '{"nom":"Élève","lien":"${lien}","jour":"2027-01-05","heure":"10:00"}')`);
 comme(coach, `select tf_coach_rdv_save(null, '{"nom":"Élève","lien":"${l2}","jour":"2027-01-06","heure":"10:00"}')`);
 const rdv = admin(`select id from tf_coach_rdv where lien = '${l2}'`); comme(coach, `select tf_coach_rdv_save('${rdv}', '{"annule":true}')`);
 check('deux rendez-vous en place, dont un annulé', admin(`select count(*) || '/' || count(*) filter (where annule) from tf_coach_rdv`) === '2/1');
 comme(eleve, `select tf_coach_eleve_set('${lien}', '{"quitter":true}')`);
 check('l’élève parti : le coach ne lit plus rien', !msgs(coach).ok);
 for (const v of ['false', '"false"', 'null']) comme(coach, `select tf_coach_lien_set('${lien}', '{"revoque":${v}}')`);
 check('le coach ne peut pas rouvrir son accès', !msgs(coach).ok && admin(`select revoque from tf_coach_liens where id = '${lien}'`) === 't');
 check('ni relire la photo', comme(coach, `select coalesce(tf_coach_msg_photo((select 1)), 'rien')`).out === 'rien');
 comme(coach, `select tf_coach_lien_set('${l2}', '{"nutri":{"kcal":2000}}')`);
 check('le coach règle toujours un élève actif', admin(`select nutri->>'kcal' from tf_coach_liens where id = '${l2}'`) === '2000');

 console.log('Foyer, essai et recettes partagées');
 const foyer = comme(chef, `select tf_create_foyer('{"mxp":{"a":{"name":"Chef"}}}')`).out;
 check('un non-membre ne lit ni ne modifie un foyer', !comme(tiers, `select tf_get('${foyer}')`).ok && !comme(tiers, `select tf_patch('${foyer}', '[{"p":"mxp.a.name","v":"x"}]')`).ok);
 const code = comme(chef, `select tf_invite('${foyer}')`).out;
 check('sans compte, une invitation ne marche pas', !comme('', `select tf_join('${code}')`).ok);
 check('avec un compte et le bon code, on rejoint', comme(invite, `select tf_join('${code}')`).out === foyer);
 check('un simple membre ne peut retirer personne', !comme(invite, `select tf_retirer('${foyer}', '${chef}')`).ok);
 const d1 = comme(chef, 'select tf_essai()'); admin(`update tf_essais set debut = now() - interval '15 days' where user_id = '${chef}'`);
 const d2 = comme(chef, 'select tf_essai()').out; comme(chef, `select tf_create_foyer('{}')`);
 check('l’essai garde sa date de début, même avec un nouveau foyer', d1.ok && d1.out !== d2 && comme(chef, 'select tf_essai()').out === d2, d1.err);
 check('la date d’essai ne se modifie pas directement', !comme(chef, 'update tf_essais set debut = now()').ok && !comme('', 'select tf_essai()').ok);
 const pub = (fn, ph) => comme(eleve, `select ${fn}('Recette', '{"ing":{"riz":100}}', ${ph === null ? 'null' : `'${ph}'`})`);
 for (const fn of ['tf_pub_publier', 'tf_pub_publier2']) {
  check(`${fn} : une vraie photo ou aucune photo passe`, pub(fn, jpg).ok && pub(fn, null).ok);
  const pieges = [jpg + '" style="position:fixed;inset:0', jpg + '"><a href="https://exemple.fr">', 'https://exemple.fr/x.jpg', 'data:image/svg+xml;base64,PHN2Zz4=', jpg + '\n"><b>', ''];
  check(`${fn} : une photo piégée est refusée`, pieges.every(x => !pub(fn, x).ok), pieges.filter(x => pub(fn, x).ok).join(' | '));
 }

 console.log('Mascotte du profil public');
 console.log('Profil privé');
 {
  const [star, fan, autre] = [61, 62, 63].map(U);
  admin([61, 62, 63].map(n => `insert into auth.users(id, email) values ('${U(n)}', 'u${n}@exemple.fr');`).join('\n'));
  comme(star, `select tf_prof_save('star_privee', 'bio', '{"instagram":"star"}')`);
  const pub = comme(star, `select tf_pub_publier2('Plat secret', '{}')`).out.split('\n').pop();
  const sea = comme(star, `select tf_seance_publier('Séance secrète', '{"es":[]}')`).out.split('\n').pop();
  check('en public, tout le monde voit', /Plat secret/.test(comme(fan, `select tf_decouvrir()`).out));
  comme(star, `select tf_prof_prive(true)`);
  const voit = u => [`select tf_decouvrir()`, `select tf_prof_get2('${star}')`, `select tf_prof_get('${star}')`, `select * from tf_pub_liste3('', 'new', 'tout', 40)`, `select * from tf_pub_liste('', 'new', 40)`, `select tf_fil()`].map(q => comme(u, q).out).join(' ');
  check('privé : un inconnu ne voit ni recette, ni séance, ni lien', !/secr|"instagram"/.test(voit(fan)) && /star_privee/.test(comme(fan, `select tf_prof_get2('${star}')`).out), voit(fan));
  check('privé : un inconnu ne peut pas ajouter ni copier', !comme(fan, `select tf_pub_ajouter('${pub}')`).ok && !comme(fan, `select tf_seance_copier('${sea}')`).ok);
  check('demander sans pseudo est refusé', !comme(fan, `select tf_suivre('${star}')`).ok);
  comme(fan, `select tf_prof_save('le_fan')`); comme(fan, `select tf_suivre('${star}')`);
  check('demande en attente : toujours rien', !/secr/.test(voit(fan)) && /"demande": true/.test(comme(fan, `select tf_prof_get2('${star}')`).out));
  check('la personne voit la demande, pas les autres', /le_fan/.test(comme(star, `select tf_abonnes()`).out) && !/le_fan/.test(comme(autre, `select tf_abonnes()`).out));
  comme(autre, `select tf_abonne_repondre('${fan}', true)`);
  check('un tiers ne peut pas accepter à ma place', !/secr/.test(voit(fan)));
  comme(star, `select tf_abonne_repondre('${fan}', true)`);
  check('acceptée : l’abonné voit et ajoute', /Plat secret/.test(voit(fan)) && /Séance secrète/.test(voit(fan)) && comme(fan, `select tf_pub_ajouter('${pub}')`).ok);
  check('le tiers ne voit toujours rien', !/secr/.test(voit(autre)));
  check('je vois toujours mes propres partages', /Plat secret/.test(comme(star, `select tf_prof_get2('${star}')`).out));
  comme(star, `select tf_abonne_repondre('${fan}', false)`);
  check('abonné retiré : ne voit plus', !/secr/.test(voit(fan)));
  comme(fan, `select tf_suivre('${star}')`); comme(star, `select tf_prof_prive(false)`);
  check('retour en public : la demande est acceptée', /le_fan/.test(comme(star, `select tf_abonnes()`).out) && /Plat secret/.test(voit(autre)));
  check('sans compte, rien', !comme('', `select tf_abonnes()`).ok && !comme('', `select tf_prof_prive(true)`).ok);
  check('la règle interne n’est pas appelable', !comme(fan, `select tf_voit('${star}')`).ok);
 }
 comme(invite, `select tf_prof_save('invite_test')`);
 const M = uid => comme(uid, `select tf_prof_mascs(array['${invite}']::uuid[])`).out, set = (uid, ps, v) => comme(uid, `select tf_prof_masc_set('${ps}', '${JSON.stringify(v)}')`);
 const bon = { m: 'avo', fond: '#DCEBE3', acc: 'toque' };
 check('ma mascotte est vue par les autres comptes', set(invite, 'invite_test', bon).ok && /avo/.test(M(tiers)), M(tiers));
 check('une mascotte piégée est refusée', [{ m: 'avo" onload="x', fond: '#DCEBE3' }, { m: 'avo', fond: 'red" x="' }, { m: 'avo', fond: '#DCEBE3', acc: '<b>' }, [1]].every(v => !set(invite, 'invite_test', v).ok));
 set(tiers, 'invite_test', { m: 'coco', fond: '#DCEBE3' }); check('personne ne change la mascotte d’un autre', /avo/.test(M(tiers)));
 comme(tiers, `select tf_bloquer('${invite}')`); check('bloqué : la mascotte n’est plus donnée', M(tiers) === '{}', M(tiers));
 check('sans compte, rien', !comme('', `select tf_prof_mascs(array['${invite}']::uuid[])`).ok);
 check('la migration des mascottes se rejoue sans erreur', run(fs.readFileSync(path.join(DIR, 'migrations/2026-12-27-mascottes.sql'), 'utf8')).ok);

 console.log('Mesure d’usage anonyme');
 const app1 = '11111111-1111-1111-1111-111111111111', app2 = '22222222-2222-2222-2222-222222222222';
 check('sans compte, rien n’est compté', !comme('', `select tf_vu('${app1}')`).ok);
 check('une visite est comptée une fois par jour', comme(invite, `select tf_vu('${app1}')`).ok && comme(invite, `select tf_vu('${app1}')`).ok && admin('select count(*) from tf_usage') === '1');
 check('la table et le bilan sont fermés à l’app', !comme(invite, 'select * from tf_usage').ok && !comme(invite, `insert into tf_usage values ('${app2}', current_date)`).ok && !comme(invite, 'select * from tf_usage_semaines()').ok);
 check('rien ne relie une visite à un compte', admin(`select string_agg(column_name, ',' order by column_name) from information_schema.columns where table_name = 'tf_usage'`) === 'appareil,jour');
 admin(`truncate tf_usage; insert into tf_usage values ('${app1}', '2027-01-05'), ('${app2}', '2027-01-06'), ('${app1}', '2027-01-12'), ('${app1}', '2027-01-13')`);
 const bilan = admin(`select string_agg(semaine || ':' || actifs || '/' || nouveaux || '/' || revenus, ' ' order by semaine) from tf_usage_semaines()`);
 check('le bilan compte ceux qui reviennent la semaine suivante', bilan === '2027-01-04:2/2/0 2027-01-11:1/0/1', bilan);
 admin(`truncate tf_usage; insert into tf_usage select gen_random_uuid(), (now() at time zone 'Europe/Paris')::date from generate_series(1, 2000)`);
 check('au-delà du plafond du jour, rien ne s’ajoute', comme(invite, `select tf_vu('${app1}')`).ok && admin('select count(*) from tf_usage') === '2000');
 check('la migration de la mesure se rejoue sans erreur', run(fs.readFileSync(path.join(DIR, 'migrations/2026-12-28-mesure.sql'), 'utf8')).ok);

{ // Toqui (coach IA) : compteurs fermés aux comptes, limites tenues par le serveur
  const u = U(77); admin(`insert into auth.users(id) values ('${u}')`);
  const d = q => JSON.parse(admin(`select tf_toqui_droit('${u}', '${q}')`));
  check('Toqui : compte hors liste refusé', d('message').raison === 'reserve');
  admin(`insert into tf_ia_acces(user_id) values ('${u}')`);
  check('Toqui : un compte ne peut ni lire les compteurs ni appeler la fonction', !comme(u, 'select * from tf_toqui_usage').ok && !comme(u, `select tf_toqui_droit('${u}', 'etat')`).ok);
  const r = Array.from({ length: 11 }, () => d('message'));
  check('Toqui : 10 messages par jour', r.slice(0, 10).every(x => x.ok) && r[10].raison === 'jour', JSON.stringify(r[10]));
  const g = Array.from({ length: 4 }, () => d('programme'));
  check('Toqui : 3 programmes par mois', g.slice(0, 3).every(x => x.ok) && g[3].raison === 'programmes');
  check('Toqui : un programme raté est rendu', d('rendre_programme').programmes === 1);
  check('Toqui : un message sans réponse est rendu', d('rendre_message').jour === 1);
}

 console.log('Suppression de compte');
 admin(`insert into tf_ia_acces(user_id) values ('${eleve}'); insert into tf_ia_usage(user_id) values ('${eleve}')`);
 comme(eleve, `select tf_create_foyer('{}')`); comme(eleve, `select tf_prof_save('eleve_test')`); comme(eleve, 'select tf_essai()');
 comme(coach, `select tf_coach_dispo_save('${JSON.stringify({ plages: [0, 1, 2, 3, 4, 5, 6].map(j => ({ j, de: '17:00', a: '20:00' })) })}')`);
 const libres = () => +admin(`select count(*) from tf_coach_libres('${coach}')`), avant = libres(), resa = comme(eleve, `select tf_coach_resa('${l2}', ${admin(`select quote_literal(jour) || ',' || quote_literal(heure) from tf_coach_libres('${coach}') limit 1`)})`), pris = libres();
 const sup = comme(eleve, 'select tf_delete_account()');
 check('un élève avec messages, photos, recettes et rendez-vous supprime son compte', sup.ok && admin(`select count(*) from auth.users where id = '${eleve}'`) === '0', sup.err);
 check('ses messages et photos sont effacés, l’agenda du coach reste', admin(`select (select count(*) from tf_coach_msg) || '/' || (select count(*) from tf_coach_rdv where lien is null)`) === '0/3');
 check('sa demande sans réponse ne bloque plus le créneau du coach', resa.ok && pris === avant - 1 && libres() === avant, `${resa.err} ${avant} ${pris} ${libres()}`);
 const agenda = comme(coach, 'select tf_coach_rdv_liste()'); check('le coach ouvre toujours son agenda', agenda.ok && /2027-01-05/.test(agenda.out), agenda.err);
 check('un coach avec élèves et agenda supprime son compte', comme(coach, 'select tf_delete_account()').ok && admin('select count(*) from tf_coach_rdv') === '0');
 check('le responsable d’un foyer partagé aussi, et l’autre membre garde le foyer', comme(chef, 'select tf_delete_account()').ok && comme(invite, `select tf_get('${foyer}')`).ok);
 console.log('Coachs près de chez toi');
 const [ac, ae, at, a3, a4] = [41, 42, 43, 44, 45].map(U);
 admin([41, 42, 43, 44, 45].map(n => `insert into auth.users(id, email) values ('${U(n)}', 'u${n}@exemple.fr');`).join('\n'));
 const fiche = { nom: 'Julie M', carte: '044 24 ED 0001', ville: 'Nantes', lat: 47.22, lon: -1.55, rayon: 15, spec: ['poids', 'pirate'], statut: 'verifie' };
 const enreg = (u, o = {}) => comme(u, `select tf_annuaire_enregistrer('${JSON.stringify({ ...fiche, ...o })}')`);
 const liste = (u, lat = 47.18, lon = -1.55) => comme(u, `select tf_annuaire_liste(${lat}, ${lon})`).out;
 const demander = (u, o = {}) => comme(u, `select tf_annuaire_demander('${ac}', '${JSON.stringify({ prenom: 'Lucas', message: 'Bonjour', majeur: true, ...o })}')`);
 check('une fiche envoyée attend la vérification, même si elle se déclare vérifiée', enreg(ac).out === 'attente' && !/Julie/.test(liste(ae)));
 check('on ne peut pas écrire à une fiche non vérifiée', !demander(ae).ok);
 admin(`update tf_annuaire_coach set statut = 'verifie' where coach = '${ac}'`);
 const vue = liste(ae);
 check('vérifiée, elle apparaît à côté, sans le numéro de carte', /Julie M/.test(vue) && !/044 24/.test(vue) && !/pirate/.test(vue), vue);
 check('elle n’apparaît pas loin de sa zone', !/Julie/.test(liste(ae, 48.86, 2.35)));
 check('mineur ou non déclaré : demande refusée', !demander(ae, { majeur: false }).ok);
 check('une demande passe, pas deux au même coach', demander(ae).ok && !demander(ae).ok);
 const dem = admin(`select id from tf_annuaire_demande where eleve = '${ae}'`);
 check('un tiers ne voit, ne répond ni n’efface', !/Bonjour/.test(comme(at, 'select tf_annuaire_moi()').out + comme(at, 'select tf_annuaire_mes_demandes()').out)
   && !comme(at, `select tf_annuaire_repondre('${dem}', 'x')`).ok && comme(at, `select tf_annuaire_supprimer('${dem}')`).ok && admin('select count(*) from tf_annuaire_demande') === '1');
 check('le coach répond et l’élève lit', comme(ac, `select tf_annuaire_repondre('${dem}', 'Avec plaisir')`).ok && /Avec plaisir/.test(comme(ae, 'select tf_annuaire_mes_demandes()').out));
 check('changer de numéro de carte repasse en vérification', enreg(ac, { carte: '044 24 ED 9999' }).out === 'attente' && !/Julie/.test(liste(at)));
 admin(`update tf_annuaire_coach set statut = 'verifie' where coach = '${ac}'`);
 [at, a3, a4].forEach(u => comme(u, `select tf_annuaire_signaler('${ac}', 'faux')`));
 check('signalée par 3 personnes, la fiche disparaît', !/Julie/.test(liste(ae)));
 check('supprimer son compte efface la demande', comme(ae, 'select tf_delete_account()').ok && admin('select count(*) from tf_annuaire_demande') === '0');
 check('le coach aussi : fiche et signalements effacés', comme(ac, 'select tf_delete_account()').ok && admin('select (select count(*) from tf_annuaire_coach) + (select count(*) from tf_annuaire_signal)') === '0');
} catch (e) { ko++; console.log('  ÉCHEC  ' + e.message); }
finally { try { pg('pg_ctl', ['-D', tmp + '/d', '-m', 'immediate', 'stop']); } catch (e) {} fs.rmSync(tmp, { recursive: true, force: true }); }
console.log(`\n${ok} vérifications passées, ${ko} échec${ko > 1 ? 's' : ''}`); process.exit(ko ? 1 : 0);
