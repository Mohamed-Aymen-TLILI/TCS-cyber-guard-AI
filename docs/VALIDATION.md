# Validation du MVP

Dernière campagne de vérification : **5 décembre 2026**.

## Résultats

| Vérification | Résultat |
|---|---|
| Backend Java 21 / Maven | 35 tests réussis, compilation et JAR Spring Boot générés |
| Communauté sur PostgreSQL 17.7 | 10 tests réussis sur une base dédiée |
| Bibliothèque sur PostgreSQL 17.7 | 5 tests réussis sur une base dédiée ; migrations Flyway V1/V2 validées |
| TypeScript et tests mobiles | Vérification de types et 13 tests réussis |
| Parcours navigateur mobile | 16 tests Playwright réussis dans Chrome, vue 390 × 844 |
| Exports Expo | Web, iOS et Android générés |
| Apertus réel | Appels texte, numéro, OCR relu et email évalué réussis avec réponses structurées |
| Concurrence | Quatre sessions navigateur indépendantes avec analyses Apertus réussies |
| Documentation API | OpenAPI et Swagger accessibles |

Les 35 tests serveur couvrent : 10 cas communauté/filtres, 6 cas de nettoyage, 6 cas Spring AI/préparation, 4 cas OCR, 4 cas MIME et 5 cas de bibliothèque/évaluation.

Les 16 parcours navigateur couvrent : 5 parcours analyse/OCR/concurrence, 5 accueil/résultat, 2 email/bibliothèque et 4 aide/signalement/filtres/erreurs. Certains appels sont interceptés par des réponses synthétiques pour tester les états d’interface ; les parcours indiqués « Apertus réel » utilisent le fournisseur.

## Garanties vérifiées par les tests

- Consentement obligatoire avant traitement et consentement IA distinct après relecture.
- Préparation image/email sans appel IA ni persistance du fichier brut.
- Validation des réponses structurées, rejet des champs d’action et absence d’outils d’exécution.
- Envoi du User-Agent attendu, masquage des identifiants et préservation des modifications utilisateur.
- Extraction MIME avec décodage, préférence texte brut et exclusion des pièces jointes/scripts/en-têtes privés.
- Signalements explicites, idempotence, seuil de corrélation et filtres de date/urgence/canton.
- Accès à la bibliothèque par code ; purge et suppression ; aucun impact des évaluations sur les signalements.
- Indicateur calculé sur les comptes reçus ; aucun score inventé en cas de données vides ou de panne.
- Destinations d’aide fixes et officielles ; conservation du brouillon après une erreur IA.

## Reproduire

### Backend

Avec Java 21, depuis `backend` :

```powershell
.\mvnw.cmd verify
```

Sous macOS/Linux : `sh mvnw verify`. Ces tests utilisent H2 et un fournisseur HTTP simulé : aucune clé réelle nécessaire.

Pour les tests PostgreSQL, créer une **base dédiée vide**, puis définir `TEST_DATABASE_URL`, `TEST_DATABASE_USER` et `TEST_DATABASE_PASSWORD` avant l’exécution. Ne jamais utiliser la base de l’application : les suites suppriment leurs analyses et exemples de test.

### Mobile

Depuis `mobile` :

```sh
npm ci
npm run typecheck
npm test
npx expo export --platform all --max-workers 2
```

### Interface et intégration réelle

Prérequis : Chrome installé, backend en mode live avec clé Public AI valide, `.env` racine présent, et code `TEAM_LIBRARY_TOKEN` configuré pour tester la bibliothèque.

Depuis `mobile` :

```sh
npm run team:build
npm run test:team
```

La configuration démarre le serveur équipe sur 8082 s’il n’est pas déjà actif. `TEAM_TEST_URL` permet de sélectionner une autre adresse du même serveur. Le parcours privé est ignoré si le code est absent du `.env`. Les appels réels sont soumis aux quotas du fournisseur et peuvent échouer si celui-ci est indisponible.

Les exemples d’intégration sont synthétiques. Le test email supprime son exemple et ses résultats après exécution et vérifie que les compteurs communautaires restent inchangés. Les captures générées sont dans `mobile/test-results`, exclu de Git.

## Limites connues

- Les nouveaux écrans et imports sont compilés pour iOS/Android et testés dans le navigateur ; toutes les permissions et interactions n’ont pas été vérifiées sur des téléphones physiques.
- L’installation complète sur un ordinateur vierge reste à répéter. Les vérifications ci-dessus proviennent de l’environnement de développement.
- Aucune précision représentative n’est mesurée sur le corpus réel TCS ; les exemples de test ne prouvent pas la fiabilité du modèle en production.
- OCR : langues anglaise, française, allemande et italienne ; précision non mesurée sur manuscrits, photos floues ou romanche. Le traitement natif n’est pas toujours interruptible après timeout.
- Le masquage peut manquer des données personnelles ; une relecture reste nécessaire.
- Les corps EML chiffrés, trop longs ou contenus uniquement dans un email attaché ne sont pas extraits. SPF/DKIM/DMARC ne sont pas vérifiés par l’import.
- La réception/transmission automatique d’emails requiert une passerelle externe ; aucune boîte mail ni réponse automatique n’est connectée.
- Les alertes sont consultées à l’ouverture ou après rafraîchissement ; pas de notifications push.
- Les statistiques communautaires portent sur des rapports non vérifiés, sans identité forte ni garantie de personnes uniques. La carte est schématique, sans localisation précise.
- La bibliothèque utilise un code partagé, sans comptes individuels. Le HTTP local n’est pas chiffré et doit rester sur un réseau de confiance.
- Pas de service d’expert intégré, d’authentification publique, de modération distribuée ni de déploiement de production.
- Relecture humaine des traductions nécessaire, particulièrement pour le romanche.
