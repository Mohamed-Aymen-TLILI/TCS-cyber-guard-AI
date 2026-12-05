# Architecture

## Organisation

Le backend est un **monolithe modulaire** Java 21 / Spring Boot. Une application Expo partage le code d’interface entre iOS, Android et le navigateur. PostgreSQL conserve les données nécessaires à la corrélation et aux tests volontaires ; Flyway versionne le schéma.

```mermaid
flowchart LR
  Mobile[Expo Go] --> API[API Spring Boot]
  Web[Navigateur] --> Proxy[Serveur équipe :8082]
  Proxy --> API
  API --> OCR[Tesseract : traitement local]
  API --> MIME[Extraction MIME en mémoire]
  API --> AI[Spring AI → Public AI / Apertus]
  API --> DB[(PostgreSQL)]
```

Le serveur équipe relaie uniquement des routes prédéfinies vers le backend. Il n’utilise jamais une URL soumise comme destination de proxy. Le mobile ne reçoit aucune clé fournisseur.

## Modules backend

| Package | Responsabilité |
|---|---|
| `analysis` | DTOs validés, masquage, extraction d’indicateurs, capacité IA partagée, validation des verdicts |
| `ocr` | Validation des images, OCR borné en taille et concurrence, préparation pour relecture |
| `email` | Extraction du corps MIME sans rendu HTML et webhook authentifié |
| `community` | Empreintes HMAC, signalements explicites, corrélation, filtres, purge |
| `evaluation` | Exemples revus, accès par code partagé, évaluations indépendantes de la communauté |
| `config` | Erreurs HTTP, limites de requêtes, CORS et client HTTP |

Les contrôleurs définissent les contrats REST ; les services portent les traitements ; JDBC rend les requêtes explicites. Les migrations sont dans `backend/src/main/resources/db/migration`.

## Application mobile

`App.tsx` coordonne la navigation et l’état du parcours. Les écrans sont séparés dans `mobile/src` : accueil/résultat, aide, signalement, tableau communautaire et bibliothèque. `api.ts` centralise les appels et délais ; les catalogues de traduction couvrent cinq langues. Cette organisation conserve une navigation simple adaptée au MVP, sans framework de navigation supplémentaire.

## Flux d’analyse

1. **Texte, URL, numéro** : consentement → validation et masquage serveur → Apertus → validation du JSON → résultat traduit.
2. **Image** : consentement OCR → extraction locale et masquage → relecture modifiable → consentement IA distinct → analyse du seul texte confirmé.
3. **Email EML** : consentement d’extraction → objet/corps MIME décodés sans pièces jointes ni rendu HTML → masquage → relecture → analyse ou sauvegarde volontaire comme test.

Apertus reçoit du contenu non fiable encadré comme donnée. Aucun outil d’action n’est fourni au modèle. Les niveaux de risque, signaux et recommandations sont des valeurs autorisées, validées avant affichage. Une réponse invalide ou indisponible ne signifie jamais que le contenu est sûr.

## Données

| Tables | Données conservées |
|---|---|
| `analysis`, `analysis_indicator` | Risque, signal principal, origine démo/live, date, empreintes HMAC d’indicateurs |
| `community_report` | Référence d’analyse, date, canton facultatif ; un rapport par analyse |
| `email_delivery` | Identifiant de livraison et analyse pour la déduplication du webhook |
| `test_example`, `test_run` | Texte volontairement relu/expurgé, étiquette humaine, origine, résultats et erreurs d’évaluation |

Les analyses ordinaires ne conservent pas les messages ou fichiers bruts. Les textes de la bibliothèque constituent une exception explicite avec consentement de stockage. Les tests ne créent jamais de signalements communautaires.

Rétention : analyses non signalées 24 h ; analyses signalées 30 jours depuis leur création ; exemples de tests 30 jours, au plus 20 tentatives chacun. La purge horaire peut ajouter jusqu’à une heure au délai. La suppression manuelle d’un exemple supprime ses résultats.

## Corrélation et statistiques

La corrélation recherche une correspondance exacte d’indicateurs HMAC. Trois signalements similaires forment une campagne ; une campagne HIGH peut devenir une alerte. Le canton est facultatif et ne provient pas du GPS. L’indicateur communautaire représente la part des rapports HIGH dans la sélection, pas une mesure nationale de fraude.

Les statistiques de tests comparent le dernier essai de chaque exemple à son étiquette humaine. Les résultats indécis, erreurs, étiquettes incertaines et démonstrations sont distingués. Ils ne constituent pas un benchmark représentatif.

## Exécution et sécurité

Docker fournit PostgreSQL, le runtime Java et Tesseract. La version navigateur s’exécute via Node sur le poste hôte. Les variables du `.env` racine sont lues par Compose ; IntelliJ nécessite des variables explicites dans la configuration d’exécution.

Le traitement des fichiers évite les visites réseau et l’exécution des pièces jointes. Il ne remplace pas une VM d’analyse pour les échantillons réels. Le déploiement local n’inclut pas les garanties nécessaires à une exposition publique : HTTPS, identité forte, modération et supervision restent à mettre en place.
