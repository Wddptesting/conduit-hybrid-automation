import { defineConfig, devices } from '@playwright/test';
import { getCurrentEnvironment } from './tests/config/environment.config';

/**
 * Multi-App Professional Engine Configuration
 * 
 * This configuration supports dynamic environment switching between
 * different applications (Conduit, FakeStore, etc.) based on the APP_ENV
 * environment variable.
 */

const currentEnvironment = getCurrentEnvironment();

console.log(`🚀 Running tests for environment: ${currentEnvironment.name}`);
console.log(`📍 Base URL: ${currentEnvironment.baseURL}`);
console.log(`🔧 API Base URL: ${currentEnvironment.apiBaseURL}`);

export default defineConfig({
  testDir: './tests',
  outputDir: './test-output', // Use different directory to avoid permission issues
  timeout: 60000, // Global timeout for each test (increased to 60 seconds)
  retries: 2, // Retry failed tests up to 2 times for network stability
  workers: 1, // CI tests share one database; articles created in parallel make the UI vs API comparison flaky
  globalSetup: require.resolve('./tests/global-setup.ts'),
  use: {
    baseURL: currentEnvironment.baseURL, // Dynamic baseURL based on environment
    headless: true, // Run in headless mode for speed
    viewport: { width: 1280, height: 720 },
    ignoreHTTPSErrors: true,
    video: 'off', // Disable video recording for speed
    screenshot: 'only-on-failure',
    trace: 'on-first-retry', // Enable tracing for debugging on first retry
    
    // Add environment information to test context
    contextOptions: {
      extraHTTPHeaders: {
        'X-Test-Environment': currentEnvironment.name,
        'X-Test-API-Base': currentEnvironment.apiBaseURL,
      }
    }
  },
  projects: [
    {
      name: 'chromium',
      use: { 
        ...devices['Desktop Chrome'],
        launchOptions: {
          args: [
            '--disable-web-security',
            '--disable-features=VizDisplayCompositor',
            '--disable-dev-shm-usage',
            '--no-sandbox'
          ]
        }
      },
    },
  ],
});
