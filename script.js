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
  s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', 'icones.svg#' + nom); s.append(u);
  return s;
}
const dateFr = (d) => new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { dateStyle: 'long' });
const lire = (f) => fetch(f, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });

// Lien WhatsApp (ou e-mail) avec un message déjà écrit
function lienMessage(c, texte) {
  if (c.whatsapp) return `https://wa.me/${c.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(texte)}`;
  return `mailto:${c.email}?subject=Konektis&body=${encodeURIComponent(texte)}`;
}

/* ---- Apparition au défilement ---- */
const vus = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); vus.unobserve(e.target); } }), { threshold: 0.18 });
function animer(racine = document) {
  racine.querySelectorAll('h2, .scene, .produit, .voies > a, .benefices > div, .etapes > li, .visite, .contacts > a, .un-avis, .usage p').forEach((n) => {
    if (n.classList.contains('monte')) return;
    n.classList.add('monte');
    n.style.setProperty('--rang', [...n.parentNode.children].indexOf(n) % 3);
    vus.observe(n);
  });
}

/* ---- Relief lumineux de l'accueil ---- */
function relief() {
  const cv = $('relief'); if (!cv) return;
  const g = cv.getContext('2d'); let L, H, visible = true, image = 0;
  const N = 74, P = 34;
  function taille() {
    const d = Math.min(devicePixelRatio || 1, 2); L = cv.clientWidth; H = cv.clientHeight;
    cv.width = L * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (CALME) dessiner(0);
  }
  function dessiner(t) {
    g.clearRect(0, 0, L, H);
    const hz = H * 0.6, cx = L / 2, large = Math.max(L * 0.5, 420);
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1, a = Math.abs(u);
      g.beginPath();
      for (let j = 0; j <= P; j++) {
        const z = 1 - j / P, prof = 1 / (0.16 + z * 1.5);           // 0 = tout près
        const mur = Math.pow(a, 3.2) * H * 0.42 * (0.35 + z * 0.75);  // les bords s'élèvent
        const onde = Math.sin(u * 5 + z * 7 - t * 0.5) * 7 * (1 - z) * prof * 0.32 * (0.3 + a);
        const x = cx + u * large * (0.62 + prof * 0.2), y = hz + (prof - 0.6) * H * 0.075 - mur + onde;
        if (j) g.lineTo(x, y); else g.moveTo(x, y);
      }
      const lum = Math.max(0, 1 - a * 1.5), rouge = 150 + 105 * lum, autre = 40 + 45 * a;
      g.strokeStyle = `rgba(${rouge | 0},${autre | 0},${autre | 0},${0.2 + 0.5 * lum + 0.14 * a})`; g.lineWidth = 1; g.stroke();
    }
    // Signaux qui filent vers l'horizon
    for (let k = 0; k < 7; k++) {
      const u = (((k * 0.37) % 1) * 2 - 1) * 0.55, q = (t * 0.13 + k * 0.29) % 1, prof = 1 / (0.16 + q * 1.5);
      const x = cx + u * large * (0.62 + prof * 0.2), y = hz + (prof - 0.6) * H * 0.075 - Math.pow(Math.abs(u), 3.2) * H * 0.42 * (0.35 + q * 0.75);
      g.fillStyle = `rgba(255,190,180,${Math.sin(q * Math.PI)})`; g.beginPath(); g.arc(x, y, 1 + prof * 0.4, 0, 7); g.fill();
    }
  }
  function boucle(ms) { image = 0; dessiner(ms / 1000); if (visible) image = requestAnimationFrame(boucle); }
  addEventListener('resize', taille); taille();
  if (!CALME) new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !image) image = requestAnimationFrame(boucle); }).observe(cv);
}

/* ---- Menu et câble de l'histoire ---- */
function defilement() {
  const liens = [...document.querySelectorAll('[data-nav]')], cible = document.body.dataset.page === 'logiciel' ? null : liens.map((a) => $(a.dataset.nav));
  const cable = document.querySelector('.cable'), fil = cable && cable.firstElementChild;
  let attente = false;
  const maj = () => {
    attente = false;
    let actif = 'logiciels';
    if (cible) { actif = 'accueil'; cible.forEach((s) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.45) actif = s.id; }); if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) actif = 'contact'; }
    liens.forEach((a) => { if (a.dataset.nav === actif) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (fil) { const r = cable.getBoundingClientRect(); fil.style.transform = `scaleY(${CALME ? 1 : Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height))})`; }
  };
  addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
  addEventListener('resize', maj); maj();
}

/* ---- Avis : uniquement ceux de avis.json, reçus de vrais clients ---- */
function etoiles(n) { return el('span', { className: 'note-etoiles', role: 'img', ariaLabel: `${n} sur 5` }, ...[1, 2, 3, 4, 5].map((i) => el('i', { className: i <= n ? 'plein' : '' }))); }
function afficherAvis(avis, logiciels, id) {
  const zone = $('avis-liste'); if (!zone) return;
  const liste = avis.filter((a) => !id || a.logiciel === id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (!liste.length) {
    zone.replaceChildren(el('div', { className: 'premier' }, etoiles(0), el('p', { className: 'fort', textContent: 'Soyez la première personne à donner son avis.' }),
      el('p', { textContent: 'Vous utilisez un logiciel Konektis ? Dites-nous ce qui vous aide et ce que nous pouvons améliorer. Nous publions seulement de vrais avis de clients.' })));
    return;
  }
  const moyenne = liste.reduce((s, a) => s + a.note, 0) / liste.length;
  zone.replaceChildren(el('p', { className: 'moyenne' }, el('strong', { textContent: moyenne.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) }), ` sur 5, ${liste.length} avis`),
    ...liste.map((a) => { const l = logiciels.find((x) => x.id === a.logiciel);
      return el('article', { className: 'un-avis' }, etoiles(a.note), el('p', { textContent: a.texte }),
        el('p', { className: 'auteur' }, el('strong', { textContent: a.nom }), a.commerce && `, ${a.commerce}`, !id && l && el('span', { textContent: l.nom }))); }));
}
function formulaire(logiciels, c, id) {
  const f = $('avis-form'); if (!f) return;
  f.logiciel.append(...logiciels.map((l) => el('option', { value: l.id, textContent: l.nom, selected: l.id === id })));
  $('choix-logiciel').hidden = !!id || logiciels.length < 2;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const l = logiciels.find((x) => x.id === f.logiciel.value), v = (n) => f.elements[n].value.trim();
    const t = `Bonjour Konektis, voici mon avis sur ${l ? l.nom : 'vos logiciels'}.\n\nNote : ${v('note')} sur 5\nNom : ${v('nom')}\nCommerce : ${v('commerce') || '-'}\nAvis : ${v('texte')}\n\nJ'accepte la publication de mon nom et de mon avis sur le site.`;
    window.open(lienMessage(c, t), '_blank', 'noopener');
  });
}

/* ---- Logiciels ---- */
const pageDe = (a) => 'logiciel.html?nom=' + encodeURIComponent(a.id);
function bouton(app, c) {
  const v = app.versions && app.versions[0];
  if (v && v.lien) return el('a', { className: 'btn', href: v.lien }, icone('download'), `Télécharger la version ${v.numero}`);
  return el('a', { className: 'btn', href: lienMessage(c, `Bonjour, je souhaite une démonstration de ${app.nom}. Mon nom : `) }, icone('message-circle'), 'Demander une démonstration');
}
function carte(app) {
  const cap = app.captures && app.captures[0];
  return el('a', { className: 'produit', href: pageDe(app) },
    el('div', { className: 'produit-texte' }, el('span', { className: 'p-icone' }, icone(app.icone || 'app-window')), el('h3', { textContent: app.nom }), el('p', { className: 'fort', textContent: app.accroche || '' }),
      el('p', { textContent: app.description }), el('span', { className: 'btn' }, 'Voir le logiciel ', icone('arrow-right'))),
    cap && el('div', { className: 'produit-image' }, el('img', { src: cap.image, alt: `Écran de ${app.nom}`, width: 1600, height: 1000, loading: 'lazy' })));
}
function pageLogiciel(app, c) {
  document.title = `${app.nom} | Konektis`;
  document.querySelector('meta[name=description]').content = app.description;
  $('p-icone').append(icone(app.icone || 'app-window')); $('p-nom').textContent = app.nom; $('p-accroche').textContent = app.accroche || ''; $('p-description').textContent = app.description;
  $('p-actions').append(bouton(app, c), app.licence ? el('a', { className: 'lien', href: lienMessage(c, `Bonjour, je souhaite acheter une licence ${app.nom}. Mon nom : `), textContent: 'Acheter une licence' }) : '');
  $('p-systeme').textContent = [app.systeme && app.systeme + '.', app.licence].filter(Boolean).join(' '); $('p-usage').textContent = app.usage || app.description;
  const caps = app.captures || [];
  if (caps[0]) $('p-visuel').append(el('img', { className: 'ecran', src: caps[0].image, alt: `Écran principal de ${app.nom}`, width: 1600, height: 1000 }));
  if (app.id === 'gestion-de-caisse-pro') $('p-visuel').append(el('img', { className: 'ticket', src: 'images/ticket.webp', alt: 'Ticket de caisse imprimé par le logiciel', width: 416, height: 720 }));
  $('p-benefices').append(...(app.benefices || []).map((b) => el('div', {}, icone(b.icone), el('h3', { textContent: b.titre }), el('p', { textContent: b.texte }))));
  // Visite des écrans
  const fig = $('p-ecran'), img = fig.querySelector('img'), txt = fig.querySelector('figcaption');
  const montrer = (i, focus) => {
    [...$('p-onglets').children].forEach((o, j) => { o.setAttribute('aria-selected', j === i); o.tabIndex = j === i ? 0 : -1; if (j === i && focus) o.focus(); });
    fig.classList.remove('change'); void fig.offsetWidth; fig.classList.add('change');
    img.src = caps[i].image; img.alt = `Écran : ${caps[i].titre}`; txt.textContent = caps[i].texte; fig.setAttribute('aria-labelledby', 'o' + i);
  };
  if (caps.length) {
    $('p-onglets').append(...caps.map((x, i) => { const b = el('button', { type: 'button', id: 'o' + i, textContent: x.titre }); b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'p-ecran'); b.onclick = () => montrer(i); return b; }));
    $('p-onglets').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = [...$('p-onglets').children].indexOf(document.activeElement); montrer((i + d + caps.length) % caps.length, true); });
    montrer(0);
  } else $('ecrans').hidden = true;
  $('p-versions').append(...(app.versions || []).map((v) => el('li', {}, el('strong', { textContent: `Version ${v.numero}` }), v.date && el('span', { textContent: dateFr(v.date) }),
    v.nouveautes && el('ul', {}, ...v.nouveautes.map((n) => el('li', { textContent: n }))), v.lien && el('a', { href: v.lien, textContent: 'Télécharger' }))));
}
function contacts(c) {
  document.querySelectorAll('[data-message]').forEach((a) => { a.href = lienMessage(c, a.dataset.message); });
  if ($('coordonnees')) $('coordonnees').append(...[
    ['message-circle', 'WhatsApp', c.whatsapp, c.whatsapp && lienMessage(c, 'Bonjour Konektis, ')],
    ['phone', 'Téléphone', c.telephone, 'tel:' + String(c.telephone).replace(/[^+\d]/g, '')], ['mail', 'E-mail', c.email, 'mailto:' + c.email],
  ].filter((x) => x[2]).map(([i, t, v, h]) => el('a', { href: h }, icone(i), el('span', { textContent: t }), el('strong', { textContent: v }))));
}

relief(); defilement(); animer();
Promise.all([lire('logiciels.json'), lire('avis.json').catch(() => [])]).then(([d, avis]) => {
  const c = d.contact, apps = d.logiciels; contacts(c);
  let id = '';
  if (document.body.dataset.page === 'logiciel') {
    const app = apps.find((a) => a.id === new URLSearchParams(location.search).get('nom')) || apps[0];
    id = app.id; pageLogiciel(app, c);
  } else $('liste').replaceChildren(...apps.map(carte));
  afficherAvis(avis, apps, id); formulaire(apps, c, id); animer();
  // Les liens directs (#avis…) retrouvent leur place une fois le contenu chargé
  if (location.hash.length > 1 && $(location.hash.slice(1))) $(location.hash.slice(1)).scrollIntoView();
}).catch((e) => { console.error(e); if ($('liste')) $('liste').textContent = 'La liste n\'a pas pu être chargée. Rechargez la page pour réessayer.'; });
