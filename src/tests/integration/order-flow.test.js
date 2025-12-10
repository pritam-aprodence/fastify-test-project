import request from 'supertest';
import { models } from '../setup.js';
import { createTestApp } from '../helpers/testApp.js';

describe('Order Flow Integration Tests', () => {
  let app;
  let testUser;
  let testCategory;
  let testProduct;
  let authToken;

  beforeAll(async () => {
    app = await createTestApp();
    await app.ready();
  });

  beforeEach(async () => {
    // Create test user
    testUser = await models.User.create({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@test.com',
      password: 'password123',
      role: 'customer'
    });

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

    // Login to get auth token
    const loginResponse = await request(app.server)
      .post('/api/auth/login')
      .send({
        email: 'john.doe@test.com',
        password: 'password123'
      });

    authToken = loginResponse.body.token;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Complete Order Flow', () => {
    it('should complete full order flow: add to cart -> create order -> update status', async () => {
      // Step 1: Add product to cart
      const addToCartResponse = await request(app.server)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProduct.id,
          quantity: 2
        })
        .expect(201);

      expect(addToCartResponse.body.message).toBe('Item added to cart successfully');
      expect(addToCartResponse.body.cart.items.length).toBe(1);
      expect(addToCartResponse.body.cart.items[0].quantity).toBe(2);

      // Step 2: Get cart to verify
      const getCartResponse = await request(app.server)
        .get('/api/cart')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(getCartResponse.body.cart.items.length).toBe(1);
      expect(getCartResponse.body.cart.total).toBe(39.98); // 2 * 19.99

      // Step 3: Create order
      const orderData = {
        shippingAddress: {
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          zipCode: '10001',
          country: 'USA'
        },
        paymentMethod: 'credit_card'
      };

      const createOrderResponse = await request(app.server)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(201);

      expect(createOrderResponse.body.message).toBe('Order created successfully');
      expect(createOrderResponse.body.order).toBeDefined();
      expect(createOrderResponse.body.order.status).toBe('pending');
      expect(createOrderResponse.body.order.orderItems.length).toBe(1);
      expect(createOrderResponse.body.order.orderItems[0].quantity).toBe(2);

      const orderId = createOrderResponse.body.order.id;

      // Step 4: Verify cart is cleared
      const cartAfterOrderResponse = await request(app.server)
        .get('/api/cart')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(cartAfterOrderResponse.body.cart.items.length).toBe(0);
      expect(cartAfterOrderResponse.body.cart.total).toBe(0);

      // Step 5: Verify inventory is updated
      const updatedProduct = await models.Product.findByPk(testProduct.id);
      expect(updatedProduct.inventory).toBe(98); // 100 - 2

      // Step 6: Update order status (as admin)
      const adminUser = await models.User.create({
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@test.com',
        password: 'password123',
        role: 'admin'
      });

      const adminLoginResponse = await request(app.server)
        .post('/api/auth/login')
        .send({
          email: 'admin@test.com',
          password: 'password123'
        });

      const adminToken = adminLoginResponse.body.token;

      const updateStatusResponse = await request(app.server)
        .put(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          status: 'confirmed'
        })
        .expect(200);

      expect(updateStatusResponse.body.message).toBe('Order status updated successfully');
      expect(updateStatusResponse.body.order.status).toBe('confirmed');

      // Step 7: Get user orders
      const getUserOrdersResponse = await request(app.server)
        .get('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(getUserOrdersResponse.body.orders.length).toBe(1);
      expect(getUserOrdersResponse.body.orders[0].id).toBe(orderId);
    });

    it('should handle order cancellation and restore inventory', async () => {
      // Add product to cart
      await request(app.server)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProduct.id,
          quantity: 3
        })
        .expect(201);

      // Create order
      const orderData = {
        shippingAddress: {
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          zipCode: '10001',
          country: 'USA'
        },
        paymentMethod: 'credit_card'
      };

      const createOrderResponse = await request(app.server)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(201);

      const orderId = createOrderResponse.body.order.id;

      // Verify inventory is reduced
      const productAfterOrder = await models.Product.findByPk(testProduct.id);
      expect(productAfterOrder.inventory).toBe(97); // 100 - 3

      // Cancel order
      const cancelOrderResponse = await request(app.server)
        .put(`/api/orders/${orderId}/cancel`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Changed mind'
        })
        .expect(200);

      expect(cancelOrderResponse.body.message).toBe('Order cancelled successfully');
      expect(cancelOrderResponse.body.order.status).toBe('cancelled');

      // Verify inventory is restored
      const productAfterCancel = await models.Product.findByPk(testProduct.id);
      expect(productAfterCancel.inventory).toBe(100); // Restored to original
    });

    it('should handle insufficient inventory during order creation', async () => {
      // Add more items to cart than available in inventory
      const addToCartResponse = await request(app.server)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProduct.id,
          quantity: 150 // More than available inventory (100)
        })
        .expect(400);

      expect(addToCartResponse.body.error).toBe('Insufficient inventory');
      expect(addToCartResponse.body.code).toBe('INSUFFICIENT_INVENTORY');
      expect(addToCartResponse.body.available).toBe(100);
    });

    it('should handle product becoming unavailable during order creation', async () => {
      // Add product to cart
      await request(app.server)
        .post('/api/cart/items')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          productId: testProduct.id,
          quantity: 2
        })
        .expect(201);

      // Make product inactive
      testProduct.isActive = false;
      await testProduct.save();

      // Try to create order
      const orderData = {
        shippingAddress: {
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          zipCode: '10001',
          country: 'USA'
        },
        paymentMethod: 'credit_card'
      };

      const createOrderResponse = await request(app.server)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(400);

      expect(createOrderResponse.body.error).toBe('Product Test Product is no longer available');
      expect(createOrderResponse.body.code).toBe('PRODUCT_UNAVAILABLE');
    });

    it('should handle empty cart order creation', async () => {
      const orderData = {
        shippingAddress: {
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          zipCode: '10001',
          country: 'USA'
        },
        paymentMethod: 'credit_card'
      };

      const createOrderResponse = await request(app.server)
        .post('/api/orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send(orderData)
        .expect(400);

      expect(createOrderResponse.body.error).toBe('Cart is empty');
      expect(createOrderResponse.body.code).toBe('EMPTY_CART');
    });
  });
});
