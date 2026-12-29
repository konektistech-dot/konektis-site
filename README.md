# Konektis Technologie & Connectivité

Site de téléchargement des logiciels Konektis et de leurs mises à jour.

## Publier un logiciel ou une mise à jour

1. Sur GitHub, ouvrez **Releases**, puis **Draft a new release**. Ajoutez le fichier d'installation et publiez.
2. Copiez le lien du fichier publié.
3. Dans `logiciels.json`, ajoutez la version **en haut** de la liste `versions` du logiciel :

```json
{
  "nom": "Nom du logiciel",
  "description": "À quoi il sert",
  "systeme": "Windows 10 et 11",
  "versions": [
    {
      "numero": "1.0.0",
      "date": "2026-12-29",
      "lien": "https://github.com/COMPTE/DEPOT/releases/download/v1.0.0/fichier.exe",
      "nouveautes": ["Première version"]
    }
  ]
}
```

## Logiciel payant

Gestion de Caisse Pro est protégé par une clé : son installateur est dans **Releases**.
Pour une mise à jour, publiez le nouveau fichier .exe puis changez la version et le lien dans `logiciels.json`.

Ne mettez jamais le générateur de licences dans ce dépôt.

Pour un logiciel sans clé, n'envoyez pas le fichier sur GitHub et supprimez la ligne `lien` : le site affiche
alors un bouton « Demander la version », qui ouvre WhatsApp ou un e-mail
(selon `contact` dans `logiciels.json`). Envoyez ensuite un lien privé au client.

Les fichiers d'un dépôt public peuvent être téléchargés par tout le monde.
Ne publiez ni mot de passe, ni clé de licence, ni données de clients.
