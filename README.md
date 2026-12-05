# TCS-cyber-guard-AI

**Cyber Guard — vérifier un message suspect et contribuer à la protection collective.**

MVP pour le Lausanne Swiss AI Weeks Hackathon. Analyse de textes, liens, numéros, captures et emails avec Apertus ; recommandations, signalements volontaires et tendances communautaires. Prototype indépendant, sans affirmation d’affiliation officielle au TCS.

## Fonctionnalités

- Texte, URL, numéro, capture, caméra et import manuel `.eml`.
- OCR, masquage des identifiants courants et relecture avant IA pour les images et emails.
- Réponses IA structurées et validées, recommandations et incertitude explicite.
- Alertes et statistiques filtrées par période, canton et risque.
- Bibliothèque privée de tests, séparée des signalements communautaires.
- Français, anglais, allemand, italien et romanche ; Expo Go et navigateur.

## Installer sur un autre ordinateur

### Prérequis

Git, Docker Desktop avec conteneurs Linux, Node.js 24 LTS et npm. Ports disponibles : 8080 (API), 8082 (web), 5433 (PostgreSQL local), et 8081 pour Expo. Java 21 est nécessaire uniquement pour développer ou tester le backend hors Docker ; Maven est fourni par le wrapper.

Cloner le dépôt privé puis ouvrir un terminal à sa racine. Le premier build télécharge les dépendances et peut prendre plusieurs minutes.

### 1. Backend

Créer `.env` à partir de `.env.example`, sans écraser une configuration existante.

Windows PowerShell :

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d --build
```

macOS / Linux :

```sh
test -f .env || cp .env.example .env
docker compose up -d --build
```

Ouvrir [le contrôle de santé](http://localhost:8080/api/health) : réponse attendue `{"status":"UP"}`. En cas de problème : `docker compose ps` et `docker compose logs --tail 80 backend`.

Le mode initial **demo** fonctionne sans clé API : heuristique et données synthétiques explicitement identifiées, sans analyse IA réelle.

### 2. Interface navigateur — le plus simple pour le jury

Dans un deuxième terminal, à la racine :

```sh
cd mobile
npm ci
npm run team
```

Ouvrir [l’application](http://localhost:8082). Garder Docker et ce terminal ouverts.

Sur chaque téléphone : même Wi-Fi puis `http://ADRESSE_IP_DU_PC:8082` dans Safari ou Chrome. Aucun compte Expo nécessaire. Le serveur affiche les adresses disponibles ; choisir celle du Wi-Fi, pas VirtualBox ou WSL. Si nécessaire, autoriser le port 8082 dans le pare-feu sur le réseau privé uniquement.

### 3. Analyse réelle avec Apertus

Modifier localement le `.env` **racine** :

```dotenv
AI_MODE=live
PUBLICAI_API_KEY=VOTRE_CLE_LOCALE
PUBLICAI_BASE_URL=https://api.publicai.co/v1
PUBLICAI_MODEL=swiss-ai/apertus-v1.5-8b
PUBLICAI_USER_AGENT=TCS-cyber-guard-AI/0.1 Lausanne-Hackathon
FINGERPRINT_KEY=VOTRE_SECRET_ALEATOIRE_DE_32_CARACTERES_MINIMUM
```

Remplacer les valeurs indicatives. Générer un secret avec Node.js :

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copier ce résultat dans `FINGERPRINT_KEY`, puis :

```sh
docker compose up -d --force-recreate backend
```

La clé API reste sur le serveur : jamais dans Git ni dans `EXPO_PUBLIC_*`. Le serveur refuse la clé d’empreinte de démonstration en mode live. Une erreur fournisseur ne produit aucun verdict fictif de remplacement. Les appels dépendent des quotas et de la disponibilité Public AI.

### 4. Expo Go sur iPhone ou Android

Dans `mobile`, copier `.env.example` vers `.env` s’il n’existe pas, puis définir :

```dotenv
EXPO_PUBLIC_API_URL=http://ADRESSE_IP_DU_PC:8080
```

Depuis ce dossier :

```sh
npx expo start --lan --clear
```

Scanner le QR code avec Expo Go compatible SDK 58. PC et téléphone doivent être sur le même réseau ; `localhost` sur un téléphone désigne le téléphone. Autoriser l’accès au réseau local et, si nécessaire, les ports 8080/8081 sur le réseau privé. Si Expo exige une connexion, utiliser `npx expo login` et le même compte dans Expo Go pour cette session. Pour les tests d’équipe sans compte commun, préférer le navigateur sur 8082.

## Démonstration au jury

1. Choisir une langue et coller : `Urgent: pay CHF 1.90 at https://parcel-demo.example/pay to release your parcel.`
2. Consentir à l’analyse, lire le verdict, les signaux et les recommandations.
3. Importer une capture de ce texte, vérifier le texte extrait et autoriser séparément l’analyse IA.
4. En mode **demo**, signaler volontairement l’exemple avec un canton facultatif, puis consulter les alertes et statistiques.
5. Pour évaluer des exemples avec Apertus sans créer de faux signalements, utiliser **Tests d’équipe**.

Le domaine `.example` est fictif et n’est jamais visité. Les données synthétiques sont identifiées et séparées du mode live.

Pour activer la bibliothèque, définir un autre secret aléatoire d’au moins 32 caractères dans `TEAM_LIBRARY_TOKEN`, puis recréer le backend. Chaque membre saisit ce code dans l’app. Le stockage partagé et l’envoi à l’IA demandent deux consentements distincts.

## Architecture et documentation

```text
backend/       API Spring Boot, OCR, IA, persistance et tests
mobile/        Application Expo / TypeScript et tests d’interface
docs/          Architecture, API, sécurité et validation
scripts/       Utilitaires de démonstration PowerShell
compose.yaml   Backend et PostgreSQL
.env.example   Configuration serveur sans secret réel
```

- [Architecture et flux de données](docs/ARCHITECTURE.md)
- [Référence des API et sécurité](docs/REFERENCE.md)
- [Tests, résultats et limites](docs/VALIDATION.md)
- [Préparer le dépôt privé pour le jury](docs/REPOSITORY.md)
- [Swagger local](http://localhost:8080/swagger-ui.html) · [OpenAPI JSON](http://localhost:8080/v3/api-docs)

## Commandes utiles

| Action | Commande / dossier |
|---|---|
| Arrêter sans effacer la base | `docker compose down` à la racine |
| Reconstruire le backend | `docker compose up -d --build backend` |
| Actualiser le web | `npm run team:build` dans `mobile`, puis recharger |
| Vérifier le mobile | `npm run typecheck` puis `npm test` dans `mobile` |
| Tester le backend | `mvnw.cmd verify` (Windows) ou `sh mvnw verify` (macOS/Linux), dans `backend`, avec Java 21 |
| Exporter les plateformes | `npx expo export --platform all --max-workers 2` dans `mobile` |

Les données PostgreSQL sont dans un volume Docker et ne font pas partie du dépôt. Éviter `docker compose down -v` si elles doivent être conservées.

## Limites du MVP

Le masquage est heuristique et demande une relecture. Une analyse n’est pas une preuve de fraude ou de sécurité. Les liens suspects ne sont pas visités et les pièces jointes ne sont pas exécutées, mais aucun parseur ne garantit l’innocuité de tout fichier : manipuler les originaux réels dans un environnement isolé.

L’email est importé manuellement ; le webhook nécessite une passerelle externe et aucune boîte mail n’est connectée. L’aide ouvre des ressources officielles, sans expert intégré. Les alertes ne sont pas des notifications push. La carte est illustrative ; les signalements ne représentent ni des victimes uniques ni des fraudes vérifiées.

Ce déploiement HTTP est destiné à un réseau de confiance. Un lancement public nécessite notamment HTTPS, authentification, modération et revue de sécurité. Les traductions, surtout le romanche, demandent une relecture humaine.

## Technologies

Java 21 · Spring Boot 3.5.9 · Spring AI 1.1.2 · Maven 3.9.9 · PostgreSQL 17.7 · Flyway · Tess4J 5.11.0 / Lept4J 1.16.1 · Tesseract via Docker · Angus Mail 2.0.4 · jsoup 1.21.2 · Expo 58.1.1 · React Native 0.88.1 · TypeScript.

Versions fixées dans les POM et `mobile/package-lock.json`. Les modules natifs du mobile sont compatibles Expo Go.
