import { Sequelize } from "sequelize";

// Test database configuration: prefer real DB if env vars set, otherwise use sqlite in-memory
const useSqlite = !process.env.DB_USER && !process.env.DB_NAME;

let sequelize;
if (useSqlite) {
    // Use camelCase columns in sqlite to match model attribute names (indexes use camelCase)
    sequelize = new Sequelize("sqlite::memory:", {
        logging: false,
        define: {
            timestamps: true,
            underscored: false,
            freezeTableName: true,
        },
    });
} else {
    // MySQL test database configuration
    const testConfig = {
        username: process.env.DB_USER || "grocery_user",
        password: process.env.DB_PASSWORD || "grocery_password",
        database: process.env.DB_NAME
            ? process.env.DB_NAME + "_test"
            : "grocery_db_test",
        host: process.env.DB_HOST || "localhost",
        port: process.env.DB_PORT || 3306,
        dialect: "mysql",
        logging: false,
        pool: {
            max: 5,
            min: 0,
            acquire: 30000,
            idle: 10000,
        },
        define: {
            timestamps: true,
            underscored: true,
            freezeTableName: true,
        },
    };

    // Create test database connection
    sequelize = new Sequelize(
        testConfig.database,
        testConfig.username,
        testConfig.password,
        {
            host: testConfig.host,
            port: testConfig.port,
            dialect: testConfig.dialect,
            logging: false,
            pool: testConfig.pool,
            define: testConfig.define,
        }
    );
}

// Import models
import UserModel from "../models/User.js";
import CategoryModel from "../models/Category.js";
import ProductModel from "../models/Product.js";
import OrderModel from "../models/Order.js";
import OrderItemModel from "../models/OrderItem.js";
import CartModel from "../models/Cart.js";
import CartItemModel from "../models/CartItem.js";

const User = UserModel(sequelize);
const Category = CategoryModel(sequelize);
const Product = ProductModel(sequelize);
const Order = OrderModel(sequelize);
const OrderItem = OrderItemModel(sequelize);
const Cart = CartModel(sequelize);
const CartItem = CartItemModel(sequelize);

// Set up associations
const models = {
    User,
    Category,
    Product,
    Order,
    OrderItem,
    Cart,
    CartItem,
};

Object.keys(models).forEach((modelName) => {
    if (models[modelName].associate) {
        models[modelName].associate(models);
    }
});

models.sequelize = sequelize;
models.Sequelize = Sequelize;

// Global test setup
beforeAll(async () => {
    try {
        await sequelize.authenticate();
        console.log("Test database connection established successfully");
        // Sync models (create tables) for sqlite in-memory
        await sequelize.sync({ force: true });
    } catch (error) {
        console.error("Unable to connect to test database:", error);
        throw error;
    }
});

// Clean up after each test
afterEach(async () => {
    // Clean up test data
    const cleanup = [CartItem, Cart, OrderItem, Order, Product, Category, User];

    for (const model of cleanup) {
        try {
            await model.destroy({ where: {}, force: true });
        } catch (err) {
            // ignore errors during cleanup (table may not exist in sqlite in-memory)
        }
    }
});

// Clean up after all tests
afterAll(async () => {
    await sequelize.close();
});

export { sequelize, models };
