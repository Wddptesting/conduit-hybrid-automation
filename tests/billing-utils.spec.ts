/**
 * Billing Utility Tests
 *
 * Checks the overdue and balance calculations in billing-utils.ts with fixed data.
 * No server or network access is needed.
 */

import { test, expect } from '@playwright/test';
import { Invoice, Payment } from './models/BillingModels';
import { createTestInvoice, createTestPayment } from './fixtures/billing-fixtures';
import {
  calculateCustomerBalance,
  calculateInvoiceBalance,
  hasOverdueInvoices,
  isInvoiceOverdue
} from './utils/billing-utils';

const DAY_MS = 24 * 60 * 60 * 1000;

function invoice(id: string, total: number, overrides: Partial<Invoice> = {}): Invoice {
  return createTestInvoice({ id, customerId: 'A', subtotal: total, tax: 0, total, ...overrides });
}

function payment(invoiceId: string, amount: number, overrides: Partial<Payment> = {}): Payment {
  return createTestPayment({ invoiceId, customerId: 'A', amount, ...overrides });
}

test.describe('Billing Utilities', () => {
  test('should treat only open invoices after their due date as overdue', () => {
    const past = new Date(Date.now() - DAY_MS);
    const future = new Date(Date.now() + DAY_MS);
    const closed = (['paid', 'completed', 'cancelled'] as const).map(status => invoice(status, 100, { dueDate: past, status }));
    const late = invoice('late', 100, { dueDate: past });

    expect(isInvoiceOverdue(late)).toBe(true);
    expect(isInvoiceOverdue(invoice('not-due', 100, { dueDate: future }))).toBe(false);
    expect(closed.filter(isInvoiceOverdue)).toEqual([]);

    expect(hasOverdueInvoices('A', closed)).toBe(false);
    expect(hasOverdueInvoices('A', [...closed, late])).toBe(true);
    expect(hasOverdueInvoices('B', [late])).toBe(false);
  });

  test('should subtract only completed payments for the invoice in its currency', () => {
    const payments = [
      payment('1', 30),
      payment('1', 5, { status: 'pending' }),
      payment('1', 7, { currency: 'JPY' }),
      payment('2', 11)
    ];

    expect(calculateInvoiceBalance(invoice('1', 100), payments)).toBe(70);
    expect(calculateInvoiceBalance(invoice('1', 100, { status: 'cancelled' }), payments)).toBe(0);
  });

  test('should calculate the customer balance for each currency without cancelled invoices', () => {
    const invoices = [
      invoice('1', 100),
      invoice('2', 50),
      invoice('3', 1000, { currency: 'JPY' }),
      invoice('4', 900, { status: 'cancelled' }),
      invoice('5', 500, { customerId: 'B' })
    ];
    const payments = [
      payment('1', 30),
      payment('2', 5, { status: 'pending' }),
      payment('3', 400, { currency: 'JPY' }),
      payment('4', 900),
      payment('5', 500, { customerId: 'B' })
    ];

    expect(calculateCustomerBalance('A', invoices, payments)).toEqual({ USD: 120, JPY: 600 });
  });
});
