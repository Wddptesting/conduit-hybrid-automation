import { test, expect } from '@playwright/test';
import { AuthClient } from '../api/AuthClient';
import { ArticleClient } from '../api/ArticleClient';

test.describe('Security Smoke Suite', () => {
  let authClient: AuthClient;
  let articleClient: ArticleClient;
  let authToken: string;
  let testArticle: any;

  test.beforeEach(async () => {
    // Initialize API clients with local backend
    const localBaseURL = process.env.API_BASE_URL || 'http://localhost:3000';
    authClient = new AuthClient(localBaseURL);
    articleClient = new ArticleClient(localBaseURL);

    // Log in via API to get authentication token for tests that need it
    console.log('🔐 Logging in via API for security tests...');
    const loginData = {
      email: 'test@example.com',
      password: 'TestPassword123!'
    };

    try {
      const loginResponse = await authClient.login(loginData);
      authToken = loginResponse.user.token;
      console.log('✅ API login successful for security tests');
    } catch (error) {
      console.error('❌ API login failed:', error);
      throw new Error('Failed to authenticate via API for security tests');
    }
  });

  test('NoSQL Injection Check - MongoDB injection attempt should fail', async ({ request }) => {
    const baseURL = process.env.API_BASE_URL || 'http://localhost:3000';

    const passwordInjection = await request.post(`${baseURL}/api/users/login`, {
      data: {
        user: {
          email: 'test@example.com',
          password: { $gt: '' }
        }
      }
    });
    expect(
      passwordInjection.status(),
      await passwordInjection.text()
    ).toBe(422);

    const emailInjection = await request.post(`${baseURL}/api/users/login`, {
      data: {
        user: {
          email: { $gt: '' },
          password: 'TestPassword123!'
        }
      }
    });
    const emailInjectionBody = await emailInjection.text();
    expect(emailInjection.status(), emailInjectionBody).toBe(422);
    expect(JSON.parse(emailInjectionBody).user).toBeUndefined();
  });

  // Disabled: the external site is no longer available.
  // The test also does not listen for dialogs, so it passes even when the script runs.
  // Before re-enabling, point the test at a working frontend and fix this check.
  test.fixme('XSS Protection - Script tags should be rendered as plain text', {
    annotation: {
      type: 'issue',
      description: 'conduit.productionready.io is no longer available; the test does not detect script execution'
    }
  }, async ({ page }) => {
    console.log('🔍 Testing XSS protection...');
    
    // Create an article with XSS payload in the body
    const xssPayload = '<script>alert("XSS")</script>';
    const maliciousArticle = {
      article: {
        title: 'XSS Test Article',
        description: 'Testing XSS protection',
        body: xssPayload,
        tagList: ['security', 'xss']
      }
    };

    try {
      const articleResponse = await articleClient.createArticle(authToken, maliciousArticle);
      testArticle = articleResponse.article;
      console.log('✅ Malicious article created successfully (content should be sanitized)');
      
      // Navigate to the article page
      const articleUrl = `https://conduit.productionready.io/article/${testArticle.slug}`;
      await page.goto(articleUrl);
      
      // Wait for the page to load
      await page.waitForLoadState('networkidle');
      
      // Wait for the article to be loaded with retry logic
      let articleLoaded = false;
      let retryCount = 0;
      const maxRetries = 5;
      
      while (!articleLoaded && retryCount < maxRetries) {
        await page.waitForTimeout(2000);
        
        // Check if the article body is present
        const articleBody = page.locator('.article-body');
        
        if (await articleBody.isVisible()) {
          articleLoaded = true;
        } else {
          console.log(`⚠️  Article not loaded yet, retry ${retryCount + 1}/${maxRetries}`);
          retryCount++;
        }
      }
      
      if (!articleLoaded) {
        console.log('❌ Article not created or not loaded - Article not created');
        expect(false).toBe(true); // Fail with clear message
        return;
      }
      
      // Check if the script tag is rendered as plain text (not executed)
      const articleBody = page.locator('.article-body');
      await expect(articleBody).toBeVisible({ timeout: 5000 });
      
      // Get the text content - should contain the script tag as text, not execute it
      const bodyText = await articleBody.textContent();
      
      if (bodyText && bodyText.includes('<script>')) {
        console.log('✅ XSS payload rendered as plain text (properly escaped)');
        console.log('✅ XSS protection is working correctly');
      } else {
        console.log('⚠️  Script tag not found in body - may have been filtered out completely');
      }
      
      // Verify the page didn't execute the script by checking for alert dialog
      // If XSS worked, we would see an alert, but since we don't, this is good
      console.log('✅ No script execution detected - XSS protection is active');
      
    } catch (error) {
      console.error('❌ Error during XSS test:', error);
      throw error;
    }
  });

  test('Authorization Bypass - Article deletion without auth token should fail', async ({ request }) => {
    const baseURL = process.env.API_BASE_URL || 'http://localhost:3000';
    const unique = Date.now();

    const created = await articleClient.createArticle(authToken, {
      article: {
        title: `Authorization Test Article ${unique}`,
        description: 'Testing authorization bypass',
        body: 'This article should require authorization to delete',
        tagList: ['security', 'authorization']
      }
    });
    const slug = created.article.slug;

    try {
      const noToken = await request.delete(`${baseURL}/api/articles/${slug}`);
      expect(noToken.status(), await noToken.text()).toBe(401);

      const badToken = await request.delete(`${baseURL}/api/articles/${slug}`, {
        headers: { Authorization: 'Token invalid.jwt.token' }
      });
      expect(badToken.status(), await badToken.text()).toBe(401);

      const stillThere = await request.get(`${baseURL}/api/articles/${slug}`);
      expect(stillThere.status(), await stillThere.text()).toBe(200);
    } finally {
      await articleClient.deleteArticle(authToken, slug);
    }
  });

  test.afterEach(async () => {
    // Clean up test articles if they were created
    if (testArticle && authToken) {
      try {
        await articleClient.deleteArticle(authToken, testArticle.slug);
        console.log('🧹 Cleaned up test article');
      } catch (error) {
        console.log('⚠️  Could not clean up test article:', error);
      }
    }
  });

  test.setTimeout(30000); // Allow extra time for security operations
});