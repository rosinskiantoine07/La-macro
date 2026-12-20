// Toque & Forme : « Ajouter un repas en photo ».
// L'app envoie une photo (plat, yaourt, assiette…) ; Claude (IA d'Anthropic) reconnaît les aliments
// et estime les grammes et les valeurs pour 100 g. L'app affiche une ESTIMATION que la personne corrige avant de noter.
//
// Éteinte tant que le secret ANTHROPIC_API_KEY n'est pas renseigné (Supabase > Edge Functions > Secrets).
// Accès : comptes connectés listés dans la table tf_ia_acces (testeurs, puis abonnés Toque & Forme+),
// avec un nombre de photos par jour (quota_jour) pour maîtriser le coût. La clé ne quitte jamais le serveur.
//
// Corps : { etat: true }                      -> { actif, autorise, reste }  (ne coûte rien, aucune photo envoyée)
//         { image: "<base64>", type: "image/jpeg" } -> { plat, aliments[], remarque, reste }
import Anthropic from 'npm:@anthropic-ai/sdk@1.21.0';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_B64 = 5_000_000; // ~3,7 Mo d'image : l'app réduit la photo bien avant

const ALIMENT = {
  type: 'object', additionalProperties: false,
  required: ['nom', 'grammes', 'kcal100', 'prot100', 'gluc100', 'lip100', 'confiance'],
  properties: {
    nom: { type: 'string', description: 'Nom court en français, comme dans une appli de calories (ex. « Riz basmati cuit », « Yaourt nature 0 % »)' },
    grammes: { type: 'number', description: 'Quantité estimée dans la photo, en grammes (tel que mangé : cuit si c’est cuit)' },
    kcal100: { type: 'number' }, prot100: { type: 'number' }, gluc100: { type: 'number' }, lip100: { type: 'number' },
    confiance: { type: 'string', enum: ['haute', 'moyenne', 'basse'] },
  },
};
const SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['nourriture', 'plat', 'autres', 'aliments', 'remarque'],
  properties: {
    nourriture: { type: 'boolean', description: 'false si la photo ne montre pas de nourriture ni de boisson' },
    plat: { type: 'string', description: 'Nom du repas en quelques mots (ex. « Poulet riz brocolis »)' },
    autres: { type: 'array', items: { type: 'string' }, description: '2 ou 3 autres plats que ça pourrait être, du plus au moins probable (ex. pour une quiche : « Tarte salée », « Flan de légumes »)' },
    aliments: { type: 'array', items: ALIMENT },
    remarque: { type: 'string', description: 'Une phrase courte et utile pour corriger l’estimation (ex. « Huile de cuisson non visible : ajoute-la si besoin »), ou vide' },
  },
};
const CONSIGNE = `Tu es le module « repas en photo » d'une appli française de suivi des calories et de meal prep.
On te donne une photo de ce que la personne va manger (assiette, plat, boîte de meal prep, yaourt, fruit, produit emballé, boisson).

1. Identifie d'abord le plat avec précision, en regardant les indices avant de conclure : la base (tranche de pain grillé, pâte à pizza, pâte brisée, pain de mie, wrap, galette de sarrasin…), la forme et la taille des morceaux, la cuisson, la vaisselle. Ne confonds pas les plats proches : bruschetta / pizza / tartine / croque-monsieur / pissaladière / flammekueche / quiche / tarte salée ; galette / crêpe ; gratin / lasagnes ; wrap / burrito ; yaourt / skyr / fromage blanc. Donne dans « autres » 2 ou 3 plats que ça pourrait aussi être.
2. Décompose en aliments séparés, chacun avec sa quantité, pour que la personne puisse corriger : par exemple bruschetta = pain grillé + tomates + huile d'olive + mozzarella ; pizza = pâte + sauce tomate + fromage + garniture ; assiette = riz + poulet + légumes + sauce. Un produit emballé dont on lit la marque : une seule ligne avec la marque.
3. Estime les grammes réellement présents grâce aux repères de taille (assiette ~26 cm, couverts, main, tranche de pain ~30-40 g, pot de yaourt 125 g, canette 33 cl…). Compte toutes les pièces visibles. Pour un plat cuit, donne le poids cuit.
4. Valeurs pour 100 g réalistes (tables françaises type Ciqual ; étiquette si elle est lisible).
5. Pense aux matières grasses (huile, beurre) et aux sauces quand elles se voient ou sont habituelles dans ce plat ; sinon signale-le dans la remarque.
6. confiance = basse quand l'aliment ou la quantité est difficile à juger.
Si la personne précise ce que c'est, crois-la : c'est elle qui a le plat devant elle ; sers-toi de la photo pour les quantités.
Réponds en français. Si la photo ne montre pas de nourriture : nourriture=false et aliments vide.`;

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
  if (!r.ok) { console.log('droit', r.status, await r.text()); return { ok: false, raison: 'serveur' }; }
  return await r.json();
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const uid = await utilisateur(req);
    if (!uid) return out({ erreur: 'connexion' }, 401);
    const cle = (Deno.env.get('ANTHROPIC_API_KEY') || '').replace(/[\s"'«»]/g, ''); // une clé collée avec un retour à la ligne, une espace ou des guillemets casse l'appel
    const corps = await req.json().catch(() => ({}));
    if (corps.etat) {
      if (!cle) return out({ actif: false, autorise: false });
      const d = await droit(uid, false);
      return out({ actif: true, autorise: !!d.ok, reste: d.reste ?? 0 });
    }
    if (!cle) return out({ erreur: 'pas_active' }, 503);
    const image = String(corps.image || ''), type = String(corps.type || 'image/jpeg');
    if (!image || image.length > MAX_B64 || !TYPES.includes(type) || !/^[A-Za-z0-9+/=]+$/.test(image)) return out({ erreur: 'image' }, 400);
    const indice = String(corps.indice || '').replace(/[<>`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100);
    const d = await droit(uid, true);
    if (!d.ok) return out({ erreur: d.raison || 'reserve' }, 403);

    const modele = Deno.env.get('PHOTO_IA_MODELE') || 'claude-opus-5-5';
    const client = new Anthropic({ apiKey: cle, timeout: 60_000, maxRetries: 1 });
    const params: Record<string, unknown> = {
      model: modele,
      max_tokens: 8000,
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: CONSIGNE,
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: type, data: image } },
        { type: 'text', text: indice ? `La personne précise : « ${indice} ». Détaille ce plat et estime les quantités d’après la photo.` : 'Qu’y a-t-il sur cette photo, et en quelle quantité ?' },
      ] }],
    };
    // Si le modèle refuse par prudence, l'API relance d'elle-même sur un autre modèle (Opus / Sonnet / Fable seulement)
    if (/opus|sonnet|fable/.test(modele)) { params.betas = ['server-side-fallback-2026-07-01']; params.fallbacks = 'default'; }
    // deno-lint-ignore no-explicit-any
    const rep: any = await client.beta.messages.create(params as any);
    if (rep.stop_reason === 'refusal' || rep.stop_reason === 'max_tokens') { console.log('arret', rep.stop_reason); return out({ erreur: 'illisible' }, 422); }
    const txt = rep.content.filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('');
    const j = JSON.parse(txt);
    const n = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round((Number(v) || 0) * 10) / 10));
    const aliments = (j.aliments || []).slice(0, 15).map((a: Record<string, unknown>) => ({
      nom: String(a.nom || '').slice(0, 80), grammes: n(a.grammes, 3000),
      kcal100: n(a.kcal100, 900), prot100: n(a.prot100, 100), gluc100: n(a.gluc100, 100), lip100: n(a.lip100, 100),
      confiance: ['haute', 'moyenne', 'basse'].includes(String(a.confiance)) ? a.confiance : 'moyenne',
    })).filter((a: { nom: string, grammes: number }) => a.nom && a.grammes > 0);
    console.log('photo ok', modele, rep.usage?.input_tokens, rep.usage?.output_tokens, aliments.length);
    return out({ nourriture: j.nourriture !== false && aliments.length > 0, plat: String(j.plat || '').slice(0, 80), autres: (Array.isArray(j.autres) ? j.autres : []).map((x: unknown) => String(x).slice(0, 60)).filter(Boolean).slice(0, 3), aliments, remarque: String(j.remarque || '').slice(0, 240), reste: d.reste ?? 0 });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) { const k = (Deno.env.get('ANTHROPIC_API_KEY') || '').replace(/[\s"'«»]/g, ''); console.log('cle refusee', 'longueur', k.length, 'forme', /^sk-ant-api\d\d-/.test(k) ? 'ok' : 'pas une cle API'); return out({ erreur: 'cle' }, 502); }
    if (e instanceof Anthropic.RateLimitError) return out({ erreur: 'occupe' }, 429);
    if (e instanceof Anthropic.APIError) { console.log('api', e.status, e.message); return out({ erreur: 'ia ' + (e.status ?? '') }, 502); }
    console.log('erreur', String((e as Error)?.message || e));
    return out({ erreur: 'serveur' }, 500);
  }
});
