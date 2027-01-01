const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomBytes } = require('crypto');
const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
// Without JWT_SECRET, use a random key so that no published key can sign valid tokens.
const JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex');
if (!process.env.JWT_SECRET) {
  console.log('JWT_SECRET is not set. Using a random key, so users must log in again after a backend restart.');
}

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB connection
const uri = process.env.DATABASE_URL || 'mongodb://mongodb:27017/realworld';
const client = new MongoClient(uri);

let db;

async function connectToDatabase() {
  try {
    await client.connect();
    db = client.db('realworld');
    console.log('Connected to MongoDB');
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    process.exit(1);
  }
}

// Authentication middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
}

// Tokens and articles store the user ID as a string, MongoDB stores it as an ObjectId.
function findUserById(id) {
  return ObjectId.isValid(id) ? db.collection('users').findOne({ _id: new ObjectId(id) }) : null;
}

// Input validation helper
function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

// API Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Conduit API is running' });
});

// User registration
app.post('/api/users', async (req, res) => {
  try {
    const { user } = req.body || {};
    const { username, email, password } = user || {};

    if (!isNonEmptyString(username) || !isNonEmptyString(email) || !isNonEmptyString(password)) {
      return res.status(422).json({ errors: { body: ['Missing or invalid required fields'] } });
    }

    const users = db.collection('users');
    const existingUser = await users.findOne({ $or: [{ email }, { username }] });

    if (existingUser) {
      return res.status(422).json({ errors: { body: ['Email or username already exists'] } });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      username,
      email,
      password: hashedPassword,
      bio: '',
      image: 'https://api.realworld.io/images/smiley-cyrus.jpeg',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const result = await users.insertOne(newUser);
    const token = jwt.sign({ id: result.insertedId, email, username }, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({
      user: {
        email: newUser.email,
        token: token,
        username: newUser.username,
        bio: newUser.bio,
        image: newUser.image
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// User login
app.post('/api/users/login', async (req, res) => {
  try {
    const { user } = req.body || {};
    const { email, password } = user || {};

    if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
      return res.status(422).json({ errors: { body: ['Missing or invalid required fields'] } });
    }

    const users = db.collection('users');
    const foundUser = await users.findOne({ email });

    if (!foundUser || !await bcrypt.compare(password, foundUser.password)) {
      return res.status(422).json({ errors: { body: ['Invalid email or password'] } });
    }

    const token = jwt.sign({ id: foundUser._id, email: foundUser.email, username: foundUser.username }, JWT_SECRET, { expiresIn: '24h' });

    res.json({
      user: {
        email: foundUser.email,
        token: token,
        username: foundUser.username,
        bio: foundUser.bio || '',
        image: foundUser.image || 'https://api.realworld.io/images/smiley-cyrus.jpeg'
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user
app.get('/api/user', authenticateToken, async (req, res) => {
  try {
    const user = await findUserById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        email: user.email,
        token: jwt.sign({ id: user._id, email: user.email, username: user.username }, JWT_SECRET, { expiresIn: '24h' }),
        username: user.username,
        bio: user.bio || '',
        image: user.image || 'https://api.realworld.io/images/smiley-cyrus.jpeg'
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create article
app.post('/api/articles', authenticateToken, async (req, res) => {
  try {
    const { article } = req.body || {};
    const { title, description, body, tagList } = article || {};

    if (!isNonEmptyString(title) || !isNonEmptyString(description) || !isNonEmptyString(body)) {
      return res.status(422).json({ errors: { body: ['Missing or invalid required fields'] } });
    }

    if (tagList !== undefined && (!Array.isArray(tagList) || !tagList.every(tag => typeof tag === 'string'))) {
      return res.status(422).json({ errors: { body: ['tagList must be an array of strings'] } });
    }

    const articles = db.collection('articles');
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    
    const newArticle = {
      slug,
      title,
      description,
      body,
      tagList: tagList || [],
      createdAt: new Date(),
      updatedAt: new Date(),
      authorId: req.user.id,
      favorited: false,
      favoritesCount: 0
    };

    const result = await articles.insertOne(newArticle);

    res.status(201).json({
      article: {
        slug: newArticle.slug,
        title: newArticle.title,
        description: newArticle.description,
        body: newArticle.body,
        tagList: newArticle.tagList,
        createdAt: newArticle.createdAt,
        updatedAt: newArticle.updatedAt,
        favorited: false,
        favoritesCount: 0,
        author: {
          username: req.user.username,
          bio: '',
          image: 'https://api.realworld.io/images/smiley-cyrus.jpeg',
          following: false
        }
      }
    });
  } catch (error) {
    console.error('Create article error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get articles
app.get('/api/articles', async (req, res) => {
  try {
    const articles = db.collection('articles');
    
    const result = await articles.find().sort({ createdAt: -1 }).limit(20).toArray();
    
    const articlesWithAuthors = await Promise.all(result.map(async (article) => {
      const author = await findUserById(article.authorId);
      return {
        slug: article.slug,
        title: article.title,
        description: article.description,
        body: article.body,
        tagList: article.tagList || [],
        createdAt: article.createdAt,
        updatedAt: article.updatedAt,
        favorited: false,
        favoritesCount: article.favoritesCount || 0,
        author: {
          username: author ? author.username : 'unknown',
          bio: author ? author.bio : '',
          image: author ? author.image : 'https://api.realworld.io/images/smiley-cyrus.jpeg',
          following: false
        }
      };
    }));

    res.json({
      articles: articlesWithAuthors,
      articlesCount: articlesWithAuthors.length
    });
  } catch (error) {
    console.error('Get articles error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get article by slug
app.get('/api/articles/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const articles = db.collection('articles');
    
    const article = await articles.findOne({ slug });
    
    if (!article) {
      return res.status(404).json({ error: 'Article not found' });
    }
    
    const author = await findUserById(article.authorId);
    
    res.json({
      article: {
        slug: article.slug,
        title: article.title,
        description: article.description,
        body: article.body,
        tagList: article.tagList || [],
        createdAt: article.createdAt,
        updatedAt: article.updatedAt,
        favorited: false,
        favoritesCount: article.favoritesCount || 0,
        author: {
          username: author ? author.username : 'unknown',
          bio: author ? author.bio : '',
          image: author ? author.image : 'https://api.realworld.io/images/smiley-cyrus.jpeg',
          following: false
        }
      }
    });
  } catch (error) {
    console.error('Get article error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete article
app.delete('/api/articles/:slug', authenticateToken, async (req, res) => {
  try {
    const { slug } = req.params;
    const articles = db.collection('articles');
    
    const result = await articles.deleteOne({ slug, authorId: req.user.id });
    
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Article not found or not authorized' });
    }
    
    res.status(204).send();
  } catch (error) {
    console.error('Delete article error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Start server
async function startServer() {
  await connectToDatabase();
  
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
    console.log(`API available at http://0.0.0.0:${PORT}/api`);
  });
}

startServer().catch(console.error);