const BaseService = require('./baseService')

class ServiceCategoryService extends BaseService {
    constructor() {
        super('service_categories')
    }
}

module.exports = new ServiceCategoryService()
