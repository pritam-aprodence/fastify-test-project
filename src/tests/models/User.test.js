import { models } from '../setup.js';
import bcrypt from 'bcryptjs';

describe('User Model', () => {
  let testUser;

  beforeEach(async () => {
    testUser = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@test.com',
      password: 'password123',
      phone: '+1234567890',
      role: 'customer'
    };
  });

  describe('User Creation', () => {
    it('should create a user with hashed password', async () => {
      const user = await models.User.create(testUser);
      
      expect(user).toBeDefined();
      expect(user.id).toBeDefined();
      expect(user.firstName).toBe(testUser.firstName);
      expect(user.lastName).toBe(testUser.lastName);
      expect(user.email).toBe(testUser.email);
      expect(user.password).not.toBe(testUser.password); // Should be hashed
      expect(user.role).toBe('customer');
      expect(user.isActive).toBe(true);
      expect(user.emailVerified).toBe(false);
    });

    it('should hash password before saving', async () => {
      const user = await models.User.create(testUser);
      const isHashed = await bcrypt.compare(testUser.password, user.password);
      
      expect(isHashed).toBe(true);
    });

    it('should not include password in toJSON', async () => {
      const user = await models.User.create(testUser);
      const userJson = user.toJSON();
      
      expect(userJson.password).toBeUndefined();
    });

    it('should validate email format', async () => {
      testUser.email = 'invalid-email';
      
      await expect(models.User.create(testUser)).rejects.toThrow();
    });

    it('should validate password length', async () => {
      testUser.password = '123';
      
      await expect(models.User.create(testUser)).rejects.toThrow();
    });

    it('should enforce unique email', async () => {
      await models.User.create(testUser);
      
      await expect(models.User.create(testUser)).rejects.toThrow();
    });
  });

  describe('User Methods', () => {
    let user;

    beforeEach(async () => {
      user = await models.User.create(testUser);
    });

    it('should validate correct password', async () => {
      const isValid = await user.validatePassword(testUser.password);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const isValid = await user.validatePassword('wrongpassword');
      expect(isValid).toBe(false);
    });

    it('should find user by email', async () => {
      const foundUser = await models.User.findByEmail(testUser.email);
      expect(foundUser).toBeDefined();
      expect(foundUser.email).toBe(testUser.email);
    });

    it('should find active users', async () => {
      const activeUsers = await models.User.findActiveUsers();
      expect(activeUsers.length).toBeGreaterThan(0);
      expect(activeUsers.every(u => u.isActive)).toBe(true);
    });
  });

  describe('User Updates', () => {
    let user;

    beforeEach(async () => {
      user = await models.User.create(testUser);
    });

    it('should hash password on update', async () => {
      const newPassword = 'newpassword123';
      user.password = newPassword;
      await user.save();
      
      const isHashed = await bcrypt.compare(newPassword, user.password);
      expect(isHashed).toBe(true);
    });

    it('should update user fields', async () => {
      user.firstName = 'Jane';
      user.lastName = 'Smith';
      await user.save();
      
      expect(user.firstName).toBe('Jane');
      expect(user.lastName).toBe('Smith');
    });
  });
});
