import { Sequelize } from "sequelize";
import config from "../config/database.js";

const env = process.env.NODE_ENV || "development";
const dbConfig = config[env];

console.log("🚀 ~ dbConfig:", dbConfig);

// Create Sequelize instance
const sequelize = new Sequelize(
    dbConfig.database,
    dbConfig.username,
    dbConfig.password,
    {
        host: dbConfig.host,
        port: dbConfig.port,
        dialect: dbConfig.dialect,
        logging: dbConfig.logging,
        pool: dbConfig.pool,
        define: dbConfig.define,
    }
);

// Import models
import UserModel from "./User.js";
import CategoryModel from "./Category.js";
import ProductModel from "./Product.js";
import OrderModel from "./Order.js";
import OrderItemModel from "./OrderItem.js";
import CartModel from "./Cart.js";
import CartItemModel from "./CartItem.js";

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

// Set up associations
Object.keys(models).forEach((modelName) => {
    if (models[modelName].associate) {
        models[modelName].associate(models);
    }
});

// Add sequelize instance to models
models.sequelize = sequelize;
models.Sequelize = Sequelize;

// Test database connection
const testConnection = async () => {
    try {
        await sequelize.authenticate();
        console.log("Database connection has been established successfully.");
    } catch (error) {
        console.error("Unable to connect to the database:", error);
    }
};

// Initialize database connection (don't auto-connect during tests to avoid side-effects on import)
if (env !== "test") {
    testConnection();
}

export default models;
