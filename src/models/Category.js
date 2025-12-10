import { DataTypes } from 'sequelize';

export default (sequelize) => {
  const Category = sequelize.define('Category', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      validate: {
        notEmpty: true,
        len: [2, 100]
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    image: {
      type: DataTypes.STRING(255),
      allowNull: true
    },
    parentId: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'categories',
        key: 'id'
      }
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      allowNull: false
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false
    },
    metaData: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {}
    }
  }, {
    tableName: 'categories',
    timestamps: true,
    paranoid: true,
    indexes: [
      {
        unique: true,
        fields: ['name']
      },
      {
        fields: ['parentId']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['sortOrder']
      }
    ]
  });

  // Self-referential association for parent-child categories
  Category.associate = function(models) {
    Category.hasMany(models.Category, {
      as: 'children',
      foreignKey: 'parentId',
      onDelete: 'SET NULL'
    });
    
    Category.belongsTo(models.Category, {
      as: 'parent',
      foreignKey: 'parentId',
      onDelete: 'SET NULL'
    });

    Category.hasMany(models.Product, {
      as: 'products',
      foreignKey: 'categoryId',
      onDelete: 'RESTRICT'
    });
  };

  // Instance methods
  Category.prototype.getFullPath = function() {
    // This would be implemented to get the full category path
    return this.name;
  };

  // Class methods
  Category.findActiveCategories = function() {
    return this.findAll({ 
      where: { isActive: true },
      order: [['sortOrder', 'ASC'], ['name', 'ASC']]
    });
  };

  Category.findByParent = function(parentId) {
    return this.findAll({ 
      where: { parentId, isActive: true },
      order: [['sortOrder', 'ASC'], ['name', 'ASC']]
    });
  };

  return Category;
};
