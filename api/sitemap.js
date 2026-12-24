/* Le Créno — sitemap.xml dynamique (fonction Vercel).
   Pages principales + chaque vitrine salon + chaque page
   métier-ville où un prestataire réel existe. Régénéré à chaque
   appel (cache CDN 1 h) : un nouveau salon apparaît tout seul,
   rien à refaire à la main. Si Supabase ne répond pas, les pages
   principales sont quand même servies. */
"use strict";
const { ORIGIN, esc, salonSlug, directory, combos } = require("./_seo");

module.exports = async (req, res) => {
  const urls = [
    ["/", "1.0"], ["/tarifs", "0.9"], ["/agenda-trop-cher", "0.9"],
    ["/annuaire", "0.8"], ["/pilotes", "0.8"], ["/faq", "0.6"],
    ["/contact", "0.5"], ["/fonctionnement", "0.6"]
  ];
  try {
    const list = await directory();
    for (const it of list) urls.push(["/" + salonSlug(it), "0.8"]);
    for (const c of combos(list)) urls.push(["/" + c.slug, "0.7"]);
  } catch (e) { /* pages principales seulement */ }
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map(([u, p]) =>
      "  <url><loc>" + esc(ORIGIN + u) + "</loc><priority>" + p + "</priority></url>"
    ).join("\n") + "\n</urlset>\n";
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(body);
};
