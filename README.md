# Ciné-club

## Setup 

```bash
# installer les dépendances du projet
npm i

# lancer les migrations et seeders
node ace migration:run  
node ace db:seed

# démarrer un worker
node ace queue:work --queue=tmdb    

# dans un terminal à part
npm run dev
```

Pour tester les jobs:
```bash
node ace test unit --files='tests/unit/tmdb_jobs.spec.ts' --files='tests/unit/tmdb_movie_sync_service.spec.ts'
```

## Ma démarche

### Etape 0

Le fork s'est déroulé sans problème, il suffisait d'initier les migrations (`node ace make:migration users` et `node ace make:migration movies`) avant de les exécuter, et de bien créer un fichier `.env` en copiant `.env.example`. Après avoir lancé le serveur dev, tout fonctionne comme prévu.

En ce qui concerne le fichier [AGENTS.md](/AGENTS.md), j'ai opté pour fournir un ensemble d'éléments (tirés de la consigne et du repo source) à une IA, afin d'obtenir un fichier relativement conforme pour commencer.


### Etape 1

Mettre en place la file demande d'abord l'ajout et la configuration de `@adonis/queue`:
- la commande `npm install @adonisjs/queue` a été lancée
- le module a été inscrit dans les dépendances de [package.json](/package.json)
- la configuration du module est déclarée via un fichier [config/queue.ts](/config/queue.ts) dans lequel on retrouve la définition de la file `tmdb`
- les commandes, providers, sont recensés dans [adonisrc.ts](/adonisrc.ts)
- une migration est ajoutée et exécutée
- un worker a démarré sans erreur

une inspection manuelle de la DB confirme aussi la présence des nouvelles tables (`queue_jobs` et `queue_schedules`)

#### Questions:
> Quels process tournent quand l'application fonctionne ? Qui enregistre une planification, qui l'exécute ?

On distingue 2 process: le serveur applicatif web (HTTP), et le worker. La planification est enregistrée par le code placé dans [start/scheduler.ts](/start/scheduler.ts), et le worker `queue:work` peut la réclamer, créer des jobs, et les exécuter.

> Pourquoi utiliser une file plutôt qu'une boucle dans une commande lancée par un cron système ?

Le système de file présente plusieurs avantages par rapport à cron:
- une persistance en cas d'arrêt du process, et donc possibilité de reprise
- une séparation "atomique" qui permet de gérer tout chevauchement, avoir un état compréhensible, des erreurs ciblées, etc.

Dans un projet web moderne, l'usage de files pour l'exécutions de jobs et de planifications est bien plus robuste et standardisée.

### Etape 2
