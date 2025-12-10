module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("categories", {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
                allowNull: false,
            },
            name: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true,
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            image: {
                type: Sequelize.STRING(255),
                allowNull: true,
            },
            parent_id: {
                type: Sequelize.UUID,
                allowNull: true,
                references: {
                    model: "categories",
                    key: "id",
                },
                onUpdate: "CASCADE",
                onDelete: "SET NULL",
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                defaultValue: true,
                allowNull: false,
            },
            sort_order: {
                type: Sequelize.INTEGER,
                defaultValue: 0,
                allowNull: false,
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
        await queryInterface.addIndex("categories", ["name"], { unique: true });
        await queryInterface.addIndex("categories", ["parent_id"]);
        await queryInterface.addIndex("categories", ["is_active"]);
        await queryInterface.addIndex("categories", ["sort_order"]);
        await queryInterface.addIndex("categories", ["deleted_at"]);
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable("categories");
    },
};
