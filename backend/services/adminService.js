const BaseService = require('./baseService')

class AdminService extends BaseService {
    constructor() {
        super('admins')
    }

    async findByUsername(username) {
        return this.findOne({ username })
    }
}

module.exports = new AdminService()
