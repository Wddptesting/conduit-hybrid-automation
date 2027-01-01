/**
 * Billing System Utility Functions
 * 
 * Utility functions for billing system testing and validation.
 */

import { Invoice, Customer, Payment } from '../models/BillingModels';

/**
 * Validation result interface
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Validate invoice data
 */
export function validateInvoice(invoice: Invoice): ValidationResult {
  const errors: string[] = [];

  // Required fields validation
  if (!invoice.id || invoice.id.trim() === '') {
    errors.push('Invoice ID is required');
  }

  if (!invoice.customerId || invoice.customerId.trim() === '') {
    errors.push('Customer ID is required');
  }

  if (!invoice.invoiceNumber || invoice.invoiceNumber.trim() === '') {
    errors.push('Invoice number is required');
  }

  if (!invoice.issueDate) {
    errors.push('Issue date is required');
  } else if (isNaN(invoice.issueDate.getTime())) {
    errors.push('Invalid issue date');
  }

  if (!invoice.dueDate) {
    errors.push('Due date is required');
  } else if (isNaN(invoice.dueDate.getTime())) {
    errors.push('Invalid due date');
  }

  // Date validation
  if (invoice.issueDate && invoice.dueDate) {
    if (invoice.dueDate < invoice.issueDate) {
      errors.push('Due date must be after issue date');
    }
  }

  // Amount validation
  if (invoice.subtotal < 0) {
    errors.push('Subtotal cannot be negative');
  }

  if (invoice.tax < 0) {
    errors.push('Tax cannot be negative');
  }

  if (invoice.total < 0) {
    errors.push('Total cannot be negative');
  }

  // Calculate expected total
  const expectedTotal = invoice.subtotal + invoice.tax;
  if (Math.abs(invoice.total - expectedTotal) > 0.01) {
    errors.push(`Total (${invoice.total}) does not match subtotal + tax (${expectedTotal})`);
  }

  // Items validation
  if (!invoice.items || invoice.items.length === 0) {
    errors.push('At least one item is required');
  } else {
    let itemsTotal = 0;
    invoice.items.forEach((item, index) => {
      if (!item.description || item.description.trim() === '') {
        errors.push(`Item ${index + 1}: Description is required`);
      }

      if (item.quantity <= 0) {
        errors.push(`Item ${index + 1}: Quantity must be positive`);
      }

      if (item.unitPrice < 0) {
        errors.push(`Item ${index + 1}: Unit price cannot be negative`);
      }

      if (item.total < 0) {
        errors.push(`Item ${index + 1}: Total cannot be negative`);
      }

      // Calculate expected item total
      const expectedItemTotal = item.quantity * item.unitPrice;
      if (Math.abs(item.total - expectedItemTotal) > 0.01) {
        errors.push(`Item ${index + 1}: Total (${item.total}) does not match quantity * unit price (${expectedItemTotal})`);
      }

      itemsTotal += item.total;
    });

    if (Math.abs(invoice.subtotal - itemsTotal) > 0.01) {
      errors.push(`Subtotal (${invoice.subtotal}) does not match items total (${itemsTotal})`);
    }
  }

  // Status validation
  const validStatuses = ['pending', 'paid', 'overdue', 'completed', 'cancelled'];
  if (!validStatuses.includes(invoice.status)) {
    errors.push(`Invalid status: ${invoice.status}. Must be one of: ${validStatuses.join(', ')}`);
  }

  // Currency validation
  const validCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];
  if (!validCurrencies.includes(invoice.currency)) {
    errors.push(`Invalid currency: ${invoice.currency}. Must be one of: ${validCurrencies.join(', ')}`);
  }

  // Paid date validation
  if (invoice.status === 'paid' && !invoice.paidAt) {
    errors.push('Paid date is required for paid invoices');
  } else if (invoice.paidAt && invoice.status !== 'paid') {
    errors.push('Paid date should only be set for paid invoices');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate customer data
 */
export function validateCustomer(customer: Customer): ValidationResult {
  const errors: string[] = [];

  // Required fields validation
  if (!customer.id || customer.id.trim() === '') {
    errors.push('Customer ID is required');
  }

  if (!customer.name || customer.name.trim() === '') {
    errors.push('Customer name is required');
  }

  if (!customer.email || customer.email.trim() === '') {
    errors.push('Customer email is required');
  } else if (!isValidEmail(customer.email)) {
    errors.push('Invalid email format');
  }

  // Address validation
  if (!customer.address) {
    errors.push('Address is required');
  } else {
    if (!customer.address.street || customer.address.street.trim() === '') {
      errors.push('Street address is required');
    }

    if (!customer.address.city || customer.address.city.trim() === '') {
      errors.push('City is required');
    }

    if (!customer.address.zipCode || customer.address.zipCode.trim() === '') {
      errors.push('ZIP code is required');
    }

    if (!customer.address.country || customer.address.country.trim() === '') {
      errors.push('Country is required');
    }
  }

  // Currency validation
  const validCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];
  if (!validCurrencies.includes(customer.currency)) {
    errors.push(`Invalid currency: ${customer.currency}. Must be one of: ${validCurrencies.join(', ')}`);
  }

  // Status validation
  const validStatuses = ['active', 'inactive', 'suspended'];
  if (!validStatuses.includes(customer.status)) {
    errors.push(`Invalid status: ${customer.status}. Must be one of: ${validStatuses.join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate payment data
 */
export function validatePayment(payment: Payment): ValidationResult {
  const errors: string[] = [];

  // Required fields validation
  if (!payment.id || payment.id.trim() === '') {
    errors.push('Payment ID is required');
  }

  if (!payment.invoiceId || payment.invoiceId.trim() === '') {
    errors.push('Invoice ID is required');
  }

  if (!payment.customerId || payment.customerId.trim() === '') {
    errors.push('Customer ID is required');
  }

  if (!payment.amount || payment.amount <= 0) {
    errors.push('Payment amount must be positive');
  }

  // Currency validation
  const validCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD'];
  if (!validCurrencies.includes(payment.currency)) {
    errors.push(`Invalid currency: ${payment.currency}. Must be one of: ${validCurrencies.join(', ')}`);
  }

  // Payment method validation
  const validPaymentMethods = ['credit_card', 'debit_card', 'bank_transfer', 'paypal', 'stripe'];
  if (!validPaymentMethods.includes(payment.paymentMethod)) {
    errors.push(`Invalid payment method: ${payment.paymentMethod}. Must be one of: ${validPaymentMethods.join(', ')}`);
  }

  // Status validation
  const validStatuses = ['pending', 'completed', 'failed', 'refunded'];
  if (!validStatuses.includes(payment.status)) {
    errors.push(`Invalid status: ${payment.status}. Must be one of: ${validStatuses.join(', ')}`);
  }

  // Transaction ID validation
  if (!payment.transactionId || payment.transactionId.trim() === '') {
    errors.push('Transaction ID is required');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Check if email format is valid
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Calculate the unpaid amount of an invoice from completed payments for it in the same currency.
 * A cancelled invoice has no balance.
 */
export function calculateInvoiceBalance(invoice: Invoice, payments: Payment[]): number {
  if (invoice.status === 'cancelled') {
    return 0;
  }

  const totalPayments = payments
    .filter(payment =>
      payment.status === 'completed' &&
      payment.invoiceId === invoice.id &&
      payment.currency === invoice.currency
    )
    .reduce((total, payment) => total + payment.amount, 0);
  
  return invoice.total - totalPayments;
}

/**
 * Check if invoice is overdue
 */
export function isInvoiceOverdue(invoice: Invoice): boolean {
  if (invoice.status === 'paid' || invoice.status === 'completed' || invoice.status === 'cancelled') {
    return false;
  }

  const today = new Date();
  const dueDate = new Date(invoice.dueDate);
  
  return today > dueDate;
}

/**
 * Format currency for display
 */
export function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount);
}

/**
 * Generate invoice summary
 */
export function generateInvoiceSummary(invoice: Invoice): string {
  return `Invoice ${invoice.invoiceNumber} - ${invoice.status.toUpperCase()}\n` +
         `Customer: ${invoice.customerId}\n` +
         `Amount: ${formatCurrency(invoice.total, invoice.currency)}\n` +
         `Due Date: ${invoice.dueDate.toDateString()}`;
}

/**
 * Check if customer has overdue invoices
 */
export function hasOverdueInvoices(customerId: string, invoices: Invoice[]): boolean {
  return invoices.some(invoice => 
    invoice.customerId === customerId && 
    invoice.status !== 'paid' && 
    invoice.status !== 'completed' &&
    isInvoiceOverdue(invoice)
  );
}

/**
 * Calculate customer balance for each currency, for example { USD: 100, EUR: 50 }.
 * Cancelled invoices and the payments for them are ignored.
 */
export function calculateCustomerBalance(customerId: string, invoices: Invoice[], payments: Payment[]): Record<string, number> {
  const customerInvoices = invoices.filter(invoice => invoice.customerId === customerId);
  const cancelledIds = new Set(customerInvoices.filter(invoice => invoice.status === 'cancelled').map(invoice => invoice.id));
  const balances: Record<string, number> = {};

  customerInvoices
    .filter(invoice => !cancelledIds.has(invoice.id))
    .forEach(invoice => {
      balances[invoice.currency] = (balances[invoice.currency] || 0) + invoice.total;
    });

  payments
    .filter(payment =>
      payment.customerId === customerId &&
      payment.status === 'completed' &&
      !cancelledIds.has(payment.invoiceId)
    )
    .forEach(payment => {
      balances[payment.currency] = (balances[payment.currency] || 0) - payment.amount;
    });

  return balances;
}