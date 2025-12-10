import { validate, schemas } from "../middleware/validation.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { adminOnly, managerOrAdmin } from "../middleware/auth.js";

/**
 * Product routes
 */
const productRoutes = async (fastify, options) => {
    const { Product, Category } = fastify.models;
    // Get all products with pagination and filtering
    fastify.get("/", {
        preHandler: [
            validate(schemas.pagination, "query"),
            validate(schemas.search, "query"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { page, limit, sort, order } = request.query;
            const { q, category, minPrice, maxPrice, inStock, featured } =
                request.query;

            const offset = (page - 1) * limit;
            const where = { isActive: true };

            // Apply filters
            if (q) {
                where[fastify.sequelize.Sequelize.Op.or] = [
                    {
                        name: {
                            [fastify.sequelize.Sequelize.Op.like]: `%${q}%`,
                        },
                    },
                    {
                        description: {
                            [fastify.sequelize.Sequelize.Op.like]: `%${q}%`,
                        },
                    },
                    {
                        tags: {
                            [fastify.sequelize.Sequelize.Op.like]: `%${q}%`,
                        },
                    },
                ];
            }

            if (category) {
                where.categoryId = category;
            }

            if (minPrice !== undefined || maxPrice !== undefined) {
                where.price = {};
                if (minPrice !== undefined)
                    where.price[fastify.sequelize.Sequelize.Op.gte] = minPrice;
                if (maxPrice !== undefined)
                    where.price[fastify.sequelize.Sequelize.Op.lte] = maxPrice;
            }

            if (inStock !== undefined) {
                if (inStock) {
                    where.inventory = {
                        [fastify.sequelize.Sequelize.Op.gt]: 0,
                    };
                } else {
                    where.inventory = {
                        [fastify.sequelize.Sequelize.Op.eq]: 0,
                    };
                }
            }

            if (featured !== undefined) {
                where.isFeatured = featured;
            }

            const { count, rows: products } = await Product.findAndCountAll({
                where,
                include: ["category"],
                limit,
                offset,
                order: [[sort || "createdAt", order || "DESC"]],
            });

            return reply.send({
                products,
                pagination: {
                    page,
                    limit,
                    total: count,
                    pages: Math.ceil(count / limit),
                },
            });
        }),
    });

    // Get featured products
    fastify.get("/featured", {
        handler: asyncHandler(async (request, reply) => {
            const products = await Product.findFeaturedProducts();
            return reply.send({ products });
        }),
    });

    // Get product by ID
    fastify.get("/:id", {
        preHandler: [validate(schemas.uuidParam, "params")],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;

            const product = await Product.findOne({
                where: { id, isActive: true },
                include: ["category"],
            });

            if (!product) {
                return reply.status(404).send({
                    error: "Product not found",
                    code: "PRODUCT_NOT_FOUND",
                });
            }

            return reply.send({ product });
        }),
    });

    // Create product (Admin/Manager only)
    fastify.post("/", {
        preHandler: [
            fastify.authenticate,
            managerOrAdmin,
            validate(schemas.productCreate),
        ],
        handler: asyncHandler(async (request, reply) => {
            const productData = request.body;

            // Check if category exists
            const category = await Category.findByPk(productData.categoryId);
            if (!category) {
                return reply.status(400).send({
                    error: "Category not found",
                    code: "CATEGORY_NOT_FOUND",
                });
            }

            // Check if SKU already exists
            const existingProduct = await Product.findOne({
                where: { sku: productData.sku },
            });

            if (existingProduct) {
                return reply.status(409).send({
                    error: "Product with this SKU already exists",
                    code: "SKU_EXISTS",
                });
            }

            const product = await Product.create(productData);

            return reply.status(201).send({
                message: "Product created successfully",
                product,
            });
        }),
    });

    // Update product (Admin/Manager only)
    fastify.put("/:id", {
        preHandler: [
            fastify.authenticate,
            managerOrAdmin,
            validate(schemas.uuidParam, "params"),
            validate(schemas.productUpdate),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;
            const updateData = request.body;

            const product = await Product.findByPk(id);
            if (!product) {
                return reply.status(404).send({
                    error: "Product not found",
                    code: "PRODUCT_NOT_FOUND",
                });
            }

            // Check if category exists (if being updated)
            if (updateData.categoryId) {
                const category = await Category.findByPk(updateData.categoryId);
                if (!category) {
                    return reply.status(400).send({
                        error: "Category not found",
                        code: "CATEGORY_NOT_FOUND",
                    });
                }
            }

            // Check if SKU already exists (if being updated)
            if (updateData.sku && updateData.sku !== product.sku) {
                const existingProduct = await Product.findOne({
                    where: { sku: updateData.sku },
                });

                if (existingProduct) {
                    return reply.status(409).send({
                        error: "Product with this SKU already exists",
                        code: "SKU_EXISTS",
                    });
                }
            }

            await product.update(updateData);

            return reply.send({
                message: "Product updated successfully",
                product,
            });
        }),
    });

    // Delete product (Admin only)
    fastify.delete("/:id", {
        preHandler: [
            fastify.authenticate,
            adminOnly,
            validate(schemas.uuidParam, "params"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;

            const product = await Product.findByPk(id);
            if (!product) {
                return reply.status(404).send({
                    error: "Product not found",
                    code: "PRODUCT_NOT_FOUND",
                });
            }

            // Soft delete
            await product.destroy();

            return reply.send({
                message: "Product deleted successfully",
            });
        }),
    });

    // Update product inventory (Admin/Manager only)
    fastify.put("/:id/inventory", {
        preHandler: [
            fastify.authenticate,
            managerOrAdmin,
            validate(schemas.uuidParam, "params"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;
            const { quantity, operation = "set" } = request.body;

            if (typeof quantity !== "number" || quantity < 0) {
                return reply.status(400).send({
                    error: "Valid quantity is required",
                    code: "INVALID_QUANTITY",
                });
            }

            const product = await Product.findByPk(id);
            if (!product) {
                return reply.status(404).send({
                    error: "Product not found",
                    code: "PRODUCT_NOT_FOUND",
                });
            }

            if (!product.trackInventory) {
                return reply.status(400).send({
                    error: "Product does not track inventory",
                    code: "INVENTORY_NOT_TRACKED",
                });
            }

            // Update inventory based on operation
            switch (operation) {
                case "set":
                    product.inventory = quantity;
                    break;
                case "add":
                    product.inventory += quantity;
                    break;
                case "subtract":
                    product.inventory = Math.max(
                        0,
                        product.inventory - quantity
                    );
                    break;
                default:
                    return reply.status(400).send({
                        error: "Invalid operation. Use: set, add, or subtract",
                        code: "INVALID_OPERATION",
                    });
            }

            await product.save();

            return reply.send({
                message: "Inventory updated successfully",
                product: {
                    id: product.id,
                    name: product.name,
                    inventory: product.inventory,
                    isLowStock: product.isLowStock(),
                },
            });
        }),
    });

    // Get low stock products (Admin/Manager only)
    fastify.get("/admin/low-stock", {
        preHandler: [fastify.authenticate, managerOrAdmin],
        handler: asyncHandler(async (request, reply) => {
            const products = await Product.findAll({
                where: {
                    isActive: true,
                    trackInventory: true,
                    inventory: {
                        [fastify.sequelize.Sequelize.Op.lte]:
                            fastify.sequelize.Sequelize.col(
                                "low_stock_threshold"
                            ),
                    },
                },
                include: ["category"],
                order: [["inventory", "ASC"]],
            });

            return reply.send({ products });
        }),
    });
};

export default productRoutes;
