import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const Product = sequelize.define('Product', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [2, 200]
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    shortDescription: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    sku: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true
      }
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: 0
      }
    },
    comparePrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    costPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    categoryId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'categories',
        key: 'id'
      }
    },
    brand: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    weight: {
      type: DataTypes.DECIMAL(8, 3),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    dimensions: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {}
    },
    images: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: []
    },
    inventory: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false,
      validate: {
        min: 0
      }
    },
    lowStockThreshold: {
      type: DataTypes.INTEGER,
      defaultValue: 10,
      allowNull: false,
      validate: {
        min: 0
      }
    },
    trackInventory: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false
    },
    isFeatured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: []
    },
    metaData: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {}
    },
    seoTitle: {
      type: DataTypes.STRING(200),
      allowNull: true
    },
    seoDescription: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    seoKeywords: {
      type: DataTypes.STRING(500),
      allowNull: true
    }
  }, {
    tableName: 'products',
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        unique: true,
        fields: ['sku']
      },
      {
        fields: ['categoryId']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['isFeatured']
      },
      {
        fields: ['price']
      },
      {
        fields: ['inventory']
      },
      {
        type: 'FULLTEXT',
        fields: ['name', 'description', 'tags']
      }
    ]
  });

  // Associations
  Product.associate = function(models) {
    Product.belongsTo(models.Category, {
      as: 'category',
      foreignKey: 'categoryId',
      onDelete: 'RESTRICT'
    });

    Product.hasMany(models.OrderItem, {
      as: 'orderItems',
      foreignKey: 'productId',
      onDelete: 'RESTRICT'
    });

    Product.hasMany(models.CartItem, {
      as: 'cartItems',
      foreignKey: 'productId',
      onDelete: 'CASCADE'
    });
  };

  // Instance methods
  Product.prototype.isInStock = function() {
    return this.inventory > 0;
  };

  Product.prototype.isLowStock = function() {
    return this.trackInventory && this.inventory <= this.lowStockThreshold;
  };

  Product.prototype.getDiscountPercentage = function() {
    if (this.comparePrice && this.comparePrice > this.price) {
      return Math.round(((this.comparePrice - this.price) / this.comparePrice) * 100);
    }
    return 0;
  };

  Product.prototype.updateInventory = async function(quantity, operation = 'subtract') {
    if (!this.trackInventory) return;
    
    const change = operation === 'subtract' ? -quantity : quantity;
    this.inventory = Math.max(0, this.inventory + change);
    await this.save();
  };

  // Class methods
  Product.findActiveProducts = function() {
    return this.findAll({ 
      where: { isActive: true },
      include: ['category']
    });
  };

  Product.findFeaturedProducts = function() {
    return this.findAll({ 
      where: { isActive: true, isFeatured: true },
      include: ['category']
    });
  };

  Product.findByCategory = function(categoryId) {
    return this.findAll({ 
      where: { categoryId, isActive: true },
      include: ['category']
    });
  };

  Product.searchProducts = function(searchTerm) {
    return this.findAll({
      where: {
        isActive: true,
        [sequelize.Sequelize.Op.or]: [
          { name: { [sequelize.Sequelize.Op.like]: `%${searchTerm}%` } },
          { description: { [sequelize.Sequelize.Op.like]: `%${searchTerm}%` } },
          { tags: { [sequelize.Sequelize.Op.like]: `%${searchTerm}%` } }
        ]
      },
      include: ['category']
    });
  };

  return Product;
};
