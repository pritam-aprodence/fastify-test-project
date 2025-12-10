import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const Cart = sequelize.define('Cart', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    sessionId: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'For guest users'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Cart expiration for guest users'
    },
    metaData: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {}
    }
  }, {
    tableName: 'carts',
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        fields: ['userId']
      },
      {
        fields: ['sessionId']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['expiresAt']
      }
    ]
  });

  // Associations
  Cart.associate = function(models) {
    Cart.belongsTo(models.User, {
      as: 'user',
      foreignKey: 'userId',
      onDelete: 'CASCADE'
    });

    Cart.hasMany(models.CartItem, {
      as: 'cartItems',
      foreignKey: 'cartId',
      onDelete: 'CASCADE'
    });
  };

  // Instance methods
  Cart.prototype.isExpired = function() {
    if (!this.expiresAt) return false;
    return new Date() > this.expiresAt;
  };

  Cart.prototype.calculateTotal = async function() {
    const cartItems = await this.getCartItems();
    let total = 0;
    
    for (const item of cartItems) {
      total += parseFloat(item.totalPrice) || 0;
    }
    
    return total;
  };

  Cart.prototype.getItemCount = async function() {
    const cartItems = await this.getCartItems();
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  };

  Cart.prototype.clear = async function() {
    const cartItems = await this.getCartItems();
    for (const item of cartItems) {
      await item.destroy();
    }
  };

  // Class methods
  Cart.findByUser = function(userId) {
    return this.findOne({ 
      where: { userId, isActive: true },
      include: ['cartItems']
    });
  };

  Cart.findBySession = function(sessionId) {
    return this.findOne({ 
      where: { sessionId, isActive: true },
      include: ['cartItems']
    });
  };

  Cart.createForUser = async function(userId) {
    // Deactivate existing cart
    await this.update(
      { isActive: false },
      { where: { userId, isActive: true } }
    );
    
    // Create new cart
    return this.create({ userId });
  };

  Cart.createForGuest = async function(sessionId) {
    // Set expiration to 7 days from now
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    
    return this.create({ sessionId, expiresAt });
  };

  return Cart;
};
