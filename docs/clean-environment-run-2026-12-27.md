# Clean-environment smoke run, 2026-12-27

The 6 Conduit CI smoke tests were run locally against an empty database, using the same test command as CI. Result: **6 passed, 0 failed, exit code 0**.

## Environment

| Item | Value |
|---|---|
| Date | 2026-12-27 |
| Base commit | `ee56ae6`, plus the then-uncommitted `docker-compose.clean.yml` |
| Machine | Mac, services in Docker |
| Compose project | `conduit-ci-20261227-1` |
| MongoDB volume | `conduit-ci-20261227-1_mongodb_data` (new, used only by this project) |
| Backend log | `Connected to MongoDB` |

| Database | Before tests | After tests |
|---|---|---|
| Articles | 0 | 5 |
| Users | 0 | 1 |

The 5 articles and 1 user were created by the seed script that `tests/global-setup.ts` runs.

## Command and result

```bash
APP_ENV=conduit API_BASE_URL=http://localhost:3000 npx playwright test \
  tests/security.spec.ts \
  tests/article-validation.spec.ts \
  tests/multi-app-poc.spec.ts \
  --grep "NoSQL|Authorization Bypass|validate API data|metadata correctly|available environments|validate environment configuration"
```

```
6 passed (3.3s)
exit code 0
```

| File | Test | Result |
|---|---|---|
| `tests/security.spec.ts` | Security Smoke Suite › NoSQL Injection Check - MongoDB injection attempt should fail | passed |
| `tests/security.spec.ts` | Security Smoke Suite › Authorization Bypass - Article deletion without auth token should fail | passed |
| `tests/article-validation.spec.ts` | Article Validation Hybrid Test › should validate API data against UI display | passed |
| `tests/article-validation.spec.ts` | Article Validation Hybrid Test › should display article metadata correctly | passed |
| `tests/multi-app-poc.spec.ts` | Environment Switching Demo › should show available environments | passed |
| `tests/multi-app-poc.spec.ts` | Environment Switching Demo › should validate environment configuration | passed |

## Differences from CI

- Node.js 24 (v24.13.0) instead of 22.
- macOS instead of Ubuntu.
- Backend libraries came from the Docker build cache (the `npm install` layer was cached).
- The backend (`simple-backend`) has no `package-lock.json`, so its library versions can differ between builds.

## Earlier run on the existing environment

On the same day, the same 6 tests also passed (6 of 6, exit code 0) against the older local containers with a non-empty database: 349 articles before the run, 354 after it, because seeding added 5.

Before the clean run, the old containers were stopped, not removed. The clean project did not use the old database volume.

## Run it yourself

Run these commands from the repository root in a macOS terminal (zsh), with Docker running.

**1. Start a clean environment.** This stops running containers whose name contains `conduit-` and creates a new Compose project with an empty database.

```bash
docker ps -q --filter "name=conduit-" | xargs docker stop && docker compose -p "conduit-ci-$(date +%Y%m%d-%H%M%S)" -f docker-compose.yml -f docker-compose.clean.yml up -d --build mongodb backend && curl -fsS --retry 30 --retry-delay 2 --retry-all-errors http://localhost:3000/api/health && echo && echo "BACKEND OK"
```

**2. Check the database.** Expect 0 articles and 0 users before the tests, 5 and 1 after them.

```bash
docker exec $(docker ps -q --filter "name=conduit-ci-" --filter "label=com.docker.compose.service=mongodb") mongosh realworld --quiet --eval 'print("articles: " + db.articles.countDocuments({})); print("users: " + db.users.countDocuments({}))'
```

```bash
docker logs $(docker ps -q --filter "name=conduit-ci-" --filter "label=com.docker.compose.service=backend") 2>&1 | grep "Connected to MongoDB"
```

**3. Run the 6 smoke tests.**

```bash
APP_ENV=conduit API_BASE_URL=http://localhost:3000 npx playwright test tests/security.spec.ts tests/article-validation.spec.ts tests/multi-app-poc.spec.ts --grep "NoSQL|Authorization Bypass|validate API data|metadata correctly|available environments|validate environment configuration"; echo "EXIT CODE=$?"
```

**4. Stop without deleting data.**

```bash
docker ps -q --filter "name=conduit-ci-" | xargs docker stop
```

> **Warning:** do not use `docker compose down -v` or `docker volume prune -a`. They delete database volumes.

Each start creates a new volume, about 315 MB in this run.

**Verification status:** the repository author ran the start, test and stop commands on 2026-12-27 in a new project, `conduit-ci-20261227-175957`. Result: 6 passed (3.1s), exit code 0. After the stop command, the containers and the database volume still existed.

## Agent runs

| Agent | Date | Docker | Result | Evidence |
|---|---|---|---|---|
| Perplexity | 2026-12-27 | yes | 6 passed, exit code 0 | Verified from the test output |
| Grok (Conduit Tester) | 2026-12-27 | yes | 6 passed (3.1s), exit code 0 | Verified from the test output (`conduit-ci-20261227-181444`) |
| Grok | 2026-12-22 | no | 2 passed, 4 failed, exit code 1 | **Not verified**, reported by the repository author |
| Muse | not recorded | not applicable | Proposed a test and reviewed the steps | **Not verified**, reported by the repository author |

The 2026-12-22 Grok run (without Docker) had different conditions from the 2026-12-27 runs (with Docker), so this table does not compare the quality of the agents.
