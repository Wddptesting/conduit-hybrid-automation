/**
 * Billing System API Client
 * 
 * Client for interacting with the Google Apps Script billing system API.
 * Provides methods for managing invoices, customers, and payments.
 */

import { Invoice, Customer, Payment } from '../tests/models/BillingModels';

export interface ApiResponse<T> {
  status: number;
  data: T;
  message?: string;
}

export interface ListParams {
  status?: string;
  customerId?: string;
  limit?: number;
  offset?: number;
}

export class BillingClient {
  private baseURL: string;
  private headers: Record<string, string>;

  constructor(baseURL?: string) {
    this.baseURL = baseURL || process.env.API_BASE_URL || 'https://script.googleusercontent.com/macros/echo?user_content_key=';
    this.headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };
  }

  /**
   * Set authentication headers
   */
  setAuth(token: string): void {
    this.headers['Authorization'] = `Bearer ${token}`;
  }

  /**
   * Create a new customer
   */
  async createCustomer(customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<Customer>> {
    try {
      const response = await fetch(`${this.baseURL}/customers`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify(customer)
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get customer by ID
   */
  async getCustomer(id: string): Promise<ApiResponse<Customer>> {
    try {
      const response = await fetch(`${this.baseURL}/customers/${id}`, {
        method: 'GET',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Update customer information
   */
  async updateCustomer(id: string, updates: Partial<Customer>): Promise<ApiResponse<Customer>> {
    try {
      const response = await fetch(`${this.baseURL}/customers/${id}`, {
        method: 'PUT',
        headers: this.headers,
        body: JSON.stringify(updates)
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * List customers with optional filtering
   */
  async listCustomers(params?: ListParams): Promise<ApiResponse<Customer[]>> {
    try {
      const url = new URL(`${this.baseURL}/customers`);
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) {
            url.searchParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Create a new invoice
   */
  async createInvoice(invoice: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<Invoice>> {
    try {
      const response = await fetch(`${this.baseURL}/invoices`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify(invoice)
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get invoice by ID
   */
  async getInvoice(id: string): Promise<ApiResponse<Invoice>> {
    try {
      const response = await fetch(`${this.baseURL}/invoices/${id}`, {
        method: 'GET',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Update invoice information
   */
  async updateInvoice(id: string, updates: Partial<Invoice>): Promise<ApiResponse<Invoice>> {
    try {
      const response = await fetch(`${this.baseURL}/invoices/${id}`, {
        method: 'PUT',
        headers: this.headers,
        body: JSON.stringify(updates)
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * List invoices with optional filtering
   */
  async listInvoices(params?: ListParams): Promise<ApiResponse<Invoice[]>> {
    try {
      const url = new URL(`${this.baseURL}/invoices`);
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) {
            url.searchParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Create a new payment
   */
  async createPayment(payment: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<Payment>> {
    try {
      const response = await fetch(`${this.baseURL}/payments`, {
        method: 'POST',
        headers: this.headers,
        body: JSON.stringify(payment)
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get payment by ID
   */
  async getPayment(id: string): Promise<ApiResponse<Payment>> {
    try {
      const response = await fetch(`${this.baseURL}/payments/${id}`, {
        method: 'GET',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Update payment information
   */
  async updatePayment(id: string, updates: Partial<Payment>): Promise<ApiResponse<Payment>> {
    try {
      const response = await fetch(`${this.baseURL}/payments/${id}`, {
        method: 'PUT',
        headers: this.headers,
        body: JSON.stringify(updates)
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * List payments with optional filtering
   */
  async listPayments(params?: ListParams): Promise<ApiResponse<Payment[]>> {
    try {
      const url = new URL(`${this.baseURL}/payments`);
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          if (value !== undefined) {
            url.searchParams.append(key, value.toString());
          }
        });
      }

      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get billing statistics
   */
  async getStatistics(): Promise<ApiResponse<any>> {
    try {
      const response = await fetch(`${this.baseURL}/statistics`, {
        method: 'GET',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Generate invoice PDF
   */
  async generateInvoicePDF(invoiceId: string): Promise<ApiResponse<any>> {
    try {
      const response = await fetch(`${this.baseURL}/invoices/${invoiceId}/pdf`, {
        method: 'GET',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Send invoice notification
   */
  async sendInvoiceNotification(invoiceId: string): Promise<ApiResponse<any>> {
    try {
      const response = await fetch(`${this.baseURL}/invoices/${invoiceId}/notify`, {
        method: 'POST',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get API health status
   */
  async getHealth(): Promise<ApiResponse<any>> {
    try {
      const response = await fetch(`${this.baseURL}/health`, {
        method: 'GET',
        headers: this.headers
      });

      const data = await response.json();
      return {
        status: response.status,
        data
      };
    } catch (error) {
      return {
        status: 500,
        data: null as any,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}