/**
 * Main routes index
 * Registers all API routes
 */
import authRoutes from './auth.js';
import productRoutes from './products.js';
import categoryRoutes from './categories.js';
import cartRoutes from './cart.js';
import orderRoutes from './orders.js';

const registerRoutes = async (fastify, options) => {
  // Health check endpoint
  fastify.get('/health', async (request, reply) => {
    return reply.send({
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development'
    });
  });

  // API documentation endpoint
  fastify.get('/api', async (request, reply) => {
    return reply.send({
      name: 'Grocery Shopping API',
      version: '1.0.0',
      description: 'Full-featured Grocery Shopping Application Backend',
      endpoints: {
        auth: '/api/auth',
        products: '/api/products',
        categories: '/api/categories',
        cart: '/api/cart',
        orders: '/api/orders'
      },
      documentation: '/api/docs'
    });
  });

  // Register route modules
  await fastify.register(authRoutes, { prefix: '/api/auth' });
  await fastify.register(productRoutes, { prefix: '/api/products' });
  await fastify.register(categoryRoutes, { prefix: '/api/categories' });
  await fastify.register(cartRoutes, { prefix: '/api/cart' });
  await fastify.register(orderRoutes, { prefix: '/api/orders' });
};

export default registerRoutes;
