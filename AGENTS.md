## Présentation du projet

Ce dépôt contient Ciné-club, une application web de catalogue de films utilisant l'API The Movie Database (TMDB).

L'objectif est de compléter progressivement l'application existante, sans reconstruire inutilement ce qui fonctionne déjà.

## Stack technique
- Backend : AdonisJS 7.
- Langage : TypeScript et JavaScript ESM.
- ORM : AdonisJS Lucid.
- Base de données : SQLite avec better-sqlite3.
- Frontend : React 19 avec Inertia.js.
- Templates : Edge.js.
- Bundler : Vite.
- Dates et fuseaux horaires : Luxon.
- Tests : Japa.
- API externe : TMDB.
- Version minimale de Node.js : 24.

## Organisation du projet

Respecter l'organisation existante du dépôt

Avant de créer un fichier, vérifier si une fonctionnalité équivalente existe déjà.

Utiliser les alias d'import déjà définis dans package.json, notamment `#services/*`, `#models/*` et `#controllers/*`.

Ne pas créer de nouvelles conventions d'organisation sans nécessité.

## Commandes du projet

Utiliser npm et les scripts déjà définis dans package.json.

- Installer les dépendances: `npm install`
- Démarrer le serveur: `npm run dev`
- Construire le projet: `npm run build`
- Lancer les tests:	`npm test`
- Vérifier le lint:	`npm run lint`
- Vérifier TypeScript: `npm run typecheck`
- Exécuter les migrations: `node ace migration:run`
- Exécuter les seeders: `node ace db:seed`

Pour les commandes Ace non répertoriées ici, vérifier leur disponibilité avec `node ace --help`.

Le serveur HTTP et le worker de traitement doivent fonctionner dans deux terminaux distincts pendant le développement.

Vérifier la commande exacte de démarrage du worker dans la version installée de `@adonisjs/queue` et les instructions de configuration du package.

## Contraintes obligatoires

### File de traitement

- Le package @adonisjs/queue est obligatoire.
- Utiliser le driver database avec SQLite.
- Tous les traitements en arrière-plan doivent passer par cette file.
- Les files à utiliser sont :
    - tmdb : synchronisation et import des films.
    - mails : envoi des emails et alertes.

- Ne jamais utiliser node-cron.
- Ne jamais utiliser de cron système.
- Ne jamais utiliser setInterval pour planifier les traitements.
- Ne jamais effectuer les traitements longs directement dans une requête HTTP.
- Ne pas remplacer le système de queue imposé par une autre solution.
- Les jobs doivent être indépendants et permettre les nouvelles tentatives en cas d'échec.
- Prévoir des délais progressifs entre les tentatives et traiter séparément les erreurs définitives.

### Synchronisation TMDB

Créer des services réutilisables pour :
- récupérer les détails d'un film depuis TMDB ;
- convertir les données TMDB vers les attributs du modèle ;
- comparer les données distantes et locales ;
- enregistrer uniquement les modifications nécessaires.

La conversion des données TMDB vers le modèle doit être centralisée et réutilisée par le seeder et les services de synchronisation.

Ne pas dupliquer cette logique.

Un film supprimé localement avant l'exécution de son job doit être ignoré sans provoquer d'erreur.

Une réponse HTTP 404 de TMDB ne doit pas déclencher de nouvelles tentatives.

Les erreurs réseau, erreurs 5xx et limitations de débit doivent pouvoir être retentées.

### Planification

Toutes les tâches récurrentes doivent utiliser le mécanisme de planification de `@adonisjs/queue`.

Les horaires obligatoires sont exprimés dans le fuseau Europe/Paris:
- Import des prochaines sorties : chaque nuit, avant 3 h.
- Synchronisation complète : chaque nuit à 3 h.
A- lertes de sortie : chaque matin à 8 h.

Ne jamais supposer que le fuseau UTC configuré dans .`env.example` correspond au fuseau attendu par le TP.

Déclarer explicitement le fuseau horaire dans la planification lorsque le package le permet.

La planification doit être définie dans le code, versionnée et ne pas créer de doublons lors des redémarrages.

### Commandes Ace

Respecter les commandes demandées dans le TP:
- movies:sync
- movies:upcoming
- notify:movie-releases

Prévoir les arguments et options spécifiés dans le sujet, notamment `--all`, `--queue` et `--dry-run`.

Les commandes doivent afficher des informations compréhensibles.

En cas d'argument invalide, de film inexistant ou d'erreur empêchant l'exécution, retourner un code de sortie non nul.

Une commande sans travail à effectuer doit afficher un message explicite.

### Prochaines sorties

L'import doit utiliser l'endpoint Upcoming de TMDB avec la région française.

Respecter les contraintes suivantes:
- Parcourir plusieurs pages dans une limite raisonnable.
- Conserver les films dont la sortie est prévue aujourd'hui ou ultérieurement.
- Ne pas créer de doublons.
- Mettre à jour les films déjà présents.
- Réutiliser le même service dans le seeder et dans l'import manuel.

La page d'accueil doit afficher six films à venir, classés par date de sortie croissante.

La section doit disparaître lorsqu'aucun film n'est à venir.

Ne pas modifier inutilement les autres sections du catalogue.

### Emails et alertes

Le package `@adonisjs/mail` est obligatoire.

Utiliser un transport SMTP configuré par l'application.

Un utilisateur doit être authentifié pour suivre un film.

Un film déjà sorti ne doit jamais pouvoir être suivi, même en contournant l'interface.

La base de données doit garantir l'unicité d'un suivi utilisateur/film.

Les suppressions d'utilisateurs ou de films doivent entraîner la suppression de leurs suivis associés.

Les emails ne doivent jamais ralentir une requête HTTP.

Chaque email doit être traité dans un job indépendant de la file mails.

Garantir qu'une même alerte ne soit jamais envoyée deux fois.

Ne marquer une alerte comme envoyée qu'après un envoi réussi.

Les alertes manquées doivent pouvoir être récupérées lors d'un passage ultérieur.

## Conventions de développement

- Utiliser TypeScript pour le code applicatif.
- Respecter le style de code et les configurations ESLint et Prettier existantes.
- Respecter les conventions de nommage déjà présentes.
- Utiliser les modèles Lucid pour les interactions avec la base de données.
- Centraliser la logique métier dans les services.
- Garder les contrôleurs simples : validation, orchestration et réponse HTTP.
- Utiliser les validateurs VineJS lorsque nécessaire.
- Privilégier les composants React existants.
- Utiliser Luxon pour les manipulations de dates et de fuseaux horaires.
- Éviter la duplication de code.
- Documenter en français les choix techniques importants.
Préférer des noms de variables et fonctions explicites.

Les commentaires doivent être en français lorsqu'ils apportent une explication utile. Éviter les commentaires qui répètent simplement le code.

Les messages de commit doivent être courts et explicites, par exemple :

- feat: ajouter la synchronisation TMDB
- fix: éviter les doublons dans les alertes
- test: couvrir les jobs de synchronisation
- docs: compléter le README

## Base de données et migrations

Ne jamais modifier ou supprimer une migration déjà exécutée dans un environnement partagé.

Pour faire évoluer la structure de la base:
- Créer une nouvelle migration.
- Prévoir les contraintes nécessaires.
- Vérifier les relations entre les modèles.
- Tester les migrations.
- Vérifier les suppressions en cascade et les contraintes d'unicité.

Ne jamais contourner les contraintes d'intégrité de la base par une simple vérification dans le contrôleur.

En cas de problèmes de verrouillage SQLite entre plusieurs processus, étudier le mode WAL avant de proposer une modification.

## Sécurité et variables d'environnement

Règles impératives:
- Ne jamais lire inutilement le contenu de `.env`.
- Ne jamais afficher les clés ou jetons dans les logs.
- Ne jamais commiter `.env`.
- Ne jamais communiquer une clé API dans une réponse.
- Ne jamais commiter de paramètres locaux contenant des secrets.
- Ne jamais supprimer les protections du `.gitignore`.

Les variables TMDB sont définies dans `.env.example`:
- `TMDB_API_KEY`
- `TMDB_READ_ACCESS_TOKEN`
- `TMDB_BASE_URL`
- `TMDB_IMAGE_BASE_URL`

Les identifiants SMTP doivent également être configurés dans l'environnement sans être exposés dans le code.

Ne jamais inventer une variable de configuration lorsqu'une configuration existe déjà.

## Méthode de travail avec l'agent IA

Avant toute modification importante:
- Examiner les fichiers existants concernés.
- Comprendre le fonctionnement actuel.
- Proposer un plan d'implémentation.
- Identifier les fichiers à créer ou modifier.
- Expliquer les choix techniques.
- Attendre la validation si la demande nécessite une décision structurante.

Après chaque modification :
- Vérifier les imports et les types.
- Exécuter les vérifications pertinentes.
- Ajouter ou adapter les tests.
- Expliquer les changements réalisés.
- Signaler les éventuelles limitations.

Ne jamais prétendre qu'un test a réussi sans l'avoir exécuté.

Ne pas installer de dépendances supplémentaires sans vérifier leur nécessité.

Les dépendances `@adonisjs/queue` et `@adonisjs/mail` sont obligatoires pour ce TP: vérifier leur installation et leur configuration avant de développer les fonctionnalités correspondantes.

## Documentation et rendu pédagogique

Le README.md doit être rédigé et maintenu tout au long du TP.

Il doit expliquer:
- La démarche suivie.
- Les fonctionnalités réalisées.
- Les choix techniques.
- Les commandes nécessaires au lancement.
- Le fonctionnement des jobs et de la planification.
- Les tests et vérifications réalisés.
- Les difficultés rencontrées et leurs solutions.
- L'utilisation de l'IA et des éventuelles skills.

Conserver les conversations IA importantes dans `docs/ia/`, notamment celles qui montrent une proposition corrigée ou refusée après analyse.

Toute skill ou commande personnalisée créée doit être versionnée et expliquée dans le README.

## Priorité des consignes

En cas de contradiction, respecter cet ordre de priorité :

- Les consignes officielles du TP MMI3.
- Les contraintes techniques explicitement imposées.
- Les conventions et l'architecture existantes du dépôt.
- Les bonnes pratiques de développement compatibles avec le projet.

Ne jamais sacrifier une exigence pédagogique pour simplifier artificiellement une implémentation.

L'objectif est de produire une application fonctionnelle, maintenable, testable et dont chaque choix technique peut être expliqué et justifié par l'étudiant.

