// Toque & Forme : lit une recette depuis un lien (Marmiton, 750g, TikTok, Instagram…).
// Renvoie { titre, portions, ingredients[], etapes[], texte } ; l'app fait la correspondance avec ses aliments.
// Sécurité : comptes connectés seulement, https seulement, liste de sites autorisés vérifiée à chaque redirection, 2 Mo max, 8 s max.
const SITES = /(^|\.)(tiktok\.com|instagram\.com|marmiton\.org|750g\.com|cuisineaz\.com|journaldesfemmes\.fr|jow\.fr|youtube\.com|youtu\.be|ricardocuisine\.com|cuisine-actuelle\.fr|chefclub\.tv|hellofresh\.fr|allrecipes\.com|bbcgoodfood\.com|pinterest\.fr|pinterest\.com|pin\.it|cuisineetmets\.com|ptitchef\.com|marieclaire\.fr|elle\.fr|femmeactuelle\.fr|lesfoodies\.com|uneplumedanslacuisine\.com|fitnessmith\.fr)$/;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const okUrl = (u: string) => { try { const x = new URL(u); return x.protocol === 'https:' && SITES.test(x.hostname) ? x : null; } catch { return null; } };
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

async function get(u: URL): Promise<{ url: URL, html: string }> {
  let cur = u;
  for (let i = 0; i < 5; i++) {
    const r = await fetch(cur, { redirect: 'manual', headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9' }, signal: AbortSignal.timeout(8000) });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { const n = okUrl(new URL(r.headers.get('location')!, cur).href); if (!n) throw new Error('site'); cur = n; continue; }
    if (r.status >= 400) throw new Error('bloque ' + r.status);
    const reader = r.body?.getReader(); let size = 0; const parts: Uint8Array[] = [];
    while (reader) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > 2_000_000) break; parts.push(value); }
    const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    return { url: cur, html: new TextDecoder().decode(all) };
  }
  throw new Error('redirections');
}
const dec = (t: string) => t.replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const meta = (h: string, p: string) => { const m = h.match(new RegExp(`<meta[^>]+(?:property|name)=["']${p}["'][^>]*content=["']([^"']*)`, 'i')) || h.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${p}["']`, 'i')); return m ? dec(m[1]) : ''; };
function recipeLd(h: string) {
  for (const m of h.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const j = JSON.parse(m[1]); const all = [j, ...(Array.isArray(j) ? j : []), ...(j['@graph'] || [])].flat();
      const r = all.find((x: any) => x && (x['@type'] === 'Recipe' || (Array.isArray(x['@type']) && x['@type'].includes('Recipe'))));
      if (r) {
        const steps = (r.recipeInstructions || []).flatMap((s: any) => typeof s === 'string' ? [s] : s.itemListElement ? s.itemListElement.map((x: any) => x.text) : [s.text]).filter(Boolean).map((x: string) => dec(String(x)).trim());
        const y = Array.isArray(r.recipeYield) ? r.recipeYield[0] : r.recipeYield;
        return { titre: dec(String(r.name || '')), portions: parseInt(String(y || '')) || 0, ingredients: (r.recipeIngredient || []).map((x: string) => dec(String(x)).trim()), etapes: typeof r.recipeInstructions === 'string' ? [dec(r.recipeInstructions)] : steps };
      }
    } catch { /* bloc illisible : on passe au suivant */ }
  }
  return null;
}
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    // Réservé aux comptes connectés : on vérifie le jeton de l'utilisateur auprès de Supabase Auth
    const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const au = tok && await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, { headers: { apikey: req.headers.get('apikey') || Deno.env.get('SUPABASE_ANON_KEY') || '', Authorization: `Bearer ${tok}` }, signal: AbortSignal.timeout(5000) });
    if (!au || !au.ok) return out({ erreur: 'connexion' }, 401);
    const { url } = await req.json(); const u = okUrl(String(url || '').trim());
    if (!u) return out({ erreur: 'site' }, 400);
    // TikTok : la description de la vidéo (où les créateurs mettent la recette) via oEmbed public
    if (/tiktok\.com$/.test(u.hostname)) {
      const r = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(u.href)}`, { signal: AbortSignal.timeout(8000) });
      if (r.ok) { const j = await r.json(); return out({ titre: '', portions: 0, ingredients: [], etapes: [], texte: String(j.title || '') }); }
    }
    const { html } = await get(u);
    const r = recipeLd(html);
    if (r && r.ingredients.length) return out({ ...r, texte: '' });
    return out({ titre: meta(html, 'og:title'), portions: 0, ingredients: [], etapes: [], texte: meta(html, 'og:description') || meta(html, 'description') });
  } catch (e) { return out({ erreur: String((e as Error).message || e) }, 502); }
});
