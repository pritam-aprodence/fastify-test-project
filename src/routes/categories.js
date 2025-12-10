import { validate, schemas } from "../middleware/validation.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { adminOnly, managerOrAdmin } from "../middleware/auth.js";

/**
 * Category routes
 */
const categoryRoutes = async (fastify, options) => {
    const { Product, Category } = fastify.models;
    // Get all categories
    fastify.get("/", {
        handler: asyncHandler(async (request, reply) => {
            const categories = await Category.findActiveCategories();
            return reply.send({ categories });
        }),
    });

    // Get category by ID
    fastify.get("/:id", {
        preHandler: [validate(schemas.uuidParam, "params")],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;

            const category = await Category.findOne({
                where: { id, isActive: true },
                include: [
                    {
                        model: Category,
                        as: "children",
                        where: { isActive: true },
                        required: false,
                    },
                    {
                        model: Category,
                        as: "parent",
                        required: false,
                    },
                ],
            });

            if (!category) {
                return reply.status(404).send({
                    error: "Category not found",
                    code: "CATEGORY_NOT_FOUND",
                });
            }

            return reply.send({ category });
        }),
    });

    // Get products by category
    fastify.get("/:id/products", {
        preHandler: [
            validate(schemas.uuidParam, "params"),
            validate(schemas.pagination, "query"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;
            const { page, limit, sort, order } = request.query;

            const offset = (page - 1) * limit;

            // Check if category exists
            const category = await Category.findByPk(id);
            if (!category) {
                return reply.status(404).send({
                    error: "Category not found",
                    code: "CATEGORY_NOT_FOUND",
                });
            }

            const { count, rows: products } = await Product.findAndCountAll({
                where: { categoryId: id, isActive: true },
                include: ["category"],
                limit,
                offset,
                order: [[sort || "createdAt", order || "DESC"]],
            });

            return reply.send({
                category,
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

    // Get subcategories
    fastify.get("/:id/children", {
        preHandler: [validate(schemas.uuidParam, "params")],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;

            const children = await Category.findByParent(id);
            return reply.send({ categories: children });
        }),
    });

    // Create category (Admin/Manager only)
    fastify.post("/", {
        preHandler: [
            fastify.authenticate,
            managerOrAdmin,
            validate(schemas.categoryCreate),
        ],
        handler: asyncHandler(async (request, reply) => {
            const categoryData = request.body;

            // Check if parent category exists (if specified)
            if (categoryData.parentId) {
                const parentCategory = await Category.findByPk(
                    categoryData.parentId
                );
                if (!parentCategory) {
                    return reply.status(400).send({
                        error: "Parent category not found",
                        code: "PARENT_CATEGORY_NOT_FOUND",
                    });
                }
            }

            // Check if category name already exists
            const existingCategory = await Category.findOne({
                where: { name: categoryData.name },
            });

            if (existingCategory) {
                return reply.status(409).send({
                    error: "Category with this name already exists",
                    code: "CATEGORY_NAME_EXISTS",
                });
            }

            const category = await Category.create(categoryData);

            return reply.status(201).send({
                message: "Category created successfully",
                category,
            });
        }),
    });

    // Update category (Admin/Manager only)
    fastify.put("/:id", {
        preHandler: [
            fastify.authenticate,
            managerOrAdmin,
            validate(schemas.uuidParam, "params"),
            validate(schemas.categoryUpdate),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;
            const updateData = request.body;

            const category = await Category.findByPk(id);
            if (!category) {
                return reply.status(404).send({
                    error: "Category not found",
                    code: "CATEGORY_NOT_FOUND",
                });
            }

            // Check if parent category exists (if being updated)
            if (updateData.parentId) {
                if (updateData.parentId === id) {
                    return reply.status(400).send({
                        error: "Category cannot be its own parent",
                        code: "INVALID_PARENT",
                    });
                }

                const parentCategory = await Category.findByPk(
                    updateData.parentId
                );
                if (!parentCategory) {
                    return reply.status(400).send({
                        error: "Parent category not found",
                        code: "PARENT_CATEGORY_NOT_FOUND",
                    });
                }
            }

            // Check if category name already exists (if being updated)
            if (updateData.name && updateData.name !== category.name) {
                const existingCategory = await Category.findOne({
                    where: { name: updateData.name },
                });

                if (existingCategory) {
                    return reply.status(409).send({
                        error: "Category with this name already exists",
                        code: "CATEGORY_NAME_EXISTS",
                    });
                }
            }

            await category.update(updateData);

            return reply.send({
                message: "Category updated successfully",
                category,
            });
        }),
    });

    // Delete category (Admin only)
    fastify.delete("/:id", {
        preHandler: [
            fastify.authenticate,
            adminOnly,
            validate(schemas.uuidParam, "params"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;

            const category = await Category.findByPk(id);
            if (!category) {
                return reply.status(404).send({
                    error: "Category not found",
                    code: "CATEGORY_NOT_FOUND",
                });
            }

            // Check if category has products
            const productCount = await Product.count({
                where: { categoryId: id },
            });

            if (productCount > 0) {
                return reply.status(400).send({
                    error: "Cannot delete category with products",
                    code: "CATEGORY_HAS_PRODUCTS",
                    productCount,
                });
            }

            // Check if category has children
            const childrenCount = await Category.count({
                where: { parentId: id },
            });

            if (childrenCount > 0) {
                return reply.status(400).send({
                    error: "Cannot delete category with subcategories",
                    code: "CATEGORY_HAS_CHILDREN",
                    childrenCount,
                });
            }

            // Soft delete
            await category.destroy();

            return reply.send({
                message: "Category deleted successfully",
            });
        }),
    });

    // Get category tree (hierarchical structure)
    fastify.get("/tree/all", {
        handler: asyncHandler(async (request, reply) => {
            const categories = await Category.findAll({
                where: { isActive: true },
                order: [
                    ["sortOrder", "ASC"],
                    ["name", "ASC"],
                ],
            });

            // Build tree structure
            const categoryMap = new Map();
            const rootCategories = [];

            // First pass: create map of all categories
            categories.forEach((category) => {
                categoryMap.set(category.id, {
                    ...category.toJSON(),
                    children: [],
                });
            });

            // Second pass: build tree structure
            categories.forEach((category) => {
                const categoryNode = categoryMap.get(category.id);
                if (category.parentId) {
                    const parent = categoryMap.get(category.parentId);
                    if (parent) {
                        parent.children.push(categoryNode);
                    }
                } else {
                    rootCategories.push(categoryNode);
                }
            });

            return reply.send({ categories: rootCategories });
        }),
    });
};

export default categoryRoutes;
