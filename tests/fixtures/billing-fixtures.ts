/**
 * Billing System Test Fixtures
 * 
 * This module provides test data and fixtures for the billing system tests.
 * Includes sample invoices, customers, and payments for testing various scenarios.
 */

import { Invoice, Customer, Payment } from '../models/BillingModels';

/**
 * Sample customer data for testing
 */
export const SAMPLE_CUSTOMERS: Customer[] = [
  {
    id: 'cust_001',
    name: 'Acme Corporation',
    email: 'billing@acme.com',
    address: {
      street: '123 Business Ave',
      city: 'New York',
      state: 'NY',
      zipCode: '10001',
      country: 'USA'
    },
    taxId: 'US123456789',
    currency: 'USD',
    status: 'active',
    createdAt: new Date('2024-01-15T10:30:00Z'),
    updatedAt: new Date('2024-01-15T10:30:00Z')
  },
  {
    id: 'cust_002',
    name: 'Tech Solutions Ltd',
    email: 'finance@techsolutions.com',
    address: {
      street: '456 Innovation Drive',
      city: 'London',
      state: '',
      zipCode: 'EC1A 1BB',
      country: 'UK'
    },
    taxId: 'GB987654321',
    currency: 'GBP',
    status: 'active',
    createdAt: new Date('2024-02-20T14:15:00Z'),
    updatedAt: new Date('2024-02-20T14:15:00Z')
  },
  {
    id: 'cust_003',
    name: 'Global Enterprises',
    email: 'accounts@global.com',
    address: {
      street: '789 Global Plaza',
      city: 'Tokyo',
      state: '',
      zipCode: '100-0001',
      country: 'Japan'
    },
    taxId: 'JP123456789',
    currency: 'JPY',
    status: 'inactive',
    createdAt: new Date('2024-03-10T09:45:00Z'),
    updatedAt: new Date('2024-03-10T09:45:00Z')
  }
];

/**
 * Sample invoice data for testing
 */
export const SAMPLE_INVOICES: Invoice[] = [
  {
    id: 'inv_001',
    customerId: 'cust_001',
    invoiceNumber: 'INV-2024-001',
    issueDate: new Date('2024-03-01T00:00:00Z'),
    dueDate: new Date('2024-03-31T23:59:59Z'),
    status: 'pending',
    currency: 'USD',
    subtotal: 1000.00,
    tax: 100.00,
    total: 1100.00,
    items: [
      {
        description: 'Consulting Services - March 2024',
        quantity: 10,
        unitPrice: 100.00,
        total: 1000.00
      }
    ],
    notes: 'Thank you for your business!',
    createdAt: new Date('2024-03-01T10:00:00Z'),
    updatedAt: new Date('2024-03-01T10:00:00Z')
  },
  {
    id: 'inv_002',
    customerId: 'cust_002',
    invoiceNumber: 'INV-2024-002',
    issueDate: new Date('2024-03-05T00:00:00Z'),
    dueDate: new Date('2024-04-04T23:59:59Z'),
    status: 'paid',
    currency: 'GBP',
    subtotal: 2500.00,
    tax: 500.00,
    total: 3000.00,
    items: [
      {
        description: 'Software License - Annual',
        quantity: 1,
        unitPrice: 2500.00,
        total: 2500.00
      }
    ],
    notes: 'Annual software license renewal',
    createdAt: new Date('2024-03-05T11:30:00Z'),
    updatedAt: new Date('2024-03-15T16:45:00Z'),
    paidAt: new Date('2024-03-15T16:45:00Z')
  },
  {
    id: 'inv_003',
    customerId: 'cust_001',
    invoiceNumber: 'INV-2024-003',
    issueDate: new Date('2024-03-15T00:00:00Z'),
    dueDate: new Date('2024-04-14T23:59:59Z'),
    status: 'overdue',
    currency: 'USD',
    subtotal: 750.00,
    tax: 75.00,
    total: 825.00,
    items: [
      {
        description: 'Support Services - March 2024',
        quantity: 5,
        unitPrice: 150.00,
        total: 750.00
      }
    ],
    notes: 'Overdue - please remit payment immediately',
    createdAt: new Date('2024-03-15T14:20:00Z'),
    updatedAt: new Date('2024-03-15T14:20:00Z')
  }
];

/**
 * Sample payment data for testing
 */
export const SAMPLE_PAYMENTS: Payment[] = [
  {
    id: 'pay_001',
    invoiceId: 'inv_002',
    customerId: 'cust_002',
    amount: 3000.00,
    currency: 'GBP',
    paymentMethod: 'bank_transfer',
    transactionId: 'txn_123456789',
    status: 'completed',
    notes: 'Payment received via bank transfer',
    createdAt: new Date('2024-03-15T16:45:00Z'),
    updatedAt: new Date('2024-03-15T16:45:00Z')
  },
  {
    id: 'pay_002',
    invoiceId: 'inv_001',
    customerId: 'cust_001',
    amount: 500.00,
    currency: 'USD',
    paymentMethod: 'credit_card',
    transactionId: 'txn_987654321',
    status: 'pending',
    notes: 'Partial payment - awaiting full payment',
    createdAt: new Date('2024-03-20T10:15:00Z'),
    updatedAt: new Date('2024-03-20T10:15:00Z')
  }
];

/**
 * Generate a new customer for testing
 */
export function createTestCustomer(overrides: Partial<Customer> = {}): Customer {
  const baseCustomer: Customer = {
    id: `cust_${Date.now()}`,
    name: 'Test Customer',
    email: `test${Date.now()}@example.com`,
    address: {
      street: '123 Test Street',
      city: 'Test City',
      state: 'TS',
      zipCode: '12345',
      country: 'Test Country'
    },
    taxId: `TEST${Date.now()}`,
    currency: 'USD',
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  return { ...baseCustomer, ...overrides };
}

/**
 * Generate a new invoice for testing
 */
export function createTestInvoice(overrides: Partial<Invoice> = {}): Invoice {
  const baseInvoice: Invoice = {
    id: `inv_${Date.now()}`,
    customerId: SAMPLE_CUSTOMERS[0].id,
    invoiceNumber: `INV-${Date.now()}`,
    issueDate: new Date(),
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    status: 'pending',
    currency: 'USD',
    subtotal: 100.00,
    tax: 10.00,
    total: 110.00,
    items: [
      {
        description: 'Test Service',
        quantity: 1,
        unitPrice: 100.00,
        total: 100.00
      }
    ],
    notes: 'Test invoice',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  return { ...baseInvoice, ...overrides };
}

/**
 * Generate a new payment for testing
 */
export function createTestPayment(overrides: Partial<Payment> = {}): Payment {
  const basePayment: Payment = {
    id: `pay_${Date.now()}`,
    invoiceId: SAMPLE_INVOICES[0].id,
    customerId: SAMPLE_CUSTOMERS[0].id,
    amount: 110.00,
    currency: 'USD',
    paymentMethod: 'credit_card',
    transactionId: `txn_${Date.now()}`,
    status: 'completed',
    notes: 'Test payment',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  return { ...basePayment, ...overrides };
}

/**
 * Generate invalid invoice data for negative testing
 */
export function createInvalidInvoice(): Partial<Invoice> {
  return {
    id: '',
    customerId: '',
    invoiceNumber: '',
    issueDate: new Date('invalid'),
    dueDate: new Date('invalid'),
    status: 'invalid_status' as any,
    currency: 'INVALID',
    subtotal: -100,
    tax: -10,
    total: -110,
    items: [],
    notes: '',
    createdAt: new Date('invalid'),
    updatedAt: new Date('invalid')
  };
}

/**
 * Generate invalid customer data for negative testing
 */
export function createInvalidCustomer(): Partial<Customer> {
  return {
    id: '',
    name: '',
    email: 'invalid-email',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: ''
    },
    taxId: '',
    currency: 'INVALID',
    status: 'invalid_status' as any,
    createdAt: new Date('invalid'),
    updatedAt: new Date('invalid')
  };
}

/**
 * Generate invalid payment data for negative testing
 */
export function createInvalidPayment(): Partial<Payment> {
  return {
    id: '',
    invoiceId: '',
    customerId: '',
    amount: -100,
    currency: 'INVALID',
    paymentMethod: 'invalid_method' as any,
    transactionId: '',
    status: 'invalid_status' as any,
    notes: '',
    createdAt: new Date('invalid'),
    updatedAt: new Date('invalid')
  };
}

/**
 * Get a customer by ID from the sample data
 */
export function getCustomerById(id: string): Customer | undefined {
  return SAMPLE_CUSTOMERS.find(customer => customer.id === id);
}

/**
 * Get an invoice by ID from the sample data
 */
export function getInvoiceById(id: string): Invoice | undefined {
  return SAMPLE_INVOICES.find(invoice => invoice.id === id);
}

/**
 * Get a payment by ID from the sample data
 */
export function getPaymentById(id: string): Payment | undefined {
  return SAMPLE_PAYMENTS.find(payment => payment.id === id);
}

/**
 * Get all invoices for a specific customer
 */
export function getInvoicesByCustomerId(customerId: string): Invoice[] {
  return SAMPLE_INVOICES.filter(invoice => invoice.customerId === customerId);
}

/**
 * Get all payments for a specific invoice
 */
export function getPaymentsByInvoiceId(invoiceId: string): Payment[] {
  return SAMPLE_PAYMENTS.filter(payment => payment.invoiceId === invoiceId);
}

/**
 * Calculate total amount due for a customer
 */
export function calculateTotalDue(customerId: string): number {
  const customerInvoices = SAMPLE_INVOICES.filter(
    invoice => invoice.customerId === customerId && 
    (invoice.status === 'pending' || invoice.status === 'overdue')
  );
  
  return customerInvoices.reduce((total, invoice) => total + invoice.total, 0);
}

/**
 * Calculate total payments received for a customer
 */
export function calculateTotalPayments(customerId: string): number {
  const customerPayments = SAMPLE_PAYMENTS.filter(
    payment => payment.customerId === customerId && 
    payment.status === 'completed'
  );
  
  return customerPayments.reduce((total, payment) => total + payment.amount, 0);
}