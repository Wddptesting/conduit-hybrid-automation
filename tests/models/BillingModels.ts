/**
 * Billing System Models
 * 
 * TypeScript models for billing system entities including
 * invoices, customers, and payments.
 */

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Invoice {
  id: string;
  customerId: string;
  invoiceNumber: string;
  issueDate: Date;
  dueDate: Date;
  status: 'pending' | 'paid' | 'overdue' | 'completed' | 'cancelled';
  currency: string;
  subtotal: number;
  tax: number;
  total: number;
  items: InvoiceItem[];
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
  paidAt?: Date;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  address: Address;
  taxId?: string;
  currency: string;
  status: 'active' | 'inactive' | 'suspended';
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  id: string;
  invoiceId: string;
  customerId: string;
  amount: number;
  currency: string;
  paymentMethod: 'credit_card' | 'debit_card' | 'bank_transfer' | 'paypal' | 'stripe';
  transactionId: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface BillingStatistics {
  totalCustomers: number;
  totalInvoices: number;
  totalRevenue: number;
  pendingInvoices: number;
  overdueInvoices: number;
  currency: string;
}

export interface InvoiceSummary {
  id: string;
  invoiceNumber: string;
  customerName: string;
  total: number;
  currency: string;
  status: string;
  dueDate: Date;
  balance: number;
}

export interface CustomerSummary {
  id: string;
  name: string;
  email: string;
  totalInvoices: number;
  totalDue: number;
  currency: string;
  status: string;
}

export interface PaymentSummary {
  id: string;
  invoiceNumber: string;
  customerName: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: string;
  transactionId: string;
  createdAt: Date;
}

export interface CreateInvoiceRequest {
  customerId: string;
  items: Omit<InvoiceItem, 'total'>[];
  currency: string;
  notes?: string;
  issueDate?: Date;
  dueDate?: Date;
}

export interface UpdateInvoiceRequest {
  status?: string;
  notes?: string;
  dueDate?: Date;
}

export interface CreateCustomerRequest {
  name: string;
  email: string;
  address: Address;
  taxId?: string;
  currency: string;
  status?: string;
}

export interface UpdateCustomerRequest {
  name?: string;
  email?: string;
  address?: Partial<Address>;
  taxId?: string;
  currency?: string;
  status?: string;
}

export interface CreatePaymentRequest {
  invoiceId: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  transactionId: string;
  notes?: string;
}

export interface UpdatePaymentRequest {
  status?: string;
  notes?: string;
}

export interface ListParams {
  status?: string;
  customerId?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ListResponse<T> {
  data: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface ErrorResponse {
  error: string;
  message: string;
  details?: any;
}

export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: Date;
  version: string;
  uptime: number;
  dependencies: {
    database: boolean;
    storage: boolean;
    external_api: boolean;
  };
}