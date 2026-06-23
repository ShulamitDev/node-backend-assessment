# node-backend-assessment

Node.js + Prisma + PostgreSQL backend assessment — data modelling, service-layer business logic, and a fully containerised Docker environment.

---

## Stack

| Layer      | Technology               |
|------------|--------------------------|
| Runtime    | Node.js 20 (ES Modules)  |
| ORM        | Prisma 5                 |
| Database   | PostgreSQL 16            |
| Container  | Docker + Compose         |

---

## Running with Docker (recommended)

    docker-compose up --build

### What happens, step by step

1. **PostgreSQL** starts and is probed by `pg_isready` every 5 s (up to 10 retries).
2. Once the DB is healthy, the **app container** starts and runs:
   - `prisma migrate deploy` — applies `20240101000000_init` from `./prisma/migrations/`.
   - `node src/main.js` — seeds a User and a Game, calls `joinGame`, and logs the result.

### Expected Docker log output

    db-1   | database system is ready to accept connections
    app-1  | Prisma schema loaded from prisma/schema.prisma
    app-1  | Applying migration `20240101000000_init`...
    app-1  | The following migration(s) have been applied:
    app-1  |   migrations/
    app-1  |     └─ 20240101000000_init/
    app-1  |       └─ migration.sql
    app-1  | All migrations have been successfully applied.
    app-1  | Success: User joined game

### Re-running from scratch

The DB data persists in a named Docker volume. To wipe it and start clean:

    docker-compose down -v && docker-compose up --build

---

## Running locally

Requires Node.js >= 18 and a running PostgreSQL instance.

    npm install
    cp .env.example .env        # set DATABASE_URL to your local instance
    npm run db:generate         # generates the Prisma client
    npm run db:migrate          # applies migrations
    node src/main.js

---

## Project structure

    node-backend-assessment/
    ├── prisma/
    │   ├── schema.prisma                       # Data model + enums
    │   └── migrations/
    │       ├── migration_lock.toml
    │       └── 20240101000000_init/
    │           └── migration.sql               # DDL applied by `migrate deploy`
    ├── src/
    │   ├── db.js                               # PrismaClient singleton
    │   ├── game.service.js                     # joinGame() business logic
    │   └── main.js                             # Entry point — seed + run
    ├── .env.example
    ├── .gitignore
    ├── Dockerfile
    ├── docker-compose.yml
    └── package.json

---

## Data model

    User ──< GameParticipant >── Game

| Model              | Key fields                                         |
|--------------------|----------------------------------------------------|
| `User`             | `id`, `username` (unique), `createdAt`             |
| `Game`             | `id`, `title`, `status` (GameStatus), `createdAt`  |
| `GameParticipant`  | `userId`, `gameId`, `role` (ParticipantRole), `score`, `joinedAt` |

**Enums:**
- `GameStatus` — `Waiting`, `Live`
- `ParticipantRole` — `Player`

The `@@unique([userId, gameId])` constraint on `GameParticipant` enforces that a user can only appear once per game at the database level.

---

## joinGame(userId, gameId)

| Step | What it checks                      | Throws                                  |
|------|-------------------------------------|-----------------------------------------|
| 1    | Game exists                         | `"Game not found: <id>"`                |
| 2    | Status is not `Live`                | `"Cannot join a game that is already Live"` |
| 3    | Status is `Waiting`                 | `"Game is not accepting participants (status: ...)"` |
| 4    | User not already registered         | `"User is already registered for this game"` |
| 5    | Insert `GameParticipant` (role: Player) | —                                   |

---

## Notes

- `prisma migrate deploy` is used (not `db push`) — it tracks applied migrations in `_prisma_migrations` and is idempotent, making it safe for CI and production.
- `prisma generate` runs at **image build time** (inside the container OS) so the correct Linux/musl binary is bundled.
- The `username` field uses a `Date.now()` suffix to avoid unique-constraint conflicts if the same DB volume is reused across runs.
