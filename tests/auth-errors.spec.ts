import { test, expect, Page } from '@playwright/test';

test.describe('Authentication Error Handling', () => {
  // Disabled: the external site is no longer available.
  // Before re-enabling, point the test at a working frontend.
  test.fixme('should display error message for invalid login credentials', {
    annotation: {
      type: 'issue',
      description: 'conduit.productionready.io is no longer available'
    }
  }, async ({ page }: { page: Page }) => {
    // Navigate to the login page
    await page.goto('https://conduit.productionready.io/login');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Check for Error 1016 (backend unreachable)
    const pageContent = await page.textContent('body');
    if (pageContent && pageContent.includes('Error 1016')) {
      console.log('⚠️  Backend is unreachable (Error 1016 detected)');
      console.log('💡 This indicates the backend service is not available');
      expect(false).toBe(true); // Fail the test with clear message
      return;
    }
    
    // Verify we're on the login page
    await expect(page.locator('h1')).toContainText('Sign in');
    
    // Try to login with invalid credentials
    const invalidEmail = 'invalid@example.com';
    const invalidPassword = 'wrongpassword123';
    
    // Fill in the login form with invalid credentials
    await page.locator('input[type="email"]').fill(invalidEmail);
    await page.locator('input[type="password"]').fill(invalidPassword);
    
    // Submit the form
    await page.locator('button[type="submit"]').click();
    
    // Wait for response with retry logic
    let errorDisplayed = false;
    let retryCount = 0;
    const maxRetries = 3;
    
    while (!errorDisplayed && retryCount < maxRetries) {
      await page.waitForTimeout(2000);
      
      // Check for error message
      const errorMessage = page.locator('.error-messages');
      
      if (await errorMessage.isVisible()) {
        await expect(errorMessage).toBeVisible({ timeout: 5000 });
        await expect(errorMessage).toContainText('email or password is invalid');
        console.log('✅ Invalid login credentials properly rejected with error message');
        errorDisplayed = true;
      }
      
      retryCount++;
    }
    
    if (!errorDisplayed) {
      console.log('⚠️  Unexpected behavior - login might have succeeded or backend is slow');
      expect(false).toBe(true); // This should fail the test
    }
  });

  // Disabled: the external site is no longer available.
  // The test also checks only that the inputs are visible, not that validation works.
  // Before re-enabling, point the test at a working frontend and fix this check.
  test.fixme('should display error message for empty login form', {
    annotation: {
      type: 'issue',
      description: 'conduit.productionready.io is no longer available; the test does not check any validation'
    }
  }, async ({ page }: { page: Page }) => {
    // Navigate to the login page
    await page.goto('https://conduit.productionready.io/login');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Try to submit empty form
    await page.locator('button[type="submit"]').click();
    
    // Wait for validation
    await page.waitForTimeout(1000);
    
    // Check for validation errors
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    
    // Verify inputs show validation state (if applicable)
    await expect(emailInput).toBeVisible();
    await expect(passwordInput).toBeVisible();
    
    console.log('✅ Empty login form validation handled appropriately');
  });

  // Disabled: the external site is no longer available.
  // The test also passes without any error message if the email input stays visible.
  // Before re-enabling, point the test at a working frontend and fix this check.
  test.fixme('should display error message for malformed email', {
    annotation: {
      type: 'issue',
      description: 'conduit.productionready.io is no longer available; the test passes whenever the email input stays visible'
    }
  }, async ({ page }: { page: Page }) => {
    // Navigate to the login page
    await page.goto('https://conduit.productionready.io/login');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Try to login with malformed email
    await page.locator('input[type="email"]').fill('invalid-email-format');
    await page.locator('input[type="password"]').fill('TestPassword123!');
    
    // Submit the form
    await page.locator('button[type="submit"]').click();
    
    // Wait for response
    await page.waitForTimeout(2000);
    
    // Check if form validation prevents submission or shows error
    const errorMessage = page.locator('.error-messages');
    
    // Either validation should prevent submission or server should reject
    if (await errorMessage.isVisible()) {
      await expect(errorMessage).toContainText(/email or password is invalid|invalid/i);
      console.log('✅ Malformed email properly rejected with error message');
    } else {
      // Check if form is still visible (validation prevented submission)
      const emailInput = page.locator('input[type="email"]');
      await expect(emailInput).toBeVisible();
      console.log('✅ Malformed email validation handled by client-side validation');
    }
  });

  // Disabled: the external site is no longer available.
  // The test also passes when the page displays no error at all.
  // Before re-enabling, point the test at a working frontend and fix this check.
  test.fixme('should handle network errors gracefully during login', {
    annotation: {
      type: 'issue',
      description: 'conduit.productionready.io is no longer available; the test passes when no error is displayed'
    }
  }, async ({ page }: { page: Page }) => {
    // Navigate to the login page
    await page.goto('https://conduit.productionready.io/login');
    
    // Wait for the page to load
    await page.waitForLoadState('networkidle');
    
    // Fill in valid-looking credentials
    await page.locator('input[type="email"]').fill('test@example.com');
    await page.locator('input[type="password"]').fill('TestPassword123!');
    
    // Intercept network requests to simulate server error
    await page.route('**/api/users/login', route => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error' })
      });
    });
    
    // Submit the form
    await page.locator('button[type="submit"]').click();
    
    // Wait for error handling
    await page.waitForTimeout(3000);
    
    // Check for error display
    const errorMessage = page.locator('.error-messages');
    if (await errorMessage.isVisible()) {
      await expect(errorMessage).toBeVisible();
      console.log('✅ Network error during login handled gracefully');
    } else {
      // Check if loading state is handled
      const loadingIndicator = page.locator('.loading');
      if (await loadingIndicator.isVisible()) {
        await expect(loadingIndicator).toBeVisible();
        console.log('✅ Network error handled with loading state management');
      }
    }
  });

  test.setTimeout(30000); // Allow extra time for network operations
});