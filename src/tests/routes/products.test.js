import request from 'supertest';
import { models } from '../setup.js';
import { createTestApp } from '../helpers/testApp.js';

describe('Product Routes', () => {
  let app;
  let testCategory;
  let testProduct;
  let authToken;

  beforeAll(async () => {
    app = await createTestApp();
    await app.ready();
  });

  beforeEach(async () => {
    // Create test category
    testCategory = await models.Category.create({
      name: 'Test Category',
      description: 'Test category description',
      isActive: true
    });

    // Create test product
    testProduct = await models.Product.create({
      name: 'Test Product',
      description: 'Test product description',
      sku: 'TEST-001',
      price: 19.99,
      categoryId: testCategory.id,
      brand: 'Test Brand',
      inventory: 100,
      isActive: true
    });

    // Create admin user and get auth token
    const adminUser = await models.User.create({
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@test.com',
      password: 'password123',
      role: 'admin'
    });

    const loginResponse = await request(app.server)
      .post('/api/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'password123'
      });

    authToken = loginResponse.body.token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/products', () => {
    it('should get all products with pagination', async () => {
      const response = await request(app.server)
        .get('/api/products')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(response.body.products).toBeDefined();
      expect(Array.isArray(response.body.products)).toBe(true);
      expect(response.body.pagination).toBeDefined();
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(10);
    });

    it('should filter products by category', async () => {
      const response = await request(app.server)
        .get('/api/products')
        .query({ category: testCategory.id })
        .expect(200);

      expect(response.body.products).toBeDefined();
      expect(response.body.products.every(p => p.categoryId === testCategory.id)).toBe(true);
    });

    it('should search products by name', async () => {
      const response = await request(app.server)
        .get('/api/products')
        .query({ q: 'Test Product' })
        .expect(200);

      expect(response.body.products).toBeDefined();
      expect(response.body.products.length).toBeGreaterThan(0);
    });

    it('should filter products by price range', async () => {
      const response = await request(app.server)
        .get('/api/products')
        .query({ minPrice: 10, maxPrice: 30 })
        .expect(200);

      expect(response.body.products).toBeDefined();
      expect(response.body.products.every(p => p.price >= 10 && p.price <= 30)).toBe(true);
    });

    it('should filter featured products', async () => {
      // Create featured product
      await models.Product.create({
        name: 'Featured Product',
        description: 'Featured product description',
        sku: 'FEAT-001',
        price: 29.99,
        categoryId: testCategory.id,
        isFeatured: true,
        isActive: true
      });

      const response = await request(app.server)
        .get('/api/products')
        .query({ featured: true })
        .expect(200);

      expect(response.body.products).toBeDefined();
      expect(response.body.products.every(p => p.isFeatured)).toBe(true);
    });
  });

  describe('GET /api/products/featured', () => {
    it('should get featured products', async () => {
      // Create featured product
      await models.Product.create({
        name: 'Featured Product',
        description: 'Featured product description',
        sku: 'FEAT-001',
        price: 29.99,
        categoryId: testCategory.id,
        isFeatured: true,
        isActive: true
      });

      const response = await request(app.server)
        .get('/api/products/featured')
        .expect(200);

      expect(response.body.products).toBeDefined();
      expect(response.body.products.every(p => p.isFeatured)).toBe(true);
    });
  });

  describe('GET /api/products/:id', () => {
    it('should get product by ID', async () => {
      const response = await request(app.server)
        .get(`/api/products/${testProduct.id}`)
        .expect(200);

      expect(response.body.product).toBeDefined();
      expect(response.body.product.id).toBe(testProduct.id);
      expect(response.body.product.name).toBe(testProduct.name);
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440000';
      
      const response = await request(app.server)
        .get(`/api/products/${fakeId}`)
        .expect(404);

      expect(response.body.error).toBe('Product not found');
      expect(response.body.code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  describe('POST /api/products', () => {
    it('should create product with valid data', async () => {
      const productData = {
        name: 'New Product',
        description: 'New product description',
        sku: 'NEW-001',
        price: 25.99,
        categoryId: testCategory.id,
        brand: 'New Brand',
        inventory: 50,
        isActive: true
      };

      const response = await request(app.server)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(productData)
        .expect(201);

      expect(response.body.message).toBe('Product created successfully');
      expect(response.body.product).toBeDefined();
      expect(response.body.product.name).toBe(productData.name);
      expect(response.body.product.sku).toBe(productData.sku);
    });

    it('should not create product without authentication', async () => {
      const productData = {
        name: 'New Product',
        sku: 'NEW-001',
        price: 25.99,
        categoryId: testCategory.id
      };

      const response = await request(app.server)
        .post('/api/products')
        .send(productData)
        .expect(401);

      expect(response.body.error).toBe('Access denied. No token provided.');
    });

    it('should not create product with duplicate SKU', async () => {
      const productData = {
        name: 'Duplicate Product',
        sku: 'TEST-001', // Same as existing product
        price: 25.99,
        categoryId: testCategory.id
      };

      const response = await request(app.server)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send(productData)
        .expect(409);

      expect(response.body.error).toBe('Product with this SKU already exists');
      expect(response.body.code).toBe('SKU_EXISTS');
    });

    it('should validate required fields', async () => {
      const response = await request(app.server)
        .post('/api/products')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);

      expect(response.body.error).toBe('Validation failed');
      expect(response.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PUT /api/products/:id', () => {
    it('should update product with valid data', async () => {
      const updateData = {
        name: 'Updated Product',
        price: 29.99
      };

      const response = await request(app.server)
        .put(`/api/products/${testProduct.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.message).toBe('Product updated successfully');
      expect(response.body.product.name).toBe(updateData.name);
      expect(response.body.product.price).toBe(updateData.price);
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440000';
      
      const response = await request(app.server)
        .put(`/api/products/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Updated Product' })
        .expect(404);

      expect(response.body.error).toBe('Product not found');
      expect(response.body.code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  describe('DELETE /api/products/:id', () => {
    it('should delete product', async () => {
      const response = await request(app.server)
        .delete(`/api/products/${testProduct.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.message).toBe('Product deleted successfully');
    });

    it('should return 404 for non-existent product', async () => {
      const fakeId = '550e8400-e29b-41d4-a716-446655440000';
      
      const response = await request(app.server)
        .delete(`/api/products/${fakeId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.error).toBe('Product not found');
      expect(response.body.code).toBe('PRODUCT_NOT_FOUND');
    });
  });

  describe('PUT /api/products/:id/inventory', () => {
    it('should update product inventory', async () => {
      const inventoryData = {
        quantity: 150,
        operation: 'set'
      };

      const response = await request(app.server)
        .put(`/api/products/${testProduct.id}/inventory`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(inventoryData)
        .expect(200);

      expect(response.body.message).toBe('Inventory updated successfully');
      expect(response.body.product.inventory).toBe(150);
    });

    it('should add to inventory', async () => {
      const originalInventory = testProduct.inventory;
      const inventoryData = {
        quantity: 50,
        operation: 'add'
      };

      const response = await request(app.server)
        .put(`/api/products/${testProduct.id}/inventory`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(inventoryData)
        .expect(200);

      expect(response.body.product.inventory).toBe(originalInventory + 50);
    });

    it('should subtract from inventory', async () => {
      const originalInventory = testProduct.inventory;
      const inventoryData = {
        quantity: 30,
        operation: 'subtract'
      };

      const response = await request(app.server)
        .put(`/api/products/${testProduct.id}/inventory`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(inventoryData)
        .expect(200);

      expect(response.body.product.inventory).toBe(originalInventory - 30);
    });

    it('should not allow negative inventory', async () => {
      const inventoryData = {
        quantity: 200, // More than current inventory
        operation: 'subtract'
      };

      const response = await request(app.server)
        .put(`/api/products/${testProduct.id}/inventory`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(inventoryData)
        .expect(200);

      expect(response.body.product.inventory).toBe(0);
    });
  });
});
