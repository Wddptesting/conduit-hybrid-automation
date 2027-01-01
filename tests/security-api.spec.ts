import { createHmac } from 'crypto';
import { test, expect, APIRequestContext } from '@playwright/test';

const baseURL = process.env.API_BASE_URL || 'http://localhost:3000';
// Must match JWT_SECRET of the backend. It has no default, so the key is never published here.
const jwtSecret = process.env.JWT_SECRET || '';
// Former default key. It stays public in the Git history, so the backend must reject it.
const oldPublicKey = 'your-secret-key-change-in-production';

function signToken(claims: Record<string, unknown>, key: string): string {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const unsigned = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}`;
  return `${unsigned}.${createHmac('sha256', key).update(unsigned).digest('base64url')}`;
}

function readClaims(token: string): Record<string, unknown> {
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
}

async function registerUser(request: APIRequestContext, label: string): Promise<{ username: string; email: string; token: string }> {
  const unique = `${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const res = await request.post(`${baseURL}/api/users`, {
    data: {
      user: {
        username: `sec_${label}_${unique}`,
        email: `sec_${label}_${unique}@example.com`,
        password: 'SecPass123!'
      }
    }
  });
  expect(res.status(), await res.text()).toBe(201);
  return (await res.json()).user;
}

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

    let cleanupStatus: number | undefined;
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
      // Cleanup by author A; asserted below so it cannot hide a failure from the try block
      const ownerDelete = await request.delete(`${baseURL}/api/articles/${slug}`, {
        headers: { Authorization: `Token ${tokenA}` }
      });
      cleanupStatus = ownerDelete.status();
    }
    expect(cleanupStatus, 'Author can delete own article').toBe(204);
  });

  test('Invalid token should return 401', async ({ request }) => {
    const userRes = await request.get(`${baseURL}/api/user`, {
      headers: { Authorization: 'Token invalid.jwt.token' }
    });
    expect(userRes.status(), await userRes.text()).toBe(401);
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
    expect(articleRes.status(), await articleRes.text()).toBe(401);
    expect((await articleRes.json()).error).toBe('Invalid or expired token');
  });

  test('DELETE with missing, invalid, forged or expired token must not delete the article', async ({ request }) => {
    expect(jwtSecret, 'Set JWT_SECRET to the same value for the backend and for this test (see README)').not.toBe('');

    const { token: ownerToken } = await registerUser(request, 'owner');
    const createRes = await request.post(`${baseURL}/api/articles`, {
      headers: { Authorization: `Token ${ownerToken}` },
      data: {
        article: {
          title: `Security Token Article ${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          description: 'Owned by the registered user',
          body: 'Must survive every rejected delete',
          tagList: ['security', 'token']
        }
      }
    });
    expect(createRes.status(), await createRes.text()).toBe(201);
    const slug: string = (await createRes.json()).article.slug;

    // All signed tokens carry the claims of the real owner, so only the signature or expiry can stop them
    const now = Math.floor(Date.now() / 1000);
    const claims = { ...readClaims(ownerToken), iat: now, exp: now + 3600 };
    const forgedToken = signToken(claims, 'wrong-key-used-only-by-this-test');
    const oldKeyToken = signToken(claims, oldPublicKey);
    const signedToken = signToken(claims, jwtSecret);
    const expiredToken = signToken({ ...claims, iat: now - 7200, exp: now - 3600 }, jwtSecret);

    const rejected = [
      { name: 'missing token', token: undefined, status: 401, error: 'Access token required' },
      { name: 'invalid token', token: 'invalid.jwt.token', status: 401, error: 'Invalid or expired token' },
      { name: 'forged token', token: forgedToken, status: 401, error: 'Invalid or expired token' },
      { name: 'token signed with the old public key', token: oldKeyToken, status: 401, error: 'Invalid or expired token' },
      { name: 'expired token', token: expiredToken, status: 401, error: 'Invalid or expired token' }
    ];

    let cleanupStatus: number | undefined;
    try {
      // Control: an unexpired token signed with the same key is accepted (404 comes from the delete handler),
      // so the expired token is rejected because of expiry, not because of a wrong key.
      const control = await request.delete(`${baseURL}/api/articles/no-such-article-${now}`, {
        headers: { Authorization: `Token ${signedToken}` }
      });
      expect(control.status(), `control: ${await control.text()}`).toBe(404);
      expect((await control.json()).error).toBe('Article not found or not authorized');

      for (const { name, token, status, error } of rejected) {
        const res = await request.delete(`${baseURL}/api/articles/${slug}`, {
          headers: token ? { Authorization: `Token ${token}` } : {}
        });
        expect(res.status(), `${name}: ${await res.text()}`).toBe(status);
        expect((await res.json()).error, name).toBe(error);

        const stillThere = await request.get(`${baseURL}/api/articles/${slug}`);
        expect(stillThere.status(), `article after ${name}`).toBe(200);
        expect((await stillThere.json()).article.slug).toBe(slug);
      }
    } finally {
      // Asserted below so it cannot hide a failure from the try block
      const ownerDelete = await request.delete(`${baseURL}/api/articles/${slug}`, {
        headers: { Authorization: `Token ${ownerToken}` }
      });
      cleanupStatus = ownerDelete.status();
    }
    expect(cleanupStatus, 'Author can delete own article').toBe(204);
  });

  test('Valid token on GET /api/user should return its user', async ({ request }) => {
    const user = await registerUser(request, 'current');
    await registerUser(request, 'other');

    const res = await request.get(`${baseURL}/api/user`, {
      headers: { Authorization: `Token ${user.token}` }
    });
    expect(res.status(), await res.text()).toBe(200);
    expect((await res.json()).user).toMatchObject({ username: user.username, email: user.email });
  });

  test('Article should show its author in the list and in the detail', async ({ request }) => {
    const author = await registerUser(request, 'author');
    const headers = { Authorization: `Token ${author.token}` };
    const createRes = await request.post(`${baseURL}/api/articles`, {
      headers,
      data: {
        article: {
          title: `Author Article ${author.username}`,
          description: 'Checks the author name',
          body: 'The author must not be unknown'
        }
      }
    });
    expect(createRes.status(), await createRes.text()).toBe(201);
    const slug: string = (await createRes.json()).article.slug;

    let cleanupStatus: number | undefined;
    try {
      const detail = await request.get(`${baseURL}/api/articles/${slug}`);
      expect((await detail.json()).article.author.username).toBe(author.username);

      const list = await request.get(`${baseURL}/api/articles`);
      const listed = (await list.json()).articles.find((article: { slug: string }) => article.slug === slug);
      expect(listed?.author.username).toBe(author.username);
    } finally {
      // Asserted below so it cannot hide a failure from the try block
      cleanupStatus = (await request.delete(`${baseURL}/api/articles/${slug}`, { headers })).status();
    }
    expect(cleanupStatus, 'Author can delete own article').toBe(204);
  });
});
