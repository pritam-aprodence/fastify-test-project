import request from 'supertest';
import { models } from '../setup.js';
import { createTestApp } from '../helpers/testApp.js';

describe('Auth Routes', () => {
  let app;

  beforeAll(async () => {
    app = await createTestApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user', async () => {
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@test.com',
        password: 'password123',
        phone: '+1234567890'
      };

      const response = await request(app.server)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.message).toBe('User registered successfully');
      expect(response.body.user).toBeDefined();
      expect(response.body.user.email).toBe(userData.email);
      expect(response.body.user.password).toBeUndefined();
      expect(response.body.token).toBeDefined();
      expect(response.body.refreshToken).toBeDefined();
    });

    it('should not register user with existing email', async () => {
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@test.com',
        password: 'password123'
      };

      // First registration
      await request(app.server)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      // Second registration with same email
      const response = await request(app.server)
        .post('/api/auth/register')
        .send(userData)
        .expect(409);

      expect(response.body.error).toBe('User already exists');
      expect(response.body.code).toBe('USER_EXISTS');
    });

    it('should validate required fields', async () => {
      const response = await request(app.server)
        .post('/api/auth/register')
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
      expect(response.body.code).toBe('VALIDATION_ERROR');
    });

    it('should validate email format', async () => {
      const userData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'invalid-email',
        password: 'password123'
      };

      const response = await request(app.server)
        .post('/api/auth/register')
        .send(userData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('POST /api/auth/login', () => {
    let testUser;

    beforeEach(async () => {
      testUser = await models.User.create({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@test.com',
        password: 'password123',
        role: 'customer'
      });
    });

    it('should login with valid credentials', async () => {
      const loginData = {
        email: 'john.doe@test.com',
        password: 'password123'
      };

      const response = await request(app.server)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      expect(response.body.message).toBe('Login successful');
      expect(response.body.user).toBeDefined();
      expect(response.body.user.email).toBe(loginData.email);
      expect(response.body.token).toBeDefined();
      expect(response.body.refreshToken).toBeDefined();
    });

    it('should not login with invalid email', async () => {
      const loginData = {
        email: 'nonexistent@test.com',
        password: 'password123'
      };

      const response = await request(app.server)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body.error).toBe('Invalid credentials');
      expect(response.body.code).toBe('INVALID_CREDENTIALS');
    });

    it('should not login with invalid password', async () => {
      const loginData = {
        email: 'john.doe@test.com',
        password: 'wrongpassword'
      };

      const response = await request(app.server)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body.error).toBe('Invalid credentials');
      expect(response.body.code).toBe('INVALID_CREDENTIALS');
    });

    it('should not login with inactive user', async () => {
      testUser.isActive = false;
      await testUser.save();

      const loginData = {
        email: 'john.doe@test.com',
        password: 'password123'
      };

      const response = await request(app.server)
        .post('/api/auth/login')
        .send(loginData)
        .expect(401);

      expect(response.body.error).toBe('Account is deactivated');
      expect(response.body.code).toBe('ACCOUNT_DEACTIVATED');
    });
  });

  describe('GET /api/auth/me', () => {
    let testUser;
    let authToken;

    beforeEach(async () => {
      testUser = await models.User.create({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@test.com',
        password: 'password123',
        role: 'customer'
      });

      // Login to get token
      const loginResponse = await request(app.server)
        .post('/api/auth/login')
        .send({
          email: 'john.doe@test.com',
          password: 'password123'
        });

      authToken = loginResponse.body.token;
    });

    it('should get current user profile with valid token', async () => {
      const response = await request(app.server)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.user).toBeDefined();
      expect(response.body.user.email).toBe(testUser.email);
      expect(response.body.user.password).toBeUndefined();
    });

    it('should not get profile without token', async () => {
      const response = await request(app.server)
        .get('/api/auth/me')
        .expect(401);

      expect(response.body.error).toBe('Access denied. No token provided.');
      expect(response.body.code).toBe('NO_TOKEN');
    });

    it('should not get profile with invalid token', async () => {
      const response = await request(app.server)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.error).toBe('Invalid token.');
      expect(response.body.code).toBe('INVALID_TOKEN');
    });
  });

  describe('PUT /api/auth/me', () => {
    let testUser;
    let authToken;

    beforeEach(async () => {
      testUser = await models.User.create({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@test.com',
        password: 'password123',
        role: 'customer'
      });

      // Login to get token
      const loginResponse = await request(app.server)
        .post('/api/auth/login')
        .send({
          email: 'john.doe@test.com',
          password: 'password123'
        });

      authToken = loginResponse.body.token;
    });

    it('should update user profile', async () => {
      const updateData = {
        firstName: 'Jane',
        lastName: 'Smith',
        phone: '+0987654321'
      };

      const response = await request(app.server)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.message).toBe('Profile updated successfully');
      expect(response.body.user.firstName).toBe('Jane');
      expect(response.body.user.lastName).toBe('Smith');
      expect(response.body.user.phone).toBe('+0987654321');
    });

    it('should validate phone number format', async () => {
      const updateData = {
        phone: 'invalid-phone'
      };

      const response = await request(app.server)
        .put('/api/auth/me')
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
    });
  });

  describe('PUT /api/auth/change-password', () => {
    let testUser;
    let authToken;

    beforeEach(async () => {
      testUser = await models.User.create({
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@test.com',
        password: 'password123',
        role: 'customer'
      });

      // Login to get token
      const loginResponse = await request(app.server)
        .post('/api/auth/login')
        .send({
          email: 'john.doe@test.com',
          password: 'password123'
        });

      authToken = loginResponse.body.token;
    });

    it('should change password with valid current password', async () => {
      const passwordData = {
        currentPassword: 'password123',
        newPassword: 'newpassword123'
      };

      const response = await request(app.server)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(200);

      expect(response.body.message).toBe('Password changed successfully');
    });

    it('should not change password with invalid current password', async () => {
      const passwordData = {
        currentPassword: 'wrongpassword',
        newPassword: 'newpassword123'
      };

      const response = await request(app.server)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(401);

      expect(response.body.error).toBe('Current password is incorrect');
      expect(response.body.code).toBe('INVALID_CURRENT_PASSWORD');
    });

    it('should validate new password length', async () => {
      const passwordData = {
        currentPassword: 'password123',
        newPassword: '123'
      };

      const response = await request(app.server)
        .put('/api/auth/change-password')
        .set('Authorization', `Bearer ${authToken}`)
        .send(passwordData)
        .expect(400);

      expect(response.body.error).toBe('New password must be at least 6 characters long');
      expect(response.body.code).toBe('PASSWORD_TOO_SHORT');
    });
  });
});
