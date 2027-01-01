# API security test run (Postman + Playwright), 2026-12-28

Three Conduit API security tests were created and run both as a Postman/Newman collection (`postman/conduit-security.postman_collection.json`) and as a Playwright API suite (`tests/security-api.spec.ts`) against a clean local Docker environment (`http://localhost:3000`).

- **Postman / Newman:** 10 requests, 15 assertions passed, 0 failed, **exit code 0**.
- **Playwright:** 3 tests passed, 0 failed, **exit code 0**.

The results above and in sections 1 and 2 describe the first version of both suites (commit `6f38053`). The suites were extended later the same day; see [Second run with extended suites](#second-run-with-extended-suites).

## Environment

| Item | Value |
|---|---|
| Date | 2026-12-28 |
| Machine | Mac, services in Docker |
| Compose project | `conduit-ci-20261228-095122` |
| MongoDB volume | `conduit-ci-20261228-095122_mongodb_data` (new, used only by this project) |
| Postman collection | `postman/conduit-security.postman_collection.json` (`baseUrl = http://localhost:3000`) |
| Playwright spec | `tests/security-api.spec.ts` (`API_BASE_URL = http://localhost:3000`) |

## 1. Postman / Newman run

```bash
npx --yes newman run postman/conduit-security.postman_collection.json --color off
```

```text
iterations: 1 executed, 0 failed
requests: 10 executed, 0 failed
test-scripts: 10 executed, 0 failed
prerequest-scripts: 3 executed, 0 failed
assertions: 15 executed, 0 failed
total run duration: 330ms
exit code 0
```

| # | Group / Request | HTTP Request | Status | Assertions | Result |
|---|---|---|---|---|---|
| 1a | `1. Access without token (401)` | `GET /api/user` (no token) | `401 Unauthorized` | 2 passed | passed |
| 1b | `1. Access without token (401)` | `POST /api/articles` (no token) | `401 Unauthorized` | 2 passed | passed |
| 2a | `2. Foreign token cannot delete article (IDOR / BOLA)` | `POST /api/users` (Setup User A) | `201 Created` | 1 passed | passed |
| 2b | `2. Foreign token cannot delete article (IDOR / BOLA)` | `POST /api/articles` (Setup article by User A) | `201 Created` | 1 passed | passed |
| 2c | `2. Foreign token cannot delete article (IDOR / BOLA)` | `POST /api/users` (Setup User B) | `201 Created` | 1 passed | passed |
| 2d | `2. Foreign token cannot delete article (IDOR / BOLA)` | `DELETE /api/articles/{{articleSlug}}` (User B token) | `404 Not Found` | 2 passed | passed |
| 2e | `2. Foreign token cannot delete article (IDOR / BOLA)` | `GET /api/articles/{{articleSlug}}` (article remains) | `200 OK` | 1 passed | passed |
| 2f | `2. Foreign token cannot delete article (IDOR / BOLA)` | `DELETE /api/articles/{{articleSlug}}` (Cleanup by User A) | `204 No Content` | 1 passed | passed |
| 3a | `3. Invalid token (currently 403; finding vs expected 401)` | `GET /api/user` (`Token invalid.jwt.token`) | `403 Forbidden` | 2 passed | passed |
| 3b | `3. Invalid token (currently 403; finding vs expected 401)` | `POST /api/articles` (`Token invalid.jwt.token`) | `403 Forbidden` | 2 passed | passed |

## 2. Playwright run

```bash
APP_ENV=conduit API_BASE_URL=http://localhost:3000 npx playwright test tests/security-api.spec.ts --reporter=list
```

```text
Running 3 tests using 1 worker
  ✓  1 [chromium] › tests/security-api.spec.ts:6:7 › Conduit API Security Tests › Access without token should return 401 (19ms)
  ✓  2 [chromium] › tests/security-api.spec.ts:25:7 › Conduit API Security Tests › Foreign token must not delete another user article (152ms)
  ✓  3 [chromium] › tests/security-api.spec.ts:90:7 › Conduit API Security Tests › Invalid token currently returns 403 (finding vs expected 401) (4ms)

  3 passed (838ms)
exit code 0
```

## Findings

> **Update 2027-01-01:** findings 1, 2 and 3 and the public JWT key were fixed after these runs. The key no longer has a public default, so the commands below also need `JWT_SECRET` now (see the README). The results below describe the original runs.

1. **Invalid token returns `403` instead of expected `401`:** In `simple-backend/server.js` (`authenticateToken`, line 44), failed JWT verification returns HTTP `403 Forbidden` (`{ "error": "Invalid or expired token" }`) instead of `401 Unauthorized`. Both test suites verify the current `403` response and record it as a finding against the expected `401`.
2. **Article author returned as `unknown`:** On `GET /api/articles` and `GET /api/articles/:slug`, `simple-backend/server.js` looks up the author with `users.findOne({ _id: article.authorId })`, comparing a MongoDB `ObjectId` against the string `authorId` stored from the JWT (`req.user.id`). Because the lookup does not match, the backend falls back to `author.username: "unknown"`.
3. **`GET /api/user` returns `404` for a valid token:** For the same `ObjectId` vs string `req.user.id` mismatch in `users.findOne({ _id: req.user.id })`, calling `GET /api/user` with a valid JWT returns HTTP `404 Not Found` (`{ "error": "User not found" }`).

None of these backend defects were modified during this run.

## Second run with extended suites

Both suites were extended and run again on the same day and the same Mac by Perplexity Computer, in a new Compose project with a new, empty database.

- **Postman / Newman:** 22 requests, 33 assertions passed, 0 failed, **exit code 0**.
- **Playwright:** 5 tests passed, 0 failed, **exit code 0**.

| Item | Value |
|---|---|
| Compose project | `conduit-ci-20261228-102120` |
| MongoDB volume | `conduit-ci-20261228-102120_mongodb_data` (new, used only by this project) |
| Versions | Newman 6.2.3, Playwright 1.58.2, Node.js 24.13.0 |
| Duration | Newman 619ms, Playwright 1.1s |
| Database before the run | 0 articles, 0 users |
| Database after Newman | 0 articles, 2 users |
| Database after Playwright | 5 articles, 7 users |

The 5 remaining articles are sample data that `tests/global-setup.ts` creates before the Playwright tests. The articles created by the tests were deleted by the tests.

```bash
docker compose -p conduit-ci-20261228-102120 -f docker-compose.yml -f docker-compose.clean.yml up -d --build mongodb backend
npx --yes newman@6.2.3 run postman/conduit-security.postman_collection.json --color off
APP_ENV=conduit API_BASE_URL=http://localhost:3000 npx playwright test tests/security-api.spec.ts --reporter=list
```

An earlier attempt (`conduit-ci-20261228-101817`) did not start because an older backend container was using port 3000. No tests ran in it.

### Checks added

| Check | Response | Article remains |
|---|---|---|
| `DELETE` without a token | `401` | yes |
| `DELETE` with an invalid token | `403` | yes |
| `DELETE` with a forged token (claims of the article owner, wrong key) | `403` | yes |
| `DELETE` with an expired token (claims of the article owner, correct key) | `403` | yes |
| `DELETE` of a nonexistent article with an unexpired token signed by the test with the key from `docker-compose.yml` | `404` (token accepted) | not applicable |
| `GET /api/user` with a valid token | `404` | not applicable |

### Findings from this run

- **New: the JWT key is public.** `docker-compose.yml` sets `JWT_SECRET=your-secret-key-change-in-production`, and the backend accepted a token that the test signed with this key. Anyone who knows the key and a user's ID can sign a token for that user. This is a local test setup; a deployment must use a different, private key.
- **Finding 1 also applies to forged and expired tokens:** both return `403` instead of the expected `401`.
- **Finding 3 is now covered by a test** in both suites.
- Finding 2 (author `unknown`) is not checked by these suites.

None of these backend defects were fixed. The tests for the `403`, `404` and public key findings assert the current behavior, so they are expected to fail and need updating once the backend or the key is changed.

### Not covered by CI

Neither suite is part of the GitHub Actions workflow (`.github/workflows/conduit-smoke.yml`). A green CI run does not confirm these results.

Update 2026-12-29: the 5 Playwright API security tests in tests/security-api.spec.ts now run in GitHub Actions CI (commit 7185569, CI Run #14 and #15 green, 6 smoke + 5 security tests). The Postman/Newman collection remains local only.
