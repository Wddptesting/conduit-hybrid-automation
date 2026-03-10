/**
 * Environment Configuration for Multi-App Professional Engine
 * 
 * This configuration defines different application environments
 * that the test suite can switch between dynamically.
 */

export interface AppEnvironment {
  name: string;
  baseURL: string;
  apiBaseURL: string;
  port?: number;
  description: string;
  endpoints: {
    articles?: string;
    products?: string;
    auth?: string;
    users?: string;
    invoices?: string;
    customers?: string;
    payments?: string;
  };
}

export const APP_ENVIRONMENTS: Record<string, AppEnvironment> = {
  conduit: {
    name: 'conduit',
    baseURL: 'http://localhost:3000',
    apiBaseURL: 'http://localhost:3000/api',
    port: 3000,
    description: 'Conduit Blogging Platform (Local Development)',
    endpoints: {
      articles: '/articles',
      auth: '/users/login',
      users: '/users'
    }
  },
  fakeStore: {
    name: 'fakeStore',
    baseURL: 'https://fakestoreapi.com',
    apiBaseURL: 'https://fakestoreapi.com',
    description: 'FakeStore API (External Demo API)',
    endpoints: {
      products: '/products',
      auth: '/auth/login',
      users: '/users'
    }
  },
  billing: {
    name: 'billing',
    baseURL: 'https://script.googleusercontent.com/macros/echo?user_content_key=',
    apiBaseURL: 'https://script.googleusercontent.com/macros/echo?user_content_key=',
    description: 'Billing System (Google Apps Script)',
    endpoints: {
      invoices: '/invoices',
      customers: '/customers',
      payments: '/payments'
    }
  }
};

/**
 * Get the current environment configuration
 * @param envName Environment name (conduit, fakeStore, etc.)
 * @returns AppEnvironment configuration
 */
export function getEnvironment(envName: string): AppEnvironment {
  const env = APP_ENVIRONMENTS[envName];
  if (!env) {
    throw new Error(`Unknown environment: ${envName}. Available: ${Object.keys(APP_ENVIRONMENTS).join(', ')}`);
  }
  return env;
}

/**
 * Get the current active environment from environment variable
 * @returns AppEnvironment configuration for the active environment
 */
export function getCurrentEnvironment(): AppEnvironment {
  const envName = process.env.APP_ENV || 'conduit';
  return getEnvironment(envName);
}

/**
 * Check if the current environment is the specified one
 * @param envName Environment name to check
 * @returns boolean
 */
export function isEnvironment(envName: string): boolean {
  const currentEnv = process.env.APP_ENV || 'conduit';
  return currentEnv === envName;
}

/**
 * Get all available environment names
 * @returns Array of environment names
 */
export function getAvailableEnvironments(): string[] {
  return Object.keys(APP_ENVIRONMENTS);
}