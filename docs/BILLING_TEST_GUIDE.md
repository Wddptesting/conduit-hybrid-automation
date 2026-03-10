# Billing System Test Guide

## Overview

This document provides comprehensive guidance for testing the Billing System within the Multi-App Professional Engine. The billing system is integrated with Google Apps Script and provides comprehensive testing for invoice management, customer management, and payment processing.

## Table of Contents

1. [Test Structure](#test-structure)
2. [Running Billing Tests](#running-billing-tests)
3. [Test Categories](#test-categories)
4. [Test Data and Fixtures](#test-data-and-fixtures)
5. [API Integration](#api-integration)
6. [Security Testing](#security-testing)
7. [Visual Regression Testing](#visual-regression-testing)
8. [Troubleshooting](#troubleshooting)

## Test Structure

The billing system tests are organized into several categories:

### Core Test Files

- `tests/billing-invoice.spec.ts` - Invoice management tests
- `tests/billing-customer.spec.ts` - Customer management tests  
- `tests/billing-payment.spec.ts` - Payment processing tests
- `tests/billing-validation.spec.ts` - Schema validation tests
- `tests/billing-visual.spec.ts` - Visual regression tests
- `tests/billing-security.spec.ts` - Security tests
- `tests/billing-golden-path.spec.ts` - End-to-end workflow tests

### Supporting Files

- `tests/models/BillingModels.ts` - TypeScript models for billing entities
- `tests/schemas/billing-schema.json` - JSON schema for validation
- `tests/api/BillingClient.ts` - API client for Google Apps Script integration
- `tests/fixtures/billing-fixtures.ts` - Test data and fixtures
- `tests/utils/billing-utils.ts` - Utility functions for billing tests

## Running Billing Tests

### Prerequisites

1. Ensure the Multi-App Professional Engine is properly configured
2. Set the environment variable for billing tests:
   ```bash
   export APP_ENV=billing
   export API_BASE_URL="https://script.googleusercontent.com/macros/echo?user_content_key="
   ```

### Running All Billing Tests

```bash
# Run all billing tests
./run-tests.sh billing

# Run specific billing test files
npx playwright test tests/billing-*.spec.ts

# Run individual test files
npx playwright test tests/billing-invoice.spec.ts
npx playwright test tests/billing-customer.spec.ts
npx playwright test tests/billing-payment.spec.ts
```

### Running Tests with Debug Mode

```bash
# Run with debug output
npx playwright test tests/billing-*.spec.ts --debug

# Run with headed mode (shows browser)
npx playwright test tests/billing-*.spec.ts --headed
```

## Test Categories

### 1. Invoice Management Tests

**File:** `tests/billing-invoice.spec.ts`

**Coverage:**
- Create new invoices
- Retrieve invoice details
- Update invoice status
- List invoices with filtering
- Invoice validation and error handling
- Invoice deletion (if supported)

**Key Test Scenarios:**
- Valid invoice creation with proper validation
- Invoice status transitions (pending → paid → completed)
- Invoice retrieval by ID and filters
- Error handling for invalid invoice data
- Invoice metadata and audit trail

### 2. Customer Management Tests

**File:** `tests/billing-customer.spec.ts`

**Coverage:**
- Create new customers
- Retrieve customer details
- Update customer information
- List customers with filtering
- Customer validation and error handling
- Customer status management

**Key Test Scenarios:**
- Valid customer creation with address validation
- Customer information updates
- Customer retrieval by ID and filters
- Customer status changes (active/inactive)
- Customer deletion and data integrity

### 3. Payment Processing Tests

**File:** `tests/billing-payment.spec.ts`

**Coverage:**
- Create new payments
- Process payment transactions
- Update payment status
- List payments with filtering
- Payment validation and error handling
- Payment reconciliation

**Key Test Scenarios:**
- Payment creation linked to invoices
- Payment status transitions (pending → completed)
- Multiple payment methods support
- Payment validation and fraud detection
- Payment reconciliation and reporting

### 4. Schema Validation Tests

**File:** `tests/billing-validation.spec.ts`

**Coverage:**
- JSON schema validation for all entities
- Data type validation
- Required field validation
- Format validation (emails, dates, currencies)
- Business rule validation

**Key Test Scenarios:**
- Valid data passes schema validation
- Invalid data is properly rejected
- Error messages are descriptive and helpful
- Edge cases are handled appropriately

### 5. Security Tests

**File:** `tests/billing-security.spec.ts`

**Coverage:**
- Authentication and authorization
- Data validation and sanitization
- SQL injection prevention
- XSS prevention
- Rate limiting and abuse prevention
- Data encryption and privacy

**Key Test Scenarios:**
- Unauthorized access attempts are blocked
- Malicious input is properly sanitized
- Rate limits prevent abuse
- Sensitive data is properly encrypted
- Audit logs capture security events

### 6. Visual Regression Tests

**File:** `tests/billing-visual.spec.ts`

**Coverage:**
- Invoice display formatting
- Customer dashboard layout
- Payment confirmation pages
- Error page layouts
- Responsive design validation

**Key Test Scenarios:**
- Invoice PDF generation and display
- Customer portal UI consistency
- Payment confirmation UI
- Error page formatting
- Mobile responsiveness

### 7. Golden Path Tests

**File:** `tests/billing-golden-path.spec.ts`

**Coverage:**
- Complete end-to-end workflows
- Happy path scenarios
- Integration between components
- Performance and reliability
- Error recovery

**Key Test Scenarios:**
- Complete customer onboarding flow
- Invoice creation to payment processing
- Customer management workflows
- Reporting and reconciliation
- System recovery from failures

## Test Data and Fixtures

### Sample Data

The billing system includes comprehensive test fixtures in `tests/fixtures/billing-fixtures.ts`:

**Sample Customers:**
- Acme Corporation (USD, active)
- Tech Solutions Ltd (GBP, active)  
- Global Enterprises (JPY, inactive)

**Sample Invoices:**
- Consulting Services invoice (USD 1,100.00, pending)
- Software License invoice (GBP 3,000.00, paid)
- Support Services invoice (USD 825.00, overdue)

**Sample Payments:**
- Bank transfer payment (GBP 3,000.00, completed)
- Credit card payment (USD 500.00, pending)

### Creating Test Data

Use the provided factory functions to create test data:

```typescript
import { createTestCustomer, createTestInvoice, createTestPayment } from '../fixtures/billing-fixtures';

// Create a test customer
const customer = createTestCustomer({
  name: 'Test Company',
  email: 'test@example.com',
  currency: 'USD'
});

// Create a test invoice
const invoice = createTestInvoice({
  customerId: customer.id,
  subtotal: 500.00,
  currency: 'USD'
});

// Create a test payment
const payment = createTestPayment({
  invoiceId: invoice.id,
  amount: 550.00, // including tax
  currency: 'USD'
});
```

## API Integration

### Google Apps Script Integration

The billing system integrates with Google Apps Script via the `BillingClient`:

```typescript
import { BillingClient } from '../api/BillingClient';

const client = new BillingClient();

// Create a customer
const customer = await client.createCustomer({
  name: 'Test Customer',
  email: 'test@example.com',
  currency: 'USD'
});

// Create an invoice
const invoice = await client.createInvoice({
  customerId: customer.id,
  items: [{ description: 'Service', quantity: 1, unitPrice: 100 }],
  currency: 'USD'
});
```

### API Endpoints

The billing system provides the following endpoints:

- `POST /invoices` - Create new invoice
- `GET /invoices/:id` - Get invoice by ID
- `PUT /invoices/:id` - Update invoice
- `GET /invoices` - List invoices with filters
- `POST /customers` - Create new customer
- `GET /customers/:id` - Get customer by ID
- `PUT /customers/:id` - Update customer
- `GET /customers` - List customers with filters
- `POST /payments` - Create new payment
- `GET /payments/:id` - Get payment by ID
- `PUT /payments/:id` - Update payment
- `GET /payments` - List payments with filters

## Security Testing

### Authentication

All billing API endpoints require proper authentication:

```typescript
// Set authentication headers
const client = new BillingClient({
  headers: {
    'Authorization': 'Bearer your-token-here',
    'Content-Type': 'application/json'
  }
});
```

### Input Validation

The system validates all inputs:

- Email format validation
- Date format validation
- Currency code validation
- Amount validation (positive numbers)
- Required field validation

### Security Headers

Ensure proper security headers are set:

```typescript
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
};
```

## Visual Regression Testing

### Snapshot Testing

Visual regression tests use Playwright's snapshot testing:

```typescript
import { test, expect } from '@playwright/test';

test('invoice display formatting', async ({ page }) => {
  // Navigate to invoice page
  await page.goto('/invoices/inv_001');
  
  // Take screenshot and compare with snapshot
  await expect(page).toHaveScreenshot('invoice-page.png');
});
```

### Responsive Testing

Test across different screen sizes:

```typescript
test('customer dashboard responsive', async ({ page }) => {
  // Test desktop view
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/customers');
  await expect(page).toHaveScreenshot('customer-dashboard-desktop.png');
  
  // Test mobile view
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page).toHaveScreenshot('customer-dashboard-mobile.png');
});
```

## Troubleshooting

### Common Issues

1. **API Connection Errors**
   - Check Google Apps Script deployment
   - Verify API endpoint URLs
   - Check authentication tokens

2. **Schema Validation Errors**
   - Ensure data matches JSON schema
   - Check required fields are present
   - Validate data types and formats

3. **Visual Regression Failures**
   - Update snapshots if UI changes are intentional
   - Check for environmental differences
   - Verify browser versions match

4. **Security Test Failures**
   - Review authentication implementation
   - Check input validation logic
   - Verify security headers

### Debug Commands

```bash
# Run tests with verbose output
npx playwright test tests/billing-*.spec.ts --verbose

# Run specific test with debug
npx playwright test tests/billing-invoice.spec.ts --debug

# Generate new snapshots
npx playwright test tests/billing-visual.spec.ts --update-snapshots

# Run tests in headed mode
npx playwright test tests/billing-*.spec.ts --headed
```

### Log Files

Test logs are stored in:
- `test-output/` - Test execution logs
- `test-results/` - Detailed test results
- Browser console logs for debugging

### Performance Monitoring

Monitor test performance:
- Test execution time
- API response times
- Memory usage
- Browser performance metrics

## Best Practices

1. **Test Data Management**
   - Use fixtures for consistent test data
   - Clean up test data after tests
   - Use unique identifiers to avoid conflicts

2. **Error Handling**
   - Test both success and failure scenarios
   - Verify proper error messages
   - Test edge cases and boundary conditions

3. **Security**
   - Never commit sensitive data to version control
   - Use environment variables for credentials
   - Test with realistic but fake data

4. **Maintainability**
   - Use descriptive test names
   - Group related tests logically
   - Document complex test scenarios
   - Keep tests independent and atomic

## Conclusion

The billing system test suite provides comprehensive coverage for all billing functionality. Regular execution of these tests ensures the reliability and security of the billing system integration with Google Apps Script.

For questions or issues, refer to the troubleshooting section or consult the test documentation.