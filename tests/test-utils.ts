import { faker } from '@faker-js/faker';
import { ArticleClient, AuthClient } from '../api';
import { CreateArticleRequest } from '../models/Article';

export class TestDataGenerator {
  private articleClient: ArticleClient;
  private authClient: AuthClient;

  constructor() {
    this.articleClient = new ArticleClient();
    this.authClient = new AuthClient();
  }

  /**
   * Generate random article data for testing
   * @returns Random article data
   */
  generateArticleData(): CreateArticleRequest {
    return {
      article: {
        title: faker.lorem.sentence({ min: 3, max: 5 }),
        description: faker.lorem.sentence({ min: 5, max: 10 }),
        body: faker.lorem.paragraphs(3, '\n\n'),
        tagList: [
          faker.lorem.word(),
          faker.lorem.word(),
          faker.lorem.word()
        ]
      }
    };
  }

  /**
   * Create a test article via API for hybrid testing
   * @param email User email
   * @param password User password
   * @param customData Optional custom article data (will use random data if not provided)
   * @returns Created article with authentication token
   */
  async createTestArticle(
    email: string,
    password: string,
    customData?: CreateArticleRequest
  ): Promise<{ article: any; token: string }> {
    const articleData = customData || this.generateArticleData();
    
    return await this.articleClient.createTestArticle(email, password, articleData);
  }

  /**
   * Clean up test article after testing
   * @param token JWT token for authentication
   * @param slug Article slug to delete
   */
  async cleanupTestArticle(token: string, slug: string): Promise<void> {
    await this.articleClient.deleteArticle(token, slug);
  }

  /**
   * Ensure test user exists by trying to login, and if it fails, register the user
   * @param email User email
   * @param password User password
   * @param username Optional username (if not provided, will be generated from email)
   * @returns Promise with JWT token string
   */
  async ensureTestUserExists(email: string, password: string, username?: string): Promise<string> {
    return await this.authClient.getJWTToken(email, password);
  }

  /**
   * Generate random test user credentials
   * @returns Random user credentials
   */
  generateTestUser(): { email: string; password: string; username: string } {
    return this.authClient.generateTestUser();
  }
}

export const testDataGenerator = new TestDataGenerator();
