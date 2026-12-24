// Notifications push de Toque & Forme.
// GET  : donne la clé publique (créée au premier appel, la clé privée reste dans la base).
// POST : réservé à la tâche planifiée de la base (en-tête x-tf-jeton) ; envoie ce qui est dû (tf_push_prendre).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function cles() {
  const lire = async () => (await db.from("tf_push_cle").select("publique, privee, jeton").eq("id", 1).maybeSingle()).data;
  let k = await lire();
  if (!k) {
    const n = webpush.generateVAPIDKeys();
    await db.from("tf_push_cle").insert({ id: 1, publique: n.publicKey, privee: n.privateKey });
    k = await lire(); // si deux appels arrivent ensemble, la première clé enregistrée gagne
  }
  if (!k) throw new Error("clés absentes");
  return k;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const k = await cles();
    if (req.method === "GET") return json({ cle: k.publique });
    if (req.headers.get("x-tf-jeton") !== k.jeton) return json({ erreur: "refusé" }, 401);
    const { data, error } = await db.rpc("tf_push_prendre");
    if (error) throw error;
    webpush.setVapidDetails("mailto:toqueforme@gmail.com", k.publique, k.privee);
    let envoyes = 0, echecs = 0;
    for (const n of (data || []) as { endpoint: string; p256dh: string; auth: string; texte: string; tag: string }[]) {
      try {
        await webpush.sendNotification({ endpoint: n.endpoint, keys: { p256dh: n.p256dh, auth: n.auth } }, JSON.stringify({ texte: n.texte, tag: n.tag }), { TTL: 3600, urgency: "high" });
        envoyes++;
      } catch (e) {
        echecs++;
        const code = (e as { statusCode?: number }).statusCode;
        console.log("push refusé", code);
        if (code === 404 || code === 410) await db.from("tf_push_abo").update({ actif: false }).eq("endpoint", n.endpoint);
      }
    }
    return json({ envoyes, echecs });
  } catch (e) {
    console.log("push", String(e));
    return json({ erreur: "envoi impossible" }, 500);
  }
});
