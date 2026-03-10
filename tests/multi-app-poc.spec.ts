import { test, expect } from '@playwright/test';
import { getCurrentEnvironment, isEnvironment } from './config/environment.config';
import { ArticleSchemaValidator } from './utils/schema-validator';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Multi-App Professional Engine - A/B Demo Test
 * 
 * This test demonstrates the engine's ability to switch between different
 * applications (Conduit and FakeStore) dynamically based on environment configuration.
 */

test.describe('Multi-App Professional Engine - A/B Demo', () => {
  let articleSchemaValidator: ArticleSchemaValidator;
  let productSchema: any;

  test.beforeAll(() => {
    // Initialize schema validator
    articleSchemaValidator = new ArticleSchemaValidator();
    
    // Load product schema for FakeStore API
    const schemaPath = path.join(__dirname, 'schemas/product-schema.json');
    try {
      const schemaContent = fs.readFileSync(schemaPath, 'utf8');
      productSchema = JSON.parse(schemaContent);
    } catch (error) {
      throw new Error(`Failed to load product schema: ${error}`);
    }
  });

  test('should run environment-specific tests based on APP_ENV', async ({ page }) => {
    const currentEnv = getCurrentEnvironment();
    
    console.log(`🎯 Running A/B test for environment: ${currentEnv.name}`);
    console.log(`📍 Environment description: ${currentEnv.description}`);
    console.log(`🌐 Base URL: ${currentEnv.baseURL}`);
    console.log(`🔧 API Base URL: ${currentEnv.apiBaseURL}`);

    if (isEnvironment('fakeStore')) {
      console.log('🛍️  Running FakeStore API test...');
      await runFakeStoreTest(page);
    } else if (isEnvironment('conduit')) {
      console.log('📝 Running Conduit health check...');
      await runConduitHealthCheck(page);
    } else {
      throw new Error(`Unsupported environment: ${currentEnv.name}`);
    }
  });

  async function runFakeStoreTest(page: any) {
    console.log('🛍️  FakeStore API Test - Fetching products...');
    
    try {
      // Fetch products from FakeStore API
      const response = await page.request.get(`${getCurrentEnvironment().apiBaseURL}/products`);
      
      if (!response.ok()) {
        throw new Error(`Failed to fetch products: ${response.status()}`);
      }
      
      const products = await response.json();
      console.log(`📦 Retrieved ${products.length} products from FakeStore API`);
      
      // Validate response structure
      expect(Array.isArray(products)).toBe(true);
      expect(products.length).toBeGreaterThan(0);
      
      // Validate first product against schema
      const firstProduct = products[0];
      console.log(`🔍 Validating first product: "${firstProduct.title}"`);
      
      // Custom validation for product schema
      validateProductSchema(firstProduct, 'FakeStore API Response');
      
      // Additional business logic validation
      expect(firstProduct.id).toBeGreaterThan(0);
      expect(firstProduct.price).toBeGreaterThanOrEqual(0);
      expect(firstProduct.title.length).toBeGreaterThan(0);
      expect(firstProduct.description.length).toBeGreaterThan(0);
      expect(firstProduct.category.length).toBeGreaterThan(0);
      expect(firstProduct.image).toMatch(/^https?:\/\//);
      
      // Validate rating structure
      expect(firstProduct.rating).toBeDefined();
      expect(firstProduct.rating.rate).toBeGreaterThanOrEqual(0);
      expect(firstProduct.rating.rate).toBeLessThanOrEqual(5);
      expect(firstProduct.rating.count).toBeGreaterThanOrEqual(0);
      
      console.log(`✅ FakeStore API validation passed for product: "${firstProduct.title}"`);
      console.log(`💰 Price: $${firstProduct.price}, Category: ${firstProduct.category}`);
      console.log(`⭐ Rating: ${firstProduct.rating.rate}/5 (${firstProduct.rating.count} reviews)`);
      
    } catch (error) {
      console.error('❌ FakeStore API test failed:', error);
      throw error;
    }
  }

  async function runConduitHealthCheck(page: any) {
    console.log('📝 Conduit Health Check - Testing basic functionality...');
    
    try {
      // Navigate to Conduit home page
      await page.goto(getCurrentEnvironment().baseURL);
      await page.waitForLoadState('networkidle');
      
      // Check if page loads successfully
      const pageTitle = await page.title();
      console.log(`🏠 Conduit page title: ${pageTitle}`);
      
      // Basic health check - look for expected elements
      const hasHeader = await page.locator('h1, .logo, nav').count() > 0;
      expect(hasHeader).toBe(true);
      
      // Check if API is accessible
      const apiResponse = await page.request.get(`${getCurrentEnvironment().apiBaseURL}/articles`);
      expect(apiResponse.ok()).toBe(true);
      
      const articlesData = await apiResponse.json();
      expect(Array.isArray(articlesData.articles)).toBe(true);
      
      console.log(`✅ Conduit health check passed`);
      console.log(`📄 Found ${articlesData.articles.length} articles via API`);
      console.log(`🔗 API endpoint accessible: ${getCurrentEnvironment().apiBaseURL}/articles`);
      
    } catch (error) {
      console.error('❌ Conduit health check failed:', error);
      throw error;
    }
  }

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

      console.log(`✅ Product schema validation passed${validationContext}`);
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