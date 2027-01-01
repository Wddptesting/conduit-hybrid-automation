import { test, expect, Page } from '@playwright/test';
import { AuthClient } from '../api/AuthClient';
import { ArticleClient } from '../api/ArticleClient';

test.describe('Master E2E Workflow - Golden Path', () => {
  let authClient: AuthClient;
  let articleClient: ArticleClient;
  let testUserEmail: string;
  let testUserPassword: string;
  let testUsername: string;
  let authToken: string;
  let createdArticle: any;

  test.beforeEach(async ({ page }) => {
    // Initialize API clients with local backend
    const localBaseURL = process.env.API_BASE_URL || 'http://localhost:3000';
    authClient = new AuthClient(localBaseURL);
    articleClient = new ArticleClient(localBaseURL);

    // Generate unique test user credentials
    const timestamp = Date.now();
    testUserEmail = `e2e-test-user-${timestamp}@example.com`;
    testUserPassword = 'TestPassword123!';
    testUsername = `e2eUser${timestamp}`;

    console.log(`🔐 Creating test user: ${testUsername} (${testUserEmail})`);
  });

  // Disabled: the test needs a Conduit frontend at http://localhost:3000, which is not in this repository.
  // Before re-enabling, add a working frontend and check the selectors against it.
  test.fixme('Complete E2E Workflow: Register → Login → Create Article → Verify → Delete', {
    annotation: {
      type: 'issue',
      description: 'no Conduit frontend at http://localhost:3000 in this repository'
    }
  }, async ({ page }) => {
    console.log('🚀 Starting Master E2E Workflow...');

    // Step 1: Register a brand new user via API
    console.log('📝 Step 1: Registering new user via API...');
    const registerData = {
      username: testUsername,
      email: testUserEmail,
      password: testUserPassword
    };

    try {
      const registerResponse = await authClient.register(registerData);
      authToken = registerResponse.user.token;
      console.log('✅ User registration successful via API');
      console.log(`👤 Registered user: ${registerResponse.user.username}`);
    } catch (error) {
      console.error('❌ User registration failed:', error);
      throw new Error('Failed to register test user');
    }

    // Step 2: Log in via the UI with these new credentials
    console.log('🌐 Step 2: Logging in via UI with new credentials...');
    await page.goto('http://localhost:3000/login');
    await page.waitForLoadState('networkidle');

    // Fill in login form
    await page.locator('input[type="email"]').fill(testUserEmail);
    await page.locator('input[type="password"]').fill(testUserPassword);
    await page.locator('button[type="submit"]').click();

    // Wait for successful login redirect
    await page.waitForURL('http://localhost:3000/');
    await page.waitForLoadState('networkidle');

    // Verify login was successful by checking for user-specific elements
    const usernameElement = page.locator(`text=${testUsername}`);
    await expect(usernameElement).toBeVisible({ timeout: 10000 });
    console.log('✅ UI login successful with new credentials');

    // Step 3: Create a new article with specific tags
    console.log('✍️ Step 3: Creating new article with specific tags...');
    
    // Navigate to new article page
    await page.goto('http://localhost:3000/editor');
    await page.waitForLoadState('networkidle');

    // Article content with specific tags
    const articleTitle = `E2E Test Article - ${Date.now()}`;
    const articleDescription = 'This is a test article created during the E2E workflow';
    const articleBody = 'This article demonstrates the complete end-to-end workflow including user registration, login, article creation, and deletion. All steps are automated and verified.';
    const articleTags = ['e2e-test', 'automation', 'golden-path', 'conduit'];

    // Fill in article form
    await page.locator('input[placeholder="Article Title"]').fill(articleTitle);
    await page.locator('input[placeholder="What\'s this article about?"]').fill(articleDescription);
    await page.locator('textarea[placeholder="Write your article (in markdown)"]').fill(articleBody);
    
    // Add tags
    for (const tag of articleTags) {
      await page.locator('input[placeholder="Enter tags"]').fill(tag);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500); // Small delay between tags
    }

    // Publish the article
    await page.locator('button[type="submit"]').click();

    // Wait for article creation and redirect to article page
    await page.waitForURL(/\/article\/.*/);
    await page.waitForLoadState('networkidle');

    // Verify article was created successfully
    const articleTitleElement = page.locator('h1');
    await expect(articleTitleElement).toBeVisible();
    const actualTitle = await articleTitleElement.textContent();
    expect(actualTitle).toBe(articleTitle);
    console.log('✅ Article created successfully via UI');
    console.log(`📄 Article title: "${articleTitle}"`);

    // Store article info for later deletion
    createdArticle = {
      title: articleTitle,
      slug: page.url().split('/').pop(),
      tags: articleTags
    };

    // Step 4: Verify the article appears in the 'Global Feed'
    console.log('🔍 Step 4: Verifying article appears in Global Feed...');
    
    // Navigate to home page (Global Feed)
    await page.goto('http://localhost:3000/');
    await page.waitForLoadState('networkidle');

    // Look for the article in the feed
    const articlePreview = page.locator(`.article-preview:has-text("${articleTitle}")`);
    await expect(articlePreview).toBeVisible({ timeout: 10000 });
    
    // Verify article details in the preview
    await expect(articlePreview.locator('h1')).toContainText(articleTitle);
    await expect(articlePreview.locator('.author')).toContainText(testUsername);
    console.log('✅ Article successfully appears in Global Feed');

    // Step 5: Delete the article and verify it's gone from the UI
    console.log('🗑️ Step 5: Deleting article and verifying removal...');
    
    // Navigate back to the article page
    await page.goto(`http://localhost:3000/article/${createdArticle.slug}`);
    await page.waitForLoadState('networkidle');

    // Find and click delete button
    const deleteButton = page.locator('button:has-text("Delete Article")');
    await expect(deleteButton).toBeVisible();
    await deleteButton.click();

    // Wait for redirect after deletion
    await page.waitForURL('http://localhost:3000/');
    await page.waitForLoadState('networkidle');

    // Verify article is no longer in the Global Feed
    const deletedArticlePreview = page.locator(`.article-preview:has-text("${articleTitle}")`);
    
    // Wait a moment for any potential UI updates
    await page.waitForTimeout(2000);
    
    // Verify the article is no longer visible
    const articleExists = await deletedArticlePreview.isVisible();
    expect(articleExists).toBe(false);
    console.log('✅ Article successfully deleted and removed from Global Feed');

    console.log('🎉 Master E2E Workflow completed successfully!');
    console.log('📋 Workflow Summary:');
    console.log('   ✅ User registration via API');
    console.log('   ✅ UI login with new credentials');
    console.log('   ✅ Article creation with specific tags');
    console.log('   ✅ Article verification in Global Feed');
    console.log('   ✅ Article deletion and UI verification');
  });

  test.afterEach(async () => {
    // Clean up: Delete the article via API if it still exists
    if (createdArticle && authToken) {
      try {
        await articleClient.deleteArticle(authToken, createdArticle.slug);
        console.log('🧹 Cleaned up test article via API');
      } catch (error) {
        console.log('⚠️  Could not clean up test article:', error);
      }
    }
  });

  test.setTimeout(60000); // Allow extra time for complete E2E workflow
});