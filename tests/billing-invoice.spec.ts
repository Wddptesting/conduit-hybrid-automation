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
import { BillingMockServer, startBillingMockServer } from './utils/billing-mock-server';

// The API tests check BillingClient against a local mock server, not a real billing system.
test.describe('Billing System - Invoice Management', () => {
  let client: BillingClient;
  let server: BillingMockServer;

  test.beforeEach(async () => {
    server = await startBillingMockServer();
    client = new BillingClient(server.url);
  });

  test.afterEach(async () => {
    await server.close();
  });

  test('should create a valid invoice', async () => {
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

  test('should retrieve invoice by ID', async () => {
    const existingInvoice = SAMPLE_INVOICES[0];
    
    const response = await client.getInvoice(existingInvoice.id);
    
    expect(response.status).toBe(200);
    expect(response.data).toBeDefined();
    expect(response.data.id).toBe(existingInvoice.id);
    expect(response.data.customerId).toBe(existingInvoice.customerId);
    expect(response.data.total).toBe(existingInvoice.total);
  });

  test('should list invoices with filtering', async () => {
    // One new invoice matches both filters, the others differ in one of them
    const matching = await client.createInvoice(createTestInvoice({ customerId: SAMPLE_CUSTOMERS[0].id }));
    await client.createInvoice(createTestInvoice({ customerId: SAMPLE_CUSTOMERS[0].id, status: 'paid' }));
    await client.createInvoice(createTestInvoice({ customerId: SAMPLE_CUSTOMERS[1].id }));

    const response = await client.listInvoices({
      status: 'pending',
      customerId: SAMPLE_CUSTOMERS[0].id
    });
    
    expect(response.status).toBe(200);
    expect(Array.isArray(response.data)).toBe(true);
    
    // The pending sample invoice of this customer and the new matching one
    expect(response.data.map(invoice => invoice.id)).toEqual([SAMPLE_INVOICES[0].id, matching.data.id]);
  });

  test('should update invoice status', async () => {
    const existingInvoice = SAMPLE_INVOICES[0];
    
    const response = await client.updateInvoice(existingInvoice.id, {
      status: 'paid'
    });
    
    expect(response.status).toBe(200);
    expect(response.data.status).toBe('paid');

    // The change is stored and the other fields are kept
    const updated = await client.getInvoice(existingInvoice.id);
    expect(updated.data.status).toBe('paid');
    expect(updated.data.total).toBe(existingInvoice.total);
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

  test('should handle invoice creation with items', async () => {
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

  test('should calculate totals correctly', async () => {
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

  test('should handle currency-specific invoices', async () => {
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

  test('should handle invoice notes and metadata', async () => {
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

  test('should handle invoice due dates', async () => {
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

  test('should handle invoice status transitions', async () => {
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

    const finalResponse = await client.getInvoice(createResponse.data.id);
    expect(finalResponse.data.status).toBe('completed');
  });

  test('should handle invoice retrieval with full details', async () => {
    const existingInvoice = SAMPLE_INVOICES[1]; // This one has paidAt date
    
    const response = await client.getInvoice(existingInvoice.id);
    
    expect(response.status).toBe(200);
    expect(response.data.id).toBe(existingInvoice.id);
    expect(response.data.paidAt).toBeDefined();
    expect(new Date(response.data.paidAt!)).toEqual(existingInvoice.paidAt);
  });

  test('should handle error cases gracefully', async () => {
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

  test('should handle bulk invoice operations', async () => {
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
    const createdIds = responses.map(response => response.data.id);
    expect(new Set(createdIds).size).toBe(2);
    expect(listResponse.data.map(invoice => invoice.id)).toEqual(expect.arrayContaining(createdIds));
  });
});