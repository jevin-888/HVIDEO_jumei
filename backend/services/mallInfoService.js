const BaseService = require('./baseService')

class MallInfoService extends BaseService {
    constructor() {
        super('mall_info')
    }
}

module.exports = new MallInfoService()
