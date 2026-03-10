#!/usr/bin/env node

const https = require('https');
const http = require('http');

async function seedDatabase() {
  console.log('🌱 Starting database seeding...');
  
  // Use local backend URL
  const baseURL = process.env.API_BASE_URL || 'http://localhost:3000';
  console.log(`Using API base URL: ${baseURL}`);
  
  try {
    // Create test user
    console.log('👤 Creating test user...');
    const testUser = {
      email: 'test@example.com',
      password: 'TestPassword123!',
      username: 'testuser'
    };
    
    // Try to login first, if it fails, register the user
    let token;
    try {
      const loginResponse = await makeRequest(`${baseURL}/api/users/login`, 'POST', { user: testUser });
      token = loginResponse.user.token;
      console.log('✅ User already exists, logged in successfully');
    } catch (error) {
      console.log('📝 User not found, creating new user...');
      const registerResponse = await makeRequest(`${baseURL}/api/users`, 'POST', { user: testUser });
      token = registerResponse.user.token;
      console.log('✅ User created successfully');
    }
    
    // Create 5 dummy articles
    console.log('📰 Creating 5 dummy articles...');
    
    const articles = [
      {
        title: 'Getting Started with Conduit',
        description: 'A beginner\'s guide to using the Conduit application',
        body: 'Conduit is a powerful platform for sharing your thoughts with the world. This article covers the basics of getting started, creating your first article, and connecting with other users.',
        tagList: ['getting-started', 'tutorial', 'conduit']
      },
      {
        title: 'Advanced Features of Conduit',
        description: 'Exploring the advanced capabilities of the Conduit platform',
        body: 'Once you\'re comfortable with the basics, Conduit offers many advanced features including real-time collaboration, advanced formatting options, and powerful analytics tools to help you grow your audience.',
        tagList: ['advanced', 'features', 'analytics']
      },
      {
        title: 'Best Practices for Content Creation',
        description: 'Tips and tricks for creating engaging content on Conduit',
        body: 'Creating compelling content is both an art and a science. This article covers proven strategies for writing engaging headlines, structuring your content effectively, and using multimedia to enhance your message.',
        tagList: ['content', 'writing', 'best-practices']
      },
      {
        title: 'Building Your Audience on Conduit',
        description: 'Strategies for growing your following and engagement',
        body: 'Building a loyal audience takes time and strategy. Learn how to use Conduit\'s social features, optimize your posting schedule, and engage with your readers to build a thriving community around your content.',
        tagList: ['audience', 'growth', 'community']
      },
      {
        title: 'Monetization Options on Conduit',
        description: 'How to turn your passion into profit on the Conduit platform',
        body: 'Conduit offers multiple ways to monetize your content, from premium subscriptions to sponsored content and affiliate marketing. This guide walks you through the different options and helps you choose the best approach for your content.',
        tagList: ['monetization', 'business', 'premium']
      }
    ];
    
    const createdArticles = [];
    
    for (let i = 0; i < articles.length; i++) {
      const articleData = {
        article: {
          ...articles[i],
          // Add some uniqueness to each article
          title: `${articles[i].title} - Part ${i + 1}`,
          description: `${articles[i].description} (Seed Data ${i + 1})`
        }
      };
      
      try {
        const result = await makeRequest(`${baseURL}/api/articles`, 'POST', articleData, token);
        createdArticles.push(result.article);
        console.log(`✅ Article "${result.article.title}" created successfully`);
      } catch (error) {
        console.error(`❌ Failed to create article "${articleData.article.title}":`, error.message);
      }
    }
    
    console.log('\n🎉 Seeding completed successfully!');
    console.log(`📊 Created ${createdArticles.length} articles`);
    console.log('\n📝 Test User Credentials:');
    console.log(`   Email: ${testUser.email}`);
    console.log(`   Password: ${testUser.password}`);
    console.log(`   Username: ${testUser.username}`);
    
    console.log('\n📚 Created Articles:');
    createdArticles.forEach((article, index) => {
      console.log(`   ${index + 1}. "${article.title}" (Slug: ${article.slug})`);
    });
    
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
}

function makeRequest(url, method, data, token = null) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const client = isHttps ? https : http;
    
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };
    
    if (token) {
      options.headers['Authorization'] = `Token ${token}`;
    }
    
    const req = client.request(options, (res) => {
      let body = '';
      
      res.on('data', (chunk) => {
        body += chunk;
      });
      
      res.on('end', () => {
        try {
          const response = JSON.parse(body);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(response);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${response.message || body}`));
          }
        } catch (e) {
          reject(new Error(`Failed to parse response: ${body}`));
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

// Run the seeding function
seedDatabase().catch(error => {
  console.error('❌ Unexpected error during seeding:', error);
  process.exit(1);
});