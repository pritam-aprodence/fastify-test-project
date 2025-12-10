import fastify from 'fastify';
import config from './config/index.js';
import models from './models/index.js';
import registerRoutes from './routes/index.js';
import { registerRateLimiters } from './middleware/rateLimiter.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authenticate } from './middleware/auth.js';

const app = fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV === 'development' ? {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname'
      }
    } : undefined
  }
});

/**
 * Register plugins and middleware
 */
const registerPlugins = async () => {
  // Security plugins
  const helmet = await import('@fastify/helmet');
  await fastify.register(helmet.default, {
    contentSecurityPolicy: false
  });

  const cors = await import('@fastify/cors');
  await fastify.register(cors.default, {
    origin: process.env.NODE_ENV === 'production' 
      ? ['https://yourdomain.com'] 
      : true,
    credentials: true
  });

  // JWT authentication
  const jwt = await import('@fastify/jwt');
  await fastify.register(jwt.default, {
    secret: config.jwt.secret
  });

  // Rate limiting
  await registerRateLimiters(fastify);

  // Swagger documentation
  const swagger = await import('@fastify/swagger');
  await fastify.register(swagger.default, {
    swagger: {
      info: {
        title: 'Grocery Shopping API',
        description: 'Full-featured Grocery Shopping Application Backend',
        version: '1.0.0'
      },
      host: 'localhost:3000',
      schemes: ['http', 'https'],
      consumes: ['application/json'],
      produces: ['application/json'],
      securityDefinitions: {
        bearerAuth: {
          type: 'apiKey',
          name: 'Authorization',
          in: 'header',
          description: 'Enter JWT token'
        }
      }
    }
  });

  const swaggerUi = await import('@fastify/swagger-ui');
  await fastify.register(swaggerUi.default, {
    routePrefix: '/api/docs',
    uiConfig: {
      docExpansion: 'full',
      deepLinking: false
    },
    uiHooks: {
      onRequest: function (request, reply, next) { next() },
      preHandler: function (request, reply, next) { next() }
    },
    staticCSP: true,
    transformStaticCSP: (header) => header,
    transformSpecification: (swaggerObject, request, reply) => { return swaggerObject },
    transformSpecificationClone: true
  });

  // File upload support
  const multipart = await import('@fastify/multipart');
  await fastify.register(multipart.default, {
    limits: {
      fileSize: config.upload.maxFileSize
    }
  });
};

/**
 * Register decorators
 */
const registerDecorators = () => {
  // Add models to fastify instance
  fastify.decorate('models', models);
  fastify.decorate('sequelize', models.sequelize);

  // Add authentication decorator
  fastify.decorate('authenticate', async (request, reply) => {
    return authenticate(request, reply);
  });

  // Add config decorator
  fastify.decorate('config', config);
};

/**
 * Register hooks
 */
const registerHooks = () => {
  // Error handling
  fastify.setErrorHandler(errorHandler);

  // 404 handler
  fastify.setNotFoundHandler(notFoundHandler);

  // Request logging
  fastify.addHook('onRequest', async (request, reply) => {
    request.startTime = Date.now();
  });

  // Response logging
  fastify.addHook('onResponse', async (request, reply) => {
    const duration = Date.now() - request.startTime;
    fastify.log.info({
      method: request.method,
      url: request.url,
      statusCode: reply.statusCode,
      duration: `${duration}ms`
    });
  });
};

/**
 * Start server
 */
const start = async () => {
  try {
    // Register plugins
    await registerPlugins();

    // Register decorators
    registerDecorators();

    // Register hooks
    registerHooks();

  // Register routes
  await registerRoutes(app);

    // Test database connection
    await models.sequelize.authenticate();
    app.log.info('Database connection established successfully');

    // Start server
    const port = config.server.port;
    const host = config.server.host;

    await app.listen({ port, host });
    
    app.log.info(`Server is running on http://${host}:${port}`);
    app.log.info(`API Documentation available at http://${host}:${port}/api/docs`);
    
  } catch (error) {
    app.log.error('Error starting server:', error);
    process.exit(1);
  }
};

/**
 * Graceful shutdown
 */
const gracefulShutdown = async (signal) => {
  app.log.info(`Received ${signal}, shutting down gracefully`);
  
  try {
    await app.close();
    await models.sequelize.close();
    app.log.info('Server closed successfully');
    process.exit(0);
  } catch (error) {
    app.log.error('Error during shutdown:', error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  app.log.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  app.log.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Start the server
if (import.meta.url === `file://${process.argv[1]}`) {
  start();
}

export default app;
