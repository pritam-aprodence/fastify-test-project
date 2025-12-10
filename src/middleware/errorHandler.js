import { ValidationError, UniqueConstraintError, ForeignKeyConstraintError } from 'sequelize';

/**
 * Global error handler middleware
 */
const errorHandler = (error, request, reply) => {
  console.error('Error:', error);

  // Sequelize validation errors
  if (error instanceof ValidationError) {
    const errors = error.errors.map(err => ({
      field: err.path,
      message: err.message,
      value: err.value
    }));

    return reply.status(400).send({
      error: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: errors
    });
  }

  // Sequelize unique constraint errors
  if (error instanceof UniqueConstraintError) {
    const errors = error.errors.map(err => ({
      field: err.path,
      message: `${err.path} must be unique`,
      value: err.value
    }));

    return reply.status(409).send({
      error: 'Duplicate entry',
      code: 'DUPLICATE_ERROR',
      details: errors
    });
  }

  // Sequelize foreign key constraint errors
  if (error instanceof ForeignKeyConstraintError) {
    return reply.status(400).send({
      error: 'Invalid reference',
      code: 'FOREIGN_KEY_ERROR',
      message: 'Referenced record does not exist'
    });
  }

  // JWT errors
  if (error.name === 'JsonWebTokenError') {
    return reply.status(401).send({
      error: 'Invalid token',
      code: 'INVALID_TOKEN'
    });
  }

  if (error.name === 'TokenExpiredError') {
    return reply.status(401).send({
      error: 'Token expired',
      code: 'TOKEN_EXPIRED'
    });
  }

  // File upload errors
  if (error.code === 'LIMIT_FILE_SIZE') {
    return reply.status(413).send({
      error: 'File too large',
      code: 'FILE_TOO_LARGE',
      message: 'File size exceeds the maximum allowed limit'
    });
  }

  if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    return reply.status(400).send({
      error: 'Unexpected file field',
      code: 'UNEXPECTED_FILE'
    });
  }

  // Rate limiting errors
  if (error.statusCode === 429) {
    return reply.status(429).send({
      error: 'Too many requests',
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Rate limit exceeded. Please try again later.'
    });
  }

  // Default error response
  const statusCode = error.statusCode || error.status || 500;
  const message = error.message || 'Internal server error';

  return reply.status(statusCode).send({
    error: message,
    code: error.code || 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
};

/**
 * 404 handler for undefined routes
 */
const notFoundHandler = (request, reply) => {
  return reply.status(404).send({
    error: 'Route not found',
    code: 'ROUTE_NOT_FOUND',
    message: `Route ${request.method} ${request.url} not found`
  });
};

/**
 * Async error wrapper
 * Wraps async route handlers to catch errors
 */
const asyncHandler = (fn) => {
  return async (request, reply) => {
    try {
      await fn(request, reply);
    } catch (error) {
      errorHandler(error, request, reply);
    }
  };
};

export {
  errorHandler,
  notFoundHandler,
  asyncHandler
};
