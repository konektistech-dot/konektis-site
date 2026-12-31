// Contenu du site : logiciels.json et avis.json (voir README.md).
const $ = (id) => document.getElementById(id);
const CALME = matchMedia('(prefers-reduced-motion: reduce)').matches;
function el(tag, props = {}, ...enfants) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...enfants.filter(Boolean));
  return n;
}
function icone(nom) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', 'icones.svg?v=8#' + nom); s.append(u);
  return s;
}
const dateFr = (d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { dateStyle: 'long' });
const lire = (f) => fetch(f, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });

// Lien WhatsApp (ou e-mail) avec un message déjà écrit
function lienMessage(c, texte) {
  if (c.whatsapp) return `https://wa.me/${c.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(texte)}`;
  return `mailto:${c.email}?subject=Konektis&body=${encodeURIComponent(texte)}`;
}

/* ---- Mémoire du navigateur, images et visites ---- */
const memo = { lire(k) { try { return localStorage.getItem('konektis-' + k); } catch { return null; } }, garder(k, v) { try { localStorage.setItem('konektis-' + k, v); } catch { /* navigation privée */ } } };
const LIEU = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone === 'America/Port-au-Prince' ? 'Haïti' : 'Ailleurs'; } catch { return 'Ailleurs'; } })();
const MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
const envoyer = (url, o) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) }).then((r) => r.json()); // text/plain : accepté par Google sans vérification préalable
// Une image ajoutée dans le panneau vient de Google Drive : deux adresses possibles, puis une copie par le script
let avisUrl = '';
function photo(n, src, alt, largeur, hauteur) {
  n.alt = alt; if (largeur) { n.width = largeur; n.height = hauteur; }
  const id = /^drive:([\w-]+)$/.exec(src), suite = id ? [`https://lh3.googleusercontent.com/d/${id[1]}=w1600`, `https://drive.google.com/thumbnail?id=${id[1]}&sz=w1600`] : [src];
  let secours = !!id;
  n.onerror = () => {
    if (suite.length) n.src = suite.shift();
    else if (secours) { secours = false; fetch(`${avisUrl}?image=${id[1]}`).then((r) => r.json()).then((r) => { if (r.ok) n.src = r.donnees; }).catch(() => {}); }
  };
  n.src = suite.shift(); return n;
}
// Compte les visites, sans cookie et sans identifier la personne. Vos propres visites ne comptent pas.
function compter(page) {
  if (!avisUrl || memo.lire('gestion') || /bot|crawl|spider|preview|lighthouse/i.test(navigator.userAgent)) return;
  const de = new URLSearchParams(location.search).get('de') || '', ref = document.referrer; let origine = 'Direct';
  try { origine = sessionStorage.getItem('konektis-origine') || ''; } catch { /* navigation privée */ }
  if (!origine) {
    const q = `${de} ${ref && !ref.startsWith(location.origin) ? ref : ''} ${/[?&]fbclid=/.test(location.search) ? 'facebook' : ''}`.toLowerCase();
    origine = /facebook|fb\./.test(q) ? 'Facebook' : /whatsapp|wa\.me/.test(q) ? 'WhatsApp' : /instagram/.test(q) ? 'Instagram' : /google\./.test(q) ? 'Google' : /http/.test(q) ? 'Autre site' : 'Direct';
    try { sessionStorage.setItem('konektis-origine', origine); } catch { /* navigation privée */ }
  }
  const jour = new Date().toDateString(), nouveau = memo.lire('vu') !== jour; memo.garder('vu', jour);
  const corps = JSON.stringify({ action: 'visite', page, origine, appareil: MOBILE ? 'Téléphone' : 'Ordinateur', lieu: LIEU, nouveau });
  if (!(navigator.sendBeacon && navigator.sendBeacon(avisUrl, new Blob([corps], { type: 'text/plain' })))) fetch(avisUrl, { method: 'POST', mode: 'no-cors', body: corps }).catch(() => {});
}

/* ---- Contenu changé dans le panneau (gestion.html) ---- */
function avecContenu(base, contenu) {
  const d = structuredClone(base);
  d.partenaires = contenu.partenaires || (d.partenaires || []).map((p) => ({ image: p.logo, titre: p.nom, type: p.type, texte: p.texte, largeur: p.largeur, hauteur: p.hauteur }));
  d.galerie = contenu.galerie || [];
  d.logiciels.forEach((a) => {
    if (contenu['captures:' + a.id]) a.captures = contenu['captures:' + a.id];
    const f = contenu['fichier:' + a.id]; if (!f) return;
    if (f.statut === 'production') { a.statut = 'production'; return; }
    delete a.statut; a.versions = [{ numero: f.numero, date: f.date, nouveautes: f.nouveautes }, ...(a.versions || []).filter((v) => v.numero !== f.numero)];
  });
  return d;
}

/* ---- Téléchargement : le lien arrive après le numéro de téléphone ---- */
function telecharger(app, c) {
  const v = app.versions[0], d = el('dialog', { className: 'fenetre' }); d.setAttribute('aria-labelledby', 'f-titre');
  const champ = (props) => el('input', props), info = el('p', { className: 'note' }); info.setAttribute('role', 'status');
  const tel = champ({ type: 'tel', name: 'telephone', required: true, autocomplete: 'tel', maxLength: 25, placeholder: '3710 2201', value: memo.lire('telephone') || '' });
  const nom = champ({ type: 'text', name: 'nom', maxLength: 60, autocomplete: 'name', placeholder: 'Facultatif', value: memo.lire('nom') || '' }), piege = champ({ type: 'text', name: 'site', tabIndex: -1, autocomplete: 'off' });
  const b = el('button', { type: 'submit', className: 'btn' }, icone('download'), 'Télécharger');
  const f = el('form', { className: 'avis-form' }, el('h2', { id: 'f-titre', textContent: `Télécharger ${app.nom}` }),
    el('p', { textContent: 'Inscrivez votre numéro WhatsApp ou de téléphone pour recevoir le fichier.' }),
    el('label', {}, 'Votre numéro ', tel, el('small', { textContent: 'Hors d\'Haïti, commencez par + et le code du pays.' })), el('label', {}, 'Votre nom ', nom), el('div', { hidden: true }, piege), b, info,
    el('p', { className: 'note', textContent: 'Konektis garde votre numéro pour vous aider et vous parler de ses logiciels. Il n\'est jamais publié.' }));
  const x = el('button', { type: 'button', className: 'fermer', ariaLabel: 'Fermer', onclick: () => d.close() }, icone('x'));
  tel.oninput = () => { tel.removeAttribute('aria-invalid'); info.textContent = ''; };
  f.onsubmit = async (e) => {
    e.preventDefault(); const t = tel.value.trim(), wa = lienMessage(c, `Bonjour, je souhaite télécharger ${app.nom}. Mon numéro : ${t}. Mon nom : ${nom.value.trim()}`);
    const secours = () => info.replaceChildren('Le téléchargement n\'est pas disponible pour le moment. Réessayez, ou ', el('a', { href: wa, target: '_blank', rel: 'noopener', textContent: 'demandez le fichier par WhatsApp' }), '.');
    b.disabled = true; info.textContent = 'Un instant…';
    try {
      if (!c.avisUrl) throw new Error();
      const r = await envoyer(c.avisUrl, { action: 'telecharger', telephone: t, nom: nom.value, logiciel: app.id, titre: app.nom, version: v.numero, lieu: LIEU, site: piege.value });
      if (r.erreur === 'numero') { tel.setAttribute('aria-invalid', 'true'); tel.focus(); info.textContent = 'Vérifiez ce numéro : 8 chiffres pour Haïti, ou + et le code du pays.'; return; }
      if (!r.ok) throw new Error(r.erreur);
      memo.garder('telephone', t); memo.garder('nom', nom.value.trim());
      const pret = /^https:\/\//.test(r.lien || '');
      f.replaceChildren(el('h2', { id: 'f-titre', tabIndex: -1, textContent: pret ? 'Merci, le téléchargement commence' : 'Merci, votre numéro est enregistré' }),
        el('p', {}, ...(pret ? ['Rien ne se passe ? ', el('a', { href: r.lien, textContent: 'Télécharger le fichier' }), '.'] : ['Nous vous envoyons le fichier par WhatsApp ou par téléphone.'])),
        MOBILE && pret && el('p', { textContent: 'Ce logiciel s\'installe sur un PC Windows. Sur votre téléphone, vous ne pourrez pas l\'ouvrir : revenez sur cette page depuis le PC.' }),
        el('p', {}, 'Besoin d\'aide ? ', el('a', { href: lienMessage(c, `Bonjour, j'ai téléchargé ${app.nom} et j'ai besoin d'aide.`), target: '_blank', rel: 'noopener', textContent: 'Écrivez-nous sur WhatsApp' }), '.'));
      f.querySelector('h2').focus(); if (pret) location.href = r.lien;
    } catch { secours(); } finally { b.disabled = false; }
  };
  d.append(x, f); d.onclick = (e) => { if (e.target === d) d.close(); }; d.onclose = () => d.remove();
  document.body.append(d); d.showModal(); tel.focus();
}

/* ---- Apparition au défilement ---- */
const vus = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); vus.unobserve(e.target); } }), { threshold: 0.18 });
function animer(racine = document) {
  racine.querySelectorAll('h2, .scene, .produit, .voies > a, .benefices > div, .etapes > li, .parcours > li, .reserver, .visite, .contacts > a, .un-avis, .usage p, .partenaire, .galerie figure').forEach((n) => {
    if (n.matches('.monte, .mots')) return;
    n.classList.add(n.tagName === 'H2' ? 'mots' : 'monte');
    if (n.tagName === 'H2') mots(n);
    n.style.setProperty('--rang', [...n.parentNode.children].indexOf(n) % 3);
    vus.observe(n);
  });
  racine.querySelectorAll('.produit, .voies > a, .partenaire > div').forEach((n) => incliner(n, true));
  racine.querySelectorAll('.p-visuel').forEach((n) => incliner(n, false));
}

/* ---- Rubans rouges : ils ondulent, suivent la souris et accélèrent au défilement ---- */
const souris = { x: 0.5, y: 0.5 }, elan = { v: 0, phase: 0, avant: scrollY };
addEventListener('pointermove', (e) => { souris.x = e.clientX / innerWidth; souris.y = e.clientY / innerHeight; }, { passive: true });
// Position (part de la hauteur), ampleur, largeur, vitesse, décalage
const RUBANS = {
  accueil: [[0.8, 0.07, 0.17, 0.34, 0], [0.86, 0.09, 0.1, -0.26, 2.2], [0.74, 0.05, 0.05, 0.5, 4.1]],
  tete: [[0.5, 0.16, 0.16, 0.3, 0.6], [0.62, 0.12, 0.09, -0.24, 3]],
  avis: [[0.36, 0.12, 0.15, 0.3, 1], [0.7, 0.12, 0.12, -0.26, 3.4]],
  bloc: [[0.2, 0.08, 0.15, 0.22, 0], [0.55, 0.1, 0.18, -0.2, 2], [0.88, 0.08, 0.13, 0.26, 4]],
};
// Mesure la fluidité : sur un PC lent, moins d'images, puis des rubans immobiles et un verre simple
const debit = { niveau: 0, n: 0, total: 0, avant: 0 };
function mesurer(ms) {
  const d = ms - debit.avant; debit.avant = ms;
  if (d <= 0 || d > 400) return;
  debit.total += d; if (++debit.n < 40) return;
  const m = debit.total / debit.n; debit.n = debit.total = 0;
  if (m > 42 && debit.niveau < 2 && ++debit.niveau === 2) document.documentElement.classList.add('leger');
}
function rubans(cv) {
  const g = cv.getContext('2d'), sorte = cv.dataset.rubans, clair = sorte === 'bloc';
  let L = 0, H = 0, visible = false, image = 0, sx = 0.5, sy = 0.5;
  const taille = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5); L = cv.clientWidth; H = cv.clientHeight;
    cv.width = L * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); dessiner(CALME ? 3 : performance.now() / 1000);
  };
  function dessiner(ms) {
    const t = ms + elan.phase, h = Math.min(H, 1000), pas = Math.max(7, L / 150);
    sx += (souris.x - sx) * 0.05; sy += (souris.y - sy) * 0.05; g.clearRect(0, 0, L, H);
    for (const [pos, amp, larg, vit, dec] of RUBANS[sorte]) {
      const bord = (x) => {
        const u = x / L, c = Math.abs(u - 0.5) * 2;
        const leve = sorte === 'accueil' ? -Math.pow(c, 2.4) * h * 0.2 * Math.min(1, L / 1000) : sorte === 'tete' ? (0.5 - u) * h * 0.75 : 0;
        const pres = Math.exp(-Math.pow((u - sx) * 4, 2)) * (sy - 0.5) * h * 0.12;
        const y = H * pos + leve + pres + Math.sin(u * 4.6 + t * vit + dec) * h * amp + Math.sin(u * 9 - t * vit * 0.7 + dec * 2) * h * amp * 0.25;
        const tour = u * 5.2 + t * vit * 1.3 + dec, w = h * larg * 0.5;
        return [y - Math.sin(tour) * w - w * 0.12, y + Math.sin(tour) * w + w * 0.12, tour];
      };
      let p = bord(-pas);
      for (let x = 0; x <= L + pas; x += pas) {
        const q = bord(x), face = Math.sin(q[2]), eclat = Math.pow(Math.max(0, Math.sin(q[2] + 0.9)), 10), ombre = 0.5 + 0.5 * Math.abs(face);
        if (clair) g.fillStyle = `rgba(255,${120 + 90 * eclat | 0},${105 + 95 * eclat | 0},${0.07 + 0.13 * ombre})`;
        else { const f = face > 0 ? 1 : 0.76; g.fillStyle = `rgb(${(150 + 78 * ombre) * f + (255 - 228 * f) * eclat * 0.7 | 0},${(8 + 18 * ombre) * f + 115 * eclat | 0},${(8 + 14 * ombre) * f + 105 * eclat | 0})`; }
        const r = clair ? 0 : 0.8;
        g.beginPath(); g.moveTo(x - pas - r, p[0]); g.lineTo(x + r, q[0]); g.lineTo(x + r, q[1]); g.lineTo(x - pas - r, p[1]); g.fill(); p = q;
      }
      // Fils de lumière dans le ruban
      g.lineWidth = 1; g.strokeStyle = clair ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.3)';
      for (const k of [0.18, 0.5, 0.82]) { g.beginPath(); for (let x = -pas; x <= L + pas; x += pas) { const q = bord(x); g.lineTo(x, q[0] + (q[1] - q[0]) * k); } g.stroke(); }
    }
  }
  let tic = 0;
  function boucle(ms) { image = 0; if (!visible || debit.niveau === 2) return; mesurer(ms); if (!debit.niveau || ++tic % 2) dessiner(ms / 1000); image = requestAnimationFrame(boucle); }
  new ResizeObserver(taille).observe(cv);
  if (!CALME) new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !image) image = requestAnimationFrame(boucle); }).observe(cv);
}

/* ---- Titres découpés et panneaux qui s'inclinent sous la souris ---- */
function lettres() {
  const h = document.querySelector('.hero h1'); if (!h) return;
  h.setAttribute('aria-label', h.textContent.trim()); let i = 0;
  h.querySelectorAll('span').forEach((s) => { s.setAttribute('aria-hidden', 'true'); s.replaceChildren(...[...s.textContent].map((c) => { const l = el('span', { className: 'lettre', textContent: c === ' ' ? '\u00a0' : c }); l.style.setProperty('--i', i++); return l; })); });
}
function mots(h) {
  if (h.firstElementChild || h.classList.contains('cache')) return;
  h.replaceChildren(...h.textContent.trim().split(/\s+/).flatMap((m, i) => { const s = el('span', { className: 'mot' }, el('span', { textContent: m })); s.style.setProperty('--i', i); return i ? [' ', s] : [s]; }));
}
function incliner(n, force) {
  if (n.dataset.incline || CALME || !matchMedia('(hover:hover)').matches) return;
  n.dataset.incline = '1'; if (force) n.classList.add('reflet');
  n.addEventListener('pointermove', (e) => {
    const r = n.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, dx = x - 0.5, dy = y - 0.5;
    n.style.setProperty('--mx', x * 100 + '%'); n.style.setProperty('--my', y * 100 + '%');
    n.style.setProperty('--ax', -dy); n.style.setProperty('--ay', dx || 0.001); n.style.setProperty('--angle', Math.hypot(dx, dy) * (r.width > 700 ? 5 : 13) + 'deg');
  });
  n.addEventListener('pointerleave', () => n.style.setProperty('--angle', '0deg'));
}

/* ---- Menu et câble de l'histoire ---- */
function defilement() {
  const liens = [...document.querySelectorAll('[data-nav]')], page = document.body.dataset.page, cible = page ? null : liens.map((a) => $(a.dataset.nav));
  const cable = document.querySelector('.cable'), barre = document.querySelector('.capsule'), borne = (x) => Math.min(1, Math.max(0, x));
  let attente = false;
  const maj = () => {
    attente = false;
    let actif = page === 'partenaires' ? page : 'logiciels';
    if (cible) { actif = 'accueil'; cible.forEach((s) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.45) actif = s.id; }); if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) actif = 'contact'; }
    liens.forEach((a) => { if (a.dataset.nav === actif) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    const ici = liens.find((a) => a.dataset.nav === actif);
    if (ici) for (const [k, v] of [['--cx', ici.offsetLeft], ['--cy', ici.offsetTop], ['--cw', ici.offsetWidth], ['--ch', ici.offsetHeight]]) barre.style.setProperty(k, v + 'px');
    if (cable) { const r = cable.getBoundingClientRect(); cable.style.setProperty('--p', CALME ? 1 : borne((innerHeight * 0.7 - r.top) / r.height)); }
    if (CALME) return;
    elan.phase += Math.min(120, Math.abs(scrollY - elan.avant)) * 0.0022; elan.avant = scrollY;
    document.querySelectorAll('.rouge-bloc').forEach((n) => n.style.setProperty('--e', borne((innerHeight - n.getBoundingClientRect().top) / (innerHeight * 0.7)).toFixed(3)));
    document.querySelectorAll('.scene .cadre').forEach((n) => { const r = n.parentNode.getBoundingClientRect(); n.style.setProperty('--d', Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight)).toFixed(3)); });
    const cartes = [...document.querySelectorAll('.produit')];
    cartes.forEach((n, i) => { n.style.setProperty('--rang-carte', i); const s = cartes[i + 1]; if (s) n.style.setProperty('--couvert', borne(1 - (s.offsetTop - n.offsetTop) / n.offsetHeight).toFixed(3)); });
  };
  addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
  addEventListener('resize', maj); maj();
}

/* ---- Avis : feuille Google (avisUrl dans logiciels.json) et avis.json ---- */
function etoiles(n) { return el('span', { className: 'note-etoiles', role: 'img', ariaLabel: `${n} sur 5` }, ...[1, 2, 3, 4, 5].map((i) => el('i', { className: i <= n ? 'plein' : '' }))); }
function afficherAvis(avis, logiciels, id) {
  const zone = $('avis-liste'); if (!zone) return;
  const liste = avis.filter((a) => !id || a.logiciel === id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!liste.length) {
    zone.replaceChildren(el('div', { className: 'premier' }, etoiles(0), el('p', { className: 'fort', textContent: 'Soyez la première personne à donner son avis.' }),
      el('p', { textContent: 'Vous utilisez un logiciel Konektis ? Dites-nous ce qui vous aide et ce que nous pouvons améliorer.' })));
    return;
  }
  const moyenne = liste.reduce((s, a) => s + a.note, 0) / liste.length;
  zone.replaceChildren(el('p', { className: 'moyenne' }, el('strong', { textContent: moyenne.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) }), ` sur 5, ${liste.length} avis`),
    ...liste.map((a) => { const l = logiciels.find((x) => x.id === a.logiciel);
      return el('article', { className: 'un-avis' }, etoiles(a.note), el('p', { textContent: a.texte }),
        el('p', { className: 'auteur' }, el('strong', { textContent: a.nom }), a.commerce && `, ${a.commerce}`, !id && l && el('span', { textContent: l.nom }))); }));
}
function choixLogiciel(logiciels, id) {
  const s = $('avis-form') && $('avis-form').logiciel; if (!s) return;
  s.replaceChildren(...logiciels.map((l) => el('option', { value: l.id, textContent: l.nom, selected: l.id === id })));
  $('choix-logiciel').hidden = !!id || logiciels.length < 2;
}
function formulaire(trouver, c, id, ajouter) {
  const f = $('avis-form'); if (!f) return;
  const b = f.querySelector('button'), info = f.querySelector('.note'); info.setAttribute('role', 'status');
  if (c.avisUrl) { b.replaceChildren(icone('star'), 'Publier mon avis'); info.textContent = 'Votre avis apparaît tout de suite sur cette page.'; }
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const l = trouver(f.logiciel.value), v = (n) => f.elements[n].value.trim();
    const wa = lienMessage(c, `Bonjour Konektis, voici mon avis sur ${l ? l.nom : 'vos logiciels'}.\n\nNote : ${v('note')} sur 5\nNom : ${v('nom')}\nCommerce : ${v('commerce') || '-'}\nAvis : ${v('texte')}\n\nJ'accepte la publication de mon nom et de mon avis sur le site.`);
    if (!c.avisUrl) { window.open(wa, '_blank', 'noopener'); return; }
    const a = { nom: v('nom'), commerce: v('commerce'), logiciel: f.logiciel.value, note: Number(v('note')), texte: v('texte'), accord: true, site: v('site') };
    b.disabled = true; info.textContent = 'Envoi de votre avis…';
    try {
      const r = await envoyer(c.avisUrl, { action: 'avis', ...a });
      if (!r.ok) throw new Error(r.erreur);
      ajouter({ ...a, date: new Date().toISOString() }); f.reset();
      info.textContent = 'Merci ! Votre avis est publié.';
    } catch (x) {
      if (x.message === 'lien') info.textContent = 'Retirez le lien de votre message, puis réessayez.';
      else info.replaceChildren('Votre avis n\'a pas pu être enregistré. Réessayez, ou ', el('a', { href: wa, target: '_blank', rel: 'noopener', textContent: 'envoyez-le par WhatsApp' }), '.');
    } finally { b.disabled = false; }
  });
}

/* ---- Logiciels ---- */
const pageDe = (a) => 'logiciel.html?nom=' + encodeURIComponent(a.id);
const enProduction = (a) => a.statut === 'production';
function boutonsReserver(app, c) {
  return [el('a', { className: 'btn', href: lienMessage(c, `Bonjour, je souhaite une démonstration de ${app.nom}. Mon nom et mon établissement : `) }, icone('monitor'), 'Demander une démonstration'),
    el('a', { className: 'btn second', href: lienMessage(c, `Bonjour, je souhaite précommander ${app.nom}. Mon nom et mon établissement : `) }, icone('calendar-check'), 'Précommander')];
}
// Illustrations des logiciels : trois téléphones, ou les postes reliés d'une clinique
const POSTES = [['clipboard-list', 'Accueil', 130, 95], ['stethoscope', 'Médecins', 470, 95], ['wallet', 'Caisse', 85, 300], ['flask-conical', 'Laboratoire', 515, 300], ['monitor', "Salle d'attente", 300, 425]];
function illustration(app) {
  if (app.visuel === 'telephones') return el('div', { className: 'telephones', role: 'img', ariaLabel: `Le menu de ${app.nom} sur le téléphone d'un client` },
    ...['resto-tel-accueil', 'resto-tel-menu', 'resto-tel-plat'].map((n) => el('img', { src: `images/${n}.webp`, alt: '', width: 585, height: 1200 })));
  if (app.visuel === 'reseau') {
    const d = el('div', { className: 'reseau', role: 'img', ariaLabel: `Schéma : accueil, médecins, caisse, laboratoire et salle d'attente reliés au serveur de la clinique` });
    d.innerHTML = `<svg viewBox="0 0 600 520" aria-hidden="true">${POSTES.map(([, , x, y], i) => `<path class="fil" d="M300 225L${x} ${y}"/><circle class="signal" r="6" style="offset-path:path('M300 225L${x} ${y}');animation-delay:${i * 0.7}s"/>`).join('')}
      <circle class="halo" cx="300" cy="225" r="86"/><circle class="centre" cx="300" cy="225" r="62"/><use href="icones.svg?v=8#file-text" x="273" y="198" width="54" height="54"/>
      ${POSTES.map(([ic, t, x, y]) => `<circle class="poste" cx="${x}" cy="${y}" r="42"/><use href="icones.svg?v=8#${ic}" x="${x - 18}" y="${y - 18}" width="36" height="36"/><text x="${x}" y="${y + 70}">${t}</text>`).join('')}</svg>`;
    return d;
  }
  return null;
}
function bouton(app, c) {
  const v = app.versions && app.versions[0];
  if (v) return el('button', { type: 'button', className: 'btn', onclick: () => telecharger(app, c) }, icone('download'), `Télécharger la version ${v.numero}`);
  return el('a', { className: 'btn', href: lienMessage(c, `Bonjour, je souhaite une démonstration de ${app.nom}. Mon nom : `) }, icone('message-circle'), 'Demander une démonstration');
}
function carte(app) {
  const cap = app.captures && app.captures[0], dessin = illustration(app);
  return el('a', { className: 'produit', href: pageDe(app) },
    el('div', { className: 'produit-texte' }, el('span', { className: 'p-icone' }, icone(app.icone || 'app-window')), enProduction(app) && el('span', { className: 'statut', textContent: 'En production, démonstration disponible' }), el('h3', { textContent: app.nom }), el('p', { className: 'fort', textContent: app.accroche || '' }),
      el('p', { textContent: app.description }), el('span', { className: 'btn' }, enProduction(app) ? 'Voir la présentation ' : 'Voir le logiciel ', icone('arrow-right'))),
    dessin ? el('div', { className: 'produit-dessin' }, dessin) : cap && el('div', { className: 'produit-image' }, photo(el('img', { loading: 'lazy' }), cap.image, `Écran de ${app.nom}`, 1600, 1000)));
}
function pageLogiciel(app, c) {
  document.title = `${app.nom} | Konektis`;
  document.querySelector('meta[name=description]').content = app.description;
  $('p-icone').replaceChildren(icone(app.icone || 'app-window')); $('p-nom').textContent = app.nom; $('p-accroche').textContent = app.accroche || ''; $('p-description').textContent = app.description;
  const prod = enProduction(app); $('installer').hidden = $('avis').hidden = prod; $('p-statut').hidden = $('reserver').hidden = !prod;
  document.querySelector('[data-nav=avis]').href = '#avis';
  if (prod) {
    $('p-actions').replaceChildren(...boutonsReserver(app, c)); $('p-reserver-actions').replaceChildren(...boutonsReserver(app, c));
    $('p-reserver').textContent = `${app.nom} est encore en production, mais une démonstration est déjà possible. Écrivez-nous pour le voir fonctionner ou pour le précommander.`;
    document.querySelector('[data-nav=avis]').href = 'index.html#avis';
  } else $('p-actions').replaceChildren(bouton(app, c), app.licence ? el('a', { className: 'lien', href: lienMessage(c, `Bonjour, je souhaite acheter une licence ${app.nom}. Mon nom : `), textContent: 'Acheter une licence' }) : '');
  $('p-systeme').textContent = [app.systeme && app.systeme + '.', app.licence].filter(Boolean).join(' '); $('p-usage').textContent = app.usage || app.description;
  if (app.parcours) {
    $('parcours').hidden = false; $('p-parcours').textContent = app.parcours.titre;
    $('p-etapes').replaceChildren(...app.parcours.etapes.map((x) => el('li', {}, el('span', { className: 'p-icone' }, icone(x.icone)), el('h3', { textContent: x.titre }), el('p', { textContent: x.texte }))));
  }
  if (app.etapes) $('p-installer').replaceChildren(...app.etapes.map((x) => el('li', {}, icone(x.icone), el('h3', { textContent: x.titre }), el('p', { textContent: x.texte }))));
  const caps = app.captures || [], dessin = illustration(app); $('p-visuel').replaceChildren();
  if (dessin) $('p-visuel').append(dessin); else if (caps[0]) $('p-visuel').append(photo(el('img', { className: 'ecran' }), caps[0].image, `Écran principal de ${app.nom}`, caps[0].largeur || 1600, caps[0].hauteur || 1000));
  if (app.id === 'gestion-de-caisse-pro') $('p-visuel').append(el('img', { className: 'ticket', src: 'images/ticket.webp', alt: 'Ticket de caisse imprimé par le logiciel', width: 416, height: 720 }));
  $('p-benefices').replaceChildren(...(app.benefices || []).map((b) => el('div', {}, icone(b.icone), el('h3', { textContent: b.titre }), el('p', { textContent: b.texte }))));
  // Visite des écrans
  const fig = $('p-ecran'), img = fig.querySelector('img'), txt = fig.querySelector('figcaption');
  const montrer = (i, focus) => {
    [...$('p-onglets').children].forEach((o, j) => { o.setAttribute('aria-selected', j === i); o.tabIndex = j === i ? 0 : -1; if (j === i && focus) o.focus(); });
    fig.classList.remove('change'); void fig.offsetWidth; fig.classList.add('change');
    photo(img, caps[i].image, `Écran : ${caps[i].titre || app.nom}`, caps[i].largeur || 1600, caps[i].hauteur || 1000); txt.textContent = caps[i].texte; fig.setAttribute('aria-labelledby', 'o' + i);
  };
  $('ecrans').hidden = !caps.length;
  if (caps.length) {
    $('p-onglets').replaceChildren(...caps.map((x, i) => { const b = el('button', { type: 'button', id: 'o' + i, textContent: x.titre || `Écran ${i + 1}` }); b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'p-ecran'); b.onclick = () => montrer(i); return b; }));
    $('p-onglets').onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = [...$('p-onglets').children].indexOf(document.activeElement); montrer((i + d + caps.length) % caps.length, true); };
    montrer(0);
  }
  $('p-versions').replaceChildren(...(app.versions || []).map((v) => el('li', {}, el('strong', { textContent: `Version ${v.numero}` }), v.date && el('span', { textContent: dateFr(v.date) }),
    v.nouveautes && el('ul', {}, ...v.nouveautes.map((n) => el('li', { textContent: n }))), v === app.versions[0] && el('button', { type: 'button', className: 'btn', onclick: () => telecharger(app, c) }, icone('download'), 'Télécharger'))));
}
function contacts(c) {
  document.querySelectorAll('[data-message]').forEach((a) => { a.href = lienMessage(c, a.dataset.message); });
  if ($('coordonnees')) $('coordonnees').append(...[
    ['message-circle', 'WhatsApp', c.whatsapp, c.whatsapp && lienMessage(c, 'Bonjour Konektis, ')],
    ['phone', 'Téléphone', c.telephone, 'tel:' + String(c.telephone).replace(/[^+\d]/g, '')], ['mail', 'E-mail', c.email, 'mailto:' + c.email],
  ].filter((x) => x[2]).map(([i, t, v, h]) => el('a', { href: h }, icone(i), el('span', { textContent: t }), el('strong', { textContent: v }))));
}

function partenaires(liste) {
  document.querySelectorAll('[data-partenaires]').forEach((z) => { z.replaceChildren(...liste.map((p) => el('figure', { className: 'partenaire' },
    el('div', {}, photo(el('img'), p.image, `Logo : ${p.titre}`, p.largeur, p.hauteur)), el('figcaption', {}, el('strong', { textContent: p.titre }), p.type && el('span', { textContent: p.type }), p.texte && el('p', { textContent: p.texte })))));
    if (z.parentNode.id === 'partenaires') z.parentNode.hidden = !liste.length; });
}
function galerie(liste) {
  if (!$('galerie')) return; $('galerie').hidden = !liste.length;
  $('p-galerie').replaceChildren(...liste.map((x) => el('figure', {}, photo(el('img', { loading: 'lazy' }), x.image, x.titre || 'Photo de Konektis', x.largeur, x.hauteur), (x.titre || x.texte) && el('figcaption', {}, x.titre && el('strong', { textContent: x.titre }), x.texte && el('span', { textContent: x.texte })))));
}

document.querySelectorAll('[data-rubans]').forEach(rubans); lettres(); defilement(); animer();
Promise.all([lire('logiciels.json'), lire('avis.json').catch(() => [])]).then(([base, avis]) => {
  avisUrl = base.avisUrl; const c = { ...base.contact, avisUrl }, page = document.body.dataset.page; let d, contenu = {}, id = '';
  try { contenu = JSON.parse(memo.lire('contenu')) || {}; } catch { /* mémoire abîmée */ }
  const app = () => d.logiciels.find((a) => a.id === new URLSearchParams(location.search).get('nom')) || d.logiciels[0];
  const montrerAvis = () => { if (page !== 'partenaires') afficherAvis(avis, d.logiciels, id); animer(); };
  // "sur" : la réponse du panneau est arrivée. Les logos et les photos l'attendent, pour ne jamais montrer une image retirée.
  const montrer = (sur) => {
    d = avecContenu(base, contenu);
    if (page === 'logiciel') { id = app().id; pageLogiciel(app(), c); } else if (page !== 'partenaires') $('liste').replaceChildren(...d.logiciels.map(carte));
    if (sur) { partenaires(d.partenaires); galerie(d.galerie); }
    choixLogiciel(d.logiciels.filter((a) => !enProduction(a)), id); montrerAvis();
  };
  contacts(c); montrer(!avisUrl);
  formulaire((x) => d.logiciels.find((a) => a.id === x), c, id, (a) => { avis.push(a); montrerAvis(); $('avis-liste').scrollIntoView({ block: 'center' }); });
  if (avisUrl) {
    let fait = false; const attente = setTimeout(() => { fait = true; partenaires(d.partenaires); galerie(d.galerie); animer(); }, 6000);
    fetch(avisUrl).then((r) => r.json()).then((r) => {
      if (!r.ok) throw new Error(r.erreur);
      clearTimeout(attente); avis.push(...(r.avis || []).filter((a) => !avis.some((b) => b.nom === a.nom && b.texte === a.texte)));
      const recu = r.contenu || {}, json = JSON.stringify(recu), change = json !== JSON.stringify(contenu); memo.garder('contenu', json); contenu = recu;
      if (change) montrer(true); else { if (!fait) { partenaires(d.partenaires); galerie(d.galerie); } montrerAvis(); }
    }).catch((e) => { console.warn('Avis indisponibles', e); if (!fait) { clearTimeout(attente); partenaires(d.partenaires); galerie(d.galerie); animer(); } });
  }
  compter(page === 'logiciel' ? id : page || 'accueil');
  // Les liens directs (#avis…) retrouvent leur place une fois le contenu chargé
  if (location.hash.length > 1 && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
}).catch((e) => { console.error(e); if ($('liste')) $('liste').textContent = 'La liste n\'a pas pu être chargée. Rechargez la page pour réessayer.'; });
