// PAS DÉPLOYÉE (2026-12-28) : voir IA dans coachimport.js. Aucun coût tant que la lecture des photos et PDF reste fermée.
// Toque & Forme : « Importer » du mode coach, pour ce que le téléphone ne sait pas lire seul (photos, PDF,
// documents mal rangés). Claude (IA d'Anthropic) recopie les élèves ou les programmes ; le coach relit tout
// dans l'app avant d'enregistrer. Rien n'est gardé ici : ni le document, ni le résultat.
//
// Éteinte sans le secret ANTHROPIC_API_KEY. Accès et quota : les mêmes que « Repas en photo » (tf_ia_droit).
// Corps : { etat: true }                                   -> { actif, autorise, reste }
//         { images: [{ data, type }] } | { pdf: "<base64>" } | { texte: "..." }
//                                                           -> { eleves[], programmes[], ignore[], illisible[], remarque, reste }
import Anthropic from 'npm:@anthropic-ai/sdk@1.21.0';
import { lireDocument, preparer, Refus } from './lecture.ts';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function utilisateur(req: Request): Promise<string | null> {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) return null;
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, { headers: { apikey: req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || '', Authorization: `Bearer ${tok}` }, signal: AbortSignal.timeout(5000) });
  if (!r.ok) return null;
  return (await r.json())?.id || null;
}
async function droit(uid: string, compter: boolean): Promise<{ ok: boolean, raison?: string, reste?: number }> {
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/tf_ia_droit`, {
    method: 'POST', signal: AbortSignal.timeout(5000),
    headers: { apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_uid: uid, p_compter: compter }),
  });
  if (!r.ok) { console.log('droit', r.status); return { ok: false, raison: 'serveur' }; }
  return await r.json();
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const uid = await utilisateur(req);
    if (!uid) return out({ erreur: 'connexion' }, 401);
    const cle = (Deno.env.get('ANTHROPIC_API_KEY') || '').replace(/[\s"'«»]/g, '');
    if (Number(req.headers.get('content-length') || 0) > 16_000_000) return out({ erreur: 'trop_gros' }, 413);
    const corps = await req.json().catch(() => ({}));
    if (corps.etat) {
      if (!cle) return out({ actif: false, autorise: false });
      const d = await droit(uid, false);
      return out({ actif: true, autorise: !!d.ok, reste: d.reste ?? 0 });
    }
    if (!cle) return out({ erreur: 'pas_active' }, 503);
    const contenu = preparer(corps);
    const d = await droit(uid, true);
    if (!d.ok) return out({ erreur: d.raison || 'reserve' }, 403);
    const res = await lireDocument(contenu, cle, Deno.env.get('IMPORT_IA_MODELE') || 'claude-opus-5-6');
    return out({ ...res.lu, reste: d.reste ?? 0 });
  } catch (e) {
    if (e instanceof Refus) return out({ erreur: e.message }, e.code);
    if (e instanceof Anthropic.AuthenticationError) return out({ erreur: 'cle' }, 502);
    if (e instanceof Anthropic.RateLimitError) return out({ erreur: 'occupe' }, 429);
    if (e instanceof Anthropic.APIError) { console.log('api', e.status, e.message); return out({ erreur: e.status === 400 || e.status === 413 ? 'illisible' : 'ia' }, 502); }
    console.log('erreur', String((e as Error)?.message || e));
    return out({ erreur: 'serveur' }, 500);
  }
});
