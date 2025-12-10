-- Initialize MySQL database for Grocery Shopping Application
-- This script runs when the MySQL container starts for the first time

-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS grocery_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user if it doesn't exist
CREATE USER IF NOT EXISTS 'grocery_user'@'%' IDENTIFIED BY 'grocery_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON grocery_db.* TO 'grocery_user'@'%';

-- Flush privileges
FLUSH PRIVILEGES;

-- Use the database
USE grocery_db;

-- Set SQL mode for better compatibility
SET sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO';

-- Create indexes for better performance (these will be created by migrations, but good to have as backup)
-- Note: These are just examples, actual indexes will be created by Sequelize migrations

-- Log initialization
SELECT 'Grocery Shopping Database initialized successfully' as status;
