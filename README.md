# tresor-back
le code du back-end (Express)

## Lancer le back au quotidien

Il suffit de Docker :

```bash
docker compose up               # lance MongoDB et le back (Ctrl+C pour arrêter)
```

- Le back est disponible sur <http://localhost:3000> (`curl localhost:3000/health`).
- **Rechargement automatique** : le dossier du projet est monté dans le conteneur et le serveur redémarre à chaque modification d'un fichier de `src/` (`node --watch`). Pas besoin de reconstruire l'image.
- **Pas besoin de `.env` pour démarrer** : Docker lit `.env.example`, puis `.env` s'il existe (ses valeurs remplacent celles de l'exemple). Crée un `.env` uniquement pour changer une valeur (clés Backblaze, mot de passe MongoDB…).

```bash
docker compose up -d            # même chose, en arrière-plan
docker compose logs -f back     # voir les logs du back en direct (Ctrl+C pour quitter)
docker compose down             # arrêter les conteneurs (les données sont conservées)
docker compose up --build -V    # après un changement de dépendances (package.json)
npm run typecheck               # avant CHAQUE commit
```

> Le mot de passe MongoDB est fixé **à la création du volume**. Si tu le changes ensuite dans `.env`, il faut repartir d'une base vide : `docker compose down -v` (⚠️ supprime toutes les données).

> Windows : le rechargement automatique reste à vérifier (ticket « Environnement de développement »). S'il ne se déclenche pas, `docker compose restart back`.


## Intégration continue (CI)

Une vérification automatique (GitHub Actions) se lance à chaque **pull request vers `main`** et à chaque push sur `main`. Elle est définie dans `.github/workflows/ci.yml`.

### Ce que vérifie la CI

| Étape | Commande | Rôle |
|---|---|---|
| Installation | `npm ci` | installe les dépendances exactement comme dans `package-lock.json` |
| Types | `npm run typecheck` | vérifie que les types TypeScript sont cohérents (Node ne le fait pas) |

La CI ne lance pas encore de tests automatisés ni le serveur : elle ne vérifie que l'installation et les types.

### Si la CI est rouge

- Une pull request dont la CI est rouge **ne doit pas être fusionnée**.
- Ouvre l'onglet **Actions** du dépôt (ou la section « Checks » de la PR), clique sur l'exécution en échec et lis le message de l'étape qui a échoué.
- Pour reproduire le problème en local :

  ```bash
  npm ci
  npm run typecheck
  ```

- Corrige, commite et pousse : la CI se relance toute seule sur la même PR.

### Rappel

La CI est un filet de sécurité pour toute l'équipe, elle ne remplace pas le réflexe de lancer `npm run typecheck` **avant chaque commit**.


## Structure du back-end

### Arborescence

```
src/
  server.ts              ← point d'entrée : connexion MongoDB puis app.listen
  app.ts                 ← configure l'application : middlewares, routes, erreurs
  config/
    env.ts               ← lit et valide les variables d'environnement (Zod) au démarrage
    database.ts          ← connexion MongoDB unique (connectDatabase, getDatabase, closeDatabase)
    auth.ts              ← configuration Better Auth (réutilise la connexion MongoDB)
    storage.ts           ← client S3 pour Backblaze B2 (null si S3_ENABLED=false)
  routes/
    index.ts             ← routeur principal : un préfixe d'URL par ressource
    health.routes.ts
    me.routes.ts
    media.routes.ts
  controllers/           ← HTTP : lit la requête, appelle un service, répond
  services/              ← règles métier : ne connaît ni req, ni res, ni les codes HTTP
    auth.service.ts      ← seul service qui parle à Better Auth
  repositories/          ← seul endroit qui parle à MongoDB et au bucket B2
    object-id.ts         ← conversion string ↔ ObjectId (toObjectId)
    storage.repository.ts
  middlewares/
    authMiddleware.ts    ← protège une route (401 sans session) + getCurrentUser()
    notFound.ts          ← 404 en JSON
    errorHandler.ts      ← transforme les exceptions en réponses JSON
  errors/
    app-errors.ts        ← exceptions métier (ValidationError, NotFoundError…)
  types/                 ← types partagés (AuthSession, CurrentUser, Media…)
  scripts/
    cleanup-media.ts     ← commande npm run media:cleanup
```

### Rôle de chaque couche

| Couche | Fait | Ne fait pas |
|---|---|---|
| **route** | relie une URL + une méthode HTTP (+ `authMiddleware` si besoin) à un controller | aucune logique |
| **controller** | lit `req`, appelle un service, choisit le code HTTP de succès, répond | ne parle pas à MongoDB, pas de `try/catch` |
| **service** | applique les règles métier, lève une exception si une règle n'est pas respectée | ne connaît pas `req`, `res`, ni les codes HTTP |
| **repository** | lit et écrit dans MongoDB ou dans le bucket B2, convertit les identifiants | aucune règle métier |

Une couche n'appelle que celle **juste en dessous**.

### Exemple complet : `GET /health`

```
routes/index.ts              router.use("/health", healthRouter)
  → routes/health.routes.ts  healthRouter.get("/", getHealth)
  → controllers/health.controller.ts   200 si ok, 503 sinon
  → services/health.service.ts         ping réussi → "ok", erreur → "error"
  → repositories/health.repository.ts  db.command({ ping: 1 })
```

### Exemple avec une route protégée : `POST /api/media/images`

```
routes/media.routes.ts       mediaRouter.post("/images", authMiddleware, postImage)
  → middlewares/authMiddleware.ts      401 sans session, sinon res.locals.auth
  → controllers/media.controller.ts    getCurrentUser(res), appelle le service, 201
  → services/media.service.ts          valide les données, vérifie le fichier, lève ValidationError…
  → repositories/storage.repository.ts objectExists(key) dans le bucket B2
  → repositories/media.repository.ts   insertMedia(...) dans MongoDB
```

### Ordre des middlewares dans `app.ts` (à ne pas changer)

1. `cors(...)` : autorise le front (`FRONTEND_URL`) et ses cookies.
2. `app.all("/api/auth/*splat", toNodeHandler(auth))` : Better Auth **avant** `express.json()`, car il lit lui-même le corps des requêtes.
3. `express.json()`
4. `app.use(router)` : nos routes.
5. `notFound`, puis `errorHandler` : **toujours en dernier**.

### Format commun des erreurs

Toutes les erreurs renvoyées au front ont la même forme :

```json
{ "error": "Message court" }
```

Un **service** ne choisit jamais de code HTTP : il **lève une exception métier** (`src/errors/app-errors.ts`). `errorHandler` la transforme en réponse, avec le message de l'exception :

| Exception | Code | Quand l'utiliser |
|---|---|---|
| `ValidationError` | 400 | données envoyées invalides |
| `UnauthorizedError` | 401 | pas de session valide (levée par `authMiddleware`) |
| `ForbiddenError` | 403 | connecté, mais pas le droit (ex. la chasse d'un autre) |
| `NotFoundError` | 404 | ressource introuvable |
| `ConflictError` | 409 | doublon (ex. index unique) |
| `ServiceUnavailableError` | 503 | dépendance désactivée (ex. stockage B2) |

```ts
// dans un service
if (!hunt) {
  throw new NotFoundError("Chasse introuvable.");
}
```

- Le message est **affiché à l'utilisateur** : écris-le en français, sans détail technique.
- `notFound` renvoie `404` + `{ "error": "Not found", "path": "/url/demandée" }`.
- Toute autre erreur (bug, MongoDB injoignable…) renvoie `500` + `{ "error": "Internal Server Error" }`, sans détail technique (la vraie cause est dans `docker compose logs back`).
- Pas de `try/catch` dans les controllers : avec Express 5, une erreur dans une fonction `async` est transmise automatiquement à `errorHandler`.

### Authentification

- Better Auth sert lui-même ses routes sous `/api/auth/*` : `sign-up/email`, `sign-in/email`, `sign-out`…
- `GET /api/me` renvoie la session courante (`{ user, session }`), ou **401** sans session valide.
- Seul `services/auth.service.ts` connaît Better Auth : il transforme sa session en `AuthSession` / `CurrentUser` (`src/types/auth.ts`).
- Pour protéger une route : ajouter `authMiddleware` dans le fichier de routes, puis lire l'utilisateur dans le controller avec `getCurrentUser(res)`.

### Ajouter une nouvelle route

⚠️ `GET /api/hunts` n'est ici **qu'un modèle** pour montrer les étapes. Il n'y a **pas de catalogue public** : la vraie route (US-12) devra être **protégée** (utilisateur connecté) et **filtrée par utilisateur** (chacun ne voit que ses chasses).

En partant du bas :

1. `src/repositories/hunts.repository.ts` : la requête MongoDB (avec une projection pour n'envoyer que les champs utiles). Convertir les identifiants reçus avec `toObjectId()`.
2. `src/services/hunts.service.ts` : les règles métier, qui appellent le repository et lèvent une exception métier si besoin.
3. `src/controllers/hunts.controller.ts` : `(req, res)`, qui récupère l'utilisateur et appelle le service.

   ```ts
   export async function getHunts(req: Request, res: Response): Promise<void> {
     const user = getCurrentUser(res);
     res.json(await listHuntsForUser(user.id));
   }
   ```

4. `src/routes/hunts.routes.ts` : `huntsRouter.get("/", authMiddleware, getHunts)`.
5. `src/routes/index.ts` : `router.use("/api/hunts", huntsRouter)`.

### Règles TypeScript (Node exécute le `.ts` directement)

Il n'y a **pas d'étape de compilation** : Node lit les fichiers `.ts` en retirant les types.

- Les imports locaux finissent par **`.ts`** : `import { getHealth } from "../controllers/health.controller.ts"`.
- Les types s'importent avec **`import type`** : `import type { Request, Response } from "express"`.
- Pas d'`enum` ni de `constructor(private x)` : non supportés par Node sans compilation.
- Les commentaires du code sont en **anglais**.

### Scripts

| Commande | Rôle |
|---|---|
| `npm start` | lance le serveur (`node src/server.ts`) ; c'est la commande par défaut du `Dockerfile` |
| `npm run dev` | lance le serveur et le redémarre à chaque modification ; c'est ce que fait `compose.yml` |
| `npm run typecheck` | vérifie les types (Node ne le fait pas) |
| `npm run media:cleanup` | supprime les images orphelines du bucket (voir « Stockage des images ») |

Dans Docker, une commande se lance avec `docker compose exec back npm run <commande>`.

### Points connus (traités dans d'autres tickets)

- La validation des données est encore écrite à la main dans les services → ticket « Socle : Zod » (`ValidationMiddleware`).
- Les routes `/api/media` répondent `{ "status": "success", "data": … }`, les autres renvoient directement les données : format à harmoniser.
- Rechargement automatique à vérifier sous Windows → ticket « Environnement de développement ».
- Docker de production (image sans montage, sans port MongoDB exposé) → ticket « Mise en ligne : Docker de production ».


## Variables d'environnement

Toutes les variables sont documentées dans `.env.example` et validées au démarrage par `src/config/env.ts` : si une variable obligatoire manque ou est invalide, le back refuse de démarrer et affiche laquelle.

| Variable | Rôle |
|---|---|
| `BACK_PORT`, `MONGO_PORT` | ports exposés sur ta machine |
| `PORT` | port interne de l'API |
| `MONGO_INITDB_ROOT_USERNAME`, `MONGO_INITDB_ROOT_PASSWORD` | compte créé au premier démarrage de MongoDB |
| `MONGODB_URI` | adresse de MongoDB, avec le nom de la base (`/tresor`) |
| `FRONTEND_URL` | origine du front autorisée par CORS et Better Auth |
| `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` | URL de l'API et secret de signature des sessions (32 caractères minimum) |
| `S3_*` | stockage Backblaze B2 (voir ci-dessous) |
| `MEDIA_MAX_SIZE_BYTES`, `MEDIA_ORPHAN_RETENTION_HOURS` | taille maximale d'une image, délai avant suppression d'une image orpheline |


## Stockage des images (Backblaze B2)

Les fichiers ne passent pas par l'API : le front les envoie directement au bucket avec une URL temporaire (présignée).

```
1. front → POST /api/media/upload-url   type + taille → URL présignée (5 min) + clé
2. front → PUT <URL présignée>          envoi direct du fichier à B2
3. front → POST /api/media/images       clé + texte alternatif → métadonnées dans MongoDB
4. GET /api/media/images/:id            redirection vers une URL de lecture temporaire
```

- Formats acceptés : PNG, JPEG, WebP, 5 Mo maximum. Les SVG sont refusés.
- Le contenu métier enregistre l'**`id` du média**, jamais une URL B2 (elles expirent).
- Le stockage est désactivé par défaut (`S3_ENABLED=false`). Pour l'activer, renseigner dans `.env` les clés d'application du bucket `tresorcache-dev` et passer `S3_ENABLED=true`. **Jamais** la clé maître du compte, **jamais** les clés de production en local.

### Images orphelines

Si l'utilisateur ferme son navigateur entre l'étape 2 et l'étape 3, le fichier reste dans le bucket sans être enregistré. Pour les supprimer :

```bash
docker compose exec back npm run media:cleanup
```

- Seuls les fichiers de `images/` plus anciens que `MEDIA_ORPHAN_RETENTION_HOURS` (24 h) et absents de MongoDB sont supprimés.
- La commande refuse de nettoyer un bucket `*-prod` si `NODE_ENV` n'est pas `production`.


## MongoDB

### Vue d'ensemble

- **MongoDB 8**, lancé dans Docker (service `mongo` de `compose.yml`).
- Base de données : **`tresor`**.
- Côté back : driver officiel [`mongodb`](https://www.npmjs.com/package/mongodb) (v7), utilisé via `src/config/database.ts`.
- Les données sont stockées dans le volume Docker `mongo-data`.

> `mongo` est le **nom du service Docker** : il ne fonctionne que depuis le conteneur `back`.
> Depuis ta machine (MongoDB Compass, mongosh local…), utilise `mongodb://tresorcache:<mot de passe>@localhost:27017/tresor?authSource=admin`.

### Initialisation de la base (`init-db.js`)

Le script `init-db.js` est monté dans `/docker-entrypoint-initdb.d/` du conteneur `mongo`. Il crée les collections, leurs validateurs (`$jsonSchema`) et leurs index. **C'est le seul endroit où le schéma est défini.**

⚠️ Il ne s'exécute **qu'au premier démarrage**, quand le volume `mongo-data` est vide.

Pour le relancer après une modification du schéma :

```bash
docker compose down -v        # ⚠️ supprime le volume, donc TOUTES les données
docker compose up
```

#### Vérifier rapidement l'insertion du script dans MongoDB

```bash
docker compose up -d
docker compose exec mongo sh -c 'mongosh -u $MONGO_INITDB_ROOT_USERNAME -p $MONGO_INITDB_ROOT_PASSWORD --authenticationDatabase admin tresor --eval "db.getCollectionNames()"'
```

Résultat attendu (l'ordre peut varier) :

```
[ 'users', 'hunts', 'invitations', 'teams', 'participations', 'media',
  'account', 'session', 'verification' ]
```

`account`, `session` et `verification` sont créées par Better Auth. Si la liste est vide, le volume existait déjà avant l'ajout du script : voir la commande `down -v` ci-dessus.

### Collections

| Collection | Champs obligatoires | Valeurs possibles (enums) | Index |
|---|---|---|---|
| `users` | `name`, `email`, `createdAt` | — | `email` (unique) |
| `hunts` | `organizerId`, `title`, `status` | `status` : draft, created, started, finished<br>`locationType` : indoor, city, mountain, forest, plain, transport, other | `{ organizerId, status }` |
| `invitations` | `huntId`, `email`, `tokenHash`, `expiresAt`, `status` | `status` : pending, accepted, declined, expired | `tokenHash` (unique), `{ huntId, email }` |
| `teams` | `huntId`, `name` | — | `{ huntId, name }` (unique) |
| `participations` | `huntId`, `userId`, `currentStepOrder`, `status`, `hintsUsed` | `status` : in_progress, completed, abandoned | `{ huntId, userId }` (unique), `userId` |
| `media` | `storageKey`, `contentType`, `size`, `alt`, `ownerId`, `createdAt` | `contentType` : image/png, image/jpeg, image/webp | `storageKey` (unique), `{ ownerId, createdAt }` |

`users` est **la collection de Better Auth** (`user.modelName = "users"` dans `src/config/auth.ts`) : il n'y a pas de second compte utilisateur à créer. Si un profil a besoin de champs propres au jeu, ils iront dans une collection séparée qui référence `users._id`.

#### Détail de `hunts`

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

#### ⚠️ Types stricts

Les validateurs refusent un document dont un champ n'a pas le bon type BSON :

- `durationMinutes`, `order`, `currentStepOrder` et `hintsUsed` doivent être des **`int`**. Avec mongosh, utilise `NumberInt(3)`. Avec le driver Node.js, un entier JS est envoyé en `int` s'il tient sur 32 bits.
- Les dates (`createdAt`, `expiresAt`, `startedAt`…) doivent être des **`Date`**, pas des chaînes de caractères.
- Les références (`organizerId`, `huntId`, `userId`, `teamId`, `ownerId`) doivent être des **`ObjectId`**.

#### Identifiants

Tous les identifiants sont des **`ObjectId`** en base, y compris ceux de Better Auth (`users._id`, `session.userId`). L'API les expose sous forme de **chaînes** (`user.id`, `id` d'un média).

La conversion se fait **uniquement dans les repositories**, avec `toObjectId()` de `src/repositories/object-id.ts`. Elle renvoie `null` si la chaîne n'est pas un identifiant valide (par exemple un `id` reçu dans l'URL) : le repository répond alors comme si le document n'existait pas. Les services et les controllers ne manipulent que des chaînes.

### Utilisation dans le code

`src/config/database.ts` ouvre **une seule connexion**, partagée par Better Auth et les repositories. Elle est ouverte au démarrage du serveur (`server.ts`) et fermée à son arrêt.
Elle ne s'utilise que **dans un repository** (voir « Structure du back-end »).

```ts
// dans src/repositories/…
import { getDatabase } from "../config/database.ts";

const users = await getDatabase().collection("users").find().toArray();
```

La base utilisée est celle de l'URI (`/tresor`).

### Vérifier la connexion depuis l'API

```bash
curl localhost:3000/health
```

- `{"status":"ok","mongo":"connected"}` : tout fonctionne.
- Code 503 avec `{"status":"error","mongo":"disconnected"}` : vérifie `MONGODB_URI` et que le conteneur `mongo` tourne (`docker compose ps`).

### Commandes utiles

```bash
docker compose exec mongo sh -c 'mongosh -u $MONGO_INITDB_ROOT_USERNAME -p $MONGO_INITDB_ROOT_PASSWORD --authenticationDatabase admin tresor'   # shell interactif
```

Dans le shell :

```js
db.getCollectionNames()                    // liste des collections
db.users.find()                            // contenu d'une collection
db.getCollectionInfos({ name: "hunts" })   // affiche le validateur
db.hunts.getIndexes()                      // index d'une collection
```

### Dépannage

| Problème | Solution |
|---|---|
| `Cannot find package '…'` au démarrage du conteneur | Les dépendances ont changé : `docker compose up --build -V` |
| Import souligné en rouge dans VS Code alors que `npm run typecheck` passe | `npm install` en local (l'éditeur lit le `node_modules` de ta machine, pas celui du conteneur), puis `Ctrl/Cmd+Shift+P` → **TypeScript: Restart TS Server** |
| `Invalid environment configuration` au démarrage | Le message indique la variable manquante ou invalide : la corriger dans `.env` |
| `/health` renvoie `disconnected` après un changement de mot de passe MongoDB | Le mot de passe est fixé à la création du volume : `docker compose down -v` puis `docker compose up` |
| Les collections ou le schéma ne sont pas créés | Le volume existait déjà : `docker compose down -v` puis `docker compose up` |
| `Document failed validation` à l'insertion | Vérifier les champs obligatoires et les types (voir « Types stricts ») |
