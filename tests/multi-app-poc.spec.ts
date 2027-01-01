import { test, expect } from '@playwright/test';
import { getCurrentEnvironment, isEnvironment } from './config/environment.config';
import * as fs from 'fs';
import * as path from 'path';

/**
 * FakeStore API check
 * 
 * Runs only with APP_ENV=fakeStore, because it calls the external site fakestoreapi.com.
 * With any other environment it is skipped. CI does not run it.
 */

test.describe('FakeStore API', () => {
  let productSchema: any;

  test.beforeAll(() => {
    // Load product schema for FakeStore API
    const schemaPath = path.join(__dirname, 'schemas/product-schema.json');
    try {
      const schemaContent = fs.readFileSync(schemaPath, 'utf8');
      productSchema = JSON.parse(schemaContent);
    } catch (error) {
      throw new Error(`Failed to load product schema: ${error}`);
    }
  });

  test('should return only valid products', async ({ request }) => {
    test.skip(!isEnvironment('fakeStore'), 'Needs APP_ENV=fakeStore: it calls an external API');

    const response = await request.get(`${getCurrentEnvironment().apiBaseURL}/products`);
    expect(response.status()).toBe(200);

    const products = await response.json();
    expect(Array.isArray(products)).toBe(true);
    expect(products.length).toBeGreaterThan(0);

    products.forEach((product: any, index: number) => {
      validateProductSchema(product, `product ${index + 1} of ${products.length}`);
    });

    console.log(`✅ All ${products.length} FakeStore products passed validation`);
  });

  function validateProductSchema(product: any, context: string) {
    const validationContext = context ? ` (${context})` : '';
    
    try {
      // Validate required fields
      const requiredFields = ['id', 'title', 'price', 'description', 'category', 'image', 'rating'];
      
      for (const field of requiredFields) {
        if (!product.hasOwnProperty(field)) {
          throw new Error(`Product missing required field: ${field}${validationContext}`);
        }
      }

      // Validate field types and constraints
      if (typeof product.id !== 'number' || product.id < 1) {
        throw new Error(`Product id must be a positive number, got ${product.id}${validationContext}`);
      }
      
      if (typeof product.title !== 'string' || product.title.length === 0 || product.title.length > 200) {
        throw new Error(`Product title must be a string between 1-200 characters, got length ${product.title.length}${validationContext}`);
      }
      
      if (typeof product.price !== 'number' || product.price < 0) {
        throw new Error(`Product price must be a non-negative number, got ${product.price}${validationContext}`);
      }
      
      if (typeof product.description !== 'string' || product.description.length === 0) {
        throw new Error(`Product description must be a non-empty string${validationContext}`);
      }
      
      if (typeof product.category !== 'string' || product.category.length === 0 || product.category.length > 100) {
        throw new Error(`Product category must be a string between 1-100 characters, got length ${product.category.length}${validationContext}`);
      }
      
      if (typeof product.image !== 'string' || !/^https?:\/\//.test(product.image)) {
        throw new Error(`Product image must be a valid URL, got "${product.image}"${validationContext}`);
      }
      
      if (!product.rating || typeof product.rating !== 'object') {
        throw new Error(`Product rating must be an object${validationContext}`);
      }
      
      if (typeof product.rating.rate !== 'number' || product.rating.rate < 0 || product.rating.rate > 5) {
        throw new Error(`Product rating.rate must be between 0-5, got ${product.rating.rate}${validationContext}`);
      }
      
      if (typeof product.rating.count !== 'number' || product.rating.count < 0) {
        throw new Error(`Product rating.count must be a non-negative number, got ${product.rating.count}${validationContext}`);
      }

      // Check for additional properties (no extra fields allowed)
      const allowedFields = Object.keys(productSchema.properties);
      for (const field of Object.keys(product)) {
        if (!allowedFields.includes(field)) {
          throw new Error(`Product has unexpected field: ${field}${validationContext}`);
        }
      }
    } catch (error: any) {
      console.error(`❌ Product schema validation failed${validationContext}:`, error.message);
      throw new Error(`Product schema validation failed${validationContext}: ${error.message}`);
    }
  }
});

/**
 * Test to demonstrate environment switching capabilities
 */
test.describe('Environment Switching Demo', () => {
  test('should show available environments', () => {
    const currentEnv = getCurrentEnvironment();
    const availableEnvs = Object.keys(require('./config/environment.config').APP_ENVIRONMENTS);
    
    console.log('🌍 Available environments:', availableEnvs);
    console.log('🎯 Current environment:', currentEnv.name);
    console.log('📍 Current base URL:', currentEnv.baseURL);
    
    expect(availableEnvs.length).toBeGreaterThan(0);
    expect(availableEnvs).toContain(currentEnv.name);
  });

  test('should validate environment configuration', () => {
    const currentEnv = getCurrentEnvironment();
    
    // Validate environment structure
    expect(currentEnv).toHaveProperty('name');
    expect(currentEnv).toHaveProperty('baseURL');
    expect(currentEnv).toHaveProperty('apiBaseURL');
    expect(currentEnv).toHaveProperty('description');
    expect(currentEnv).toHaveProperty('endpoints');
    
    // Validate required properties
    expect(typeof currentEnv.name).toBe('string');
    expect(typeof currentEnv.baseURL).toBe('string');
    expect(typeof currentEnv.apiBaseURL).toBe('string');
    expect(typeof currentEnv.description).toBe('string');
    expect(typeof currentEnv.endpoints).toBe('object');
    
    console.log('✅ Environment configuration validation passed');
  });
});