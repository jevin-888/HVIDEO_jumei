const { makePhoneCall } = require('../../utils/pageActions')
Page({
  data: {
    platformName: '居美建材家居广场',
    version: '1.0.0',
    companyName: '居美建材家居广场有限公司',
    establishTime: '2010年',
    servicePhone: '400-666-8888',
    description: '居美建材家居广场是集家具、建材、家居用品于一体的综合性卖场,拥有丰富的品牌资源和优质的服务体系,为消费者提供一站式家居购物体验。',
    businessScope: '主营家具、建材、家居用品等商品的销售,提供家居设计、安装、维修等配套服务。',
    culture: '诚信经营、品质至上、客户第一、创新发展',
    copyright: 'Copyright © 2025 居美建材家居广场 All Rights Reserved'
  },

  onLoad(options) {
    this.loadPlatformInfo()
  },

  async loadPlatformInfo() {
    try {
      const request = require('../../utils/request.js')
      const res = await request.get('/api/mall-info')
      if (res && res.data) {
        const d = res.data
        this.setData({
          platformName: d.name || d.platformName || this.data.platformName,
          companyName: d.companyName || this.data.companyName,
          establishTime: d.establishTime || this.data.establishTime,
          servicePhone: d.phone || d.servicePhone || this.data.servicePhone,
          description: d.description || this.data.description,
          businessScope: d.businessScope || this.data.businessScope,
          culture: d.culture || this.data.culture
        })
      }
    } catch (err) {
      console.error('加载平台信息失败:', err)
    }
  },

  makePhoneCall
})
