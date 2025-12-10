module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("order_items", {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
                allowNull: false,
            },
            order_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: "orders",
                    key: "id",
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE",
            },
            product_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: "products",
                    key: "id",
                },
                onUpdate: "CASCADE",
                onDelete: "RESTRICT",
            },
            quantity: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            unit_price: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: false,
            },
            total_price: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: false,
            },
            discount_amount: {
                type: Sequelize.DECIMAL(10, 2),
                defaultValue: 0,
                allowNull: false,
            },
            tax_amount: {
                type: Sequelize.DECIMAL(10, 2),
                defaultValue: 0,
                allowNull: false,
            },
            product_snapshot: {
                type: Sequelize.JSON,
                allowNull: false,
                comment: "Snapshot of product details at time of order",
            },
            status: {
                type: Sequelize.ENUM(
                    "pending",
                    "confirmed",
                    "shipped",
                    "delivered",
                    "cancelled",
                    "refunded"
                ),
                defaultValue: "pending",
                allowNull: false,
            },
            notes: {
                type: Sequelize.TEXT,
                allowNull: true,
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
        await queryInterface.addIndex("order_items", ["order_id"]);
        await queryInterface.addIndex("order_items", ["product_id"]);
        await queryInterface.addIndex("order_items", ["status"]);
        await queryInterface.addIndex("order_items", ["deleted_at"]);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable("order_items");
    },
};
