import Joi from 'joi';

/**
 * Validation middleware factory
 * Creates middleware that validates request data against Joi schema
 */
const validate = (schema, property = 'body') => {
  return async (request, reply) => {
    try {
      const { error, value } = schema.validate(request[property], {
        abortEarly: false,
        stripUnknown: true
      });

      if (error) {
        const errors = error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message,
          value: detail.context?.value
        }));

        return reply.status(400).send({
          error: 'Validation failed',
          code: 'VALIDATION_ERROR',
          details: errors
        });
      }

      // Replace the original property with validated and sanitized data
      request[property] = value;
      
    } catch (err) {
      return reply.status(500).send({
        error: 'Validation error',
        code: 'VALIDATION_ERROR'
      });
    }
  };
};

/**
 * Common validation schemas
 */
const schemas = {
  // User schemas
  userRegistration: Joi.object({
    firstName: Joi.string().min(2).max(50).required(),
    lastName: Joi.string().min(2).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).max(255).required(),
    phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).optional()
  }),

  userLogin: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  }),

  userUpdate: Joi.object({
    firstName: Joi.string().min(2).max(50).optional(),
    lastName: Joi.string().min(2).max(50).optional(),
    phone: Joi.string().pattern(/^[\+]?[1-9][\d]{0,15}$/).optional(),
    address: Joi.object({
      street: Joi.string().optional(),
      city: Joi.string().optional(),
      state: Joi.string().optional(),
      zipCode: Joi.string().optional(),
      country: Joi.string().optional()
    }).optional()
  }),

  // Product schemas
  productCreate: Joi.object({
    name: Joi.string().min(2).max(200).required(),
    description: Joi.string().optional(),
    shortDescription: Joi.string().max(500).optional(),
    sku: Joi.string().required(),
    price: Joi.number().min(0).required(),
    comparePrice: Joi.number().min(0).optional(),
    costPrice: Joi.number().min(0).optional(),
    categoryId: Joi.string().uuid().required(),
    brand: Joi.string().max(100).optional(),
    weight: Joi.number().min(0).optional(),
    dimensions: Joi.object().optional(),
    images: Joi.array().items(Joi.string()).optional(),
    inventory: Joi.number().integer().min(0).optional(),
    lowStockThreshold: Joi.number().integer().min(0).optional(),
    trackInventory: Joi.boolean().optional(),
    isActive: Joi.boolean().optional(),
    isFeatured: Joi.boolean().optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    seoTitle: Joi.string().max(200).optional(),
    seoDescription: Joi.string().max(500).optional(),
    seoKeywords: Joi.string().max(500).optional()
  }),

  productUpdate: Joi.object({
    name: Joi.string().min(2).max(200).optional(),
    description: Joi.string().optional(),
    shortDescription: Joi.string().max(500).optional(),
    sku: Joi.string().optional(),
    price: Joi.number().min(0).optional(),
    comparePrice: Joi.number().min(0).optional(),
    costPrice: Joi.number().min(0).optional(),
    categoryId: Joi.string().uuid().optional(),
    brand: Joi.string().max(100).optional(),
    weight: Joi.number().min(0).optional(),
    dimensions: Joi.object().optional(),
    images: Joi.array().items(Joi.string()).optional(),
    inventory: Joi.number().integer().min(0).optional(),
    lowStockThreshold: Joi.number().integer().min(0).optional(),
    trackInventory: Joi.boolean().optional(),
    isActive: Joi.boolean().optional(),
    isFeatured: Joi.boolean().optional(),
    tags: Joi.array().items(Joi.string()).optional(),
    seoTitle: Joi.string().max(200).optional(),
    seoDescription: Joi.string().max(500).optional(),
    seoKeywords: Joi.string().max(500).optional()
  }),

  // Category schemas
  categoryCreate: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    description: Joi.string().optional(),
    image: Joi.string().optional(),
    parentId: Joi.string().uuid().optional(),
    isActive: Joi.boolean().optional(),
    sortOrder: Joi.number().integer().optional(),
    metaData: Joi.object().optional()
  }),

  categoryUpdate: Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    description: Joi.string().optional(),
    image: Joi.string().optional(),
    parentId: Joi.string().uuid().optional(),
    isActive: Joi.boolean().optional(),
    sortOrder: Joi.number().integer().optional(),
    metaData: Joi.object().optional()
  }),

  // Order schemas
  orderCreate: Joi.object({
    shippingAddress: Joi.object({
      street: Joi.string().required(),
      city: Joi.string().required(),
      state: Joi.string().required(),
      zipCode: Joi.string().required(),
      country: Joi.string().required()
    }).required(),
    billingAddress: Joi.object({
      street: Joi.string().required(),
      city: Joi.string().required(),
      state: Joi.string().required(),
      zipCode: Joi.string().required(),
      country: Joi.string().required()
    }).optional(),
    paymentMethod: Joi.string().valid('credit_card', 'debit_card', 'paypal', 'cash_on_delivery', 'bank_transfer').required(),
    notes: Joi.string().optional()
  }),

  orderUpdate: Joi.object({
    status: Joi.string().valid('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded').optional(),
    paymentStatus: Joi.string().valid('pending', 'paid', 'failed', 'refunded', 'partially_refunded').optional(),
    trackingNumber: Joi.string().optional(),
    notes: Joi.string().optional()
  }),

  // Cart schemas
  cartItemAdd: Joi.object({
    productId: Joi.string().uuid().required(),
    quantity: Joi.number().integer().min(1).required(),
    notes: Joi.string().optional()
  }),

  cartItemUpdate: Joi.object({
    quantity: Joi.number().integer().min(1).required(),
    notes: Joi.string().optional()
  }),

  // Query parameters
  pagination: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sort: Joi.string().optional(),
    order: Joi.string().valid('ASC', 'DESC').default('DESC')
  }),

  search: Joi.object({
    q: Joi.string().min(1).optional(),
    category: Joi.string().uuid().optional(),
    minPrice: Joi.number().min(0).optional(),
    maxPrice: Joi.number().min(0).optional(),
    inStock: Joi.boolean().optional(),
    featured: Joi.boolean().optional()
  }),

  // UUID parameter
  uuidParam: Joi.object({
    id: Joi.string().uuid().required()
  })
};

export {
  validate,
  schemas
};
