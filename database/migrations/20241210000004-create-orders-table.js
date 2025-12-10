module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("orders", {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
                allowNull: false,
            },
            order_number: {
                type: Sequelize.STRING(50),
                allowNull: false,
                unique: true,
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: "users",
                    key: "id",
                },
                onUpdate: "CASCADE",
                onDelete: "RESTRICT",
            },
            status: {
                type: Sequelize.ENUM(
                    "pending",
                    "confirmed",
                    "processing",
                    "shipped",
                    "delivered",
                    "cancelled",
                    "refunded"
                ),
                defaultValue: "pending",
                allowNull: false,
            },
            payment_status: {
                type: Sequelize.ENUM(
                    "pending",
                    "paid",
                    "failed",
                    "refunded",
                    "partially_refunded"
                ),
                defaultValue: "pending",
                allowNull: false,
            },
            payment_method: {
                type: Sequelize.ENUM(
                    "credit_card",
                    "debit_card",
                    "paypal",
                    "cash_on_delivery",
                    "bank_transfer"
                ),
                allowNull: true,
            },
            payment_id: {
                type: Sequelize.STRING(255),
                allowNull: true,
            },
            subtotal: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: false,
            },
            tax_amount: {
                type: Sequelize.DECIMAL(10, 2),
                defaultValue: 0,
                allowNull: false,
            },
            shipping_amount: {
                type: Sequelize.DECIMAL(10, 2),
                defaultValue: 0,
                allowNull: false,
            },
            discount_amount: {
                type: Sequelize.DECIMAL(10, 2),
                defaultValue: 0,
                allowNull: false,
            },
            total_amount: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: false,
            },
            currency: {
                type: Sequelize.STRING(3),
                defaultValue: "USD",
                allowNull: false,
            },
            shipping_address: {
                type: Sequelize.JSON,
                allowNull: false,
            },
            billing_address: {
                type: Sequelize.JSON,
                allowNull: true,
            },
            notes: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            tracking_number: {
                type: Sequelize.STRING(100),
                allowNull: true,
            },
            estimated_delivery_date: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            delivered_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            cancelled_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            cancelled_reason: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            refunded_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            refunded_amount: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
            },
            meta_data: {
                type: Sequelize.JSON,
                allowNull: true,
                defaultValue: {},
            },
            created_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.NOW,
            },
            updated_at: {
                type: Sequelize.DATE,
                allowNull: false,
                defaultValue: Sequelize.NOW,
            },
            deleted_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
        });

        // Add indexes
        await queryInterface.addIndex("orders", ["order_number"], {
            unique: true,
        });
        await queryInterface.addIndex("orders", ["user_id"]);
        await queryInterface.addIndex("orders", ["status"]);
        await queryInterface.addIndex("orders", ["payment_status"]);
        await queryInterface.addIndex("orders", ["created_at"]);
        await queryInterface.addIndex("orders", ["deleted_at"]);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable("orders");
    },
};
