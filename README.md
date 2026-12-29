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
- `avisUrl` dans `logiciels.json` : adresse de l'application Google Apps Script qui enregistre les avis dans une feuille Google. Vide : le formulaire passe par WhatsApp.
- `"statut": "production"` : logiciel pas encore livré. Sa page propose une démonstration et une précommande, sans téléchargement ni avis. Pour le publier : retirer cette ligne et ajouter `versions` avec le lien du fichier.
- `partenaires` dans `logiciels.json` : logos de la page `partenaires.html` et de l'accueil. Seulement des partenaires réels, avec leur accord. Champ facultatif `texte` : ce qui a été réalisé ensemble.
