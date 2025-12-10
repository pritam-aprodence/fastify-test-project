import fastify from "fastify";
import config from "../../config/index.js";
import registerRoutes from "../../routes/index.js";
import { registerRateLimiters } from "../../middleware/rateLimiter.js";
import {
    errorHandler,
    notFoundHandler,
} from "../../middleware/errorHandler.js";
import { authenticate } from "../../middleware/auth.js";

/**
 * Create a test Fastify app instance
 */
export const createTestApp = async () => {
    const app = fastify({ logger: false });

    // Register plugins
    await registerPlugins(app);
    await registerDecorators(app);
    registerHooks(app);

    // Register routes
    await registerRoutes(app);

    return app;
};

/**
 * Register plugins for testing
 */
const registerPlugins = async (app) => {
    // Security plugins
    const helmet = await import("@fastify/helmet");
    await app.register(helmet.default, {
        contentSecurityPolicy: false,
    });

    const cors = await import("@fastify/cors");
    await app.register(cors.default, {
        origin: true,
        credentials: true,
    });

    // JWT authentication
    const jwt = await import("@fastify/jwt");
    await app.register(jwt.default, {
        secret: config.jwt.secret,
    });

    // Rate limiting (disabled for tests)
    // await registerRateLimiters(app);
};

/**
 * Register decorators for testing
 */
const registerDecorators = async (app) => {
    // Add models to fastify instance. During tests we want to use the in-memory
    // sqlite models created by the test setup instead of the main models that
    // attempt to connect to MySQL on import.
    let runtimeModels = null;
    if (process.env.NODE_ENV === "test") {
        // import the test setup which exports the in-memory models
        const testSetup = await import("../../tests/setup.js");
        runtimeModels = testSetup.models;
    } else {
        // production/dev models (this may open a DB connection)
        const prodModels = await import("../../models/index.js");
        runtimeModels = prodModels.default || prodModels;
    }

    app.decorate("models", runtimeModels);
    app.decorate("sequelize", runtimeModels.sequelize);

    // Add authentication decorator
    app.decorate("authenticate", async (request, reply) => {
        return authenticate(request, reply);
    });

    // Add config decorator
    app.decorate("config", config);
};

/**
 * Register hooks for testing
 */
const registerHooks = (app) => {
    // Error handling
    app.setErrorHandler(errorHandler);

    // 404 handler
    app.setNotFoundHandler(notFoundHandler);
};
