/* Le Créno — pré-rendu référencement (fonction Vercel).
   Sert index.html avec le titre, la description, la canonique,
   Open Graph et le JSON-LD de LA page demandée (salon, métier-ville
   ou page principale), pour que les robots lisent les bonnes
   informations avant même d'exécuter le JavaScript. Le contenu
   visible reste celui du site ; un bloc <noscript> décrit la page
   aux visiteurs sans JavaScript. Aucune donnée inventée : note
   Google absente du JSON-LD serveur (elle est ajoutée côté
   navigateur uniquement quand les avis réels sont activés). */
"use strict";
const { ORIGIN, METIERS, slugify, esc, metierOf, salonSlug, salonUrl, directory, vitrine, combos } = require("./_seo");

const PAGES = {
  "tarifs": ["Tarifs agenda salon — 19,99 € TTC/mois | lecréno.fr",
    "Agenda de salon pas cher : Solo 19,99 € TTC/mois, Team 44,99 €, Team Ultra 99,99 €. Sans engagement, sans commission, liste d'attente incluse, prix bloqué 3 ans pour les pilotes."],
  "agenda-trop-cher": ["Votre agenda trop cher ? Calculez vos économies | lecréno.fr",
    "Agenda complet à 19,99 € TTC/mois, sans engagement ni commission, liste d'attente incluse. Calculez ce que vous économiseriez en changeant d'agenda."],
  "pilotes": ["Programme pilotes — testez l'agenda Le Créno | lecréno.fr",
    "Rejoignez les premiers prestataires pilotes Le Créno : agenda complet, liste d'attente, prix bloqué 3 ans pour les pilotes sélectionnés."],
  "faq": ["Questions fréquentes — agenda, annulations, migration | lecréno.fr",
    "Changer d'agenda, importer vos clientes et vos rendez-vous, récupérer vos annulations : les réponses claires, sans promesse inventée."],
  "contact": ["Contact | lecréno.fr",
    "Une question sur l'agenda Le Créno, les tarifs ou le programme pilotes ? Écrivez à contact@lecreno.fr."],
  "annuaire": ["Nos prestataires — réservation en ligne | lecréno.fr",
    "Trouvez un coiffeur, un barbier ou un institut près de chez vous et réservez en ligne, ou rejoignez sa liste d'attente."],
  "nos-prestataires": null,
  "fonctionnement": ["Comment ça marche — récupérer vos annulations | lecréno.fr",
    "Une annulation, un créneau déclaré en 10 secondes, votre liste d'attente prévenue sur un seul canal : voici comment Le Créno remplit vos fauteuils vides."],
  "mentions-legales": ["Mentions légales | lecréno.fr", "Mentions légales de lecréno.fr."],
  "confidentialite": ["Politique de confidentialité | lecréno.fr", "Politique de confidentialité et protection des données de lecréno.fr."],
  "cookies": ["Cookies et stockage local | lecréno.fr", "Cookies et stockage local utilisés par lecréno.fr : aucun traceur publicitaire."],
  "cgv": ["Conditions générales de vente | lecréno.fr", "Conditions générales de vente des abonnements lecréno.fr."]
};
PAGES["nos-prestataires"] = PAGES["annuaire"];

function inject(html, meta) {
  const title = esc(meta.title), desc = esc(meta.desc), url = esc(meta.url);
  const image = esc(meta.image || ORIGIN + "/og-image.png");
  html = html.replace(/<title>[\s\S]*?<\/title>/, "<title>" + title + "</title>");
  html = html.replace(/<meta name="description" content="[^"]*" \/>/,
    '<meta name="description" content="' + desc + '" />');
  html = html.replace(/<meta name="robots" content="[^"]*" \/>/,
    '<meta name="robots" content="' + (meta.noindex ? "noindex,follow" : "index,follow,max-image-preview:large") + '" />');
  html = html.replace(/<link rel="canonical" href="[^"]*" \/>/,
    '<link rel="canonical" href="' + url + '" />');
  html = html.replace(/<meta property="og:title" content="[^"]*" \/>/,
    '<meta property="og:title" content="' + title + '" />');
  html = html.replace(/<meta property="og:description" content="[^"]*" \/>/,
    '<meta property="og:description" content="' + desc + '" />');
  html = html.replace(/<meta property="og:url" content="[^"]*" \/>/,
    '<meta property="og:url" content="' + url + '" />');
  html = html.replace(/<meta property="og:image" content="[^"]*" \/>/,
    '<meta property="og:image" content="' + image + '" />');
  html = html.replace(/<meta name="twitter:title" content="[^"]*" \/>/,
    '<meta name="twitter:title" content="' + title + '" />');
  html = html.replace(/<meta name="twitter:description" content="[^"]*" \/>/,
    '<meta name="twitter:description" content="' + desc + '" />');
  if (html.indexOf('rel="canonical"') === -1)
    html = html.replace("</head>", '<link rel="canonical" href="' + url + '" />\n</head>');
  if (html.indexOf('name="robots"') === -1)
    html = html.replace("</head>", '<meta name="robots" content="' + (meta.noindex ? "noindex,follow" : "index,follow,max-image-preview:large") + '" />\n</head>');
  if (meta.jsonld) {
    html = html.replace("</head>",
      '<script type="application/ld+json" id="ldSalon">' +
      JSON.stringify(meta.jsonld).replace(/</g, "\\u003c") + "</script>\n</head>");
  }
  if (meta.noscript) {
    html = html.replace("</body>", "<noscript>" + meta.noscript + "</noscript>\n</body>");
  }
  return html;
}

module.exports = async (req, res) => {
  const slug = String((req.query && req.query.slug) || "").replace(/^\/+|\/+$/g, "");
  const host = req.headers["x-forwarded-host"] || req.headers.host || "lecreno.fr";
  let html;
  try {
    const proto = /^(localhost|127\.0\.0\.1)/.test(host) ? "http" : "https";
    const r = await fetch(proto + "://" + host + "/index.html");
    if (!r.ok) throw new Error("index HTTP " + r.status);
    html = await r.text();
  } catch (e) {
    res.status(502).send("Service temporairement indisponible.");
    return;
  }
  let meta = null, status = 200;
  try {
    if (PAGES[slug]) {
      meta = { title: PAGES[slug][0], desc: PAGES[slug][1], url: ORIGIN + "/" + slug };
    } else {
      const list = await directory();
      const metier = METIERS.find(m => slug.startsWith(m.slug + "-"));
      if (metier) {
        const citySlug = slug.slice(metier.slug.length + 1);
        const items = list.filter(it => {
          const m = metierOf(it.sector);
          return m && m.slug === metier.slug && slugify(it.city || "") === citySlug;
        });
        const city = items.length ? items[0].city : citySlug.replace(/-/g, " ");
        meta = {
          title: metier.plural + " à " + city + " — réservation en ligne | lecréno.fr",
          desc: items.length
            ? "Réservez en ligne chez les " + metier.plural.toLowerCase() + " à " + city + " : créneaux libres, prestations, prix et liste d'attente en cas d'annulation."
            : metier.plural + " à " + city + " sur lecréno.fr : agenda en ligne et liste d'attente pour les professionnels sur rendez-vous.",
          url: ORIGIN + "/" + slug,
          noindex: !items.length,
          jsonld: items.length ? {
            "@context": "https://schema.org", "@type": "ItemList",
            "name": metier.plural + " à " + city,
            "itemListElement": items.map((it, i) => ({
              "@type": "ListItem", "position": i + 1, "url": salonUrl(it), "name": it.name
            }))
          } : null,
          noscript: "<h1>" + esc(metier.plural) + " à " + esc(city) + "</h1><ul>" +
            items.map(it => '<li><a href="/' + salonSlug(it) + '">' + esc(it.name) + "</a> — " + esc(it.sector || "") + ", " + esc(it.city || "") + "</li>").join("") +
            '</ul><p><a href="/annuaire">Tous nos prestataires</a></p>'
        };
        if (!items.length) status = 404;
      } else {
        const est = list.find(it => salonSlug(it) === slug || slugify(it.name) === slug);
        if (est) {
          const v = await vitrine(est.id);
          const services = (v && Array.isArray(v.services)) ? v.services : [];
          const m = metierOf(est.sector);
          const url = salonUrl(est);
          const svcNames = services.slice(0, 4).map(s => s.name).join(", ");
          const ld = {
            "@context": "https://schema.org",
            "@type": m ? m.type : "LocalBusiness",
            "@id": url + "#etablissement",
            "name": est.name,
            "url": url,
            "address": { "@type": "PostalAddress", "addressLocality": est.city || "", "addressCountry": "FR" }
          };
          if (est.photo_url) ld.image = est.photo_url;
          if (est.sector) ld.description = est.sector + (est.city ? " à " + est.city : "") + " — réservation en ligne et liste d'attente sur lecréno.fr.";
          if (services.length) {
            ld.hasOfferCatalog = {
              "@type": "OfferCatalog", "name": "Prestations",
              "itemListElement": services.map(s => {
                const o = { "@type": "Offer", "itemOffered": { "@type": "Service", "name": s.name } };
                const price = parseFloat(String(s.price == null ? "" : s.price).replace(",", "."));
                if (isFinite(price) && price > 0) o.priceSpecification = { "@type": "PriceSpecification", "price": price, "priceCurrency": "EUR" };
                return o;
              })
            };
          }
          meta = {
            title: est.name + (est.city ? " à " + est.city : "") + " — réservation en ligne | lecréno.fr",
            desc: ("Réservez en ligne chez " + est.name + (est.city ? " à " + est.city : "") +
              (est.sector ? " (" + est.sector + ")" : "") + (svcNames ? " : " + svcNames + "." : ".") +
              " Créneaux libres, prix et liste d'attente pour être prévenu dès qu'une place est à pourvoir.").slice(0, 300),
            url,
            image: est.photo_url || undefined,
            jsonld: ld,
            noscript: "<h1>" + esc(est.name) + (est.city ? " à " + esc(est.city) : "") + "</h1>" +
              "<p>" + esc(est.sector || "Prestataire") + (est.city ? " — " + esc(est.city) : "") + ". Réservation en ligne et liste d'attente sur lecréno.fr.</p>" +
              (services.length ? "<ul>" + services.map(s => "<li>" + esc(s.name) +
                (s.duration_min ? " — " + esc(s.duration_min) + " min" : "") +
                (s.price != null ? " — " + esc(s.price) + " €" : "") + "</li>").join("") + "</ul>" : "")
          };
        } else {
          status = 404;
          meta = {
            title: "Page introuvable | lecréno.fr",
            desc: "Cette page n'existe pas. Parcourez l'annuaire de nos prestataires ou découvrez l'agenda Le Créno.",
            url: ORIGIN + "/" + slug, noindex: true
          };
        }
      }
    }
  } catch (e) {
    /* Supabase injoignable : on sert quand même le site, métas par défaut. */
    meta = meta || { title: "Agenda en ligne pour salons — récupérez vos annulations | lecréno.fr",
      desc: "Agenda en ligne, réservation et liste d'attente qui récupère vos annulations. 19,99 € TTC/mois, sans engagement ni commission.",
      url: ORIGIN + "/" + slug };
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=86400");
  res.status(status).send(inject(html, meta));
};
