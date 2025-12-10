import { validate, schemas } from "../middleware/validation.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { authenticate, optionalAuth } from "../middleware/auth.js";

/**
 * Cart routes
 */
const cartRoutes = async (fastify, options) => {
    const { Cart, CartItem, Product } = fastify.models;
    // Get user's cart
    fastify.get("/", {
        preHandler: [fastify.authenticate],
        handler: asyncHandler(async (request, reply) => {
            const userId = request.userId;

            let cart = await Cart.findByUser(userId);

            if (!cart) {
                cart = await Cart.createForUser(userId);
            }

            const cartItems = await CartItem.findByCart(cart.id);
            const total = await cart.calculateTotal();
            const itemCount = await cart.getItemCount();

            return reply.send({
                cart: {
                    id: cart.id,
                    itemCount,
                    total,
                    items: cartItems,
                },
            });
        }),
    });

    // Add item to cart
    fastify.post("/items", {
        preHandler: [fastify.authenticate, validate(schemas.cartItemAdd)],
        handler: asyncHandler(async (request, reply) => {
            const userId = request.userId;
            const { productId, quantity, notes } = request.body;

            // Check if product exists and is active
            const product = await Product.findOne({
                where: { id: productId, isActive: true },
            });

            if (!product) {
                return reply.status(404).send({
                    error: "Product not found",
                    code: "PRODUCT_NOT_FOUND",
                });
            }

            // Check inventory
            if (product.trackInventory && product.inventory < quantity) {
                return reply.status(400).send({
                    error: "Insufficient inventory",
                    code: "INSUFFICIENT_INVENTORY",
                    available: product.inventory,
                });
            }

            // Get or create cart
            let cart = await Cart.findByUser(userId);
            if (!cart) {
                cart = await Cart.createForUser(userId);
            }

            // Add item to cart
            const cartItem = await CartItem.addToCart(
                cart.id,
                productId,
                quantity,
                product.price
            );

            if (notes) {
                cartItem.notes = notes;
                await cartItem.save();
            }

            // Get updated cart
            const cartItems = await CartItem.findByCart(cart.id);
            const total = await cart.calculateTotal();
            const itemCount = await cart.getItemCount();

            return reply.status(201).send({
                message: "Item added to cart successfully",
                cart: {
                    id: cart.id,
                    itemCount,
                    total,
                    items: cartItems,
                },
            });
        }),
    });

    // Update cart item quantity
    fastify.put("/items/:id", {
        preHandler: [
            fastify.authenticate,
            validate(schemas.uuidParam, "params"),
            validate(schemas.cartItemUpdate),
        ],
        handler: asyncHandler(async (request, reply) => {
            const userId = request.userId;
            const { id } = request.params;
            const { quantity, notes } = request.body;

            // Find cart item
            const cartItem = await CartItem.findByPk(id, {
                include: ["cart", "product"],
            });

            if (!cartItem) {
                return reply.status(404).send({
                    error: "Cart item not found",
                    code: "CART_ITEM_NOT_FOUND",
                });
            }

            // Verify cart belongs to user
            if (cartItem.cart.userId !== userId) {
                return reply.status(403).send({
                    error: "Access denied",
                    code: "ACCESS_DENIED",
                });
            }

            // Check inventory if increasing quantity
            if (quantity > cartItem.quantity) {
                const additionalQuantity = quantity - cartItem.quantity;
                if (
                    cartItem.product.trackInventory &&
                    cartItem.product.inventory < additionalQuantity
                ) {
                    return reply.status(400).send({
                        error: "Insufficient inventory",
                        code: "INSUFFICIENT_INVENTORY",
                        available: cartItem.product.inventory,
                    });
                }
            }

            // Update cart item
            await cartItem.updateQuantity(quantity);

            if (notes !== undefined) {
                cartItem.notes = notes;
                await cartItem.save();
            }

            // Get updated cart
            const cart = cartItem.cart;
            const cartItems = await CartItem.findByCart(cart.id);
            const total = await cart.calculateTotal();
            const itemCount = await cart.getItemCount();

            return reply.send({
                message: "Cart item updated successfully",
                cart: {
                    id: cart.id,
                    itemCount,
                    total,
                    items: cartItems,
                },
            });
        }),
    });

    // Remove item from cart
    fastify.delete("/items/:id", {
        preHandler: [
            fastify.authenticate,
            validate(schemas.uuidParam, "params"),
        ],
        handler: asyncHandler(async (request, reply) => {
            const userId = request.userId;
            const { id } = request.params;

            // Find cart item
            const cartItem = await CartItem.findByPk(id, {
                include: ["cart"],
            });

            if (!cartItem) {
                return reply.status(404).send({
                    error: "Cart item not found",
                    code: "CART_ITEM_NOT_FOUND",
                });
            }

            // Verify cart belongs to user
            if (cartItem.cart.userId !== userId) {
                return reply.status(403).send({
                    error: "Access denied",
                    code: "ACCESS_DENIED",
                });
            }

            // Remove item
            await cartItem.destroy();

            // Get updated cart
            const cart = cartItem.cart;
            const cartItems = await CartItem.findByCart(cart.id);
            const total = await cart.calculateTotal();
            const itemCount = await cart.getItemCount();

            return reply.send({
                message: "Item removed from cart successfully",
                cart: {
                    id: cart.id,
                    itemCount,
                    total,
                    items: cartItems,
                },
            });
        }),
    });

    // Clear cart
    fastify.delete("/", {
        preHandler: [fastify.authenticate],
        handler: asyncHandler(async (request, reply) => {
            const userId = request.userId;

            const cart = await Cart.findByUser(userId);
            if (!cart) {
                return reply.status(404).send({
                    error: "Cart not found",
                    code: "CART_NOT_FOUND",
                });
            }

            await cart.clear();

            return reply.send({
                message: "Cart cleared successfully",
                cart: {
                    id: cart.id,
                    itemCount: 0,
                    total: 0,
                    items: [],
                },
            });
        }),
    });

    // Get cart count (for header display)
    fastify.get("/count", {
        preHandler: [fastify.authenticate],
        handler: asyncHandler(async (request, reply) => {
            const userId = request.userId;

            const cart = await Cart.findByUser(userId);
            if (!cart) {
                return reply.send({ count: 0 });
            }

            const itemCount = await cart.getItemCount();
            return reply.send({ count: itemCount });
        }),
    });

    // Merge guest cart with user cart (for when user logs in)
    fastify.post("/merge", {
        preHandler: [fastify.authenticate],
        handler: asyncHandler(async (request, reply) => {
            const userId = request.userId;
            const { sessionId } = request.body;

            if (!sessionId) {
                return reply.status(400).send({
                    error: "Session ID is required",
                    code: "SESSION_ID_REQUIRED",
                });
            }

            // Get guest cart
            const guestCart = await Cart.findBySession(sessionId);
            if (!guestCart) {
                return reply.send({
                    message: "No guest cart found to merge",
                });
            }

            // Get or create user cart
            let userCart = await Cart.findByUser(userId);
            if (!userCart) {
                userCart = await Cart.createForUser(userId);
            }

            // Get guest cart items
            const guestCartItems = await CartItem.findByCart(guestCart.id);

            // Merge items
            for (const guestItem of guestCartItems) {
                const existingItem = await CartItem.findByCartAndProduct(
                    userCart.id,
                    guestItem.productId
                );

                if (existingItem) {
                    // Add quantities together
                    await existingItem.increaseQuantity(guestItem.quantity);
                } else {
                    // Create new item
                    await CartItem.create({
                        cartId: userCart.id,
                        productId: guestItem.productId,
                        quantity: guestItem.quantity,
                        unitPrice: guestItem.unitPrice,
                        totalPrice: guestItem.totalPrice,
                        notes: guestItem.notes,
                    });
                }
            }

            // Clear guest cart
            await guestCart.clear();
            await guestCart.destroy();

            // Get updated user cart
            const cartItems = await CartItem.findByCart(userCart.id);
            const total = await userCart.calculateTotal();
            const itemCount = await userCart.getItemCount();

            return reply.send({
                message: "Cart merged successfully",
                cart: {
                    id: userCart.id,
                    itemCount,
                    total,
                    items: cartItems,
                },
            });
        }),
    });
};

export default cartRoutes;
