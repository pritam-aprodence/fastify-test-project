import { models } from '../setup.js';

describe('Product Model', () => {
  let testCategory;
  let testProduct;

  beforeEach(async () => {
    // Create test category
    testCategory = await models.Category.create({
      name: 'Test Category',
      description: 'Test category description',
      isActive: true
    });

    testProduct = {
      name: 'Test Product',
      description: 'Test product description',
      sku: 'TEST-001',
      price: 19.99,
      categoryId: testCategory.id,
      brand: 'Test Brand',
      inventory: 100,
      isActive: true
    };
  });

  describe('Product Creation', () => {
    it('should create a product with all required fields', async () => {
      const product = await models.Product.create(testProduct);
      
      expect(product).toBeDefined();
      expect(product.id).toBeDefined();
      expect(product.name).toBe(testProduct.name);
      expect(product.sku).toBe(testProduct.sku);
      expect(product.price).toBe(testProduct.price);
      expect(product.categoryId).toBe(testCategory.id);
      expect(product.inventory).toBe(testProduct.inventory);
      expect(product.isActive).toBe(true);
    });

    it('should enforce unique SKU', async () => {
      await models.Product.create(testProduct);
      
      await expect(models.Product.create(testProduct)).rejects.toThrow();
    });

    it('should validate price is not negative', async () => {
      testProduct.price = -10;
      
      await expect(models.Product.create(testProduct)).rejects.toThrow();
    });

    it('should validate inventory is not negative', async () => {
      testProduct.inventory = -5;
      
      await expect(models.Product.create(testProduct)).rejects.toThrow();
    });
  });

  describe('Product Methods', () => {
    let product;

    beforeEach(async () => {
      product = await models.Product.create(testProduct);
    });

    it('should check if product is in stock', () => {
      expect(product.isInStock()).toBe(true);
      
      product.inventory = 0;
      expect(product.isInStock()).toBe(false);
    });

    it('should check if product is low stock', () => {
      product.inventory = 5;
      product.lowStockThreshold = 10;
      expect(product.isLowStock()).toBe(true);
      
      product.inventory = 15;
      expect(product.isLowStock()).toBe(false);
    });

    it('should calculate discount percentage', () => {
      product.comparePrice = 29.99;
      product.price = 19.99;
      
      const discount = product.getDiscountPercentage();
      expect(discount).toBe(33); // 33% discount
    });

    it('should update inventory correctly', async () => {
      const originalInventory = product.inventory;
      
      await product.updateInventory(10, 'subtract');
      expect(product.inventory).toBe(originalInventory - 10);
      
      await product.updateInventory(5, 'add');
      expect(product.inventory).toBe(originalInventory - 5);
    });

    it('should not allow negative inventory', async () => {
      const originalInventory = product.inventory;
      
      await product.updateInventory(originalInventory + 10, 'subtract');
      expect(product.inventory).toBe(0);
    });
  });

  describe('Product Queries', () => {
    beforeEach(async () => {
      await models.Product.create(testProduct);
      
      // Create additional products
      await models.Product.create({
        ...testProduct,
        name: 'Featured Product',
        sku: 'FEAT-001',
        isFeatured: true
      });
      
      await models.Product.create({
        ...testProduct,
        name: 'Inactive Product',
        sku: 'INACT-001',
        isActive: false
      });
    });

    it('should find active products', async () => {
      const activeProducts = await models.Product.findActiveProducts();
      expect(activeProducts.length).toBe(2);
      expect(activeProducts.every(p => p.isActive)).toBe(true);
    });

    it('should find featured products', async () => {
      const featuredProducts = await models.Product.findFeaturedProducts();
      expect(featuredProducts.length).toBe(1);
      expect(featuredProducts[0].isFeatured).toBe(true);
    });

    it('should find products by category', async () => {
      const categoryProducts = await models.Product.findByCategory(testCategory.id);
      expect(categoryProducts.length).toBe(2);
      expect(categoryProducts.every(p => p.categoryId === testCategory.id)).toBe(true);
    });

    it('should search products by name', async () => {
      const searchResults = await models.Product.searchProducts('Featured');
      expect(searchResults.length).toBe(1);
      expect(searchResults[0].name).toBe('Featured Product');
    });
  });

  describe('Product Associations', () => {
    let product;

    beforeEach(async () => {
      product = await models.Product.create(testProduct);
    });

    it('should belong to a category', async () => {
      const productWithCategory = await models.Product.findByPk(product.id, {
        include: ['category']
      });
      
      expect(productWithCategory.category).toBeDefined();
      expect(productWithCategory.category.id).toBe(testCategory.id);
    });
  });
});
