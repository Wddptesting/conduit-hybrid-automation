# Billing Test Guide

The Billing part of this repository is a **prototype**. It contains an API client, sample data, validation functions, a rule-based insights module and 31 tests. The API tests run against a local mock server. No Billing backend is included, so they do not verify a real billing system.

Status checked on 2027-01-01.

## Current status

| Tests | Count | What they verify |
|---|---|---|
| API tests in `billing-invoice.spec.ts` | 13 | `BillingClient` creates, reads, updates and lists invoices on the mock server |
| Workflow tests in `billing-perfect-day.spec.ts` | 4 | Sequences of customer and invoice calls on the mock server |
| Invoice validation in `billing-invoice.spec.ts` | 2 | `validateInvoice()` accepts a valid invoice and rejects an invalid one |
| Insights in `billing-insights.spec.ts` | 9 | `analyzeBillingData()` calculates top customers, monthly trend, overdue and large invoices, payment delays and collection rate from fixed data, separately for each currency and without cancelled invoices |
| Utilities in `billing-utils.spec.ts` | 3 | Overdue status, invoice balance and customer balance for each currency, without cancelled invoices |

CI runs all 31 tests without retries.

### Mock server

`BillingClient` calls `fetch()` from Node.js, which `page.route()` cannot intercept. The tests therefore start `tests/utils/billing-mock-server.ts`, an HTTP server on `127.0.0.1`, and pass its address to `new BillingClient(baseURL)`. Each test gets a new server with clean sample data, and no request leaves the machine.

The server:

- stores created and updated records in memory
- filters lists by `status` and `customerId`
- returns `404` for an unknown record, `400` for an invoice of an unknown customer and `501` for a request it does not support
- does **not** calculate or validate amounts, so tests of totals only check that the sent values come back unchanged

## Files

- `tests/billing-invoice.spec.ts` - 15 invoice tests
- `tests/billing-perfect-day.spec.ts` - 4 workflow tests
- `tests/billing-insights.spec.ts` - 9 insights tests
- `tests/billing-utils.spec.ts` - 3 utility tests
- `api/BillingClient.ts` - API client
- `tests/models/BillingModels.ts` - TypeScript types
- `tests/fixtures/billing-fixtures.ts` - sample data and factory functions
- `tests/utils/billing-mock-server.ts` - local mock of the Billing API
- `tests/utils/billing-utils.ts` - validation and calculation functions
- `tests/utils/notion-integration.ts` - insights from fixed rules and a simulated Notion call

## Running the tests

```bash
# All Billing tests, with a summary of passed, failed, flaky and skipped tests
./run-tests.sh billing

# The same tests without the script
APP_ENV=billing npx playwright test tests/billing-*.spec.ts

# The same 31 tests as CI
APP_ENV=billing npx playwright test tests/billing-invoice.spec.ts tests/billing-perfect-day.spec.ts tests/billing-insights.spec.ts tests/billing-utils.spec.ts --retries=0

# One file
APP_ENV=billing npx playwright test tests/billing-invoice.spec.ts

# List the tests without running them
APP_ENV=billing npx playwright test tests/billing-*.spec.ts --list
```

The expected result of the full run is **31 passed**.

Add `--debug` or `--headed` to the `npx playwright test` commands to debug a test.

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
- The client imports its types from `tests/models/BillingModels.ts`. CI does not run a TypeScript type check.

## Not covered

There are no Billing tests for:

- customer or payment validation
- authentication, authorization, injection, XSS or rate limiting
- visual regression or responsive layout (there is no Billing user interface)
- `BillingClient` methods for payments, statistics, invoice PDF, notifications and health, or for updating and listing customers
- insights about inactive customers, or sending insights to Notion
- a real end-to-end workflow
