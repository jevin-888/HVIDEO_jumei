const BaseService = require('./baseService')

class BannerService extends BaseService {
    constructor() {
        super('banners')
    }
}

module.exports = new BannerService()
