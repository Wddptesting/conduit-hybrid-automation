# API security test run (Postman + Playwright), 2026-12-28

Three Conduit API security tests were created and run both as a Postman/Newman collection (`postman/conduit-security.postman_collection.json`) and as a Playwright API suite (`tests/security-api.spec.ts`) against a clean local Docker environment (`http://localhost:3000`).

- **Postman / Newman:** 10 requests, 15 assertions passed, 0 failed, **exit code 0**.
- **Playwright:** 3 tests passed, 0 failed, **exit code 0**.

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

1. **Invalid token returns `403` instead of expected `401`:** In `simple-backend/server.js` (`authenticateToken`, line 44), failed JWT verification returns HTTP `403 Forbidden` (`{ "error": "Invalid or expired token" }`) instead of `401 Unauthorized`. Both test suites verify the current `403` response and record it as a finding against the expected `401`.
2. **Article author returned as `unknown`:** On `GET /api/articles` and `GET /api/articles/:slug`, `simple-backend/server.js` looks up the author with `users.findOne({ _id: article.authorId })`, comparing a MongoDB `ObjectId` against the string `authorId` stored from the JWT (`req.user.id`). Because the lookup does not match, the backend falls back to `author.username: "unknown"`.
3. **`GET /api/user` returns `404` for a valid token:** For the same `ObjectId` vs string `req.user.id` mismatch in `users.findOne({ _id: req.user.id })`, calling `GET /api/user` with a valid JWT returns HTTP `404 Not Found` (`{ "error": "User not found" }`).

None of these backend defects were modified during this run.
