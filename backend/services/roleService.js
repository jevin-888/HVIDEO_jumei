const BaseService = require('./baseService')

class RoleService extends BaseService {
    constructor() {
        super('roles')
    }
}

module.exports = new RoleService()
