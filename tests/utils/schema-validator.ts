import * as fs from 'fs';
import * as path from 'path';

/**
 * Article Schema Validator
 * Validates API responses against the Article JSON schema
 */
export class ArticleSchemaValidator {
  private articleSchema: any;

  constructor() {
    // Load the article schema
    const schemaPath = path.join(__dirname, '../schemas/article-schema.json');
    try {
      const schemaContent = fs.readFileSync(schemaPath, 'utf8');
      this.articleSchema = JSON.parse(schemaContent);
    } catch (error) {
      throw new Error(`Failed to load article schema: ${error}`);
    }
  }

  /**
   * Validate a single article object against the schema
   * @param article The article object to validate
   * @param context Optional context for better error messages
   */
  validateArticle(article: any, context?: string): void {
    const validationContext = context ? ` (${context})` : '';
    
    try {
      this.validateArticleStructure(article);
      this.validateArticleFields(article);
      console.log(`✅ Article schema validation passed${validationContext}`);
    } catch (error: any) {
      console.error(`❌ Article schema validation failed${validationContext}:`, error.message);
      throw new Error(`Article schema validation failed${validationContext}: ${error.message}`);
    }
  }

  /**
   * Validate an array of articles against the schema
   * @param articles Array of article objects to validate
   * @param context Optional context for better error messages
   */
  validateArticles(articles: any[], context?: string): void {
    const validationContext = context ? ` (${context})` : '';
    
    if (!Array.isArray(articles)) {
      throw new Error(`Expected array of articles, got ${typeof articles}${validationContext}`);
    }

    console.log(`🔍 Validating ${articles.length} articles against schema${validationContext}...`);
    
    articles.forEach((article, index) => {
      const articleContext = `Article ${index + 1}${validationContext}`;
      this.validateArticle(article, articleContext);
    });

    console.log(`✅ All ${articles.length} articles passed schema validation${validationContext}`);
  }

  /**
   * Validate article response structure (with articlesCount)
   * @param response The API response object
   * @param context Optional context for better error messages
   */
  validateArticleResponse(response: any, context?: string): void {
    const validationContext = context ? ` (${context})` : '';
    
    try {
      // Validate response structure
      if (!response || typeof response !== 'object') {
        throw new Error('Response must be an object');
      }
      
      if (!response.hasOwnProperty('articles')) {
        throw new Error('Response must have "articles" property');
      }
      
      if (!response.hasOwnProperty('articlesCount')) {
        throw new Error('Response must have "articlesCount" property');
      }
      
      if (typeof response.articlesCount !== 'number') {
        throw new Error('articlesCount must be a number');
      }
      
      if (!Array.isArray(response.articles)) {
        throw new Error('articles must be an array');
      }
      
      if (response.articles.length !== response.articlesCount) {
        throw new Error(`articles array length (${response.articles.length}) must match articlesCount (${response.articlesCount})`);
      }

      console.log(`🔍 Validating article response structure${validationContext}...`);
      this.validateArticles(response.articles, `Response${validationContext}`);
      console.log(`✅ Article response validation passed${validationContext}`);
    } catch (error: any) {
      console.error(`❌ Article response validation failed${validationContext}:`, error.message);
      throw new Error(`Article response validation failed${validationContext}: ${error.message}`);
    }
  }

  /**
   * Validate specific article fields and their types
   * @param article The article object to validate
   * @param context Optional context for better error messages
   */
  validateArticleFields(article: any, context?: string): void {
    const validationContext = context ? ` (${context})` : '';
    
    try {
      // Validate required string fields
      this.validateStringField(article.slug, 'slug', validationContext);
      this.validateStringField(article.title, 'title', validationContext);
      this.validateStringField(article.description, 'description', validationContext);
      this.validateStringField(article.body, 'body', validationContext);

      // Validate slug format (should be URL-friendly)
      if (!/^[a-z0-9-]+$/.test(article.slug)) {
        throw new Error(`Slug "${article.slug}" must contain only lowercase letters, numbers, and hyphens${validationContext}`);
      }

      // Validate string lengths
      if (article.title.length === 0 || article.title.length > 200) {
        throw new Error(`Title length must be between 1 and 200 characters, got ${article.title.length}${validationContext}`);
      }
      
      if (article.description.length === 0 || article.description.length > 500) {
        throw new Error(`Description length must be between 1 and 500 characters, got ${article.description.length}${validationContext}`);
      }
      
      if (article.body.length === 0) {
        throw new Error(`Body must not be empty${validationContext}`);
      }

      // Validate arrays
      if (!Array.isArray(article.tagList)) {
        throw new Error(`tagList must be an array, got ${typeof article.tagList}${validationContext}`);
      }
      
      article.tagList.forEach((tag: string, index: number) => {
        if (typeof tag !== 'string') {
          throw new Error(`Tag at index ${index} must be a string, got ${typeof tag}${validationContext}`);
        }
        if (tag.length === 0 || tag.length > 50) {
          throw new Error(`Tag "${tag}" length must be between 1 and 50 characters${validationContext}`);
        }
      });

      // Validate timestamps
      this.validateTimestamp(article.createdAt, 'createdAt', validationContext);
      this.validateTimestamp(article.updatedAt, 'updatedAt', validationContext);

      // Validate booleans
      if (typeof article.favorited !== 'boolean') {
        throw new Error(`favorited must be a boolean, got ${typeof article.favorited}${validationContext}`);
      }

      // Validate numbers
      if (typeof article.favoritesCount !== 'number' || article.favoritesCount < 0) {
        throw new Error(`favoritesCount must be a non-negative number, got ${article.favoritesCount}${validationContext}`);
      }

      // Validate author object
      if (!article.author || typeof article.author !== 'object') {
        throw new Error(`author must be an object, got ${typeof article.author}${validationContext}`);
      }
      
      this.validateStringField(article.author.username, 'author.username', validationContext);
      if (article.author.username.length === 0 || article.author.username.length > 100) {
        throw new Error(`Author username length must be between 1 and 100 characters, got ${article.author.username.length}${validationContext}`);
      }
      
      if (typeof article.author.bio !== 'string') {
        throw new Error(`author.bio must be a string, got ${typeof article.author.bio}${validationContext}`);
      }
      
      if (article.author.bio.length > 1000) {
        throw new Error(`Author bio length must be less than or equal to 1000 characters, got ${article.author.bio.length}${validationContext}`);
      }
      
      if (typeof article.author.image !== 'string') {
        throw new Error(`author.image must be a string, got ${typeof article.author.image}${validationContext}`);
      }
      
      if (typeof article.author.following !== 'boolean') {
        throw new Error(`author.following must be a boolean, got ${typeof article.author.following}${validationContext}`);
      }

      console.log(`✅ Article field validation passed${validationContext}`);
    } catch (error: any) {
      console.error(`❌ Article field validation failed${validationContext}:`, error.message);
      throw new Error(`Article field validation failed${validationContext}: ${error.message}`);
    }
  }

  /**
   * Validate article structure using the JSON schema
   * @param article The article object to validate
   */
  private validateArticleStructure(article: any): void {
    // Check required properties
    const requiredFields = ['slug', 'title', 'description', 'body', 'tagList', 'createdAt', 'updatedAt', 'favorited', 'favoritesCount', 'author'];
    
    for (const field of requiredFields) {
      if (!article.hasOwnProperty(field)) {
        throw new Error(`Article missing required field: ${field}`);
      }
    }

    // Check for additional properties (no extra fields allowed)
    const allowedFields = Object.keys(this.articleSchema.properties);
    for (const field of Object.keys(article)) {
      if (!allowedFields.includes(field)) {
        throw new Error(`Article has unexpected field: ${field}`);
      }
    }
  }

  /**
   * Validate a string field
   * @param value The value to validate
   * @param fieldName The name of the field for error messages
   * @param context Optional context for error messages
   */
  private validateStringField(value: any, fieldName: string, context?: string): void {
    if (typeof value !== 'string') {
      throw new Error(`${fieldName} must be a string, got ${typeof value}${context || ''}`);
    }
  }

  /**
   * Validate a timestamp field
   * @param value The timestamp value to validate
   * @param fieldName The name of the field for error messages
   * @param context Optional context for error messages
   */
  private validateTimestamp(value: any, fieldName: string, context?: string): void {
    if (typeof value !== 'string') {
      throw new Error(`${fieldName} must be a string, got ${typeof value}${context || ''}`);
    }
    
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      throw new Error(`${fieldName} must be a valid ISO 8601 date string, got "${value}"${context || ''}`);
    }
    
    if (date.toISOString() !== value) {
      throw new Error(`${fieldName} must be in ISO 8601 format, got "${value}"${context || ''}`);
    }
  }
}

// Create a singleton instance for reuse
export const articleSchemaValidator = new ArticleSchemaValidator();
