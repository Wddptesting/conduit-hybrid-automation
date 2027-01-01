/**
 * Billing System Invoice Tests
 * 
 * Comprehensive tests for invoice management functionality
 * including creation, retrieval, updates, and validation.
 */

import { test, expect } from '@playwright/test';
import { BillingClient } from '../api/BillingClient';
import { 
  SAMPLE_INVOICES, 
  SAMPLE_CUSTOMERS, 
  createTestInvoice, 
  createInvalidInvoice 
} from './fixtures/billing-fixtures';
import { validateInvoice } from './utils/billing-utils';

// Disabled: page.route() mocks only browser requests, but BillingClient calls fetch() from Node,
// so these tests send real requests to API_BASE_URL (by default script.googleusercontent.com).
// Before re-enabling, mock the requests BillingClient really sends and check each test again.
const MOCKS_NOT_APPLIED = {
  annotation: {
    type: 'issue',
    description: 'page.route() does not intercept fetch() calls made by BillingClient, so real requests are sent'
  }
};

test.describe('Billing System - Invoice Management', () => {
  let client: BillingClient;

  test.beforeEach(async ({ page }) => {
    client = new BillingClient();
    
    // Mock API responses for Google Apps Script endpoints
    await page.route('**/invoices', async route => {
      const request = route.request();
      const method = request.method();
      
      if (method === 'POST') {
        // Mock invoice creation
        const body = JSON.parse(await request.postData() || '{}');
        const mockInvoice = {
          id: `inv_${Date.now()}`,
          customerId: body.customerId,
          invoiceNumber: `INV-${Date.now()}`,
          issueDate: new Date().toISOString(),
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'pending',
          currency: body.currency || 'USD',
          subtotal: body.subtotal || 100.00,
          tax: body.tax || 10.00,
          total: body.total || 110.00,
          items: body.items || [{ description: 'Test Service', quantity: 1, unitPrice: 100.00, total: 100.00 }],
          notes: body.notes || '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(mockInvoice)
        });
      } else if (method === 'GET') {
        // Mock invoice listing
        const url = new URL(request.url());
        const status = url.searchParams.get('status');
        const customerId = url.searchParams.get('customerId');
        
        let invoices = SAMPLE_INVOICES;
        if (status) {
          invoices = invoices.filter(inv => inv.status === status);
        }
        if (customerId) {
          invoices = invoices.filter(inv => inv.customerId === customerId);
        }
        
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(invoices)
        });
      }
    });

    await page.route('**/invoices/*', async route => {
      const request = route.request();
      const method = request.method();
      const url = new URL(request.url());
      const invoiceId = url.pathname.split('/').pop();
      
      if (method === 'GET') {
        // Mock invoice retrieval
        const invoice = SAMPLE_INVOICES.find(inv => inv.id === invoiceId);
        if (invoice) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(invoice)
          });
        } else {
          await route.fulfill({
            status: 404,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Invoice not found' })
          });
        }
      } else if (method === 'PUT') {
        // Mock invoice update
        const body = JSON.parse(await request.postData() || '{}');
        const existingInvoice = SAMPLE_INVOICES.find(inv => inv.id === invoiceId);
        
        if (existingInvoice) {
          const updatedInvoice = { ...existingInvoice, ...body, updatedAt: new Date().toISOString() };
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(updatedInvoice)
          });
        } else {
          await route.fulfill({
            status: 404,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Invoice not found' })
          });
        }
      }
    });

    await page.route('**/customers', async route => {
      const request = route.request();
      const method = request.method();
      
      if (method === 'POST') {
        // Mock customer creation
        const body = JSON.parse(await request.postData() || '{}');
        const mockCustomer = {
          id: `cust_${Date.now()}`,
          name: body.name,
          email: body.email,
          address: body.address,
          taxId: body.taxId || '',
          currency: body.currency || 'USD',
          status: body.status || 'active',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(mockCustomer)
        });
      } else if (method === 'GET') {
        // Mock customer listing
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(SAMPLE_CUSTOMERS)
        });
      }
    });

    await page.route('**/customers/*', async route => {
      const request = route.request();
      const method = request.method();
      const url = new URL(request.url());
      const customerId = url.pathname.split('/').pop();
      
      if (method === 'GET') {
        // Mock customer retrieval
        const customer = SAMPLE_CUSTOMERS.find(cust => cust.id === customerId);
        if (customer) {
          await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(customer)
          });
        } else {
          await route.fulfill({
            status: 404,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'Customer not found' })
          });
        }
      }
    });
  });

  test.fixme('should create a valid invoice', MOCKS_NOT_APPLIED, async ({ page }) => {
    // Mock the response for this specific test
    await page.route('**/invoices', route => {
      const request = route.request();
      if (request.method() === 'POST') {
        const body = JSON.parse(request.postData() || '{}');
        const mockInvoice = {
          id: `inv_${Date.now()}`,
          customerId: body.customerId,
          invoiceNumber: `INV-${Date.now()}`,
          issueDate: new Date().toISOString(),
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'pending',
          currency: body.currency || 'USD',
          subtotal: body.subtotal || 100.00,
          tax: body.tax || 10.00,
          total: body.total || 110.00,
          items: body.items || [{ description: 'Test Service', quantity: 1, unitPrice: 100.00, total: 100.00 }],
          notes: body.notes || '',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify(mockInvoice)
        });
      }
    });

    const testInvoice = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[0].id,
      subtotal: 500.00,
      tax: 50.00,
      total: 550.00
    });

    const response = await client.createInvoice(testInvoice);
    
    expect(response.status).toBe(201);
    expect(response.data).toBeDefined();
    expect(response.data.id).toBeDefined();
    expect(response.data.customerId).toBe(testInvoice.customerId);
    expect(response.data.total).toBe(testInvoice.total);
  });

  test.fixme('should retrieve invoice by ID', MOCKS_NOT_APPLIED, async () => {
    const existingInvoice = SAMPLE_INVOICES[0];
    
    const response = await client.getInvoice(existingInvoice.id);
    
    expect(response.status).toBe(200);
    expect(response.data).toBeDefined();
    expect(response.data.id).toBe(existingInvoice.id);
    expect(response.data.customerId).toBe(existingInvoice.customerId);
    expect(response.data.total).toBe(existingInvoice.total);
  });

  test.fixme('should list invoices with filtering', MOCKS_NOT_APPLIED, async () => {
    const response = await client.listInvoices({
      status: 'pending',
      customerId: SAMPLE_CUSTOMERS[0].id
    });
    
    expect(response.status).toBe(200);
    expect(Array.isArray(response.data)).toBe(true);
    
    // Verify all returned invoices match the filter criteria
    response.data.forEach((invoice: any) => {
      expect(invoice.status).toBe('pending');
      expect(invoice.customerId).toBe(SAMPLE_CUSTOMERS[0].id);
    });
  });

  test.fixme('should update invoice status', MOCKS_NOT_APPLIED, async () => {
    const existingInvoice = SAMPLE_INVOICES[0];
    
    const response = await client.updateInvoice(existingInvoice.id, {
      status: 'paid'
    });
    
    expect(response.status).toBe(200);
    expect(response.data.status).toBe('paid');
  });

  test('should validate invoice data', async () => {
    const validInvoice = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[0].id,
      subtotal: 100.00,
      tax: 10.00,
      total: 110.00
    });

    const validationResult = validateInvoice(validInvoice);
    expect(validationResult.isValid).toBe(true);
    expect(validationResult.errors).toHaveLength(0);
  });

  test('should reject invalid invoice data', async () => {
    const invalidInvoice = createInvalidInvoice();

    const validationResult = validateInvoice(invalidInvoice as any);
    expect(validationResult.isValid).toBe(false);
    expect(validationResult.errors.length).toBeGreaterThan(0);
  });

  test.fixme('should handle invoice creation with items', MOCKS_NOT_APPLIED, async () => {
    const invoiceWithItems = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[1].id,
      items: [
        {
          description: 'Consulting Services',
          quantity: 5,
          unitPrice: 100.00,
          total: 500.00
        },
        {
          description: 'Software License',
          quantity: 1,
          unitPrice: 250.00,
          total: 250.00
        }
      ],
      subtotal: 750.00,
      tax: 75.00,
      total: 825.00
    });

    const response = await client.createInvoice(invoiceWithItems);
    
    expect(response.status).toBe(201);
    expect(response.data.items).toHaveLength(2);
    expect(response.data.subtotal).toBe(750.00);
    expect(response.data.total).toBe(825.00);
  });

  test.fixme('should calculate totals correctly', MOCKS_NOT_APPLIED, async () => {
    const invoiceWithItems = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[0].id,
      items: [
        {
          description: 'Service 1',
          quantity: 2,
          unitPrice: 100.00,
          total: 200.00
        },
        {
          description: 'Service 2',
          quantity: 3,
          unitPrice: 50.00,
          total: 150.00
        }
      ],
      subtotal: 350.00,
      tax: 35.00,
      total: 385.00
    });

    const response = await client.createInvoice(invoiceWithItems);
    
    expect(response.status).toBe(201);
    expect(response.data.subtotal).toBe(350.00);
    expect(response.data.tax).toBe(35.00);
    expect(response.data.total).toBe(385.00);
  });

  test.fixme('should handle currency-specific invoices', MOCKS_NOT_APPLIED, async () => {
    const gbpInvoice = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[1].id,
      currency: 'GBP',
      subtotal: 250.00,
      tax: 50.00,
      total: 300.00
    });

    const response = await client.createInvoice(gbpInvoice);
    
    expect(response.status).toBe(201);
    expect(response.data.currency).toBe('GBP');
    expect(response.data.total).toBe(300.00);
  });

  test.fixme('should handle invoice notes and metadata', MOCKS_NOT_APPLIED, async () => {
    const invoiceWithNotes = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[0].id,
      notes: 'This is a test invoice with special notes and requirements.',
      subtotal: 100.00,
      tax: 10.00,
      total: 110.00
    });

    const response = await client.createInvoice(invoiceWithNotes);
    
    expect(response.status).toBe(201);
    expect(response.data.notes).toBe('This is a test invoice with special notes and requirements.');
  });

  test.fixme('should handle invoice due dates', MOCKS_NOT_APPLIED, async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30);
    
    const invoiceWithDueDate = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[0].id,
      dueDate: futureDate,
      subtotal: 100.00,
      tax: 10.00,
      total: 110.00
    });

    const response = await client.createInvoice(invoiceWithDueDate);
    
    expect(response.status).toBe(201);
    expect(new Date(response.data.dueDate)).toEqual(futureDate);
  });

  test.fixme('should handle invoice status transitions', MOCKS_NOT_APPLIED, async () => {
    const testInvoice = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[0].id,
      status: 'pending',
      subtotal: 100.00,
      tax: 10.00,
      total: 110.00
    });

    // Create invoice with pending status
    const createResponse = await client.createInvoice(testInvoice);
    expect(createResponse.data.status).toBe('pending');

    // Update to paid status
    const updateResponse = await client.updateInvoice(createResponse.data.id, {
      status: 'paid'
    });
    expect(updateResponse.data.status).toBe('paid');

    // Update to completed status
    const completeResponse = await client.updateInvoice(createResponse.data.id, {
      status: 'completed'
    });
    expect(completeResponse.data.status).toBe('completed');
  });

  test.fixme('should handle invoice retrieval with full details', MOCKS_NOT_APPLIED, async () => {
    const existingInvoice = SAMPLE_INVOICES[1]; // This one has paidAt date
    
    const response = await client.getInvoice(existingInvoice.id);
    
    expect(response.status).toBe(200);
    expect(response.data.id).toBe(existingInvoice.id);
    expect(response.data.paidAt).toBeDefined();
    expect(new Date(response.data.paidAt)).toEqual(existingInvoice.paidAt);
  });

  test.fixme('should handle error cases gracefully', MOCKS_NOT_APPLIED, async () => {
    // Test with non-existent invoice ID
    const response = await client.getInvoice('non-existent-id');
    expect(response.status).toBe(404);
    
    // Test with invalid customer ID
    const invalidInvoice = createTestInvoice({
      customerId: 'invalid-customer-id',
      subtotal: 100.00,
      tax: 10.00,
      total: 110.00
    });

    const createResponse = await client.createInvoice(invalidInvoice);
    expect(createResponse.status).toBe(400);
  });

  test.fixme('should handle bulk invoice operations', MOCKS_NOT_APPLIED, async () => {
    const invoices = [
      createTestInvoice({
        customerId: SAMPLE_CUSTOMERS[0].id,
        subtotal: 100.00,
        tax: 10.00,
        total: 110.00
      }),
      createTestInvoice({
        customerId: SAMPLE_CUSTOMERS[0].id,
        subtotal: 200.00,
        tax: 20.00,
        total: 220.00
      })
    ];

    // Create multiple invoices
    const responses = await Promise.all(
      invoices.map(invoice => client.createInvoice(invoice))
    );

    responses.forEach(response => {
      expect(response.status).toBe(201);
      expect(response.data.customerId).toBe(SAMPLE_CUSTOMERS[0].id);
    });

    // List invoices for the customer
    const listResponse = await client.listInvoices({
      customerId: SAMPLE_CUSTOMERS[0].id
    });

    expect(listResponse.status).toBe(200);
    expect(listResponse.data.length).toBeGreaterThanOrEqual(2);
  });
});