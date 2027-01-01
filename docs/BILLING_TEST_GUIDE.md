# Billing Test Guide

The Billing part of this repository is a **prototype**. It contains an API client, sample data, validation functions and 20 tests. Most of the tests are disabled, and no Billing backend is included.

Status checked on 2027-01-01.

## Current status

| Tests | Count | What they verify |
|---|---|---|
| Invoice validation in `billing-invoice.spec.ts` | 2 | `validateInvoice()` accepts a valid invoice and rejects an invalid one |
| "AI Insights Ready" in `billing-perfect-day.spec.ts` | 1 | Nothing: it only prints fixed text and has no assertions |
| Disabled with `test.fixme` | 17 | Nothing: they are skipped |

Billing tests are not run in CI.

### Why 17 tests are disabled

The tests mock the API with `page.route()`, which intercepts only requests made by the browser page. `BillingClient` calls `fetch()` from Node.js, so the mocks are never used and the tests send real requests, by default to `script.googleusercontent.com`.

Before re-enabling them:

1. Mock the requests that `BillingClient` really sends, for example with a local HTTP server whose address is passed to `new BillingClient(baseURL)`.
2. Confirm that no request leaves the machine.
3. Check each test again. Working mocks alone do not make all of them pass.

## Files

- `tests/billing-invoice.spec.ts` - 15 invoice tests, 13 of them disabled
- `tests/billing-perfect-day.spec.ts` - 5 workflow tests, 4 of them disabled
- `api/BillingClient.ts` - API client
- `tests/models/BillingModels.ts` - TypeScript types
- `tests/fixtures/billing-fixtures.ts` - sample data and factory functions
- `tests/utils/billing-utils.ts` - validation and calculation functions

## Running the tests

```bash
# All Billing tests, with a summary of passed, failed, flaky and skipped tests
./run-tests.sh billing

# The same tests without the script
APP_ENV=billing npx playwright test tests/billing-*.spec.ts

# One file
APP_ENV=billing npx playwright test tests/billing-invoice.spec.ts

# List the tests without running them
APP_ENV=billing npx playwright test tests/billing-*.spec.ts --list
```

The expected result of the full run is **3 passed and 17 skipped**. Exit code 0 means only that nothing failed, not that the Billing workflow was verified.

Add `--debug` or `--headed` to the `npx playwright test` commands to debug a test. Disabled tests stay skipped in these modes too.

## Test data

`tests/fixtures/billing-fixtures.ts` contains fictional data:

| Type | Records |
|---|---|
| Customers | Acme Corporation (USD, active), Tech Solutions Ltd (GBP, active), Global Enterprises (JPY, inactive) |
| Invoices | USD 1,100.00 (pending), GBP 3,000.00 (paid), USD 825.00 (overdue) |
| Payments | GBP 3,000.00 bank transfer (completed), USD 500.00 credit card (pending) |

The factory functions `createTestCustomer()`, `createTestInvoice()` and `createTestPayment()` return valid default data. Overrides replace fields without recalculating the others, so amounts must be changed together:

```typescript
import { createTestInvoice } from './fixtures/billing-fixtures';
import { validateInvoice } from './utils/billing-utils';

const invoice = createTestInvoice({
  items: [{ description: 'Service', quantity: 5, unitPrice: 100, total: 500 }],
  subtotal: 500,
  tax: 50,
  total: 550
});

const result = validateInvoice(invoice); // { isValid: true, errors: [] }
```

`createInvalidInvoice()`, `createInvalidCustomer()` and `createInvalidPayment()` return data for negative tests.

## Validation

`validateInvoice()`, `validateCustomer()` and `validatePayment()` are hand-written checks of required fields, amounts, currencies and statuses. There is no JSON schema for Billing. Only `validateInvoice()` is covered by tests.

## API client

`BillingClient` has methods for invoices, customers and payments (create, get, update, list), and for statistics, invoice PDF, notifications and health. They describe the **intended** API. This repository does not contain a service that implements it.

- The base URL comes from the constructor argument, then from `API_BASE_URL`, then from a default Google Apps Script address.
- The default address ends with `?user_content_key=`. Paths such as `/invoices` are appended to that query parameter, so they do not form real endpoints.
- `setAuth(token)` adds an `Authorization: Bearer` header. No test uses it.
- Every method returns `{ status, data, message? }`. Network and JSON parsing errors are returned as status `500`, so a `500` does not always come from the server.
- The client imports its types from `tests/models/BillingModels.ts`. CI does not run a TypeScript type check. A strict check still reports one error in each of the two Billing spec files, both inside disabled tests.

## Not covered

There are no Billing tests for:

- customer or payment validation
- authentication, authorization, injection, XSS or rate limiting
- visual regression or responsive layout (there is no Billing user interface)
- a real or working mocked end-to-end workflow
