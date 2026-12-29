// Le contenu du site se trouve dans logiciels.json (voir README.md).
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

const dateFr = (d) => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { dateStyle: "long" });

// Lien WhatsApp (ou e-mail) avec un message déjà écrit ; vide si aucun contact.
function lienMessage(c, texte) {
  if (c.whatsapp) return `https://wa.me/${c.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(texte)}`;
  if (c.email) return `mailto:${c.email}?subject=Konektis&body=${encodeURIComponent(texte)}`;
  return "";
}

// Logiciel payant : sans « lien », le client demande le fichier par message.
function bouton(app, version, c) {
  if (version?.lien) {
    return el("a", { className: "btn", href: version.lien, download: "", textContent: `Télécharger la version ${version.numero}` });
  }
  const [titre, texte] = version
    ? [`Demander la version ${version.numero}`, `Bonjour, je suis client Konektis et je souhaite recevoir ${app.nom}, version ${version.numero}. Mon nom : `]
    : ["Demander une démonstration", `Bonjour, je souhaite une démonstration de ${app.nom}. Mon nom : `];
  const href = lienMessage(c, texte);
  return href && el("a", { className: "btn", href, textContent: titre });
}

// Une carte par logiciel ; la première version de la liste est la plus récente.
function carte(app, c) {
  const versions = app.versions || [];
  return el("article", { className: "app" },
    el("div", {},
      el("h3", { textContent: app.nom }),
      app.description && el("p", { className: "desc", textContent: app.description }),
      app.systeme && el("p", { className: "sys", textContent: app.systeme }),
      app.licence && el("p", { className: "lic", textContent: app.licence }),
      bouton(app, versions[0], c),
      app.licence && lienMessage(c, "x") && el("p", { className: "cle" },
        el("a", { href: lienMessage(c, `Bonjour, je souhaite acheter une licence ${app.nom}. Mon nom : `), textContent: "Acheter une licence" }))),
    el("div", {},
      app.fonctions?.length && el("ul", { className: "fonctions" }, ...app.fonctions.map((f) => el("li", { textContent: f }))),
      versions.length && el("ol", { className: "versions" }, ...versions.map((v, i) => el("li", {},
        el("div", { className: "vh" },
          el("strong", { textContent: `Version ${v.numero}` }),
          v.date && el("span", { textContent: dateFr(v.date) })),
        v.nouveautes?.length && el("ul", {}, ...v.nouveautes.map((n) => el("li", { textContent: n }))),
        i > 0 && v.lien && el("a", { href: v.lien, download: "", textContent: `Télécharger la version ${v.numero}` }))))));
}

function contact(c) {
  document.querySelectorAll("[data-message]").forEach((a) => {
    const href = lienMessage(c, a.dataset.message);
    if (href) { a.href = href; a.hidden = false; }
  });
  const lignes = [
    ["Téléphone", c.telephone, c.telephone && "tel:" + c.telephone.replace(/[^+\d]/g, "")],
    ["WhatsApp", c.whatsapp, lienMessage({ whatsapp: c.whatsapp }, "Bonjour Konektis, ")],
    ["E-mail", c.email, "mailto:" + c.email],
    ["Adresse", c.adresse],
  ].filter(([, valeur]) => valeur);
  if (!lignes.length) return;
  for (const [titre, valeur, href] of lignes) {
    document.getElementById("coordonnees").append(
      el("dt", { textContent: titre }),
      el("dd", {}, href ? el("a", { href, textContent: valeur }) : valeur));
  }
  document.querySelectorAll("[data-contact]").forEach((n) => { n.hidden = false; });
}

const liste = document.getElementById("liste");
const message = (t) => liste.replaceChildren(el("p", { className: "empty", textContent: t }));

fetch("logiciels.json", { cache: "no-cache" })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((data) => {
    const c = data.contact || {};
    contact(c);
    if (data.logiciels.length) liste.replaceChildren(...data.logiciels.map((a) => carte(a, c)));
    else message("Les premiers logiciels seront bientôt disponibles ici.");
  })
  .catch((e) => { console.error(e); message("La liste des logiciels n'a pas pu être chargée. Rechargez la page pour réessayer."); });
