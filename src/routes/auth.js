import {
    generateToken,
    generateRefreshToken,
    verifyRefreshToken,
} from "../middleware/auth.js";
import { validate, schemas } from "../middleware/validation.js";
import { asyncHandler } from "../middleware/errorHandler.js";

/**
 * Authentication routes
 */
const authRoutes = async (fastify, options) => {
    const { User } = fastify.models;
    // Register user
    fastify.post("/register", {
        preHandler: [validate(schemas.userRegistration)],
        handler: asyncHandler(async (request, reply) => {
            const { firstName, lastName, email, password, phone } =
                request.body;

            // Check if user already exists
            const existingUser = await User.findByEmail(email);
            if (existingUser) {
                return reply.status(409).send({
                    error: "User already exists",
                    code: "USER_EXISTS",
                });
            }

            // Create new user
            const user = await User.create({
                firstName,
                lastName,
                email,
                password,
                phone,
            });

            // Generate tokens
            const token = generateToken(user);
            const refreshToken = generateRefreshToken(user);

            return reply.status(201).send({
                message: "User registered successfully",
                user: user.toJSON(),
                token,
                refreshToken,
            });
        }),
    });

    // Login user
    fastify.post("/login", {
        preHandler: [validate(schemas.userLogin)],
        handler: asyncHandler(async (request, reply) => {
            const { email, password } = request.body;

            // Find user by email
            const user = await User.findByEmail(email);
            if (!user) {
                return reply.status(401).send({
                    error: "Invalid credentials",
                    code: "INVALID_CREDENTIALS",
                });
            }

            // Check if user is active
            if (!user.isActive) {
                return reply.status(401).send({
                    error: "Account is deactivated",
                    code: "ACCOUNT_DEACTIVATED",
                });
            }

            // Validate password
            const isValidPassword = await user.validatePassword(password);
            if (!isValidPassword) {
                return reply.status(401).send({
                    error: "Invalid credentials",
                    code: "INVALID_CREDENTIALS",
                });
            }

            // Update last login
            user.lastLoginAt = new Date();
            await user.save();

            // Generate tokens
            const token = generateToken(user);
            const refreshToken = generateRefreshToken(user);

            return reply.send({
                message: "Login successful",
                user: user.toJSON(),
                token,
                refreshToken,
            });
        }),
    });

    // Refresh token
    fastify.post("/refresh", {
        handler: asyncHandler(async (request, reply) => {
            const { refreshToken } = request.body;

            if (!refreshToken) {
                return reply.status(401).send({
                    error: "Refresh token required",
                    code: "REFRESH_TOKEN_REQUIRED",
                });
            }

            // Verify refresh token
            const decoded = verifyRefreshToken(refreshToken);
            if (!decoded) {
                return reply.status(401).send({
                    error: "Invalid refresh token",
                    code: "INVALID_REFRESH_TOKEN",
                });
            }

            // Find user
            const user = await User.findByPk(decoded.userId);
            if (!user || !user.isActive) {
                return reply.status(401).send({
                    error: "User not found or inactive",
                    code: "USER_NOT_FOUND",
                });
            }

            // Generate new tokens
            const newToken = generateToken(user);
            const newRefreshToken = generateRefreshToken(user);

            return reply.send({
                message: "Token refreshed successfully",
                token: newToken,
                refreshToken: newRefreshToken,
            });
        }),
    });

    // Logout (client-side token removal, but we can track it)
    fastify.post("/logout", {
        preHandler: [fastify.authenticate],
        handler: asyncHandler(async (request, reply) => {
            // In a real application, you might want to blacklist the token
            // For now, we'll just return success
            return reply.send({
                message: "Logout successful",
            });
        }),
    });

    // Get current user profile
    fastify.get("/me", {
        preHandler: [fastify.authenticate],
        handler: asyncHandler(async (request, reply) => {
            return reply.send({
                user: request.user.toJSON(),
            });
        }),
    });

    // Update user profile
    fastify.put("/me", {
        preHandler: [fastify.authenticate, validate(schemas.userUpdate)],
        handler: asyncHandler(async (request, reply) => {
            const { firstName, lastName, phone, address } = request.body;
            const user = request.user;

            // Update user fields
            if (firstName !== undefined) user.firstName = firstName;
            if (lastName !== undefined) user.lastName = lastName;
            if (phone !== undefined) user.phone = phone;
            if (address !== undefined)
                user.address = { ...user.address, ...address };

            await user.save();

            return reply.send({
                message: "Profile updated successfully",
                user: user.toJSON(),
            });
        }),
    });

    // Change password
    fastify.put("/change-password", {
        preHandler: [fastify.authenticate],
        handler: asyncHandler(async (request, reply) => {
            const { currentPassword, newPassword } = request.body;

            if (!currentPassword || !newPassword) {
                return reply.status(400).send({
                    error: "Current password and new password are required",
                    code: "MISSING_PASSWORDS",
                });
            }

            if (newPassword.length < 6) {
                return reply.status(400).send({
                    error: "New password must be at least 6 characters long",
                    code: "PASSWORD_TOO_SHORT",
                });
            }

            const user = request.user;

            // Validate current password
            const isValidPassword = await user.validatePassword(
                currentPassword
            );
            if (!isValidPassword) {
                return reply.status(401).send({
                    error: "Current password is incorrect",
                    code: "INVALID_CURRENT_PASSWORD",
                });
            }

            // Update password
            user.password = newPassword;
            await user.save();

            return reply.send({
                message: "Password changed successfully",
            });
        }),
    });

    // Forgot password (placeholder - would need email service)
    fastify.post("/forgot-password", {
        handler: asyncHandler(async (request, reply) => {
            const { email } = request.body;

            if (!email) {
                return reply.status(400).send({
                    error: "Email is required",
                    code: "EMAIL_REQUIRED",
                });
            }

            const user = await User.findByEmail(email);
            if (!user) {
                // Don't reveal if user exists or not
                return reply.send({
                    message:
                        "If the email exists, a password reset link has been sent",
                });
            }

            // In a real application, you would:
            // 1. Generate a password reset token
            // 2. Send an email with the reset link
            // 3. Store the token with expiration

            return reply.send({
                message:
                    "If the email exists, a password reset link has been sent",
            });
        }),
    });
};

export default authRoutes;
