const BaseService = require('./baseService')

class DepartmentService extends BaseService {
    constructor() {
        super('departments')
    }
}

module.exports = new DepartmentService()
