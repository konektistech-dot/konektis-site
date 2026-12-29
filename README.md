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
