<p align="center"><img src="src/Emoji-Cleaner.svg" width="96" height="96" alt="Emoji Cleaner"></p>

# Emoji Cleaner pour Thunderbird

**Les émojis, ça va. Mais pas dans l’objet de mes courriels.**

[English](README.md) · [Versions](https://github.com/Shogix/emoji-cleaner/releases) · [Signaler un bogue](https://github.com/Shogix/emoji-cleaner/issues)

Emoji Cleaner masque les émojis dans les objets affichés par Thunderbird. Les courriels reçus restent intacts.

| Objet original | Avec nettoyage |
| --- | --- |
| 📦 Livraison confirmée ✅ | Livraison confirmée |
| Re: 🔥 Vente du samedi | Re: Vente du samedi |
| Facture nº 1234 — 250 $ | Facture nº 1234 — 250 $ |

## Choisir où masquer les émojis

Dans **Modules complémentaires et thèmes → Extensions → Emoji Cleaner → Options**, choisissez **Français**. Chaque réglage possède son propre aperçu.

- **Lecture** — Réglez séparément la liste, les infobulles et l’en-tête du message ouvert. Laissez le nettoyage des infobulles désactivé pour retrouver l’objet original au survol lorsque Thunderbird affiche une infobulle.
- **Réponses et transferts** — Si vous activez ces options, le nettoyage modifie l’objet envoyé au destinataire dès l’ouverture de la fenêtre. Vous pouvez ensuite le modifier librement. Les nouveaux messages et les brouillons rouverts gardent leur objet.
- **Objets composés uniquement d’émojis** — L’objet original reste visible si le nettoyage ne laisse rien ou seulement un préfixe reconnu de réponse ou de transfert.

## Retrouver ces messages

Ouvrez la recherche avancée avec **Ctrl+Maj+F** (⌘+Maj+F sur Mac). Décochez la recherche sur le serveur. Choisissez **Objet → contient des émojis** ou **ne contient pas d’émojis**. Le critère **Objet (Emoji Cleaner)** est aussi disponible directement. La recherche porte sur l’objet original.

Dans **Outils → Filtres de messages**, utilisez le même critère pour attribuer une étiquette ou choisir une autre action. L’extension ne crée aucune règle automatiquement. Désactivez les règles utilisant ce critère avant de retirer l’extension.

## Installation

1. Consultez les [versions](https://github.com/Shogix/emoji-cleaner/releases) pour télécharger un fichier `.xpi`. Si aucune version n’est disponible, vous pouvez créer le XPI à partir des sources.
2. Dans le gestionnaire des modules de Thunderbird, cliquez sur la roue dentée et choisissez l’installation depuis un fichier.
3. Sélectionnez le XPI et prenez connaissance des permissions demandées.

Si la clé des préférences reste grisée après une mise à jour, passez dans **Thèmes**, puis revenez à **Extensions**.

## Pourquoi l’accès intégral ?

L’API expérimentale de Thunderbird donne un accès étendu à l’application et à l’ordinateur. Emoji Cleaner l’utilise pour adapter l’affichage natif des objets et ajouter le critère de recherche. Le traitement est local. L’extension enregistre les préférences, ne fait aucun suivi et ne communique avec aucun serveur. [Notes techniques en anglais](REVIEW.md) · [Code source](src/view.js)

## Construction et tests

Le manifeste fixe le minimum à Thunderbird 128. La compatibilité peut varier selon la version de Thunderbird. Avec Info-ZIP, lancez `sh build.sh` depuis la racine du dépôt. Le fichier XPI sera créé dans `dist/`. Pour les tests simulés, utilisez Node.js 22 ou une version plus récente.

```sh
for test in test-*.cjs; do node "$test" || exit 1; done
```

Pour signaler un bogue, précisez la version de Thunderbird, le système, le mode d’affichage et un exemple d’objet fictif. Masquez les renseignements personnels sur les captures.

## Crédits

Conception et essais par François Constantineau. ChatGPT a contribué à la programmation et à la documentation. Google Gemini a fourni une seconde revue du code.

[Licence publique Mozilla 2.0](LICENSE)
