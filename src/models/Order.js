import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const Order = sequelize.define('Order', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    orderNumber: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'),
      defaultValue: 'pending',
      allowNull: false
    },
    paymentStatus: {
      type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded', 'partially_refunded'),
      defaultValue: 'pending',
      allowNull: false
    },
    paymentMethod: {
      type: DataTypes.ENUM('credit_card', 'debit_card', 'paypal', 'cash_on_delivery', 'bank_transfer'),
      allowNull: true
    },
    paymentId: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    subtotal: {
      type: DataTypes.DECIMAL(10, 2),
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
    shippingAmount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0,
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
    totalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: 0
      }
    },
    currency: {
      type: DataTypes.STRING(3),
      defaultValue: 'USD',
      allowNull: false
    },
    shippingAddress: {
      type: DataTypes.JSON,
      allowNull: false
    },
    billingAddress: {
      type: DataTypes.JSON,
      allowNull: true
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    trackingNumber: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    estimatedDeliveryDate: {
      type: DataTypes.DATE,
      allowNull: true
    },
    deliveredAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    cancelledReason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    refundedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    refundedAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      validate: {
        min: 0
      }
    },
    metaData: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {}
    }
  }, {
    tableName: 'orders',
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        unique: true,
        fields: ['orderNumber']
      },
      {
        fields: ['userId']
      },
      {
        fields: ['status']
      },
      {
        fields: ['paymentStatus']
      },
      {
        fields: ['createdAt']
      }
    ]
  });

  // Associations
  Order.associate = function(models) {
    Order.belongsTo(models.User, {
      as: 'user',
      foreignKey: 'userId',
      onDelete: 'RESTRICT'
    });

    Order.hasMany(models.OrderItem, {
      as: 'orderItems',
      foreignKey: 'orderId',
      onDelete: 'CASCADE'
    });
  };

  // Instance methods
  Order.prototype.calculateTotal = function() {
    const subtotal = parseFloat(this.subtotal) || 0;
    const taxAmount = parseFloat(this.taxAmount) || 0;
    const shippingAmount = parseFloat(this.shippingAmount) || 0;
    const discountAmount = parseFloat(this.discountAmount) || 0;
    
    this.totalAmount = subtotal + taxAmount + shippingAmount - discountAmount;
    return this.totalAmount;
  };

  Order.prototype.canBeCancelled = function() {
    return ['pending', 'confirmed', 'processing'].includes(this.status);
  };

  Order.prototype.canBeRefunded = function() {
    return this.paymentStatus === 'paid' && ['delivered', 'shipped'].includes(this.status);
  };

  Order.prototype.updateStatus = async function(newStatus, additionalData = {}) {
    const statusHistory = this.metaData.statusHistory || [];
    statusHistory.push({
      status: newStatus,
      previousStatus: this.status,
      timestamp: new Date(),
      ...additionalData
    });

    this.status = newStatus;
    this.metaData = {
      ...this.metaData,
      statusHistory
    };

    // Set specific timestamps based on status
    if (newStatus === 'delivered') {
      this.deliveredAt = new Date();
    } else if (newStatus === 'cancelled') {
      this.cancelledAt = new Date();
    }

    await this.save();
  };

  // Class methods
  Order.generateOrderNumber = function() {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD-${timestamp.slice(-6)}-${random}`;
  };

  Order.findByUser = function(userId) {
    return this.findAll({ 
      where: { userId },
      include: ['orderItems', 'user'],
      order: [['createdAt', 'DESC']]
    });
  };

  Order.findByStatus = function(status) {
    return this.findAll({ 
      where: { status },
      include: ['orderItems', 'user'],
      order: [['createdAt', 'DESC']]
    });
  };

  Order.findPendingOrders = function() {
    return this.findByStatus('pending');
  };

  return Order;
};
