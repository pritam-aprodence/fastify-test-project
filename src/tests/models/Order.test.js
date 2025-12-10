import { models } from '../setup.js';

describe('Order Model', () => {
  let testUser;
  let testOrder;

  beforeEach(async () => {
    // Create test user
    testUser = await models.User.create({
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@test.com',
      password: 'password123',
      role: 'customer'
    });

    testOrder = {
      orderNumber: 'ORD-123456',
      userId: testUser.id,
      status: 'pending',
      paymentStatus: 'pending',
      subtotal: 50.00,
      taxAmount: 4.00,
      shippingAmount: 5.99,
      totalAmount: 59.99,
      shippingAddress: {
        street: '123 Main St',
        city: 'New York',
        state: 'NY',
        zipCode: '10001',
        country: 'USA'
      }
    };
  });

  describe('Order Creation', () => {
    it('should create an order with all required fields', async () => {
      const order = await models.Order.create(testOrder);
      
      expect(order).toBeDefined();
      expect(order.id).toBeDefined();
      expect(order.orderNumber).toBe(testOrder.orderNumber);
      expect(order.userId).toBe(testUser.id);
      expect(order.status).toBe('pending');
      expect(order.paymentStatus).toBe('pending');
      expect(order.subtotal).toBe(testOrder.subtotal);
      expect(order.totalAmount).toBe(testOrder.totalAmount);
    });

    it('should enforce unique order number', async () => {
      await models.Order.create(testOrder);
      
      await expect(models.Order.create(testOrder)).rejects.toThrow();
    });

    it('should validate total amount calculation', () => {
      const order = models.Order.build(testOrder);
      const calculatedTotal = order.calculateTotal();
      
      expect(calculatedTotal).toBe(59.99);
    });
  });

  describe('Order Methods', () => {
    let order;

    beforeEach(async () => {
      order = await models.Order.create(testOrder);
    });

    it('should check if order can be cancelled', () => {
      expect(order.canBeCancelled()).toBe(true);
      
      order.status = 'shipped';
      expect(order.canBeCancelled()).toBe(false);
    });

    it('should check if order can be refunded', () => {
      order.paymentStatus = 'paid';
      order.status = 'delivered';
      expect(order.canBeRefunded()).toBe(true);
      
      order.status = 'pending';
      expect(order.canBeRefunded()).toBe(false);
    });

    it('should update order status', async () => {
      await order.updateStatus('confirmed');
      
      expect(order.status).toBe('confirmed');
      expect(order.metaData.statusHistory).toBeDefined();
      expect(order.metaData.statusHistory.length).toBe(1);
    });

    it('should set delivered timestamp when status is delivered', async () => {
      await order.updateStatus('delivered');
      
      expect(order.status).toBe('delivered');
      expect(order.deliveredAt).toBeDefined();
    });

    it('should set cancelled timestamp when status is cancelled', async () => {
      await order.updateStatus('cancelled');
      
      expect(order.status).toBe('cancelled');
      expect(order.cancelledAt).toBeDefined();
    });
  });

  describe('Order Queries', () => {
    beforeEach(async () => {
      await models.Order.create(testOrder);
      
      // Create additional orders
      await models.Order.create({
        ...testOrder,
        orderNumber: 'ORD-123457',
        status: 'delivered'
      });
      
      await models.Order.create({
        ...testOrder,
        orderNumber: 'ORD-123458',
        status: 'cancelled'
      });
    });

    it('should find orders by user', async () => {
      const userOrders = await models.Order.findByUser(testUser.id);
      expect(userOrders.length).toBe(3);
    });

    it('should find orders by status', async () => {
      const pendingOrders = await models.Order.findByStatus('pending');
      expect(pendingOrders.length).toBe(1);
      
      const deliveredOrders = await models.Order.findByStatus('delivered');
      expect(deliveredOrders.length).toBe(1);
    });

    it('should find pending orders', async () => {
      const pendingOrders = await models.Order.findPendingOrders();
      expect(pendingOrders.length).toBe(1);
      expect(pendingOrders[0].status).toBe('pending');
    });
  });

  describe('Order Associations', () => {
    let order;

    beforeEach(async () => {
      order = await models.Order.create(testOrder);
    });

    it('should belong to a user', async () => {
      const orderWithUser = await models.Order.findByPk(order.id, {
        include: ['user']
      });
      
      expect(orderWithUser.user).toBeDefined();
      expect(orderWithUser.user.id).toBe(testUser.id);
    });

    it('should have order items', async () => {
      const orderWithItems = await models.Order.findByPk(order.id, {
        include: ['orderItems']
      });
      
      expect(orderWithItems.orderItems).toBeDefined();
      expect(Array.isArray(orderWithItems.orderItems)).toBe(true);
    });
  });
});
