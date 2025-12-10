import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const CartItem = sequelize.define('CartItem', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    cartId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'carts',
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
    notes: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: 'cart_items',
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        fields: ['cartId']
      },
      {
        fields: ['productId']
      },
      {
        unique: true,
        fields: ['cartId', 'productId']
      }
    ]
  });

  // Associations
  CartItem.associate = function(models) {
    CartItem.belongsTo(models.Cart, {
      as: 'cart',
      foreignKey: 'cartId',
      onDelete: 'CASCADE'
    });

    CartItem.belongsTo(models.Product, {
      as: 'product',
      foreignKey: 'productId',
      onDelete: 'CASCADE'
    });
  };

  // Instance methods
  CartItem.prototype.calculateTotal = function() {
    const quantity = parseInt(this.quantity) || 0;
    const unitPrice = parseFloat(this.unitPrice) || 0;
    this.totalPrice = quantity * unitPrice;
    return this.totalPrice;
  };

  CartItem.prototype.updateQuantity = async function(newQuantity) {
    if (newQuantity <= 0) {
      return await this.destroy();
    }
    
    this.quantity = newQuantity;
    this.calculateTotal();
    await this.save();
  };

  CartItem.prototype.increaseQuantity = async function(amount = 1) {
    this.quantity += amount;
    this.calculateTotal();
    await this.save();
  };

  CartItem.prototype.decreaseQuantity = async function(amount = 1) {
    const newQuantity = this.quantity - amount;
    if (newQuantity <= 0) {
      return await this.destroy();
    }
    
    this.quantity = newQuantity;
    this.calculateTotal();
    await this.save();
  };

  // Class methods
  CartItem.findByCart = function(cartId) {
    return this.findAll({ 
      where: { cartId },
      include: ['product']
    });
  };

  CartItem.findByCartAndProduct = function(cartId, productId) {
    return this.findOne({ 
      where: { cartId, productId },
      include: ['product']
    });
  };

  CartItem.addToCart = async function(cartId, productId, quantity, unitPrice) {
    const existingItem = await this.findByCartAndProduct(cartId, productId);
    
    if (existingItem) {
      await existingItem.increaseQuantity(quantity);
      return existingItem;
    } else {
      return this.create({
        cartId,
        productId,
        quantity,
        unitPrice,
        totalPrice: quantity * unitPrice
      });
    }
  };

  return CartItem;
};
