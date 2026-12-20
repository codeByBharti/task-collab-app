const request = require('supertest');
const app = require('../src/app');
const {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
  createUser,
} = require('./helpers/testDb');

describe('Auth API (/api/auth)', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  afterEach(async () => {
    await clearTestDB();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  describe('POST /api/auth/register', () => {
    it('registers a valid user and always assigns role "member"', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'New Member',
        email: 'NewUser@Example.COM',
        password: 'StrongPassword@1',
        role: 'admin', // Must be ignored by server
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('newuser@example.com');
      expect(res.body.data.user.role).toBe('member');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects duplicate email with 409', async () => {
      await createUser({
        name: 'Existing User',
        email: 'duplicate@example.com',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Another User',
        email: 'duplicate@example.com',
        password: 'StrongPassword@1',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(409);
    });

    it('rejects weak password with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Weak User',
        email: 'weak@example.com',
        password: 'simplepassword',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe(400);
      expect(Array.isArray(res.body.error.details)).toBe(true);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an active user with valid credentials', async () => {
      await createUser({
        name: 'Active User',
        email: 'active@example.com',
        password: 'ValidPassword@1',
        role: 'manager',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'ACTIVE@example.com',
        password: 'ValidPassword@1',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.role).toBe('manager');
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects wrong password with 401', async () => {
      await createUser({
        name: 'Active User',
        email: 'active@example.com',
        password: 'ValidPassword@1',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'active@example.com',
        password: 'WrongPassword@1',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toBe('Invalid email or password.');
    });

    it('rejects deactivated account with 403', async () => {
      await createUser({
        name: 'Inactive User',
        email: 'inactive@example.com',
        password: 'ValidPassword@1',
        isActive: false,
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'inactive@example.com',
        password: 'ValidPassword@1',
      });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.message).toMatch(/deactivated/i);
    });
  });

  describe('Protected routes & GET /api/auth/me', () => {
    it('rejects protected route without token with 401', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('rejects protected route with invalid token with 401', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not-a-valid-jwt');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('returns authenticated user profile for valid token', async () => {
      const { user, token } = await createUser({
        name: 'Me User',
        email: 'me@example.com',
        role: 'member',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user._id).toBe(user._id.toString());
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });
  });
});
