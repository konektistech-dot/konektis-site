// Panneau de contrôle Konektis. Les données sont dans la feuille Google, protégées par le mot de passe.
const $ = (id) => document.getElementById(id), app = $('app'), CLE = 'konektis-gestion';
let url = '', base = null, D = null, onglet = 'trafic', periode = 30, filtre = 'faire', place = '', travail = null, fichiers = null, vusTel = null;
function el(tag, props = {}, ...enfants) {
  const { style, ...reste } = props, n = Object.assign(document.createElement(tag), reste);
  if (style) n.style.cssText = style;
  n.append(...enfants.flat().filter((x) => x || x === 0)); return n;
}
function icone(nom) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', 'icones.svg?v=8#' + nom); s.append(u); return s;
}
const bouton = (nom, ic, texte, onclick, props = {}) => el('button', { type: 'button', className: 'b ' + nom, onclick, ...props }, ic && icone(ic), texte);
const lien = (nom, ic, texte, href) => el('a', { className: 'b ' + nom, href, target: '_blank', rel: 'noopener' }, ic && icone(ic), texte);
const nb = (n) => n.toLocaleString('fr-FR'), pl = (n, un, des) => `${nb(n)} ${n > 1 ? des : un}`;
const jeton = () => localStorage.getItem(CLE) || '';
let minuterie = 0;
function dire(t) { $('message').textContent = t; clearTimeout(minuterie); minuterie = setTimeout(() => { $('message').textContent = ''; }, 4500); }

const ERREURS = {
  passe: 'Ce mot de passe n\'est pas le bon.', attendre: 'Trop d\'essais. Attendez 10 minutes, puis réessayez.', installer: 'Le script Google n\'est pas encore installé. Exécutez « installer », comme dans le guide.',
  inconnu: 'Le script Google est encore l\'ancien. Remplacez-le et déployez une nouvelle version, comme dans le guide.', incomplet: 'Il manque une information.', introuvable: 'Cette ligne a changé entre-temps. La liste est actualisée.',
  image: 'Cette image n\'est pas acceptée.', court: 'Choisissez au moins 10 caractères.', trop: 'Il y a trop de contenu ici. Retirez quelques images.', reseau: 'Pas de réponse. Vérifiez votre connexion, puis réessayez.',
};
const lireErreur = (e) => ERREURS[e.message] || 'Une erreur est survenue. Réessayez.';
async function envoyer(o) {
  let r;
  try { r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) }).then((x) => x.json()); } catch { throw new Error('reseau'); }
  if (!r.ok) { if (r.erreur === 'session') { localStorage.removeItem(CLE); entree('Reconnectez-vous pour continuer.'); } throw new Error(r.erreur || 'serveur'); }
  return r;
}
const agir = (faire, o = {}) => envoyer({ action: 'panneau', jeton: jeton(), faire, ...o });
// Bloque le bouton pendant l'envoi et affiche l'erreur
async function avec(b, f) { b.disabled = true; try { return await f(); } catch (e) { if (e.message !== 'session') dire(lireErreur(e)); if (e.message === 'introuvable') charger(); } finally { b.disabled = false; } }

/* ---- Entrée ---- */
function entree(note = '') {
  D = null; travail = null; document.title = 'Panneau Konektis';
  const passe = el('input', { type: 'password', name: 'passe', required: true, autocomplete: 'current-password' }), info = el('p', { className: 'erreur', textContent: note }); info.setAttribute('role', 'alert');
  const b = el('button', { className: 'b p' }, 'Entrer');
  app.replaceChildren(el('div', { className: 'entree' }, el('form', { onsubmit: async (e) => {
    e.preventDefault(); b.disabled = true; info.textContent = '';
    try { const r = await envoyer({ action: 'connexion', passe: passe.value.trim() }); localStorage.setItem(CLE, r.jeton); app.replaceChildren(el('p', { className: 'attente', textContent: 'Chargement…' })); await charger(true); }
    catch (x) { b.disabled = false; info.textContent = lireErreur(x.message === 'incomplet' ? new Error('inconnu') : x); passe.select(); }
  } }, el('img', { src: 'images/symbole.webp?v=2', alt: '' }), el('h1', { textContent: 'Panneau Konektis' }), el('input', { type: 'text', name: 'username', autocomplete: 'username', value: 'Konektis', hidden: true }),
  el('label', {}, 'Mot de passe', passe), info, b, el('small', { textContent: 'Mot de passe oublié ? Dans le script Google, exécutez « nouveauMotDePasse » : il arrive par e-mail.' }))));
  passe.focus();
}

/* ---- Données ---- */
async function charger(debut) {
  try { D = await agir('tout'); } catch (e) { if (e.message === 'session') return; if (debut || !D) app.replaceChildren(el('div', { className: 'attente' }, el('p', { textContent: lireErreur(e) }), bouton('p', 'refresh-cw', 'Réessayer', () => charger(true)))); else dire(lireErreur(e)); return; }
  const n = D.telephones.filter((t) => !t.contacte).length; if (vusTel !== null && D.telephones.length > vusTel) dire('Nouveau numéro reçu.'); vusTel = D.telephones.length;
  document.title = (n ? `(${n}) ` : '') + 'Panneau Konektis';
  if (debut || !document.querySelector('main')) cadre(); else { menu(); if (!travail && !document.querySelector('dialog[open]') && !['images', 'logiciels'].includes(onglet)) vue(); }
}
const ONGLETS = [['trafic', 'activity', 'Trafic'], ['numeros', 'phone', 'Numéros'], ['images', 'image', 'Images'], ['logiciels', 'app-window', 'Logiciels'], ['avis', 'star', 'Avis']];
function cadre() {
  app.replaceChildren(el('header', {}, el('img', { src: 'images/symbole.webp?v=2', alt: '' }), el('strong', { textContent: 'Panneau Konektis' }),
    bouton('i', 'refresh-cw', '', (e) => avec(e.currentTarget, async () => { fichiers = null; await charger(); if (!travail) vue(); dire('Actualisé.'); }), { ariaLabel: 'Actualiser', title: 'Actualiser' }),
    bouton('i', 'settings', '', compte, { ariaLabel: 'Mot de passe et sortie', title: 'Mot de passe et sortie' })), el('nav', { ariaLabel: 'Panneau' }), el('main'));
  menu(); vue();
}
function menu() {
  const n = D.telephones.filter((t) => !t.contacte).length;
  document.querySelector('nav').replaceChildren(...ONGLETS.map(([id, ic, t]) => { const b = el('button', { type: 'button', onclick: () => { if (id === onglet || !quitter()) return; onglet = id; menu(); vue(); scrollTo(0, 0); } }, icone(ic), t, id === 'numeros' && n ? el('i', { textContent: n > 99 ? '99+' : n, ariaLabel: `${n} à contacter` }) : ''); if (id === onglet) b.setAttribute('aria-current', 'page'); return b; }));
}
function quitter() { if (travail && !confirm('Vos changements d\'images ne sont pas publiés. Les abandonner ?')) return false; travail = null; return true; }
function vue() { document.querySelector('main').replaceChildren(...{ trafic, numeros, images, logiciels, avis }[onglet]().filter(Boolean)); }
const nomPage = (p) => ({ accueil: 'Accueil', partenaires: 'Partenaires' })[p] || (base.logiciels.find((l) => l.id === p) || {}).nom || p;

/* ---- Trafic ---- */
function trafic() {
  const jours = [], fin = new Date(D.aujourdhui + 'T12:00:00Z');
  for (let i = periode - 1; i >= 0; i--) jours.push(new Date(fin - i * 864e5).toISOString().slice(0, 10));
  const l = D.trafic.filter((x) => x[0] >= jours[0]), som = (liste, i) => liste.reduce((s, x) => s + x[i], 0);
  const parJour = jours.map((j) => { const d = l.filter((x) => x[0] === j); return { j, vues: som(d, 5), gens: som(d, 6) }; });
  const auj = parJour.at(-1), tel = D.telephones.filter((t) => t.jour >= jours[0]).length;
  const parts = (titre, col, nom = (x) => x) => { const o = {}; l.forEach((x) => { o[x[col]] = (o[x[col]] || 0) + x[5]; }); const t = Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 6), max = t.length ? t[0][1] : 1;
    return el('section', { className: 'carte' }, el('h2', { textContent: titre }), t.length ? t.map(([k, v]) => el('div', { className: 'part' }, el('span', { textContent: nom(k) }), el('b', { textContent: nb(v) }), el('span', { style: `--l:${v / max * 100}%` }))) : el('p', { className: 'doux', textContent: 'Rien pour le moment.' })); };
  const chiffre = (t, v, s) => el('div', {}, el('span', { textContent: t }), el('b', { textContent: nb(v) }), s && el('small', { textContent: s }));
  return [
    el('div', { className: 'haut' }, el('h1', { textContent: 'Trafic du site' }), el('select', { ariaLabel: 'Période', onchange: (e) => { periode = Number(e.target.value); vue(); } }, ...[[7, '7 jours'], [30, '30 jours'], [90, '3 mois'], [365, '1 an']].map(([v, t]) => el('option', { value: v, textContent: t, selected: v === periode })))),
    el('section', { className: 'carte chiffres' }, chiffre('Visiteurs aujourd\'hui', auj.gens, pl(auj.vues, 'page vue', 'pages vues')), chiffre('Visiteurs', som(l, 6), 'sur la période'), chiffre('Pages vues', som(l, 5), 'sur la période'), chiffre('Numéros reçus', tel, 'sur la période')),
    el('section', { className: 'carte' }, el('h2', { textContent: periode === 365 ? 'Visiteurs par mois' : 'Visiteurs par jour' }), graphe(parJour)),
    el('div', { className: 'duo' }, parts('Pages les plus vues', 1, nomPage), parts('D\'où viennent les gens', 2), parts('Appareil', 3), parts('Lieu', 4)),
    el('section', { className: 'carte' }, el('h2', { textContent: 'Liens à partager' }), el('p', { className: 'doux', textContent: 'Avec ces liens, le panneau sait que la personne vient de WhatsApp ou de Facebook.' }),
      el('div', { className: 'rang' }, ...['whatsapp', 'facebook', 'instagram'].map((x) => bouton('', '', 'Copier pour ' + { whatsapp: 'WhatsApp', facebook: 'Facebook', instagram: 'Instagram' }[x], async () => { const u = new URL('./?de=' + x, location.href).href; try { await navigator.clipboard.writeText(u); dire('Lien copié.'); } catch { prompt('Copiez ce lien :', u); } })))),
    el('p', { className: 'doux', textContent: 'Une personne compte une fois par jour et par appareil. Vos visites depuis cet appareil ne comptent pas.' })];
}
function graphe(jours) {
  const fr = (j, o) => new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', o); let pts = jours.map((d) => ({ nom: fr(d.j, { weekday: 'long', day: 'numeric', month: 'long' }), axe: fr(d.j, { day: 'numeric', month: 'short' }), v: d.gens }));
  if (jours.length > 100) { const m = new Map(); jours.forEach((d) => { const k = d.j.slice(0, 7); m.set(k, (m.get(k) || 0) + d.gens); }); pts = [...m].map(([k, v]) => ({ nom: fr(k + '-15', { month: 'long', year: 'numeric' }), axe: fr(k + '-15', { month: 'short' }), v })); }
  const L = Math.min(900, Math.max(300, innerWidth - (innerWidth >= 900 ? 340 : 70))), H = 208, bas = 24, g = 34, max = Math.max(4, ...pts.map((p) => p.v)), saut = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000, 1e4].find((s) => max / s <= 4) || max / 4, haut = Math.ceil(max / saut) * saut;
  const y = (v) => 8 + (H - bas - 8) * (1 - v / haut), pas = (L - g) / pts.length, larg = Math.min(26, Math.max(2, pas - 2)), NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', `0 0 ${L} ${H}`); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Visiteurs, le détail est dans le tableau');
  const n = (t, a, txt) => { const x = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => x.setAttribute(k, v)); if (txt !== undefined) x.textContent = txt; return x; };
  for (let v = 0; v <= haut + 1e-9; v += saut) s.append(n('line', { x1: g, x2: L, y1: y(v), y2: y(v) }), n('text', { x: g - 8, y: y(v) + 4, 'text-anchor': 'end' }, nb(v)));
  const chaque = Math.ceil(pts.length / Math.max(3, Math.floor((L - g) / 64))), bulle = el('div', { className: 'bulle', hidden: true }), zone = el('div', { className: 'graphe' }, s, bulle);
  pts.forEach((p, i) => {
    const x = g + pas * (i + 0.5), G = n('g', {}), h = y(0) - y(p.v), r = Math.min(4, larg / 2, h);
    G.append(n('rect', { class: 'zone', x: x - pas / 2, y: 0, width: pas, height: H - bas })); if (p.v) G.append(n('path', { class: 'barre', d: `M${x - larg / 2} ${y(0)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${larg - 2 * r}q${r} 0 ${r} ${r}v${h - r}z` }));
    const voir = () => { bulle.textContent = `${p.nom} : ${pl(p.v, 'visiteur', 'visiteurs')}`; bulle.hidden = false; const w = zone.clientWidth, m = bulle.offsetWidth / 2; bulle.style.left = Math.min(w - m, Math.max(m, x / L * w)) + 'px'; };
    G.onpointerenter = G.onpointerdown = voir; G.onpointerleave = (e) => { if (e.pointerType === 'mouse') bulle.hidden = true; }; s.append(G);
    if ((pts.length - 1 - i) % chaque === 0) s.append(n('text', { x: Math.min(x, L - 18), y: H - 5, 'text-anchor': 'middle' }, p.axe));
  });
  return [zone, el('details', {}, el('summary', { textContent: 'Voir le tableau' }), el('table', {}, el('thead', {}, el('tr', {}, el('th', { textContent: 'Date' }), el('th', { textContent: 'Visiteurs' }))), el('tbody', {}, ...pts.filter((p) => p.v).reverse().map((p) => el('tr', {}, el('td', { textContent: p.nom }), el('td', { textContent: nb(p.v) }))))))];
}

/* ---- Numéros ---- */
const quand = (d) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
function numeros() {
  const faire = D.telephones.filter((t) => !t.contacte), liste = filtre === 'faire' ? faire : D.telephones;
  return [el('div', { className: 'haut' }, el('h1', { textContent: 'Numéros reçus' }), el('div', { className: 'rang' }, el('select', { ariaLabel: 'Afficher', onchange: (e) => { filtre = e.target.value; vue(); } }, el('option', { value: 'faire', textContent: `À contacter (${faire.length})`, selected: filtre === 'faire' }), el('option', { value: 'tous', textContent: `Tous (${D.telephones.length})`, selected: filtre === 'tous' })), lien('', 'external-link', 'Google Sheets', D.feuille))),
    liste.length ? '' : el('p', { className: 'carte doux', textContent: D.telephones.length ? 'Vous avez contacté tout le monde.' : 'Les numéros arrivent ici dès qu\'une personne télécharge un logiciel. Vous recevez aussi un e-mail.' }),
    ...liste.slice(0, 300).map((t) => {
      const c = el('input', { type: 'checkbox', checked: t.contacte, onchange: async () => { const v = c.checked; await avec(c, async () => { await agir('contacte', { id: t.id, oui: v }); t.contacte = v; menu(); vue(); }); if (t.contacte !== v) c.checked = t.contacte; } });
      return el('article', { className: 'carte personne' + (t.contacte ? ' fait' : '') }, el('div', {}, el('a', { className: 'tel', href: 'tel:' + t.tel.replace(/[^+\d]/g, ''), textContent: t.tel }), t.nom && el('p', { textContent: t.nom }), el('p', { className: 'doux', textContent: `${t.logiciel} ${t.version}, ${quand(t.date)}, ${t.lieu === 'Haïti' ? 'en Haïti' : 'hors d\'Haïti'}` })),
        el('div', { className: 'rang' }, lien('p', 'message-circle', 'WhatsApp', `https://wa.me/${t.tel.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour${t.nom ? ' ' + t.nom : ''}, ici Konektis. Vous avez téléchargé ${t.logiciel}. Avez-vous besoin d'aide pour l'installer ?`)}`),
          el('a', { className: 'b', href: 'tel:' + t.tel.replace(/[^+\d]/g, '') }, icone('phone'), 'Appeler'), el('label', { className: 'case' }, c, 'Contacté'),
          bouton('i fin', 'trash-2', '', (e) => { if (confirm(`Effacer le numéro ${t.tel} ?`)) avec(e.currentTarget, async () => { await agir('effacer', { id: t.id }); D.telephones = D.telephones.filter((x) => x !== t); vusTel = D.telephones.length; menu(); vue(); }); }, { ariaLabel: `Effacer ${t.tel}`, title: 'Effacer' })));
    })].filter(Boolean);
}

/* ---- Images ---- */
let avisUrl = '';
function photo(n, src) {
  const id = /^drive:([\w-]+)$/.exec(src), suite = id ? [`https://lh3.googleusercontent.com/d/${id[1]}=w800`, `https://drive.google.com/thumbnail?id=${id[1]}&sz=w800`] : [src]; let secours = !!id;
  n.onerror = () => { if (suite.length) n.src = suite.shift(); else if (secours) { secours = false; fetch(`${avisUrl}?image=${id[1]}`).then((r) => r.json()).then((r) => { if (r.ok) n.src = r.donnees; }).catch(() => {}); } };
  n.src = suite.shift(); return n;
}
const PLACES = () => [['galerie', 'Photos de l\'accueil', []], ['partenaires', 'Logos des partenaires', (base.partenaires || []).map((p) => ({ image: p.logo, titre: p.nom, type: p.type || '', texte: p.texte || '', largeur: p.largeur, hauteur: p.hauteur }))], ...base.logiciels.map((l) => ['captures:' + l.id, 'Écrans de ' + l.nom, l.captures || []])];
async function preparer(fichier, logo) {
  const im = await createImageBitmap(fichier, { imageOrientation: 'from-image' }), k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = el('canvas', { width: Math.round(im.width * k), height: Math.round(im.height * k) }), g = c.getContext('2d');
  g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
  let d = c.toDataURL('image/webp', 0.85);
  if (!d.startsWith('data:image/webp') && !logo) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', 0.86); } // anciens iPhone
  return { donnees: d, largeur: c.width, hauteur: c.height, nom: fichier.name.replace(/\.\w+$/, '') };
}
function images() {
  const places = PLACES(); place = place || places[0][0]; const [cle, titre, origine] = places.find((p) => p[0] === place), logo = cle === 'partenaires', change = !!travail;
  const liste = travail || (D.contenu[cle] || origine).map((x) => ({ ...x }));
  const modifier = () => { if (!travail) { travail = liste; } if (!change) vue(); };
  const taper = (x, k) => (e) => { x[k] = e.target.value; if (!travail) { travail = liste; barre.hidden = false; } };
  const bouger = (i, d) => () => { const [x] = liste.splice(i, 1); liste.splice(i + d, 0, x); travail = liste; vue(); };
  const choix = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: async () => { let rates = 0; for (const f of choix.files) { try { liste.push({ titre: '', texte: '', ...await preparer(f, logo) }); } catch { rates++; } } travail = liste; vue(); if (rates) dire(pl(rates, 'fichier n\'a pas pu être lu.', 'fichiers n\'ont pas pu être lus.')); } });
  const publier = bouton('p', 'check', 'Publier sur le site', () => avec(publier, async () => {
    if (logo && liste.some((x) => !x.titre.trim())) { dire('Écrivez le nom de chaque partenaire.'); return; }
    let i = 0; const neuves = liste.filter((x) => x.donnees).length;
    for (const x of liste) if (x.donnees) { dire(`Envoi de l'image ${++i} sur ${neuves}…`); x.image = (await agir('image', { nom: x.titre || x.nom, donnees: x.donnees })).image; x.apercu = x.donnees; delete x.donnees; }
    const propre = liste.map(({ image, titre: t, texte, type, largeur, hauteur }) => ({ image, titre: t, texte, type, largeur, hauteur }));
    await agir('liste', { cle, liste: propre }); D.contenu[cle] = propre; travail = null; vue(); dire('C\'est publié. Le site est à jour.');
  }));
  const barre = el('div', { className: 'barre-bas', hidden: !change }, el('strong', { textContent: 'Changements pas encore publiés' }), el('div', { className: 'rang' }, bouton('', '', 'Annuler', () => { travail = null; vue(); }), publier));
  const champ = (t, x, k, max) => el('label', {}, t, el('input', { value: x[k] || '', maxLength: max, oninput: taper(x, k) }));
  return [el('div', { className: 'haut' }, el('h1', { textContent: 'Images du site' }), el('div', { className: 'rang' }, bouton('p', 'image-plus', 'Ajouter des images', () => choix.click()), choix)),
    el('label', {}, 'Où sur le site ?', el('select', { onchange: (e) => { if (quitter()) place = e.target.value; vue(); } }, ...places.map(([v, t]) => el('option', { value: v, textContent: t, selected: v === cle })))),
    logo && el('p', { className: 'avert', textContent: 'Affichez seulement de vrais partenaires, avec leur accord.' }),
    liste.length ? '' : el('p', { className: 'carte doux', textContent: cle === 'galerie' ? 'Aucune photo. Ajoutez vos installations, votre équipe ou vos clients avec leur accord : une partie « Konektis en images » apparaîtra sur l\'accueil.' : 'Aucune image ici. Cette partie est cachée sur le site.' }),
    el('div', { className: 'vignettes' }, ...liste.map((x, i) => el('article', { className: 'carte' }, photo(el('img', { alt: x.titre || 'Image sans titre', loading: 'lazy' }), x.donnees || x.apercu || x.image), champ(logo ? 'Nom' : 'Titre', x, 'titre', 80), logo && champ('Activité', x, 'type', 80), champ(logo ? 'Ce que vous avez fait ensemble' : 'Texte', x, 'texte', 300),
      el('div', { className: 'rang' }, bouton('i', 'arrow-up', '', bouger(i, -1), { hidden: !i, ariaLabel: 'Placer avant', title: 'Placer avant' }), bouton('i', 'arrow-down', '', bouger(i, 1), { hidden: i === liste.length - 1, ariaLabel: 'Placer après', title: 'Placer après' }), bouton('fin', 'trash-2', 'Retirer', () => { liste.splice(i, 1); travail = liste; vue(); }))))),
    barre, D.contenu[cle] && !change && origine.length ? el('div', {}, bouton('', '', 'Remettre les images d\'origine', (e) => { if (confirm(`${titre} : remettre les images d'origine ?`)) avec(e.currentTarget, async () => { await agir('liste', { cle, liste: null }); delete D.contenu[cle]; vue(); dire('Images d\'origine remises.'); }); })) : ''];
}

/* ---- Logiciels ---- */
function logiciels() {
  const zone = el('div', { className: 'duo' });
  const remplir = () => zone.replaceChildren(...base.logiciels.map((l) => {
    const r = D.contenu['fichier:' + l.id] || {}, v = (l.versions || [])[0] || {}, publie = r.statut ? r.statut === 'publie' : l.statut !== 'production', actuel = r.nomFichier || (D.liens[l.id] ? D.liens[l.id].split('/').pop() : '');
    const f = el('form', { className: 'carte' }), info = el('p', { className: 'erreur' }), s = (props, ...o) => el('select', props, ...o);
    const statut = s({}, el('option', { value: 'publie', textContent: 'Publié, on peut le télécharger', selected: publie }), el('option', { value: 'production', textContent: 'En production, sur demande', selected: !publie }));
    const numero = el('input', { value: r.numero || v.numero || '', maxLength: 20, placeholder: '1.0.0' }), date = el('input', { type: 'date', value: r.date || v.date || D.aujourdhui });
    const quoi = el('textarea', { rows: 4, value: (r.nouveautes || v.nouveautes || []).join('\n') }), fichier = s({}, el('option', { value: '', textContent: fichiers ? 'Garder le fichier actuel' : 'Chargement…' }), ...(fichiers ? fichiers.fichiers.map((x) => el('option', { value: x.id, textContent: `${x.nom} (${Math.max(0.1, x.taille / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo)`, selected: x.id === r.fichier })) : []));
    const b = el('button', { className: 'b p' }, icone('check'), 'Publier'), plus = el('div', { className: 'carte', style: 'border:0;padding:0' }, el('div', { className: 'duo', style: 'gap:.9rem;grid-template-columns:1fr 1fr' }, el('label', {}, 'Version', numero), el('label', {}, 'Date', date)), el('label', {}, 'Nouveautés', el('small', { textContent: 'Une par ligne' }), quoi), el('label', {}, 'Fichier donné aux clients', fichier));
    const voir = () => { plus.hidden = statut.value !== 'publie'; }; statut.onchange = voir; voir();
    f.onsubmit = (e) => { e.preventDefault(); info.textContent = '';
      if (statut.value === 'publie' && !numero.value.trim()) { info.textContent = 'Écrivez le numéro de la version.'; return; }
      if (statut.value === 'publie' && !fichier.value && !actuel) { info.textContent = 'Choisissez d\'abord le fichier que les clients vont recevoir.'; return; }
      avec(b, async () => { const garde = fichier.value || r.fichier || ''; await agir('logiciel', { id: l.id, statut: statut.value, numero: numero.value.trim(), date: date.value, nouveautes: quoi.value.split('\n'), fichier: garde }); const t = await agir('tout'); D = t; remplir(); dire(`${l.nom} est à jour sur le site.`); }); };
    f.append(el('h2', { textContent: l.nom }), el('p', { className: 'etat' + (publie && actuel ? '' : ' non'), textContent: !publie ? 'En production' : actuel ? `Fichier actuel : ${actuel}` : 'Aucun fichier choisi. Les numéros arrivent, mais les gens ne reçoivent rien.' }), el('label', {}, 'État', statut), plus, info, b); return f;
  }));
  const dossier = el('span'), ouvrir = () => { if (fichiers) dossier.replaceChildren(lien('p', 'external-link', 'Ouvrir le dossier Drive', fichiers.dossier)); };
  const lireFichiers = async () => { try { fichiers = await agir('fichiers'); ouvrir(); remplir(); } catch (e) { dire(lireErreur(e)); } };
  remplir(); ouvrir(); if (!fichiers) lireFichiers();
  return [el('h1', { textContent: 'Logiciels et fichiers' }), el('section', { className: 'carte' }, el('p', { textContent: 'Déposez le fichier .zip dans le dossier Drive, cliquez sur « Relire le dossier », puis choisissez-le ici. Le lien est donné seulement après le numéro de téléphone.' }), el('div', { className: 'rang' }, dossier, bouton('', 'refresh-cw', 'Relire le dossier', (e) => avec(e.currentTarget, lireFichiers)))), zone];
}

/* ---- Avis ---- */
function avis() {
  return [el('h1', { textContent: 'Avis des clients' }), D.avis.length ? '' : el('p', { className: 'carte doux', textContent: 'Aucun avis pour le moment.' }), ...D.avis.map((a) => el('article', { className: 'carte' },
    el('div', { className: 'haut' }, el('h2', { textContent: `${a.nom}${a.commerce ? ', ' + a.commerce : ''}` }), el('span', { className: 'etat' + (a.affiche ? '' : ' non'), textContent: a.affiche ? 'Affiché' : 'Caché' })), el('p', { textContent: a.texte }), el('p', { className: 'doux', textContent: `${a.note} sur 5, ${nomPage(a.logiciel)}, ${quand(a.date)}` }),
    el('div', {}, bouton('', '', a.affiche ? 'Cacher sur le site' : 'Afficher sur le site', (e) => avec(e.currentTarget, async () => { await agir('avis', { ligne: a.ligne, nom: a.nom, texte: a.texte, oui: !a.affiche }); a.affiche = !a.affiche; vue(); })))))].filter(Boolean);
}

/* ---- Mot de passe et sortie ---- */
function compte() {
  const c = (t, a) => { const i = el('input', { type: 'password', required: true, autocomplete: a }); return [i, el('label', {}, t, i)]; }, [ancien, l1] = c('Mot de passe actuel', 'current-password'), [neuf, l2] = c('Nouveau mot de passe', 'new-password'); l2.append(el('small', { textContent: 'Au moins 10 caractères' }));
  const info = el('p', { className: 'erreur' }), b = el('button', { className: 'b p' }, 'Changer le mot de passe'), d = el('dialog', { onclose: () => d.remove() }, el('div', {}, el('h2', { textContent: 'Mot de passe et sortie' }), el('form', { onsubmit: async (e) => {
    e.preventDefault(); b.disabled = true; info.textContent = '';
    try { const r = await agir('passe', { ancien: ancien.value.trim(), nouveau: neuf.value.trim() }); localStorage.setItem(CLE, r.jeton); d.close(); dire('Mot de passe changé. Les autres appareils sont déconnectés.'); } catch (x) { info.textContent = lireErreur(x); b.disabled = false; }
  } }, l1, l2, info, b), el('div', { className: 'rang' }, bouton('fin', 'log-out', 'Quitter le panneau', async () => { if (!quitter()) return; d.close(); try { await agir('sortir'); } catch { /* hors ligne */ } localStorage.removeItem(CLE); entree(); }), bouton('', '', 'Fermer', () => d.close()))));
  document.body.append(d); d.showModal();
}

addEventListener('beforeunload', (e) => { if (travail) e.preventDefault(); });
setInterval(() => { if (D && !document.hidden) charger(); }, 60000);
document.addEventListener('visibilitychange', () => { if (D && !document.hidden) charger(); });
fetch('logiciels.json', { cache: 'no-cache' }).then((r) => r.json()).then((b) => { base = b; url = avisUrl = b.avisUrl; return jeton() ? charger(true) : entree(); }).catch(() => { app.replaceChildren(el('p', { className: 'attente', textContent: 'Le panneau n\'a pas pu s\'ouvrir. Rechargez la page.' })); });
