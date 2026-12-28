import { test, expect } from '@playwright/test';

const baseURL = process.env.API_BASE_URL || 'http://localhost:3000';

test.describe('Conduit API Security Tests', () => {
  test('Access without token should return 401', async ({ request }) => {
    const userRes = await request.get(`${baseURL}/api/user`);
    expect(userRes.status(), await userRes.text()).toBe(401);
    expect((await userRes.json()).error).toBe('Access token required');

    const articleRes = await request.post(`${baseURL}/api/articles`, {
      data: {
        article: {
          title: 'Unauthorized Article',
          description: 'Should fail without token',
          body: 'No auth header',
          tagList: ['security']
        }
      }
    });
    expect(articleRes.status(), await articleRes.text()).toBe(401);
    expect((await articleRes.json()).error).toBe('Access token required');
  });

  test('Foreign token must not delete another user article', async ({ request }) => {
    const unique = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    // Register User A
    const regA = await request.post(`${baseURL}/api/users`, {
      data: {
        user: {
          username: `sec_userA_${unique}`,
          email: `sec_userA_${unique}@example.com`,
          password: 'SecPass123!'
        }
      }
    });
    expect(regA.status(), await regA.text()).toBe(201);
    const tokenA: string = (await regA.json()).user.token;

    // User A creates an article
    const createRes = await request.post(`${baseURL}/api/articles`, {
      headers: { Authorization: `Token ${tokenA}` },
      data: {
        article: {
          title: `Security IDOR Article ${unique}`,
          description: 'Owned by User A',
          body: 'User B must not be able to delete this article',
          tagList: ['security', 'idor']
        }
      }
    });
    expect(createRes.status(), await createRes.text()).toBe(201);
    const slug: string = (await createRes.json()).article.slug;

    // Register User B
    const regB = await request.post(`${baseURL}/api/users`, {
      data: {
        user: {
          username: `sec_userB_${unique}`,
          email: `sec_userB_${unique}@example.com`,
          password: 'SecPass123!'
        }
      }
    });
    expect(regB.status(), await regB.text()).toBe(201);
    const tokenB: string = (await regB.json()).user.token;

    try {
      // User B attempts to delete User A article
      const foreignDelete = await request.delete(`${baseURL}/api/articles/${slug}`, {
        headers: { Authorization: `Token ${tokenB}` }
      });
      expect(foreignDelete.status(), await foreignDelete.text()).toBe(404);
      expect((await foreignDelete.json()).error).toBe('Article not found or not authorized');

      // Article must still exist
      const stillThere = await request.get(`${baseURL}/api/articles/${slug}`);
      expect(stillThere.status(), await stillThere.text()).toBe(200);
      expect((await stillThere.json()).article.slug).toBe(slug);
    } finally {
      // Cleanup by author A
      const ownerDelete = await request.delete(`${baseURL}/api/articles/${slug}`, {
        headers: { Authorization: `Token ${tokenA}` }
      });
      expect(ownerDelete.status(), await ownerDelete.text()).toBe(204);
    }
  });

  test('Invalid token currently returns 403 (finding vs expected 401)', async ({ request }) => {
    // Finding: simple-backend/server.js:44 returns 403 ("Invalid or expired token")
    // instead of 401 Unauthorized when JWT verification fails.
    const userRes = await request.get(`${baseURL}/api/user`, {
      headers: { Authorization: 'Token invalid.jwt.token' }
    });
    expect(userRes.status(), await userRes.text()).toBe(403);
    expect((await userRes.json()).error).toBe('Invalid or expired token');

    const articleRes = await request.post(`${baseURL}/api/articles`, {
      headers: { Authorization: 'Token invalid.jwt.token' },
      data: {
        article: {
          title: 'Invalid Token Article',
          description: 'Should fail with invalid token',
          body: 'Invalid JWT',
          tagList: ['security']
        }
      }
    });
    expect(articleRes.status(), await articleRes.text()).toBe(403);
    expect((await articleRes.json()).error).toBe('Invalid or expired token');
  });
});
