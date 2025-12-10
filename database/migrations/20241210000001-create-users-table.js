module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("users", {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
                allowNull: false,
            },
            first_name: {
                type: Sequelize.STRING(50),
                allowNull: false,
            },
            last_name: {
                type: Sequelize.STRING(50),
                allowNull: false,
            },
            email: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true,
            },
            password: {
                type: Sequelize.STRING(255),
                allowNull: false,
            },
            phone: {
                type: Sequelize.STRING(20),
                allowNull: true,
            },
            role: {
                type: Sequelize.ENUM("customer", "admin", "manager"),
                defaultValue: "customer",
                allowNull: false,
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                defaultValue: true,
                allowNull: false,
            },
            email_verified: {
                type: Sequelize.BOOLEAN,
                defaultValue: false,
                allowNull: false,
            },
            last_login_at: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            profile_image: {
                type: Sequelize.STRING(255),
                allowNull: true,
            },
            address: {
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
        await queryInterface.addIndex("users", ["email"], { unique: true });
        await queryInterface.addIndex("users", ["role"]);
        await queryInterface.addIndex("users", ["is_active"]);
        await queryInterface.addIndex("users", ["deleted_at"]);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable("users");
    },
};
