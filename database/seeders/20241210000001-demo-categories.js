module.exports = {
    async up(queryInterface, Sequelize) {
        const categories = [
            {
                id: "550e8400-e29b-41d4-a716-446655440001",
                name: "Fruits & Vegetables",
                description: "Fresh fruits and vegetables",
                is_active: true,
                sort_order: 1,
                created_at: new Date(),
                updated_at: new Date(),
            },
            {
                id: "550e8400-e29b-41d4-a716-446655440002",
                name: "Dairy & Eggs",
                description: "Milk, cheese, yogurt, and eggs",
                is_active: true,
                sort_order: 2,
                created_at: new Date(),
                updated_at: new Date(),
            },
            {
                id: "550e8400-e29b-41d4-a716-446655440003",
                name: "Meat & Seafood",
                description: "Fresh meat, poultry, and seafood",
                is_active: true,
                sort_order: 3,
                created_at: new Date(),
                updated_at: new Date(),
            },
            {
                id: "550e8400-e29b-41d4-a716-446655440004",
                name: "Bakery",
                description: "Fresh bread, pastries, and baked goods",
                is_active: true,
                sort_order: 4,
                created_at: new Date(),
                updated_at: new Date(),
            },
            {
                id: "550e8400-e29b-41d4-a716-446655440005",
                name: "Pantry Staples",
                description: "Rice, pasta, canned goods, and spices",
                is_active: true,
                sort_order: 5,
                created_at: new Date(),
                updated_at: new Date(),
            },
            {
                id: "550e8400-e29b-41d4-a716-446655440006",
                name: "Beverages",
                description: "Juices, sodas, water, and other drinks",
                is_active: true,
                sort_order: 6,
                created_at: new Date(),
                updated_at: new Date(),
            },
        ];

        await queryInterface.bulkInsert("categories", categories, {});
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete("categories", null, {});
    },
};
