# Grocery Shopping Application Backend

A full-featured, production-ready grocery shopping application backend built with Fastify, Sequelize, and MySQL. This application follows industry best practices and includes comprehensive testing, transaction control, and security features.

## 🚀 Features

- **User Management**: Registration, authentication, profile management with JWT
- **Product Catalog**: CRUD operations for products with categories, inventory tracking
- **Shopping Cart**: Add/remove items, quantity management, guest cart support
- **Order Management**: Complete order flow with transaction control and status tracking
- **Admin Panel**: Product management, order management, user management
- **Security**: JWT authentication, rate limiting, input validation, CORS protection
- **Testing**: Comprehensive test suite with Jest (unit, integration, and API tests)
- **Documentation**: Swagger/OpenAPI documentation
- **Docker Support**: Complete containerization with Docker Compose
- **Database**: MySQL with Sequelize ORM, migrations, and seeders

## 🛠 Tech Stack

- **Runtime**: Node.js 18+ (ES Modules)
- **Framework**: Fastify (high-performance web framework)
- **Database**: MySQL 8.0
- **ORM**: Sequelize
- **Authentication**: JWT with bcrypt
- **Validation**: Joi
- **Testing**: Jest with Supertest (ES Modules support)
- **Documentation**: Swagger/OpenAPI
- **Containerization**: Docker & Docker Compose
- **Security**: Helmet, CORS, Rate Limiting
- **Module System**: ES Modules (import/export)

## 📋 Prerequisites

- Node.js 18 or higher
- MySQL 8.0 or higher
- Docker (optional, for containerized deployment)

## 🚀 Quick Start

### Option 1: Local Development

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd grocery-shopping-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your database credentials
   ```

4. **Set up the database**
   ```bash
   # Create MySQL database
   mysql -u root -p
   CREATE DATABASE grocery_db;
   CREATE USER 'grocery_user'@'localhost' IDENTIFIED BY 'grocery_password';
   GRANT ALL PRIVILEGES ON grocery_db.* TO 'grocery_user'@'localhost';
   FLUSH PRIVILEGES;
   ```

5. **Run migrations and seeders**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

6. **Start the development server**
   ```bash
   npm run dev
   ```

The server will start on `http://localhost:3000`

### Option 2: Docker Deployment

1. **Clone and navigate to the project**
   ```bash
   git clone <repository-url>
   cd grocery-shopping-backend
   ```

2. **Start with Docker Compose**
   ```bash
   # For production
   docker-compose up -d
   
   # For development
   docker-compose -f docker-compose.dev.yml up -d
   ```

3. **Run migrations and seeders**
   ```bash
   docker-compose exec app npm run db:migrate
   docker-compose exec app npm run db:seed
   ```

## 📚 API Documentation

Once the server is running, you can access the interactive API documentation at:
- **Swagger UI**: `http://localhost:3000/api/docs`
- **API Info**: `http://localhost:3000/api`

## 🧪 Testing

### Run all tests
```bash
npm test
```

### Run tests with coverage
```bash
npm run test:coverage
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Test Structure
- **Unit Tests**: Model methods and business logic
- **Integration Tests**: API endpoints and database interactions
- **End-to-End Tests**: Complete user flows

## 📁 Project Structure

```
src/
├── config/           # Configuration files
├── controllers/      # Route controllers (if needed)
├── middleware/       # Custom middleware
│   ├── auth.js      # Authentication middleware
│   ├── validation.js # Input validation
│   ├── errorHandler.js # Error handling
│   └── rateLimiter.js # Rate limiting
├── models/          # Sequelize models
│   ├── User.js
│   ├── Product.js
│   ├── Category.js
│   ├── Order.js
│   ├── OrderItem.js
│   ├── Cart.js
│   ├── CartItem.js
│   └── index.js
├── routes/          # API routes
│   ├── auth.js
│   ├── products.js
│   ├── categories.js
│   ├── cart.js
│   ├── orders.js
│   └── index.js
├── services/        # Business logic services
├── utils/          # Utility functions
├── tests/          # Test files
│   ├── models/     # Model tests
│   ├── routes/     # Route tests
│   └── integration/ # Integration tests
└── server.js       # Main server file

database/
├── migrations/     # Database migrations
└── seeders/       # Database seeders

docker/
├── mysql/         # MySQL configuration
└── nginx/         # Nginx configuration
```

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```bash
Authorization: Bearer <your-jwt-token>
```

### User Roles
- **customer**: Regular users who can browse, add to cart, and place orders
- **manager**: Can manage products, categories, and orders
- **admin**: Full access to all features including user management

## 🛒 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh JWT token
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/me` - Update user profile
- `PUT /api/auth/change-password` - Change password

### Products
- `GET /api/products` - Get all products (with pagination and filtering)
- `GET /api/products/featured` - Get featured products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (Admin/Manager)
- `PUT /api/products/:id` - Update product (Admin/Manager)
- `DELETE /api/products/:id` - Delete product (Admin)
- `PUT /api/products/:id/inventory` - Update inventory (Admin/Manager)

### Categories
- `GET /api/categories` - Get all categories
- `GET /api/categories/:id` - Get category by ID
- `GET /api/categories/:id/products` - Get products by category
- `POST /api/categories` - Create category (Admin/Manager)
- `PUT /api/categories/:id` - Update category (Admin/Manager)
- `DELETE /api/categories/:id` - Delete category (Admin)

### Cart
- `GET /api/cart` - Get user's cart
- `POST /api/cart/items` - Add item to cart
- `PUT /api/cart/items/:id` - Update cart item
- `DELETE /api/cart/items/:id` - Remove item from cart
- `DELETE /api/cart` - Clear cart

### Orders
- `GET /api/orders` - Get user's orders
- `GET /api/orders/:id` - Get order by ID
- `POST /api/orders` - Create order from cart
- `PUT /api/orders/:id/cancel` - Cancel order
- `PUT /api/orders/:id/status` - Update order status (Admin/Manager)

## 🔧 Configuration

### Environment Variables

```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=grocery_db
DB_USER=grocery_user
DB_PASSWORD=grocery_password

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# Server
NODE_ENV=development
PORT=3000
HOST=0.0.0.0

# Rate Limiting
RATE_LIMIT_MAX=100
RATE_LIMIT_TIME_WINDOW=60000
```

## 🚀 Deployment

### Production Deployment

1. **Set production environment variables**
2. **Build and start with Docker**
   ```bash
   docker-compose up -d
   ```
3. **Run migrations**
   ```bash
   docker-compose exec app npm run db:migrate
   ```

### Environment-specific Configurations

- **Development**: Hot reloading, detailed logging, CORS enabled
- **Production**: Optimized performance, security headers, rate limiting

## 📊 Database Schema

### Core Tables
- **users**: User accounts and profiles
- **categories**: Product categories (hierarchical)
- **products**: Product catalog with inventory tracking
- **orders**: Order information and status
- **order_items**: Individual items in orders
- **carts**: Shopping carts (user and guest)
- **cart_items**: Items in shopping carts

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with salt rounds
- **Input Validation**: Joi schema validation
- **Rate Limiting**: Prevents abuse and DDoS attacks
- **CORS Protection**: Configurable cross-origin resource sharing
- **Helmet**: Security headers
- **SQL Injection Protection**: Sequelize ORM with parameterized queries

## 🧪 Testing Strategy

- **Unit Tests**: Individual model methods and utilities
- **Integration Tests**: API endpoints with database interactions
- **End-to-End Tests**: Complete user workflows
- **Coverage**: Minimum 70% code coverage requirement

## 📈 Performance Features

- **Database Indexing**: Optimized queries with proper indexes
- **Connection Pooling**: Efficient database connections
- **Caching**: Redis integration for session management
- **Rate Limiting**: Prevents resource exhaustion
- **Pagination**: Efficient data retrieval for large datasets

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the API documentation at `/api/docs`
- Review the test files for usage examples

## 🔄 Version History

- **v1.0.0**: Initial release with core functionality
  - User management and authentication
  - Product catalog and categories
  - Shopping cart and order management
  - Admin panel features
  - Comprehensive testing suite
  - Docker support
  - **ES Modules**: Full conversion from CommonJS to ES Modules
  - Modern JavaScript features and syntax
