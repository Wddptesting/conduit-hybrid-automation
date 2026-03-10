import { FullConfig } from '@playwright/test';
import { execSync } from 'child_process';
import { isEnvironment } from './config/environment.config';

async function globalSetup(config: FullConfig) {
  console.log('🚀 Starting global setup...');
  
  // Only seed database for Conduit environment
  if (isEnvironment('conduit')) {
    console.log('🌱 Seeding database with test articles...');
    
    try {
      // Run the seed script directly
      execSync('npm run seed', { stdio: 'inherit' });
      console.log('✅ Database seeded successfully');
    } catch (error) {
      console.error('❌ Failed to seed database:', error);
      // Don't throw error to allow tests to continue, but log the issue
    }
  } else {
    console.log(`🌍 Skipping database seeding for environment: ${process.env.APP_ENV || 'conduit'}`);
    console.log('📦 Using external API (no seeding required)');
  }
  
  console.log('🌍 Global setup complete');
}

export default globalSetup;
