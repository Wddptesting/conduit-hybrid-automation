/**
 * Billing Insights Tests
 *
 * Checks the calculations in NotionIntegration.analyzeBillingData() with fixed data.
 * Nothing is sent to Notion and no network access is needed.
 */

import { test, expect } from '@playwright/test';
import { NotionInsight, NotionIntegration } from './utils/notion-integration';
import { Invoice, Payment } from './models/BillingModels';
import { createTestCustomer, createTestInvoice, createTestPayment } from './fixtures/billing-fixtures';

const DAY_MS = 24 * 60 * 60 * 1000;

const customers = ['A', 'B', 'C', 'D'].map(id => createTestCustomer({ id, name: `Customer ${id}` }));

function invoice(id: string, total: number, overrides: Partial<Invoice> = {}): Invoice {
  return createTestInvoice({ id, invoiceNumber: id, customerId: 'A', subtotal: total, tax: 0, total, ...overrides });
}

function analyze(invoices: Invoice[], payments: Payment[] = []): Promise<NotionInsight[]> {
  return new NotionIntegration().analyzeBillingData(invoices, customers, payments);
}

async function findInsight(title: string, invoices: Invoice[], payments: Payment[] = []): Promise<NotionInsight | undefined> {
  return (await analyze(invoices, payments)).find(insight => insight.title === title);
}

function revenueTrend(monthlyTotals: Record<string, number>): Promise<NotionInsight | undefined> {
  const invoices = Object.entries(monthlyTotals).map(([month, total]) =>
    invoice(month, total, { issueDate: new Date(`${month}-15T12:00:00Z`) })
  );
  return findInsight('Monthly Revenue Trend (USD)', invoices);
}

test.describe('Billing Insights', () => {
  test('should list the three customers with the highest revenue', async () => {
    const insight = await findInsight('Top Customer Revenue Analysis (USD)', [
      invoice('1', 100, { customerId: 'A' }),
      invoice('2', 300, { customerId: 'B' }),
      invoice('3', 50, { customerId: 'C' }),
      invoice('4', 200, { customerId: 'D' }),
      invoice('5', 250, { customerId: 'A' })
    ]);

    expect(insight?.data).toEqual([
      { customer: 'Customer A', revenue: 350, currency: 'USD' },
      { customer: 'Customer B', revenue: 300, currency: 'USD' },
      { customer: 'Customer D', revenue: 200, currency: 'USD' }
    ]);
  });

  test('should compare revenue of the last two months', async () => {
    const growth = await revenueTrend({ '2026-03': 150, '2026-01': 900, '2026-02': 100 });
    expect(growth?.description).toBe('Revenue growing at 50.00% rate');
    expect(growth?.data).toMatchObject({ growthRate: 50, trend: 'upward' });
    expect(growth?.priority).toBe('low');

    const decline = await revenueTrend({ '2026-01': 100, '2026-02': 200, '2026-03': 150 });
    expect(decline?.description).toBe('Revenue declining at 25.00% rate');
    expect(decline?.data).toMatchObject({ growthRate: -25, trend: 'downward' });
    expect(decline?.priority).toBe('high');
  });

  test('should not report unchanged revenue as a decline', async () => {
    const insight = await revenueTrend({ '2026-01': 100, '2026-02': 100 });

    expect(insight?.description).toBe('Revenue unchanged');
    expect(insight?.data).toMatchObject({ growthRate: 0, trend: 'flat' });
    expect(insight?.priority).toBe('low');
  });

  test('should report only unpaid invoices after their due date', async () => {
    const past = new Date(Date.now() - 10.5 * DAY_MS);
    const future = new Date(Date.now() + 10 * DAY_MS);

    const insight = await findInsight('Overdue Invoice Alert', [
      invoice('late', 100, { dueDate: past }),
      invoice('paid', 200, { dueDate: past, status: 'paid' }),
      invoice('completed', 300, { dueDate: past, status: 'completed' }),
      invoice('not-due', 400, { dueDate: future })
    ]);

    expect(insight?.priority).toBe('high');
    expect(insight?.data).toEqual([
      { invoiceNumber: 'late', customer: 'A', amount: 100, daysOverdue: 10, currency: 'USD' }
    ]);
  });

  test('should report a collection rate below 80% and count only completed payments', async () => {
    const invoices = [invoice('1', 100)];
    const pending = createTestPayment({ invoiceId: '1', amount: 50, status: 'pending' });

    const low = await findInsight('Cash Flow Optimization (USD)', invoices, [
      createTestPayment({ invoiceId: '1', amount: 79 }),
      pending
    ]);
    expect(low?.data).toMatchObject({ totalReceivable: 100, totalReceived: 79, collectionRate: 0.79 });

    const sufficient = await findInsight('Cash Flow Optimization (USD)', invoices, [
      createTestPayment({ invoiceId: '1', amount: 80 }),
      pending
    ]);
    expect(sufficient).toBeUndefined();
  });

  test('should calculate revenue and trend separately for each currency', async () => {
    const january = new Date('2026-01-15T12:00:00Z');
    const february = new Date('2026-02-15T12:00:00Z');
    const insights = await analyze([
      invoice('1', 100, { issueDate: january }),
      invoice('2', 200, { issueDate: february }),
      invoice('3', 1000, { issueDate: january, currency: 'JPY' }),
      invoice('4', 500, { issueDate: february, currency: 'JPY' })
    ]);
    const data = (title: string) => insights.find(insight => insight.title === title)?.data;

    expect(data('Top Customer Revenue Analysis (USD)')).toEqual([{ customer: 'Customer A', revenue: 300, currency: 'USD' }]);
    expect(data('Top Customer Revenue Analysis (JPY)')).toEqual([{ customer: 'Customer A', revenue: 1500, currency: 'JPY' }]);
    expect(data('Monthly Revenue Trend (USD)')).toMatchObject({ currency: 'USD', growthRate: 100, trend: 'upward' });
    expect(data('Monthly Revenue Trend (JPY)')).toMatchObject({ currency: 'JPY', growthRate: -50, trend: 'downward' });
  });

  test('should match payments with invoices only in the same currency', async () => {
    const past = new Date(Date.now() - 10.5 * DAY_MS);
    const insights = await analyze(
      [invoice('1', 100, { dueDate: past }), invoice('2', 100, { dueDate: past, currency: 'EUR' })],
      [
        createTestPayment({ invoiceId: '1', amount: 100, currency: 'JPY' }),
        createTestPayment({ invoiceId: '2', amount: 100, currency: 'EUR' })
      ]
    );

    const cashFlow = insights.filter(insight => insight.title.startsWith('Cash Flow Optimization'));
    expect(cashFlow.map(insight => insight.title)).toEqual(['Cash Flow Optimization (USD)']);
    expect(cashFlow[0].data).toMatchObject({ currency: 'USD', totalReceivable: 100, totalReceived: 0 });
    expect(insights.find(insight => insight.title === 'Payment Delay Pattern')?.data).toEqual([
      { invoiceId: '1', customerId: 'A', amountDue: 100, currency: 'USD', daysLate: 10 }
    ]);
  });

  test('should compare large invoices with the average in their currency', async () => {
    const insights = await analyze([
      ...['1', '2', '3', '4'].map(id => invoice(id, 10)),
      invoice('large', 160),
      ...['5', '6', '7', '8'].map(id => invoice(id, 10000, { currency: 'JPY' }))
    ]);

    const large = insights.filter(insight => insight.title.startsWith('Large Invoice Detection'));
    expect(large.map(insight => insight.title)).toEqual(['Large Invoice Detection (USD)']);
    expect(large[0].data).toEqual([
      { invoiceNumber: 'large', customer: 'A', amount: 160, average: 40, multiplier: '4.00', currency: 'USD' }
    ]);
  });

  test('should ignore cancelled invoices and their payments', async () => {
    const past = new Date(Date.now() - 10.5 * DAY_MS);
    const insights = await analyze(
      [
        invoice('valid', 100),
        invoice('cancelled', 900, { dueDate: past, issueDate: new Date('2026-01-15T12:00:00Z'), status: 'cancelled' })
      ],
      [createTestPayment({ invoiceId: 'cancelled', amount: 900 })]
    );
    const find = (title: string) => insights.find(insight => insight.title === title);

    expect(find('Top Customer Revenue Analysis (USD)')?.data).toEqual([{ customer: 'Customer A', revenue: 100, currency: 'USD' }]);
    expect(find('Monthly Revenue Trend (USD)')).toBeUndefined();
    expect(find('Overdue Invoice Alert')).toBeUndefined();
    expect(find('Payment Delay Pattern')).toBeUndefined();
    expect(find('Cash Flow Optimization (USD)')?.data).toMatchObject({ totalReceivable: 100, totalReceived: 0 });
  });
});
