import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const OrderItem = sequelize.define('OrderItem', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'orders',
        key: 'id'
      }
    },
    productId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id'
      }
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1
      }
    },
    unitPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: 0
      }
    },
    totalPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: 0
      }
    },
    discountAmount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      allowNull: false,
      validate: {
        min: 0
      }
    },
    taxAmount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
      allowNull: false,
      validate: {
        min: 0
      }
    },
    productSnapshot: {
      type: DataTypes.JSON,
      allowNull: false,
      comment: 'Snapshot of product details at time of order'
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'refunded'),
      defaultValue: 'pending',
      allowNull: false
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'order_items',
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        fields: ['orderId']
      },
      {
        fields: ['productId']
      },
      {
        fields: ['status']
      }
    ]
  });

  // Associations
  OrderItem.associate = function(models) {
    OrderItem.belongsTo(models.Order, {
      as: 'order',
      foreignKey: 'orderId',
      onDelete: 'CASCADE'
    });

    OrderItem.belongsTo(models.Product, {
      as: 'product',
      foreignKey: 'productId',
      onDelete: 'RESTRICT'
    });
  };

  // Instance methods
  OrderItem.prototype.calculateTotal = function() {
    const quantity = parseInt(this.quantity) || 0;
    const unitPrice = parseFloat(this.unitPrice) || 0;
    const discountAmount = parseFloat(this.discountAmount) || 0;
    const taxAmount = parseFloat(this.taxAmount) || 0;
    
    this.totalPrice = (quantity * unitPrice) - discountAmount + taxAmount;
    return this.totalPrice;
  };

  OrderItem.prototype.canBeCancelled = function() {
    return ['pending', 'confirmed'].includes(this.status);
  };

  OrderItem.prototype.canBeRefunded = function() {
    return ['delivered', 'shipped'].includes(this.status);
  };

  // Class methods
  OrderItem.findByOrder = function(orderId) {
    return this.findAll({ 
      where: { orderId },
      include: ['product', 'order']
    });
  };

  OrderItem.findByProduct = function(productId) {
    return this.findAll({ 
      where: { productId },
      include: ['product', 'order']
    });
  };

  return OrderItem;
};
