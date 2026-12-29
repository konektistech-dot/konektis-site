// Le contenu du site se trouve dans logiciels.json (voir README.md).
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

const dateFr = (d) => new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { dateStyle: "long" });

// Une carte par logiciel ; la première version de la liste est la plus récente.
function carte(app) {
  const derniere = app.versions[0];
  return el("article", { className: "app" },
    el("div", {},
      el("h3", { textContent: app.nom }),
      app.description && el("p", { className: "desc", textContent: app.description }),
      app.systeme && el("p", { className: "sys", textContent: app.systeme }),
      el("a", { className: "btn", href: derniere.lien, textContent: `Télécharger la version ${derniere.numero}` })),
    el("ol", { className: "versions" }, ...app.versions.map((v, i) => el("li", {},
      el("div", { className: "vh" },
        el("strong", { textContent: `Version ${v.numero}` }),
        el("span", { textContent: dateFr(v.date) })),
      v.nouveautes?.length && el("ul", {}, ...v.nouveautes.map((n) => el("li", { textContent: n }))),
      i > 0 && v.lien && el("a", { href: v.lien, textContent: `Télécharger la version ${v.numero}` })))));
}

function contact(c = {}) {
  const lignes = [
    ["Téléphone", c.telephone, c.telephone && "tel:" + c.telephone.replace(/[^+\d]/g, "")],
    ["WhatsApp", c.whatsapp, c.whatsapp && "https://wa.me/" + c.whatsapp.replace(/\D/g, "")],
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
    contact(data.contact);
    const apps = data.logiciels.filter((a) => a.versions?.length);
    if (apps.length) liste.replaceChildren(...apps.map(carte));
    else message("Les premiers logiciels seront bientôt disponibles ici.");
  })
  .catch((e) => { console.error(e); message("La liste des logiciels n'a pas pu être chargée. Rechargez la page pour réessayer."); });
