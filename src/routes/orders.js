import { validate, schemas } from "../middleware/validation.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticate, managerOrAdmin } from "../middleware/auth.js";

/**
 * Order routes with transaction control
 */
const orderRoutes = async (fastify, options) => {
    const { Order, OrderItem, Product, Cart, CartItem } = fastify.models;
    // Get user's orders
    fastify.get("/", {
        preHandler: [
            fastify.authenticate,
            validate(schemas.pagination, "query"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const userId = request.userId;
            const { page, limit, sort, order } = request.query;
            const offset = (page - 1) * limit;

            const { count, rows: orders } = await Order.findAndCountAll({
                where: { userId },
                include: ["orderItems"],
                limit,
                offset,
                order: [[sort || "createdAt", order || "DESC"]],
            });

            return reply.send({
                orders,
                pagination: {
                    page,
                    limit,
                    total: count,
                    pages: Math.ceil(count / limit),
                },
            });
        }),
    });

    // Get order by ID
    fastify.get("/:id", {
        preHandler: [
            fastify.authenticate,
            validate(schemas.uuidParam, "params"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;
            const userId = request.userId;

            const order = await Order.findOne({
                where: { id, userId },
                include: ["orderItems", "user"],
            });

            if (!order) {
                return reply.status(404).send({
                    error: "Order not found",
                    code: "ORDER_NOT_FOUND",
                });
            }

            return reply.send({ order });
        }),
    });

    // Create order from cart
    fastify.post("/", {
        preHandler: [fastify.authenticate, validate(schemas.orderCreate)],
        handler: asyncHandler(async (request, reply) => {
            const userId = request.userId;
            const { shippingAddress, billingAddress, paymentMethod, notes } =
                request.body;

            // Start transaction
            const transaction = await fastify.sequelize.transaction();

            try {
                // Get user's cart
                const cart = await Cart.findByUser(userId);
                if (!cart) {
                    await transaction.rollback();
                    return reply.status(404).send({
                        error: "Cart not found",
                        code: "CART_NOT_FOUND",
                    });
                }

                // Get cart items
                const cartItems = await CartItem.findByCart(cart.id);
                if (cartItems.length === 0) {
                    await transaction.rollback();
                    return reply.status(400).send({
                        error: "Cart is empty",
                        code: "EMPTY_CART",
                    });
                }

                // Validate inventory and calculate totals
                let subtotal = 0;
                const orderItems = [];

                for (const cartItem of cartItems) {
                    const product = await Product.findByPk(cartItem.productId, {
                        transaction,
                    });

                    if (!product || !product.isActive) {
                        await transaction.rollback();
                        return reply.status(400).send({
                            error: `Product ${cartItem.product.name} is no longer available`,
                            code: "PRODUCT_UNAVAILABLE",
                        });
                    }

                    // Check inventory
                    if (
                        product.trackInventory &&
                        product.inventory < cartItem.quantity
                    ) {
                        await transaction.rollback();
                        return reply.status(400).send({
                            error: `Insufficient inventory for ${product.name}`,
                            code: "INSUFFICIENT_INVENTORY",
                            product: product.name,
                            available: product.inventory,
                            requested: cartItem.quantity,
                        });
                    }

                    // Calculate item total
                    const itemTotal = cartItem.quantity * cartItem.unitPrice;
                    subtotal += itemTotal;

                    // Create product snapshot
                    const productSnapshot = {
                        id: product.id,
                        name: product.name,
                        sku: product.sku,
                        price: product.price,
                        image: product.images?.[0] || null,
                        category: product.category?.name || null,
                    };

                    orderItems.push({
                        productId: product.id,
                        quantity: cartItem.quantity,
                        unitPrice: cartItem.unitPrice,
                        totalPrice: itemTotal,
                        productSnapshot,
                    });
                }

                // Calculate totals (simplified - in real app, you'd calculate tax, shipping, etc.)
                const taxAmount = subtotal * 0.08; // 8% tax
                const shippingAmount = subtotal > 50 ? 0 : 5.99; // Free shipping over $50
                const totalAmount = subtotal + taxAmount + shippingAmount;

                // Generate order number
                const orderNumber = Order.generateOrderNumber();

                // Create order
                const order = await Order.create(
                    {
                        orderNumber,
                        userId,
                        status: "pending",
                        paymentStatus: "pending",
                        paymentMethod,
                        subtotal,
                        taxAmount,
                        shippingAmount,
                        totalAmount,
                        shippingAddress,
                        billingAddress: billingAddress || shippingAddress,
                        notes,
                    },
                    { transaction }
                );

                // Create order items and update inventory
                for (const itemData of orderItems) {
                    await OrderItem.create(
                        {
                            orderId: order.id,
                            ...itemData,
                        },
                        { transaction }
                    );

                    // Update product inventory
                    const product = await Product.findByPk(itemData.productId, {
                        transaction,
                    });
                    if (product && product.trackInventory) {
                        await product.updateInventory(
                            itemData.quantity,
                            "subtract"
                        );
                    }
                }

                // Clear cart
                await cart.clear();
                await cart.destroy({ transaction });

                // Commit transaction
                await transaction.commit();

                // Get complete order with items
                const completeOrder = await Order.findByPk(order.id, {
                    include: ["orderItems", "user"],
                });

                return reply.status(201).send({
                    message: "Order created successfully",
                    order: completeOrder,
                });
            } catch (error) {
                // Rollback transaction on error
                await transaction.rollback();
                throw error;
            }
        }),
    });

    // Update order status (Admin/Manager only)
    fastify.put("/:id/status", {
        preHandler: [
            fastify.authenticate,
            managerOrAdmin,
            validate(schemas.uuidParam, "params"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;
            const { status, notes } = request.body;

            if (!status) {
                return reply.status(400).send({
                    error: "Status is required",
                    code: "STATUS_REQUIRED",
                });
            }

            const validStatuses = [
                "pending",
                "confirmed",
                "processing",
                "shipped",
                "delivered",
                "cancelled",
                "refunded",
            ];
            if (!validStatuses.includes(status)) {
                return reply.status(400).send({
                    error: "Invalid status",
                    code: "INVALID_STATUS",
                    validStatuses,
                });
            }

            const order = await Order.findByPk(id, {
                include: ["orderItems"],
            });

            if (!order) {
                return reply.status(404).send({
                    error: "Order not found",
                    code: "ORDER_NOT_FOUND",
                });
            }

            // Check if status change is valid
            if (status === "cancelled" && !order.canBeCancelled()) {
                return reply.status(400).send({
                    error: "Order cannot be cancelled",
                    code: "ORDER_CANNOT_BE_CANCELLED",
                });
            }

            // Update order status
            await order.updateStatus(status, { notes });

            return reply.send({
                message: "Order status updated successfully",
                order,
            });
        }),
    });

    // Cancel order
    fastify.put("/:id/cancel", {
        preHandler: [
            fastify.authenticate,
            validate(schemas.uuidParam, "params"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;
            const { reason } = request.body;
            const userId = request.userId;

            const order = await Order.findOne({
                where: { id, userId },
                include: ["orderItems"],
            });

            if (!order) {
                return reply.status(404).send({
                    error: "Order not found",
                    code: "ORDER_NOT_FOUND",
                });
            }

            if (!order.canBeCancelled()) {
                return reply.status(400).send({
                    error: "Order cannot be cancelled",
                    code: "ORDER_CANNOT_BE_CANCELLED",
                });
            }

            // Start transaction for cancellation
            const transaction = await fastify.sequelize.transaction();

            try {
                // Update order status
                await order.updateStatus(
                    "cancelled",
                    { reason },
                    { transaction }
                );

                // Restore inventory
                for (const orderItem of order.orderItems) {
                    const product = await Product.findByPk(
                        orderItem.productId,
                        {
                            transaction,
                        }
                    );
                    if (product && product.trackInventory) {
                        await product.updateInventory(
                            orderItem.quantity,
                            "add"
                        );
                    }
                }

                await transaction.commit();

                return reply.send({
                    message: "Order cancelled successfully",
                    order,
                });
            } catch (error) {
                await transaction.rollback();
                throw error;
            }
        }),
    });

    // Get all orders (Admin/Manager only)
    fastify.get("/admin/all", {
        preHandler: [
            fastify.authenticate,
            managerOrAdmin,
            validate(schemas.pagination, "query"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { page, limit, sort, order, status } = request.query;
            const offset = (page - 1) * limit;

            const where = {};
            if (status) {
                where.status = status;
            }

            const { count, rows: orders } = await Order.findAndCountAll({
                where,
                include: ["orderItems", "user"],
                limit,
                offset,
                order: [[sort || "createdAt", order || "DESC"]],
            });

            return reply.send({
                orders,
                pagination: {
                    page,
                    limit,
                    total: count,
                    pages: Math.ceil(count / limit),
                },
            });
        }),
    });

    // Get order by ID (Admin/Manager only)
    fastify.get("/admin/:id", {
        preHandler: [
            fastify.authenticate,
            managerOrAdmin,
            validate(schemas.uuidParam, "params"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;

            const order = await Order.findByPk(id, {
                include: ["orderItems", "user"],
            });

            if (!order) {
                return reply.status(404).send({
                    error: "Order not found",
                    code: "ORDER_NOT_FOUND",
                });
            }

            return reply.send({ order });
        }),
    });

    // Update payment status (Admin/Manager only)
    fastify.put("/:id/payment-status", {
        preHandler: [
            fastify.authenticate,
            managerOrAdmin,
            validate(schemas.uuidParam, "params"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const { id } = request.params;
            const { paymentStatus, paymentId } = request.body;

            if (!paymentStatus) {
                return reply.status(400).send({
                    error: "Payment status is required",
                    code: "PAYMENT_STATUS_REQUIRED",
                });
            }

            const validStatuses = [
                "pending",
                "paid",
                "failed",
                "refunded",
                "partially_refunded",
            ];
            if (!validStatuses.includes(paymentStatus)) {
                return reply.status(400).send({
                    error: "Invalid payment status",
                    code: "INVALID_PAYMENT_STATUS",
                    validStatuses,
                });
            }

            const order = await Order.findByPk(id);

            if (!order) {
                return reply.status(404).send({
                    error: "Order not found",
                    code: "ORDER_NOT_FOUND",
                });
            }

            // Update payment status
            order.paymentStatus = paymentStatus;
            if (paymentId) {
                order.paymentId = paymentId;
            }

            await order.save();

            return reply.send({
                message: "Payment status updated successfully",
                order,
            });
        }),
    });
};

export default orderRoutes;
