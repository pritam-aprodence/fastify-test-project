import jwt from "jsonwebtoken";
import config from "../config/index.js";

// Helper to get models lazily from the request Fastify instance (preferred
// during tests) or fall back to importing the main models index which may
// initialize a DB connection.
const getModelsFromRequest = async (request) => {
    if (request && request.server && request.server.models) {
        return request.server.models;
    }

    // Dynamic import fallback
    // eslint-disable-next-line node/no-unsupported-features/es-syntax
    const imported = await import("../models/index.js");
    return imported.default || imported;
};

/**
 * Authentication middleware
 * Verifies JWT token and attaches user to request
 */
const authenticate = async (request, reply) => {
    try {
        const token = extractToken(request);

        if (!token) {
            return reply.status(401).send({
                error: "Access denied. No token provided.",
                code: "NO_TOKEN",
            });
        }

        const decoded = jwt.verify(token, config.jwt.secret);
        const models = await getModelsFromRequest(request);
        const { User } = models;
        const user = await User.findByPk(decoded.userId);

        if (!user || !user.isActive) {
            return reply.status(401).send({
                error: "Invalid token or user not found.",
                code: "INVALID_TOKEN",
            });
        }

        // Attach user to request
        request.user = user;
        request.userId = user.id;
    } catch (error) {
        if (error.name === "JsonWebTokenError") {
            return reply.status(401).send({
                error: "Invalid token.",
                code: "INVALID_TOKEN",
            });
        }

        if (error.name === "TokenExpiredError") {
            return reply.status(401).send({
                error: "Token expired.",
                code: "TOKEN_EXPIRED",
            });
        }

        return reply.status(500).send({
            error: "Authentication error.",
            code: "AUTH_ERROR",
        });
    }
};

/**
 * Optional authentication middleware
 * Verifies JWT token if present but doesn't require it
 */
const optionalAuth = async (request, reply) => {
    try {
        const token = extractToken(request);

        if (token) {
            const decoded = jwt.verify(token, config.jwt.secret);
            const models = await getModelsFromRequest(request);
            const { User } = models;
            const user = await User.findByPk(decoded.userId);

            if (user && user.isActive) {
                request.user = user;
                request.userId = user.id;
            }
        }
    } catch (error) {
        // Silently ignore authentication errors for optional auth
        console.log("Optional auth failed:", error.message);
    }
};

/**
 * Authorization middleware - checks user roles
 */
const authorize = (...roles) => {
    return async (request, reply) => {
        if (!request.user) {
            return reply.status(401).send({
                error: "Authentication required.",
                code: "AUTH_REQUIRED",
            });
        }

        if (!roles.includes(request.user.role)) {
            return reply.status(403).send({
                error: "Insufficient permissions.",
                code: "INSUFFICIENT_PERMISSIONS",
            });
        }
    };
};

/**
 * Admin only middleware
 */
const adminOnly = authorize("admin");

/**
 * Manager or Admin middleware
 */
const managerOrAdmin = authorize("manager", "admin");

/**
 * Extract token from request headers
 */
const extractToken = (request) => {
    const authHeader = request.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
        return authHeader.substring(7);
    }

    return null;
};

/**
 * Generate JWT token
 */
const generateToken = (user) => {
    const payload = {
        userId: user.id,
        email: user.email,
        role: user.role,
    };

    return jwt.sign(payload, config.jwt.secret, {
        expiresIn: config.jwt.expiresIn,
    });
};

/**
 * Generate refresh token
 */
const generateRefreshToken = (user) => {
    const payload = {
        userId: user.id,
        type: "refresh",
    };

    return jwt.sign(payload, config.jwt.secret, {
        expiresIn: "30d",
    });
};

/**
 * Verify refresh token
 */
const verifyRefreshToken = (token) => {
    try {
        const decoded = jwt.verify(token, config.jwt.secret);
        return decoded.type === "refresh" ? decoded : null;
    } catch (error) {
        return null;
    }
};

export {
    authenticate,
    optionalAuth,
    authorize,
    adminOnly,
    managerOrAdmin,
    generateToken,
    generateRefreshToken,
    verifyRefreshToken,
};
