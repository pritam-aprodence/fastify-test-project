module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("carts", {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
                allowNull: false,
            },
            user_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: "users",
                    key: "id",
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE",
            },
            session_id: {
                type: Sequelize.STRING(255),
                allowNull: true,
                comment: "For guest users",
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                defaultValue: true,
                allowNull: false,
            },
            expires_at: {
                type: Sequelize.DATE,
                allowNull: true,
                comment: "Cart expiration for guest users",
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
        await queryInterface.addIndex("carts", ["user_id"]);
        await queryInterface.addIndex("carts", ["session_id"]);
        await queryInterface.addIndex("carts", ["is_active"]);
        await queryInterface.addIndex("carts", ["expires_at"]);
        await queryInterface.addIndex("carts", ["deleted_at"]);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable("carts");
    },
};
