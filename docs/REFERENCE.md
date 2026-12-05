# Référence technique

## Architecture et contrat

Monolithe modulaire : `analysis` (DTOs, nettoyage, Spring AI), `ocr` (Tess4J), `community` (JDBC, corrélation, rétention), `email` (import MIME et adaptateur HTTP), `evaluation` (bibliothèque et tests privés), `config` (erreurs, limites, CORS). PostgreSQL/Flyway en exécution normale ; H2 uniquement pour les tests rapides et le profil démo IntelliJ.

| Endpoint | Entrée / résultat |
|---|---|
| `POST /api/analyze/text` | `{text, language, consent}` ; 12 000 caractères max |
| `POST /api/analyze/url` | `{url, language, consent}` ; HTTP(S), sans identifiants, aucun accès réseau à cette URL |
| `POST /api/analyze/phone` | `{phone, language, consent}` ; extraction locale, pas d’appel ni de recherche externe |
| `POST /api/prepare/image` | Multipart `image`, `language`, `consent` ; OCR et masquage sans IA ni persistance ; réponse `{text}` à vérifier |
| `POST /api/prepare/email` | Multipart `email` (.eml ≤ 8 Mo), `language`, `consent` ; objet/corps décodés et expurgés, sans IA ni conservation du fichier ; `{text}` à vérifier |
| `GET /api/tests` | Bibliothèque privée, derniers résultats et statistiques ; en-tête `X-Team-Token` obligatoire |
| `POST /api/tests/examples` | `{text, language, origin, expected, consent}` ; stockage volontaire de texte vérifié et expurgé |
| `POST /api/tests/evaluate` | `{id, consent}` ; appel IA, résultat de test séparé, jamais de signalement |
| `POST /api/tests/delete` | `{id, consent}` ; suppression de l’exemple et de tous ses résultats |
| `POST /api/analyze/image` | Ancien parcours direct avec consentement explicite, conservé pour compatibilité et tests ; non utilisé par le mobile. JPEG/PNG ≤ 8 Mo, ≤ 16 mégapixels |
| `POST /api/reports` | `{analysisId, canton?, consent}` ; une seule entrée par analyse, idempotent |
| `GET /api/campaigns` | `from`, `to`, `urgency`, `canton` facultatifs ; 50 tendances récentes max |
| `GET /api/alerts` | `from`, `to`, `urgency`, `canton` facultatifs ; risques HIGH corrélés, 7 derniers jours par défaut |
| `GET /api/statistics` | mêmes filtres que campagnes ; dates inclusives, fuseau Europe/Zurich |
| `POST /api/email/inbound` | webhook authentifié décrit ci-dessous |
| `GET /api/config` | mode et adresse publique de transfert, jamais les secrets |

`language` : `en`, `fr`, `de`, `it`, `rm`. `urgency` : `LOW`, `MEDIUM`, `HIGH`, `UNKNOWN`. Dates ISO `YYYY-MM-DD`. Les analyses ne sont pas ajoutées à la communauté avant un consentement séparé au signalement.

Réponse d’analyse : `id`, `risk`, `confidence`, `threats[]`, `recommendations[]`, `source` (`DEMO` ou `APERTUS`), `uncertain`, `similarReports`, `reportable`. Le score du modèle n’est pas une probabilité calibrée. Un risque faible ne signifie jamais « sûr ». Les textes affichés proviennent d’un catalogue traduit, pas de prose libre du modèle.

Corrélation simple et explicable : correspondance exacte d’une empreinte HMAC de domaine normalisé ou de numéro. Minimum **3 signalements** par indicateur pour une campagne ; HIGH et fenêtre de 7 jours par défaut pour une alerte (période personnalisable). Un signalement peut contribuer à plusieurs indicateurs. Pas de recherche de réputation, d’attribution criminelle ni de regroupement sémantique. Rafraîchissement à l’ouverture ou manuel ; pas de push en arrière-plan.

## Aide, signalement et tableau communautaire

L’accueil Vigie est conservé. Après l’accueil, quatre onglets donnent accès à **Vérifier**, **Signaler**, **Alertes** et **Aide**.

- **Aide** : trois cartes ouvrent les conseils adaptés (aide humaine, paiement déjà effectué, prévention). Les liens externes sont une liste fixe vers les [contacts officiels TCS](https://www.tcs.ch/fr/contact-questions/contactcenter.php), les [conseils TCS contre le phishing](https://www.tcs.ch/fr/tests-conseils/conseils/securite-internet/phishing.php) et les [conseils de l’OFCS](https://www.bacs.admin.ch/fr/phishing-fr). Aucun lien soumis par l’utilisateur ou produit par le modèle n’est ouvert. L’app ne prétend pas connecter directement à un expert. Pour la banque, elle indique d’utiliser son application ou le numéro figurant sur sa carte ; elle ne compose aucun numéro non vérifié.
- **Signaler** : reprend la dernière analyse, demande le consentement et un canton facultatif. Sans analyse, invite à vérifier d’abord un contenu. La confirmation affiche **1 signalement enregistré**, le phare et un badge de contribution ; elle ne fabrique ni personnes protégées ni identité personnelle. Un retour sur cet onglet ne soumet pas à nouveau le signalement. Le bouton « Voir mon canton » ouvre les alertes filtrées quand un canton a été choisi.
- **Alertes** : choix « Mon canton » / « Toute la Suisse », schéma SVG illustratif des 26 cantons, commandes de sélection accessibles et campagnes corrélées. Aucun GPS, aucune localisation de victime. Le dessin n’est pas une carte officielle. Les points rouges indiquent une alerte HIGH dépassant le seuil de corrélation dans la sélection ; les jaunes indiquent des signalements et le gris aucune donnée correspondante, jamais une garantie de sécurité.
- **Statistiques** : périodes aujourd’hui, 7 jours, 30 jours ou dates personnalisées, ainsi que filtres de risque. Les trois endpoints utilisent la même période et le même canton. L’indicateur est `100 × signalements HIGH / tous les signalements sélectionnés`, arrondi ; aucun pourcentage n’est affiché si le total est nul. Ce n’est pas un indice national ni une validation de fraude. La ventilation utilise les niveaux de risque réellement stockés ; elle n’invente pas des catégories SMS/WhatsApp/email absentes du modèle de données.

Toutes les nouvelles chaînes sont traduites en anglais, français, allemand, italien et romanche. Les liens de conseil détaillés sont actuellement français et le signalent dans les autres langues. `react-native-svg` et `expo-document-picker` restent compatibles Expo Go. En cas de changement des dépendances, recharger le projet ; si Metro ne retrouve pas un module, relancer `npx expo start --lan --clear` dans `mobile`.

## Import manuel des emails et tests d’équipe

Dans **Vérifier un message → Transférer un email → Importer un email .eml**, sélectionner le fichier depuis Kali, le navigateur ou l’app Fichiers. Accepter sa lecture sur le serveur, puis cliquer **Lire le texte de l’email**. Le fichier reste en mémoire serveur : l’objet et le corps MIME sont décodés (base64/quoted-printable et charset), le texte brut est préféré à l’alternative HTML. Le HTML devient du texte sans rendu ; les liens HTTP(S) sont conservés comme domaines masqués. Aucun lien, image distante, script, pièce jointe ou email attaché n’est ouvert/exécuté. Les en-têtes expéditeur/destinataire/transport sont exclus : ce parcours ne vérifie donc pas l’authentification SPF/DKIM/DMARC ni l’identité de l’expéditeur.

Limites : 8 Mo de fichier, 256 Ko par partie texte décodée, profondeur MIME 12, 100 parties examinées et 12 000 caractères de texte. Deux extractions simultanées maximum. Un fichier vide, illisible, chiffré, trop long ou composé uniquement de pièces jointes renvoie `INVALID_EMAIL` et propose le collage manuel. Le parseur ne remplace pas un environnement d’analyse isolé pour manipuler les originaux TCS.

L’écran de relecture permet de corriger le texte et retirer les détails privés restants. Ensuite :

- **Envoyer le texte vérifié à Apertus** : analyse individuelle après consentement IA distinct.
- **Conserver comme test d’équipe** : bibliothèque privée, sans appel IA à ce stade. Choisir l’origine et l’étiquette humaine, puis accepter explicitement le stockage partagé. L’étiquette par défaut est « Incertain / non vérifié » ; un email ambigu ne doit pas être déclaré légitime par défaut.

La bibliothèque est accessible par **Tests d’équipe**. Définir un `TEAM_LIBRARY_TOKEN` aléatoire d’au moins 32 caractères dans le `.env` racine, puis `docker compose up -d backend`. Le code est saisi sur chaque appareil et reste uniquement en mémoire de l’app, jamais dans `EXPO_PUBLIC_*`, le bundle ou `/api/config`. Partager ce code uniquement avec les coéquipiers. Le code partagé autorise lecture, ajout, évaluation et suppression ; il n’y a pas de comptes individuels. Réseau local de confiance uniquement : le HTTP local ne chiffre pas le code, HTTPS reste nécessaire hors de ce contexte.

Origines : `SYNTHETIC`, `TCS_REDACTED`, `OTHER_REDACTED`. Étiquettes : `SCAM`, `LEGITIMATE`, `UNCERTAIN`. Trois textes fictifs de départ sont proposés, sans sauvegarde ni IA automatiques. Maximum 200 exemples ; conservation 30 jours avec purge horaire, suppression manuelle possible ; au plus 20 tentatives par exemple. Seul le texte volontairement relu et expurgé est stocké. Aucun original `.eml` ou image n’est ajouté au corpus.

Chaque évaluation nécessite un consentement d’envoi du texte à Public AI. Les tables `test_example` et `test_run` sont distinctes des analyses et signalements ; leurs UUID ne permettent pas de publier un signalement. Les statistiques utilisent **le dernier essai de chaque exemple** : HIGH = positif, LOW = négatif, MEDIUM/UNKNOWN = indécis. Les échecs, les étiquettes humaines incertaines et les résultats DEMO sont présentés séparément. Les exemples sont peu nombreux et non représentatifs : ces comptes ne constituent pas une mesure de précision en production. Les erreurs de lecture des fichiers sont montrées immédiatement, mais ne font pas encore l’objet d’un historique statistique OCR/MIME.

La boîte Proton gratuite reste une réception manuelle : aucune connexion IMAP/Bridge ni règle de transfert automatique n’a été installée. Télécharger/exporter l’email en `.eml` puis l’importer, ou coller son texte. La disponibilité de Bridge dépend d’une [offre Proton Mail payante](https://proton.me/support/imap-smtp-and-pop3-setup). Aucun mot de passe de boîte mail n’est utilisé par l’application.

## Email forwarding : contrat de passerelle

Le serveur n’héberge pas de boîte mail. Configurer votre fournisseur de réception avec une adresse dédiée (`EMAIL_FORWARD_ADDRESS`) et un secret `EMAIL_GATEWAY_TOKEN` de 32 caractères minimum. Un adaptateur chez le fournisseur doit :

1. Vérifier la signature du fournisseur, recueillir le consentement de l’utilisateur et attribuer un UUID stable à chaque livraison.
2. Supprimer pièces jointes, HTML, expéditeurs, destinataires et en-têtes personnels ; fournir uniquement le texte pertinent, limité à 12 000 caractères.
3. Envoyer sur HTTPS `POST /api/email/inbound`, avec `Authorization: Bearer <EMAIL_GATEWAY_TOKEN>` et :

```json
{"eventId":"00000000-0000-4000-8000-000000000001","plainText":"Urgent payment at https://mail-demo.example","language":"fr","consent":true}
```

Le webhook renvoie `analysisId`, `risk`, `source`, `duplicate`. Les relivraisons sont dédupliquées. Il ne publie pas automatiquement un signalement et n’envoie pas de réponse email. La boîte, le fournisseur, son adaptateur de signature et l’envoi de la réponse sont à provisionner séparément. Le webhook fonctionne et est testé ; aucune réception email réelle n’est prétendue configurée.

## Données et sécurité du MVP

- Le parcours d’analyse ordinaire ne conserve ni messages, pièces jointes, images ni texte OCR en base. L’import EML et l’OCR utilisent la mémoire serveur. **Exception volontaire : la bibliothèque d’équipe conserve le texte relu et expurgé après consentement spécifique**, pour 30 jours maximum plus le délai de purge horaire. Le texte expurgé est transmis à Public AI uniquement en mode live.
- Masquage local des emails, numéros, IBAN, longs jetons, champs personnels usuels et chemins/paramètres des URL. **Ce nettoyage est heuristique, pas une garantie d’anonymisation** : les noms dans une phrase, adresses libres et identifiants inhabituels peuvent subsister. Le formulaire demande leur retrait préalable.
- Stockage : UUID aléatoire, risque, première catégorie de menace, indicateurs HMAC, date, canton facultatif et statut synthétique. Pas de compte utilisateur, GPS, numéro de téléphone brut, IP en base ou historique du contenu.
- Analyse non signalée : suppression après 24 h ; analyse signalée : 30 jours depuis sa création. Nettoyage horaire, donc délai maximal supplémentaire d’une heure. Déduplication email supprimée avec l’analyse. L’UUID d’analyse est une capacité temporaire ; ne pas le publier.
- Réponses IA strictes : énumérations, limites, champs inconnus interdits, nombres bornés. Prompt séparant instructions et données non fiables. Aucune exécution d’action, ouverture de lien, rendu HTML fourni par l’utilisateur ou attachement exécuté.
- Limite de 30 POST/minute/IP en mémoire, quatre analyses IA simultanées, un OCR simultané, limites d’images avant décodage, conteneur non-root limité à 1 Go. L’OCR retourne un timeout à 30 s ; un appel natif déjà bloqué peut garder son worker jusqu’à son retour. Le conteneur peut être redémarré dans ce cas.
- CORS configurable. Cache des API désactivé. Pas de journalisation du contenu ni des réponses fournisseur. Les IP de limitation restent uniquement en mémoire pendant une minute. Ne pas activer les logs de payload Spring AI.
- Le MVP est prévu pour une démonstration sur un réseau de confiance. Avant exposition publique : HTTPS, authentification/quota durable, anti-abus et modération des signalements, validation juridique/consentement, rétention du fournisseur, supervision et revue de sécurité. La limite IP seule ne prévient pas les faux signalements. Aucune garantie de résidence suisse des données n’est donnée.

