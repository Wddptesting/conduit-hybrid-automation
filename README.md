# Conduit Hybrid Automation

[![Conduit Smoke Tests](https://github.com/Wddptesting/conduit-hybrid-automation/actions/workflows/conduit-smoke.yml/badge.svg)](https://github.com/Wddptesting/conduit-hybrid-automation/actions/workflows/conduit-smoke.yml)

A Playwright + TypeScript test project for a Conduit (RealWorld) style API. It combines API tests against a small local Express/MongoDB backend with a few UI and mock-based experiments, and it can switch between environment configurations (`conduit`, `fakeStore`, `billing`) through the `APP_ENV` variable.

## Current verified status

- The repository contains **53 tests in 12 files** (`npx playwright test --list`).
- **43 tests are verified both locally and in CI**: **6 Conduit smoke tests**, **6 API security tests** (`tests/security-api.spec.ts`) and **31 Billing tests**. The Billing tests check `BillingClient` against a local mock server, `validateInvoice()` and the calculations in `billing-utils.ts` and `notion-integration.ts`, not a real billing system. The remaining **10 tests** are not part of CI, and 9 of them are disabled (see [Limitations](#limitations)).

### Verified smoke tests

| File | Test |
|---|---|
| `tests/multi-app-poc.spec.ts` | Environment Switching Demo › should show available environments |
| `tests/multi-app-poc.spec.ts` | Environment Switching Demo › should validate environment configuration |
| `tests/article-validation.spec.ts` | Article Validation Hybrid Test › should validate API data against UI display |
| `tests/article-validation.spec.ts` | Article Validation Hybrid Test › should display article metadata correctly |
| `tests/security.spec.ts` | Security Smoke Suite › NoSQL Injection Check - MongoDB injection attempt should fail |
| `tests/security.spec.ts` | Security Smoke Suite › Authorization Bypass - Article deletion without auth token should fail |

### What the smoke tests check

- **Environment configuration**: the environment definitions in `tests/config/environment.config.ts` exist and have the expected fields. No network access is needed.
- **Article schema**: articles returned by the local API (`GET /api/articles`) are validated against `tests/schemas/article-schema.json` and rendered in a locally generated test page.
- **NoSQL operator rejection**: a login request with a MongoDB operator (`{ "$gt": "" }`) in the password or email field is rejected with HTTP **422**.
- **Unauthorized article deletion**: deleting an article without a token returns HTTP **401**, deleting with an invalid token also returns HTTP **401**, and the article still exists afterwards.

## CI

Workflow: [`.github/workflows/conduit-smoke.yml`](.github/workflows/conduit-smoke.yml)

- Triggers: push to `main` and manual `workflow_dispatch`.
- Runner: `ubuntu-24.04`, Node.js 22.
- Steps:
  1. `npm ci`
  2. `npx playwright install --with-deps chromium`
  3. Generate a random JWT key for the run (`JWT_SECRET`, masked in the log).
  4. `docker compose up -d --build mongodb backend`
  5. Wait up to about 60 seconds for `http://localhost:3000/api/health`.
  6. Run the 6 smoke tests (command below).
  7. Run the 6 API security tests (`npx playwright test tests/security-api.spec.ts`).
  8. Run the Postman API security collection (22 requests, 33 assertions) via Newman (`npx --yes newman@6.2.3 run postman/conduit-security.postman_collection.json --env-var "jwtSecret=$JWT_SECRET" --color off`).
  9. Run 31 Billing tests without a real billing system, with `APP_ENV=billing` and without retries (command in the [Billing test guide](docs/BILLING_TEST_GUIDE.md#running-the-tests)).
  10. On failure only: print backend logs and upload `test-output/` as an artifact (kept 14 days).
  11. Always: `docker compose down -v`.
- Environment: `APP_ENV=conduit`, `API_BASE_URL=http://localhost:3000`, except for the Billing step.
- Retries follow `playwright.config.ts` (`retries: 2`), except for the Billing step, which uses `--retries=0`.

## Running the smoke tests locally

Requirements: Node.js (CI uses 22), Docker with Docker Compose.

```bash
npm ci
npx playwright install chromium

# Random key shared by the backend and the security tests; run all commands in this terminal
export JWT_SECRET="$(openssl rand -hex 32)"

# Start only MongoDB and the local backend (simple-backend)
docker compose up -d --build mongodb backend

# Wait until the backend responds
curl -fsS http://localhost:3000/api/health

# Run the same 6 smoke tests as CI
APP_ENV=conduit API_BASE_URL=http://localhost:3000 npx playwright test \
  tests/security.spec.ts \
  tests/article-validation.spec.ts \
  tests/multi-app-poc.spec.ts \
  --grep "NoSQL|Authorization Bypass|validate API data|metadata correctly|available environments|validate environment configuration"

# Run the same 6 API security tests as CI
APP_ENV=conduit API_BASE_URL=http://localhost:3000 npx playwright test tests/security-api.spec.ts

# Run the same Postman security collection as CI
npx --yes newman@6.2.3 run postman/conduit-security.postman_collection.json \
  --env-var "jwtSecret=$JWT_SECRET" --color off
```

`JWT_SECRET` is optional for the backend. Without it, the backend generates a random key at every start, so users must log in again after a restart. The security tests need the key: without it, the Playwright test with signed tokens and the Postman collection fail.

After local runs, stop the stack with `docker compose stop` so the backend does not keep port 3000 or restart with Docker.

`tests/global-setup.ts` runs `npm run seed` (`scripts/seed.js`) before the tests. It logs in or registers a test user and creates 5 sample articles through the API.

Do not start the `playwright` service from `docker-compose.yml` for the smoke tests. It runs the visual test, which depends on an external website.

To run the same tests against an empty database without deleting existing data, see the [clean-environment run record (2026-12-27)](docs/clean-environment-run-2026-12-27.md).

For standalone Postman/Newman API smoke tests against `http://localhost:3000`, see `postman/conduit-api.postman_collection.json` and the [Postman API run record (2026-12-27)](docs/postman-api-run-2026-12-27.md).

For API security tests (Postman/Newman + Playwright) against `http://localhost:3000`, see `postman/conduit-security.postman_collection.json`, `tests/security-api.spec.ts`, and the [security API run record (2026-12-28)](docs/security-api-run-2026-12-28.md). Both suites run in GitHub Actions CI: the 6 Playwright tests in `tests/security-api.spec.ts`, followed by the Postman security collection (22 requests, 33 assertions) via Newman as a separate step. The Playwright suite also checks that a token signed with the former public JWT key is rejected. CI always sets its own key, so it does not check the random key that the backend generates without `JWT_SECRET`. A passing run does not mean the backend is secure: for example, the local MongoDB has no password. The backend port 3000 and the MongoDB port 27017 are published only on `127.0.0.1`, so other devices on the network cannot connect to them. The record describes the backend before its findings were fixed.

### Keeping data from MongoDB 6.0

The stack uses MongoDB 8.0 with its own volume, `mongodb8_data`. MongoDB 8.0 cannot start on data files from 6.0, so earlier local data stay in the old `mongodb_data` volume and are not visible until you upgrade a copy of them. Skip this section if you do not need them.

MongoDB supports this upgrade only one major version at a time: 6.0 → 7.0 → 8.0. Run this once, before the first start of the new version. It copies the old volume and upgrades only the copy:

```bash
(
set -e
OLD=conduit-hybrid-automation_mongodb_data
NEW=conduit-hybrid-automation_mongodb8_data
mongo() { docker exec conduit-mongodb-upgrade mongosh --quiet realworld --eval "$1"; }
start() {
  docker run -d --name conduit-mongodb-upgrade -v "$NEW:/data/db" "mongo:$1" >/dev/null
  until mongo "db.runCommand({ ping: 1 })" >/dev/null 2>&1; do docker exec conduit-mongodb-upgrade true; sleep 1; done
}
check() {
  HASH=$(mongo "db.runCommand({ dbHash: 1 }).md5")
  echo "MongoDB $1: $HASH"
  test "$HASH" = "${FIRST:=$HASH}"
}
finish() { docker stop -t 60 conduit-mongodb-upgrade >/dev/null; docker rm -v conduit-mongodb-upgrade >/dev/null; }

docker volume inspect "$OLD" >/dev/null
docker compose stop
docker compose create mongodb
docker run --rm -v "$OLD:/old:ro" -v "$NEW:/new" mongo:6.0 bash -c 'if [ -n "$(ls -A /new)" ]; then echo "The new volume is not empty"; exit 1; fi; cp -a /old/. /new/'

start 6.0
check 6.0
finish

start 7.0
mongo "db.adminCommand({ setFeatureCompatibilityVersion: '7.0', confirm: true }).ok"
check 7.0
finish

start 8.0
mongo "db.adminCommand({ setFeatureCompatibilityVersion: '8.0', confirm: true }).ok"
check 8.0
finish

docker compose up -d mongodb
echo "Upgrade finished"
)
```

The names in `OLD` and `NEW` start with the Compose project name, by default the name of the repository folder. The commands stop at the first error or if the data hash changes between versions. Continue only if the last line is `Upgrade finished`.

To start again after an error, first remove the unfinished copy. Do this only if 8.0 holds no new data, because it deletes the new volume:

```bash
docker rm -fv conduit-mongodb-upgrade
docker compose rm -sf mongodb
docker volume rm conduit-hybrid-automation_mongodb8_data
```

The old volume is mounted read-only and is not changed or deleted. To go back, restore `mongo:6.0` and `mongodb_data` in `docker-compose.yml` and run `docker compose up -d mongodb`; data added in 8.0 will not be there.

## Limitations

- The other **10 tests are not part of CI**: 9 are disabled with `test.fixme` (see below). The last one, the FakeStore test in `multi-app-poc.spec.ts`, checks every product returned by the external site `fakestoreapi.com`. It runs only with `APP_ENV=fakeStore` (`./run-tests.sh fakestore`) and is skipped otherwise. It passed locally on 2027-01-01.
- **Eight UI tests are disabled** because of a dead external site: `article-hybrid` (1), `article-visual` (1), `auth-errors` (4), the XSS test in `security.spec.ts`, and the slug test in `article-validation.spec.ts`. They open the external site `conduit.productionready.io`, which is no longer available. Most of them also need stronger checks before they are re-enabled. `golden-path.spec.ts` (1, also disabled) expects a local frontend at `http://localhost:3000`, which is not included in this repository.
- **The Billing tests do not verify a real billing system.** Most of them run `BillingClient` against `tests/utils/billing-mock-server.ts`, which stores what it receives and does not calculate or validate amounts. Payments and several other client methods have no tests.
- **The FakeStore test is not run in CI**, because it depends on an external site.
- **AI Insights and Notion are simulated prototypes**, not working integrations. `tests/utils/notion-integration.ts` uses fixed rules, not AI, and only simulates the Notion API call. Nine tests cover its revenue, trend, overdue, payment delay, large invoice and collection rate calculations. Each currency is calculated separately, without exchange rates, and cancelled invoices are ignored.
- `run-tests.sh` prints passed, failed, flaky and skipped counts from the Playwright JSON report. It exits with a non-zero code if a test fails, if no test passes, or if the report cannot be read. **Exit code 0 does not mean that everything was verified:** disabled and skipped tests are reported as skipped and do not fail the run. CI does not run this script.
- **XSS and visual regression are not verified in CI.** The `article-visual` test is disabled (`test.fixme`): the external site it opens is no longer available, and its only snapshot (`article-page-chromium-darwin.png`, macOS) shows a Cloudflare error page instead of an article.
- The backend (`simple-backend/server.js`) **validates only selected input types**: non-empty strings for registration, login, and article fields, and an optional `tagList` array of strings. Inputs are not validated against schemas.
- Tests **share one test user and the seeded data**, so they are not fully isolated. Each run adds new seed articles to the database.
- The `Dockerfile` used by the `playwright` Docker service pins Playwright v1.66.1, matching the version locked in `package-lock.json`. Update both together. CI does not use this image. Its default command runs only `article-visual`, which is disabled, so it reports 1 skipped test and verifies nothing.

## Project structure

```
conduit-hybrid-automation/
├── .github/workflows/conduit-smoke.yml  # CI: 6 smoke + 6 Playwright security + Postman security (Newman) + 31 Billing
├── api/                                 # API clients (ArticleClient, AuthClient, BillingClient)
├── docs/
│   ├── BILLING_TEST_GUIDE.md            # Notes for the billing prototype
│   ├── clean-environment-run-2026-12-27.md  # Record and commands: smoke tests on an empty database
│   ├── postman-api-run-2026-12-27.md    # Record: Postman/Newman API smoke run
│   └── security-api-run-2026-12-28.md   # Record: API security run (Postman + Playwright)
├── models/Article.ts                    # Article types
├── postman/
│   ├── conduit-api.postman_collection.json       # 6 Postman/Newman API smoke tests
│   └── conduit-security.postman_collection.json  # 5 Postman/Newman API security test groups
├── scripts/
│   ├── seed.js                          # Seeding script used by `npm run seed` and global setup
│   ├── seed.ts                          # TypeScript variant, not used by npm scripts
│   └── daily_check.sh
├── simple-backend/                      # Local Express + MongoDB API used by docker-compose.yml
├── tests/
│   ├── config/environment.config.ts     # Environment definitions (conduit, fakeStore, billing)
│   ├── schemas/                         # JSON schemas (article, product)
│   ├── utils/, fixtures/, models/       # Helpers, billing mock server, fixtures and models
│   ├── global-setup.ts                  # Runs the seed script
│   ├── test-utils.ts                    # Shared test helpers
│   ├── security-api.spec.ts             # 6 Playwright API security tests
│   └── *.spec.ts                        # Other Playwright test files
├── docker-compose.yml                   # mongodb, backend, playwright services
├── docker-compose.clean.yml             # Override for a separate, empty test environment
├── Dockerfile                           # Image for the playwright service
├── playwright.config.ts
├── run-tests.sh                         # Environment runner script
└── update-snapshots.sh
```

## Versions

From `package.json`:

- `@playwright/test` ^1.66.1
- `typescript` ^5.0.0

## License

MIT. See [LICENSE](LICENSE).
