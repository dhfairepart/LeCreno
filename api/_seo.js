/* Le Créno — référencement, logique partagée (fonctions Vercel).
   Données publiques uniquement : RPC Supabase public_directory et
   public_vitrine, avec la clé publishable déjà présente dans le
   site. Aucun secret ici, jamais la clé service_role. */
"use strict";

const ORIGIN = "https://lecreno.fr";
const SUPABASE_URL = "https://wjaroacckoazcsrecnnb.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_A755vOGTIiTXYfJMAdL4-w_EfwHfhRd";

const METIERS = [
  { slug: "coiffeur", label: "Coiffeur", plural: "Coiffeurs", match: ["coiff", "coloriste"], type: "HairSalon" },
  { slug: "barbier", label: "Barbier", plural: "Barbiers", match: ["barbier", "barber"], type: "HairSalon" },
  { slug: "institut-de-beaute", label: "Institut de beauté", plural: "Instituts de beauté", match: ["institut", "esthet", "beaute", "soins-du-visage", "epilation"], type: "BeautySalon" },
  { slug: "onglerie", label: "Onglerie", plural: "Ongleries", match: ["ongle", "manucure"], type: "BeautySalon" },
  { slug: "massage", label: "Massage", plural: "Massages", match: ["massage", "masseur"], type: "LocalBusiness" },
  { slug: "tatouage", label: "Tatouage", plural: "Tatouages", match: ["tatou"], type: "LocalBusiness" }
];

function slugify(s) {
  return String(s || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function metierOf(sector) {
  const n = slugify(sector || "");
  for (const m of METIERS) for (const k of m.match) if (n.includes(k)) return m;
  return null;
}
function salonSlug(est) { return slugify(est.name + " " + (est.city || "")); }
function salonUrl(est) { return ORIGIN + "/" + salonSlug(est); }

async function rpc(name, body) {
  try { return await rpcOnce(name, body); }
  catch (e) { return rpcOnce(name, body); } /* un réessai réseau */
}
async function rpcOnce(name, body) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": "Bearer " + SUPABASE_ANON_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body || {})
  });
  if (!res.ok) throw new Error(name + " HTTP " + res.status);
  return res.json();
}
async function directory() {
  const rows = await rpc("public_directory");
  return Array.isArray(rows) ? rows : [];
}
async function vitrine(id) {
  try { return await rpc("public_vitrine", { p_establishment_id: id }); }
  catch (e) { return null; }
}
function combos(list) {
  const seen = new Map();
  for (const it of list) {
    const m = metierOf(it.sector);
    if (!m || !it.city) continue;
    const slug = m.slug + "-" + slugify(it.city);
    if (!seen.has(slug)) seen.set(slug, { metier: m, city: it.city, slug, count: 0 });
    seen.get(slug).count++;
  }
  return [...seen.values()].sort((a, b) => a.slug < b.slug ? -1 : 1);
}

module.exports = { ORIGIN, METIERS, slugify, esc, metierOf, salonSlug, salonUrl, directory, vitrine, combos };
