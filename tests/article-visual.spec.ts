import { test, expect, Page } from '@playwright/test';
import { testDataGenerator } from './test-utils';

let testArticle: any;
let authToken: string;
let testUserEmail: string;
let testUserPassword: string;

test.describe('Article Visual Regression Test', () => {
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

  // Disabled: the external site is no longer available, and the stored macOS snapshot shows
  // a Cloudflare "Error 1016" page instead of an article. Before re-enabling, point the test
  // at a working frontend, use fixed article data and create a new snapshot.
  test.fixme('should match visual snapshot of article page', {
    annotation: {
      type: 'issue',
      description: 'conduit.productionready.io is no longer available and the stored snapshot shows an error page'
    }
  }, async ({ page }: { page: Page }) => {
    // Set up authentication by injecting JWT token into LocalStorage
    await page.addInitScript((token: string) => {
      localStorage.setItem('jwt', token);
    }, authToken);

    // Navigate to the article URL using its slug
    const articleUrl = `https://conduit.productionready.io/article/${testArticle.slug}`;
    await page.goto(articleUrl);

    // Wait for the page to load completely
    await page.waitForLoadState('networkidle');

    // Take a screenshot of the entire page and compare with baseline
    await expect(page).toHaveScreenshot('article-page.png', {
      fullPage: true,
      animations: 'disabled',
      caret: 'hide',
      threshold: 0.5  // Allow 50% difference for anti-aliasing on M4 chip
    });

    console.log('✅ Article visual regression test passed');
  });

  test.setTimeout(30000); // Visual tests may need more time for screenshots
});