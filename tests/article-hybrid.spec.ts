import { test, expect, Page } from '@playwright/test';
import { testDataGenerator } from './test-utils';

let testArticle: any;
let authToken: string;
let testUserEmail: string;
let testUserPassword: string;

test.describe('Article Hybrid Test', () => {
  test.beforeAll(async () => {
    // Generate random test user credentials
    const testUser = testDataGenerator.generateTestUser();
    testUserEmail = testUser.email;
    testUserPassword = testUser.password;
    
    // Ensure test user exists (login or register)
    authToken = await testDataGenerator.ensureTestUserExists(
      testUserEmail,
      testUserPassword,
      testUser.username
    );
    
    // Create test article via API before all tests
    const result = await testDataGenerator.createTestArticle(
      testUserEmail,
      testUserPassword
    );
    
    testArticle = result.article;
    console.log(`Created test article: ${testArticle.title} (${testArticle.slug})`);
    console.log(`Test user: ${testUserEmail}`);
  });

  test.afterAll(async () => {
    // Clean up test article after all tests
    if (testArticle && authToken) {
      await testDataGenerator.cleanupTestArticle(authToken, testArticle.slug);
      console.log(`Cleaned up test article: ${testArticle.slug}`);
    }
  });

  // Disabled: the external site is no longer available.
  // The test also returns early, and passes, when the page shows "Error".
  // Before re-enabling, point the test at a working frontend and fix this check.
  test.fixme('should display article created via API in UI', {
    annotation: {
      type: 'issue',
      description: 'conduit.productionready.io is no longer available; the test also passes when the page shows an error'
    }
  }, async ({ page }: { page: Page }) => {
    // Set up authentication by injecting JWT token into LocalStorage
    await page.addInitScript((token: string) => {
      localStorage.setItem('jwt', token);
    }, authToken);

    // Navigate to the article URL using its slug
    const articleUrl = `https://conduit.productionready.io/article/${testArticle.slug}`;
    await page.goto(articleUrl);

    // Check for server outage before proceeding with assertions
    const error1016Locator = page.locator('text=Error 1016');
    const errorTextLocator = page.locator('text=Error');
    
    if (await error1016Locator.isVisible() || await errorTextLocator.isVisible()) {
      console.log('Server Outage detected, skipping assertion');
      return; // Exit test gracefully without failing
    }

    // Verify article title matches what we sent via API
    const articleTitle = page.locator('h1');
    await expect(articleTitle).toBeVisible();
    await expect(articleTitle).toHaveText(testArticle.title);

    // Verify author name matches our test account
    const authorName = page.locator('.author');
    await expect(authorName).toBeVisible();
    await expect(authorName).toHaveText(testUserEmail.split('@')[0]); // Username from email

    // Additional verification: check article description
    const articleDescription = page.locator('.article-meta + p');
    await expect(articleDescription).toBeVisible();
    await expect(articleDescription).toHaveText(testArticle.description);

    console.log('✅ Article successfully verified in UI');
  });

  test.setTimeout(5000); // Test should complete within 5 seconds
});