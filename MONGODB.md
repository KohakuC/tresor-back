# MongoDB — tresor-back

## Vue d'ensemble

- **MongoDB 8**, lancé dans Docker (service `mongo` de `compose.yml`).
- Base de données : **`tresor`**.
- Côté back : driver officiel [`mongodb`](https://www.npmjs.com/package/mongodb) (v7), utilisé via `src/config/database.ts`.
- Les données sont stockées dans le volume Docker `mongo-data`.

## Démarrage

1. Créer un fichier `.env` à la racine de `tresor-back/` (il n'est pas versionné) :

   ```env
   MONGO_URI=mongodb://mongo:27017/tresor
   ```

2. Lancer les conteneurs :

   ```bash
   docker compose up --build
   ```

> `mongo` est le **nom du service Docker** : il ne fonctionne que depuis le conteneur `back`.
> Depuis ta machine (MongoDB Compass, mongosh local…), utilise `mongodb://localhost:27017/tresor`.

## Initialisation de la base (`init-db.js`)

Le script `init-db.js` est monté dans `/docker-entrypoint-initdb.d/` du conteneur `mongo`. Il crée les collections, leurs validateurs (`$jsonSchema`) et leurs index.

⚠️ Il ne s'exécute **qu'au premier démarrage**, quand le volume `mongo-data` est vide.

Pour le relancer après une modification du schéma :

```bash
docker compose down -v        # ⚠️ supprime le volume, donc TOUTES les données
docker compose up --build
```

### Vérifier rapidement l'insertion du script dans MongoDB

```bash
docker compose up -d
docker compose exec mongo mongosh tresor --eval "db.getCollectionNames()"
```

Résultat attendu (l'ordre peut varier) :

```
[ 'users', 'hunts', 'invitations', 'teams', 'participations' ]
```

Si la liste est vide, le volume existait déjà avant l'ajout du script : voir la commande `down -v` ci-dessus.

## Collections

| Collection | Champs obligatoires | Valeurs possibles (enums) | Index |
|---|---|---|---|
| `users` | `name`, `email`, `createdAt` | — | `email` (unique) |
| `hunts` | `organizerId`, `title`, `status` | `status` : draft, created, started, finished<br>`locationType` : indoor, city, mountain, forest, plain, transport, other | `{ organizerId, status }` |
| `invitations` | `huntId`, `email`, `tokenHash`, `expiresAt`, `status` | `status` : pending, accepted, declined, expired | `tokenHash` (unique), `{ huntId, email }` |
| `teams` | `huntId`, `name` | — | `{ huntId, name }` (unique) |
| `participations` | `huntId`, `userId`, `currentStepOrder`, `status`, `hintsUsed` | `status` : in_progress, completed, abandoned | `{ huntId, userId }` (unique), `userId` |

### Détail de `hunts`

Une chasse contient directement ses étapes et son trésor :

```js
{
  organizerId: ObjectId,
  title: "…",
  description, rules, difficulty, scenario, endRule,  // strings, facultatifs
  durationMinutes: int,
  status: "draft",
  locationType: "city",
  startedAt: Date | null,
  endedAt: Date | null,
  treasure: { description: "…" },
  steps: [
    {
      order: int, title: "…", riddle: "…", answer: "…",   // obligatoires
      hints: [ { order: int, text: "…" } ]
    }
  ]
}
```

`teamId` est facultatif dans `participations` (`ObjectId` ou `null`).

### ⚠️ Types stricts

Les validateurs refusent un document dont un champ n'a pas le bon type BSON :

- `durationMinutes`, `order`, `currentStepOrder` et `hintsUsed` doivent être des **`int`**. Avec mongosh, utilise `NumberInt(3)`. Avec le driver Node.js, un entier JS est envoyé en `int` s'il tient sur 32 bits.
- Les dates (`createdAt`, `expiresAt`, `startedAt`…) doivent être des **`Date`**, pas des chaînes de caractères.
- Les références (`organizerId`, `huntId`, `userId`, `teamId`) doivent être des **`ObjectId`**.

## Utilisation dans le code

`DatabaseConnection` est un singleton : une seule connexion, partagée par toute l'application et ouverte au premier appel.
Il ne s'utilise que **dans un repository** (voir « Structure du back-end » dans le README).

```ts
// dans src/repositories/…
import { DatabaseConnection } from '../config/database.ts';

const db = await DatabaseConnection.getInstance().getDb();
const users = await db.collection('users').find().toArray();
```

La base utilisée est celle de l'URI (`/tresor`).

## Vérifier la connexion depuis l'API

```bash
curl localhost:3000/health
```

- `{"status":"ok","mongo":"connected"}` : tout fonctionne.
- Code 503 avec `{"status":"error","mongo":"disconnected"}` : vérifie `MONGO_URI` et que le conteneur `mongo` tourne (`docker compose ps`).

## Commandes utiles

```bash
docker compose exec mongo mongosh tresor   # ouvrir un shell interactif
```

Dans le shell :

```js
db.getCollectionNames()                    // liste des collections
db.users.find()                            // contenu d'une collection
db.getCollectionInfos({ name: "hunts" })   // affiche le validateur
db.hunts.getIndexes()                      // index d'une collection
```

## Dépannage

| Problème | Solution |
|---|---|
| `Cannot find package 'mongodb'` au démarrage du conteneur | L'image date d'avant l'ajout de `mongodb` : `docker compose up --build` |
| Import souligné en rouge dans VS Code alors que `npx tsc --noEmit` passe | `npm install` en local (l'éditeur lit le `node_modules` de ta machine, pas celui du conteneur), puis `Cmd+Shift+P` → **TypeScript: Restart TS Server** |
| Les collections ou le schéma ne sont pas créés | Le volume existait déjà : `docker compose down -v` puis `docker compose up --build` |
| `Document failed validation` à l'insertion | Vérifier les champs obligatoires et les types (voir « Types stricts ») |
