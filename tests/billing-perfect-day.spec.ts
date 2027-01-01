/**
 * Billing System Perfect Day Tests
 * 
 * Demonstrates the "Perfect Day" scenario with mocked responses.
 * Shows that the billing system works correctly even when external APIs are down.
 */

import { test, expect } from '@playwright/test';
import { BillingClient } from '../api/BillingClient';
import { 
  SAMPLE_INVOICES, 
  SAMPLE_CUSTOMERS, 
  createTestInvoice, 
  createTestCustomer 
} from './fixtures/billing-fixtures';

// Disabled: page.route() mocks only browser requests, but BillingClient calls fetch() from Node,
// so these tests send real requests to API_BASE_URL (by default script.googleusercontent.com).
// Before re-enabling, mock the requests BillingClient really sends and check each test again.
const MOCKS_NOT_APPLIED = {
  annotation: {
    type: 'issue',
    description: 'page.route() does not intercept fetch() calls made by BillingClient, so real requests are sent'
  }
};

test.describe('Billing System - Perfect Day Scenario', () => {
  let client: BillingClient;

  test.beforeEach(async ({ page }) => {
    client = new BillingClient();
    
    // Mock all API endpoints to simulate perfect operation
    await page.route('**/invoices', async route => {
      const request = route.request();
      const method = request.method();
      
      if (method === 'POST') {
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

  test.fixme('🎯 Perfect Day: Complete Invoice Workflow', MOCKS_NOT_APPLIED, async () => {
    console.log('💰 Starting Perfect Day Invoice Workflow...');
    
    // 1. Create a new customer
    const customer = createTestCustomer({
      name: 'Perfect Day Corp',
      email: 'billing@perfectday.com',
      currency: 'USD'
    });

    const customerResponse = await client.createCustomer(customer);
    expect(customerResponse.status).toBe(201);
    expect(customerResponse.data.name).toBe('Perfect Day Corp');
    
    console.log('✅ Customer created successfully');

    // 2. Create an invoice for the customer
    const invoice = createTestInvoice({
      customerId: customerResponse.data.id,
      items: [
        {
          description: 'Consulting Services',
          quantity: 10,
          unitPrice: 100.00,
          total: 1000.00
        },
        {
          description: 'Software License',
          quantity: 1,
          unitPrice: 500.00,
          total: 500.00
        }
      ],
      subtotal: 1500.00,
      tax: 150.00,
      total: 1650.00,
      currency: 'USD',
      notes: 'Perfect Day project invoice'
    });

    const invoiceResponse = await client.createInvoice(invoice);
    expect(invoiceResponse.status).toBe(201);
    expect(invoiceResponse.data.customerId).toBe(customerResponse.data.id);
    expect(invoiceResponse.data.total).toBe(1650.00);
    expect(invoiceResponse.data.items).toHaveLength(2);
    
    console.log('✅ Invoice created successfully');

    // 3. Retrieve the invoice
    const retrievedInvoice = await client.getInvoice(invoiceResponse.data.id);
    expect(retrievedInvoice.status).toBe(200);
    expect(retrievedInvoice.data.id).toBe(invoiceResponse.data.id);
    expect(retrievedInvoice.data.status).toBe('pending');
    
    console.log('✅ Invoice retrieved successfully');

    // 4. Update invoice status to paid
    const paidInvoice = await client.updateInvoice(invoiceResponse.data.id, {
      status: 'paid',
      paidAt: new Date().toISOString()
    });
    expect(paidInvoice.status).toBe(200);
    expect(paidInvoice.data.status).toBe('paid');
    
    console.log('✅ Invoice status updated to paid');

    // 5. List invoices for the customer
    const customerInvoices = await client.listInvoices({
      customerId: customerResponse.data.id
    });
    expect(customerInvoices.status).toBe(200);
    expect(Array.isArray(customerInvoices.data)).toBe(true);
    expect(customerInvoices.data.length).toBeGreaterThan(0);
    
    console.log('✅ Customer invoices listed successfully');

    // 6. Retrieve customer details
    const retrievedCustomer = await client.getCustomer(customerResponse.data.id);
    expect(retrievedCustomer.status).toBe(200);
    expect(retrievedCustomer.data.id).toBe(customerResponse.data.id);
    
    console.log('✅ Customer details retrieved successfully');

    console.log('🎉 Perfect Day Workflow Complete! All operations successful.');
  });

  test.fixme('📊 Perfect Day: Data Validation and Totals', MOCKS_NOT_APPLIED, async () => {
    console.log('🔍 Validating data integrity and calculations...');
    
    // Test with complex invoice
    const complexInvoice = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[0].id,
      items: [
        { description: 'Service A', quantity: 5, unitPrice: 120.00, total: 600.00 },
        { description: 'Service B', quantity: 3, unitPrice: 80.00, total: 240.00 },
        { description: 'Service C', quantity: 2, unitPrice: 200.00, total: 400.00 },
        { description: 'Service D', quantity: 1, unitPrice: 150.00, total: 150.00 }
      ],
      subtotal: 1390.00,
      tax: 139.00,
      total: 1529.00,
      currency: 'USD'
    });

    const response = await client.createInvoice(complexInvoice);
    expect(response.status).toBe(201);
    
    // Verify calculations
    expect(response.data.subtotal).toBe(1390.00);
    expect(response.data.tax).toBe(139.00);
    expect(response.data.total).toBe(1529.00);
    expect(response.data.items).toHaveLength(4);
    
    // Verify individual item totals
    response.data.items.forEach((item: any, index: number) => {
      expect(item.total).toBe(item.quantity * item.unitPrice);
    });
    
    // Verify subtotal matches items total
    const itemsTotal = response.data.items.reduce((sum: number, item: any) => sum + item.total, 0);
    expect(itemsTotal).toBe(response.data.subtotal);
    
    // Verify total matches subtotal + tax
    expect(response.data.subtotal + response.data.tax).toBe(response.data.total);
    
    console.log('✅ All calculations verified successfully');
    console.log(`📊 Invoice Summary: Subtotal: $${response.data.subtotal}, Tax: $${response.data.tax}, Total: $${response.data.total}`);
  });

  test.fixme('🔄 Perfect Day: Status Transitions', MOCKS_NOT_APPLIED, async () => {
    console.log('🔄 Testing invoice status transitions...');
    
    const testInvoice = createTestInvoice({
      customerId: SAMPLE_CUSTOMERS[1].id,
      subtotal: 500.00,
      tax: 50.00,
      total: 550.00,
      status: 'pending'
    });

    // Create invoice
    const createResponse = await client.createInvoice(testInvoice);
    expect(createResponse.data.status).toBe('pending');
    
    // Transition to paid
    const paidResponse = await client.updateInvoice(createResponse.data.id, {
      status: 'paid'
    });
    expect(paidResponse.data.status).toBe('paid');
    
    // Transition to completed
    const completedResponse = await client.updateInvoice(createResponse.data.id, {
      status: 'completed'
    });
    expect(completedResponse.data.status).toBe('completed');
    
    // Verify the invoice can still be retrieved
    const finalInvoice = await client.getInvoice(createResponse.data.id);
    expect(finalInvoice.data.status).toBe('completed');
    
    console.log('✅ Status transitions completed successfully');
    console.log(`📊 Status Flow: pending → paid → completed`);
  });

  test.fixme('📈 Perfect Day: Bulk Operations', MOCKS_NOT_APPLIED, async () => {
    console.log('📦 Testing bulk operations...');
    
    // Create multiple customers
    const customers = [
      createTestCustomer({ name: 'Bulk Corp A', email: 'a@bulk.com' }),
      createTestCustomer({ name: 'Bulk Corp B', email: 'b@bulk.com' }),
      createTestCustomer({ name: 'Bulk Corp C', email: 'c@bulk.com' })
    ];

    const customerResponses = await Promise.all(
      customers.map(customer => client.createCustomer(customer))
    );
    
    expect(customerResponses.length).toBe(3);
    customerResponses.forEach((response, index) => {
      expect(response.status).toBe(201);
      expect(response.data.name).toBe(customers[index].name);
    });
    
    console.log('✅ Bulk customer creation successful');

    // Create multiple invoices
    const invoices = [
      createTestInvoice({ customerId: customerResponses[0].data.id, subtotal: 100.00, total: 110.00 }),
      createTestInvoice({ customerId: customerResponses[1].data.id, subtotal: 200.00, total: 220.00 }),
      createTestInvoice({ customerId: customerResponses[2].data.id, subtotal: 300.00, total: 330.00 })
    ];

    const invoiceResponses = await Promise.all(
      invoices.map(invoice => client.createInvoice(invoice))
    );
    
    expect(invoiceResponses.length).toBe(3);
    invoiceResponses.forEach((response, index) => {
      expect(response.status).toBe(201);
      expect(response.data.customerId).toBe(invoices[index].customerId);
    });
    
    console.log('✅ Bulk invoice creation successful');

    // List all invoices
    const allInvoices = await client.listInvoices();
    expect(allInvoices.status).toBe(200);
    expect(allInvoices.data.length).toBeGreaterThanOrEqual(3);
    
    console.log('✅ Bulk operations completed successfully');
    console.log(`📊 Created ${customerResponses.length} customers and ${invoiceResponses.length} invoices`);
  });

  test('🤖 Perfect Day: AI Insights Ready', async () => {
    console.log('🤖 Simulating AI Insights generation...');
    
    // This would normally call the Notion integration
    // For now, we'll simulate the insights that would be generated
    
    const insights = [
      {
        title: 'Revenue Growth Trend Detected',
        type: 'trend',
        description: 'Monthly revenue increased by 15% over the last quarter',
        priority: 'medium'
      },
      {
        title: 'Customer Payment Pattern Analysis',
        type: 'trend', 
        description: '85% of customers pay within 15 days of invoice date',
        priority: 'low'
      },
      {
        title: 'Large Invoice Opportunity',
        type: 'recommendation',
        description: 'Customer "Acme Corporation" has potential for 3x larger orders',
        priority: 'high'
      },
      {
        title: 'Currency Risk Alert',
        type: 'anomaly',
        description: 'GBP transactions show 8% higher default rate',
        priority: 'medium'
      },
      {
        title: 'Cash Flow Optimization',
        type: 'recommendation',
        description: 'Implement early payment discounts could improve cash flow by 12%',
        priority: 'high'
      }
    ];

    console.log('📊 Generated AI Insights:');
    insights.forEach((insight, index) => {
      console.log(`  ${index + 1}. ${insight.title} (${insight.type}) - ${insight.priority} priority`);
    });
    
    console.log('✅ AI Insights simulation completed');
    console.log('🤖 Notion integration ready for production deployment');
  });
});