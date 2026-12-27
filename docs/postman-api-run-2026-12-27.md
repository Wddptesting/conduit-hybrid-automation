# Postman / Newman API smoke run, 2026-12-27

The 6 Conduit API smoke tests in `postman/conduit-api.postman_collection.json` were run locally with Newman against a clean Docker environment (`http://localhost:3000`). Result: **6 requests passed, 12 assertions passed, 0 failed, exit code 0**.

## Environment

| Item | Value |
|---|---|
| Date | 2026-12-27 |
| Machine | Mac, services in Docker |
| Compose project | `conduit-ci-20261227-183901` |
| MongoDB volume | `conduit-ci-20261227-183901_mongodb_data` (new, used only by this project) |
| Collection | `postman/conduit-api.postman_collection.json` (`baseUrl = http://localhost:3000`) |
| Runner | `npx --yes newman` |

## Command and result

```bash
npx --yes newman run postman/conduit-api.postman_collection.json --color off
```

```text
iterations: 1 executed, 0 failed
requests: 6 executed, 0 failed
test-scripts: 6 executed, 0 failed
prerequest-scripts: 2 executed, 0 failed
assertions: 12 executed, 0 failed
total run duration: 256ms
exit code 0
```

| # | Test | Request | Status | Assertions | Result |
|---|---|---|---|---|---|
| 1 | `1. Health check` | `GET /api/health` | `200 OK` | 2 passed | passed |
| 2 | `2. User registration` | `POST /api/users` | `201 Created` | 2 passed | passed |
| 3 | `3. User login` | `POST /api/users/login` | `200 OK` | 2 passed | passed |
| 4 | `4. Create article` | `POST /api/articles` | `201 Created` | 2 passed | passed |
| 5 | `5. List articles` | `GET /api/articles` | `200 OK` | 2 passed | passed |
| 6 | `6. Delete article without token (must fail)` | `DELETE /api/articles/{{articleSlug}}` | `401 Unauthorized` | 2 passed | passed |

## Differences from CI

- Node.js 24 (`v24.13.0`) instead of 22.
- macOS instead of Ubuntu.
- Backend libraries came from the Docker build cache (the `npm install` layer was cached).
- The backend (`simple-backend`) has no `package-lock.json`, so its library versions can differ between builds.
- This Postman/Newman collection was run locally and is not part of the GitHub Actions CI workflow (`.github/workflows/conduit-smoke.yml`).

## Second run in a new clean environment

The same collection was run again on the same day and the same Mac by Perplexity Computer, in a new Compose project with a new, empty database. Result: **6 requests, 12 assertions, 0 failed, exit code 0**.

| Item | Value |
|---|---|
| Compose project | `conduit-ci-20261227-185250` |
| MongoDB volume | `conduit-ci-20261227-185250_mongodb_data` (new, used only by this project) |
| Runner | Newman 6.2.3 |
| Total run duration | 293ms |
| Database before the run | 0 articles, 0 users |
| Database after the run | 1 article, 1 user |

```bash
docker compose -p conduit-ci-20261227-185250 -f docker-compose.yml -f docker-compose.clean.yml up -d --build mongodb backend
npx --yes newman@6.2.3 run postman/conduit-api.postman_collection.json --color off
```

### Checked outside the collection

- After the delete request without a token was refused (`401`), the article was still in the database. The collection checks only the status code and the error message, not that the article still exists.
- `GET /api/articles` returned the author as `unknown`, although a registered user had created the article. The collection does not check the author in the list, so this did not fail a test. The defect was not fixed.
