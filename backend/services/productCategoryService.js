const BaseService = require('./baseService')

class ProductCategoryService extends BaseService {
    constructor() {
        super('product_categories') // Check schema if this exists?
        // Schema step 342: did NOT list product_categories explicitly in my CREATE TABLE list? 
        // I listed `services`, `service_categories`. 
        // Wait, `PointProduct` exists. `ProductCategory`? 
        // Looking at `points.js` imports: `const ProductCategory = require('../models/ProductCategory')`.
        // I probably missed adding `product_categories` to `schema.sql`.
        // I should add it to schema as well if I want it to work.
        // Or maybe it maps to `service_categories`? 
        // In `points.js` it is used for `router.get('/product-categories')`.
        // I will assume I need to create the table too.
    }
}

module.exports = new ProductCategoryService()
