# Dépôt privé et partage avec le jury

## Contenu à publier

Inclure le code `backend/` et `mobile/`, les tests, les scripts, `compose.yaml`, les POM, les wrappers Maven et leur dossier `.mvn`, `package-lock.json`, les fichiers `.env.example`, `.gitignore`, le README et `docs/`.

Ne pas inclure les fichiers `.env`, codes d’accès, clés API, mots de passe, bases exportées, échantillons réels TCS, emails originaux, captures privées, journaux ou fichiers temporaires. Les dépendances et builds (`node_modules`, `target`, `dist-*`) sont régénérés à l’installation.

Le `.gitignore` fourni couvre notamment `.tools`, les environnements locaux, `.eml`, `.msg` et les répertoires d’échantillons connus. Un dépôt privé ne remplace pas le contrôle des fichiers publiés. Ne pas envoyer tout le dossier de travail sous forme de ZIP sans sélection préalable.

## Avant le premier push

Depuis la racine :

```sh
git status --short
git ls-files --cached --others --exclude-standard
```

Vérifier les fichiers proposés, puis sélectionner le code et les documents. Avant le commit :

```sh
git diff --cached --stat
git diff --cached
git diff --cached --check
```

Ne pas poursuivre si un secret ou un échantillon privé apparaît. Un fichier déjà suivi reste suivi même s’il est ajouté au `.gitignore`. Si un secret a déjà été publié, le révoquer et traiter aussi l’historique concerné ; effacer uniquement la ligne actuelle ne suffit pas.

## Accès du jury

Créer le dépôt avec une visibilité **privée**, puis inviter explicitement les comptes du jury et de l’équipe avec les droits nécessaires. Les commandes de création, d’invitation et de push restent à effectuer sur l’hébergeur choisi.

Le jury doit pouvoir cloner le code et lancer le mode **demo sans clé API**. Pour l’analyse réelle, chaque installation configure sa clé Public AI localement. Ne pas transmettre la clé du projet dans le README ou dans le dépôt.

Les données de PostgreSQL et la bibliothèque privée ne sont pas transférées par Git. Le mode demo fournit des exemples synthétiques ; un corpus réel expurgé doit être partagé séparément selon les autorisations applicables.

## Vérification sur une nouvelle machine

1. Cloner dans un dossier neuf.
2. Suivre les deux premières étapes du README sans réutiliser les fichiers locaux de développement.
3. Vérifier `/api/health`, ouvrir le web sur 8082 et analyser un exemple synthétique.
4. Vérifier la bannière de démonstration et les langues.
5. Facultativement, configurer Apertus et le code de bibliothèque selon le README.

Cette répétition sur une machine vierge reste à réaliser avant la remise finale. Les builds et tests existants sont décrits dans [VALIDATION.md](VALIDATION.md).

## Présentation

La documentation présente le fonctionnement du produit, son architecture et ses limites, sans historique de conversation ou détails personnels du poste de développement. Les mentions d’Apertus, du traitement des données et des limites restent nécessaires à la compréhension du projet. Respecter les règles du hackathon concernant l’attribution et la déclaration des outils utilisés.
