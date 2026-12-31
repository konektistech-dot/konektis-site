# Site Konektis

Site statique publié avec GitHub Pages : https://konektistech-dot.github.io/konektis-site/

- `logiciels.json` : contact et logiciels. Chaque logiciel ajouté reçoit sa carte et sa page (`logiciel.html?nom=identifiant`), avec son icône, ses bénéfices, ses écrans et ses versions (la plus récente en premier).
- `avis.json` : avis de vrais clients, qui ont accepté la publication. Exemple :

```json
[
  { "nom": "Nom du client", "commerce": "Nom du commerce", "logiciel": "gestion-de-caisse-pro", "note": 5, "texte": "Son avis, mot pour mot.", "date": "2027-01-15" }
]
```

- `icones.svg` : icônes [Lucide](https://lucide.dev) (licence ISC).
- Ne jamais mettre ici le générateur de licences, les sources ou des données de clients.
- `gestion.html` : panneau de contrôle (visites, numéros, images, fichiers, avis). Il est protégé par un mot de passe vérifié par le script Google, jamais écrit ici.
- `avisUrl` dans `logiciels.json` : adresse du script Google (Apps Script) qui reçoit les avis, les visites et les numéros, et qui donne le contenu changé dans le panneau.
- Contenu changé dans le panneau : il remplace celui de `logiciels.json` (écrans, partenaires, version, statut). Ne mettez jamais le lien d'un fichier à télécharger dans `logiciels.json` : il est public.
- `"statut": "production"` : logiciel sur demande, sans téléchargement ni avis. Peut se changer dans le panneau.
- `partenaires` : logos d'origine. Seulement des partenaires réels, avec leur accord.
