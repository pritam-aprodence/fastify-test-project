module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("products", {
            id: {
                type: Sequelize.UUID,
                defaultValue: Sequelize.UUIDV4,
                primaryKey: true,
                allowNull: false,
            },
            name: {
                type: Sequelize.STRING(200),
                allowNull: false,
            },
            description: {
                type: Sequelize.TEXT,
                allowNull: true,
            },
            short_description: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            sku: {
                type: Sequelize.STRING(100),
                allowNull: false,
                unique: true,
            },
            price: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: false,
            },
            compare_price: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
            },
            cost_price: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: true,
            },
            category_id: {
                type: Sequelize.UUID,
                allowNull: false,
                references: {
                    model: "categories",
                    key: "id",
                },
                onUpdate: "CASCADE",
                onDelete: "RESTRICT",
            },
            brand: {
                type: Sequelize.STRING(100),
                allowNull: true,
            },
            weight: {
                type: Sequelize.DECIMAL(8, 3),
                allowNull: true,
            },
            dimensions: {
                type: Sequelize.JSON,
                allowNull: true,
                defaultValue: {},
            },
            images: {
                type: Sequelize.JSON,
                allowNull: true,
                defaultValue: [],
            },
            inventory: {
                type: Sequelize.INTEGER,
                defaultValue: 0,
                allowNull: false,
            },
            low_stock_threshold: {
                type: Sequelize.INTEGER,
                defaultValue: 10,
                allowNull: false,
            },
            track_inventory: {
                type: Sequelize.BOOLEAN,
                defaultValue: true,
                allowNull: false,
            },
            is_active: {
                type: Sequelize.BOOLEAN,
                defaultValue: true,
                allowNull: false,
            },
            is_featured: {
                type: Sequelize.BOOLEAN,
                defaultValue: false,
                allowNull: false,
            },
            tags: {
                type: Sequelize.JSON,
                allowNull: true,
                defaultValue: [],
            },
            meta_data: {
                type: Sequelize.JSON,
                allowNull: true,
                defaultValue: {},
            },
            seo_title: {
                type: Sequelize.STRING(200),
                allowNull: true,
            },
            seo_description: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            seo_keywords: {
                type: Sequelize.STRING(500),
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
        await queryInterface.addIndex("products", ["sku"], { unique: true });
        await queryInterface.addIndex("products", ["category_id"]);
        await queryInterface.addIndex("products", ["is_active"]);
        await queryInterface.addIndex("products", ["is_featured"]);
        await queryInterface.addIndex("products", ["price"]);
        await queryInterface.addIndex("products", ["inventory"]);
        await queryInterface.addIndex("products", ["deleted_at"]);

        // Add fulltext index for search
        await queryInterface.addIndex(
            "products",
            ["name", "description", "tags"],
            {
                type: "FULLTEXT",
                name: "products_search_idx",
            }
        );
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable("products");
    },
};
