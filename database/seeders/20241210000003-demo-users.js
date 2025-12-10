import bcrypt from "bcryptjs";

module.exports = {
    async up(queryInterface, Sequelize) {
        const hashedPassword = await bcrypt.hash("password123", 12);

        const users = [
            {
                id: "770e8400-e29b-41d4-a716-446655440001",
                first_name: "John",
                last_name: "Doe",
                email: "john.doe@example.com",
                password: hashedPassword,
                phone: "+1234567890",
                role: "customer",
                is_active: true,
                email_verified: true,
                address: {
                    street: "123 Main St",
                    city: "New York",
                    state: "NY",
                    zipCode: "10001",
                    country: "USA",
                },
                created_at: new Date(),
                updated_at: new Date(),
            },
            {
                id: "770e8400-e29b-41d4-a716-446655440002",
                first_name: "Jane",
                last_name: "Smith",
                email: "jane.smith@example.com",
                password: hashedPassword,
                phone: "+1234567891",
                role: "customer",
                is_active: true,
                email_verified: true,
                address: {
                    street: "456 Oak Ave",
                    city: "Los Angeles",
                    state: "CA",
                    zipCode: "90210",
                    country: "USA",
                },
                created_at: new Date(),
                updated_at: new Date(),
            },
            {
                id: "770e8400-e29b-41d4-a716-446655440003",
                first_name: "Admin",
                last_name: "User",
                email: "admin@groceryapp.com",
                password: hashedPassword,
                phone: "+1234567892",
                role: "admin",
                is_active: true,
                email_verified: true,
                address: {
                    street: "789 Admin Blvd",
                    city: "San Francisco",
                    state: "CA",
                    zipCode: "94102",
                    country: "USA",
                },
                created_at: new Date(),
                updated_at: new Date(),
            },
            {
                id: "770e8400-e29b-41d4-a716-446655440004",
                first_name: "Manager",
                last_name: "User",
                email: "manager@groceryapp.com",
                password: hashedPassword,
                phone: "+1234567893",
                role: "manager",
                is_active: true,
                email_verified: true,
                address: {
                    street: "321 Manager St",
                    city: "Chicago",
                    state: "IL",
                    zipCode: "60601",
                    country: "USA",
                },
                created_at: new Date(),
                updated_at: new Date(),
            },
        ];

        await queryInterface.bulkInsert("users", users, {});
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete("users", null, {});
    },
};
