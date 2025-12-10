import rateLimit from '@fastify/rate-limit';
import config from '../config/index.js';

/**
 * Rate limiting configurations for different endpoints
 */
const rateLimitConfigs = {
  // General API rate limiting
  general: {
    max: config.rateLimit.max,
    timeWindow: config.rateLimit.timeWindow,
    errorResponseBuilder: (request, context) => ({
      error: 'Rate limit exceeded',
      code: 'RATE_LIMIT_EXCEEDED',
      message: `Rate limit exceeded, retry in ${Math.round(context.after / 1000)} seconds`,
      retryAfter: Math.round(context.after / 1000)
    })
  },

  // Strict rate limiting for authentication endpoints
  auth: {
    max: 5, // 5 attempts
    timeWindow: 15 * 60 * 1000, // 15 minutes
    errorResponseBuilder: (request, context) => ({
      error: 'Too many authentication attempts',
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      message: `Too many authentication attempts, retry in ${Math.round(context.after / 1000)} seconds`,
      retryAfter: Math.round(context.after / 1000)
    })
  },

  // Moderate rate limiting for order creation
  orders: {
    max: 10, // 10 orders
    timeWindow: 60 * 60 * 1000, // 1 hour
    errorResponseBuilder: (request, context) => ({
      error: 'Too many order attempts',
      code: 'ORDER_RATE_LIMIT_EXCEEDED',
      message: `Too many order attempts, retry in ${Math.round(context.after / 1000)} seconds`,
      retryAfter: Math.round(context.after / 1000)
    })
  },

  // Lenient rate limiting for product browsing
  products: {
    max: 100, // 100 requests
    timeWindow: 60 * 1000, // 1 minute
    errorResponseBuilder: (request, context) => ({
      error: 'Too many product requests',
      code: 'PRODUCT_RATE_LIMIT_EXCEEDED',
      message: `Too many product requests, retry in ${Math.round(context.after / 1000)} seconds`,
      retryAfter: Math.round(context.after / 1000)
    })
  }
};

/**
 * Register rate limiting plugins
 */
const registerRateLimiters = async (fastify) => {
  // General rate limiting
  await fastify.register(rateLimit, {
    ...rateLimitConfigs.general,
    keyGenerator: (request) => {
      // Use user ID if authenticated, otherwise use IP
      return request.userId || request.ip;
    }
  });

  // Authentication rate limiting
  await fastify.register(rateLimit, {
    ...rateLimitConfigs.auth,
    keyGenerator: (request) => {
      // Use IP for auth endpoints to prevent brute force
      return request.ip;
    }
  }, { prefix: '/api/auth' });

  // Order rate limiting
  await fastify.register(rateLimit, {
    ...rateLimitConfigs.orders,
    keyGenerator: (request) => {
      return request.userId || request.ip;
    }
  }, { prefix: '/api/orders' });

  // Product rate limiting
  await fastify.register(rateLimit, {
    ...rateLimitConfigs.products,
    keyGenerator: (request) => {
      return request.userId || request.ip;
    }
  }, { prefix: '/api/products' });
};

/**
 * Custom rate limiter for specific use cases
 */
const createCustomRateLimiter = (config) => {
  return async (request, reply) => {
    // This would integrate with Redis for distributed rate limiting
    // For now, we'll use the built-in rate limiting
    return true;
  };
};

export {
  registerRateLimiters,
  rateLimitConfigs,
  createCustomRateLimiter
};
