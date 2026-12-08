// pages/merchants/detail.js
const request = require('../../utils/request.js')
const { fullUrl } = require('../../utils/request.js')
const { getData, getItemImage } = require('../../utils/dataField.js')

Page({
  data: {
    merchant: null,
    loading: true,
    error: false
  },

  onLoad(options) {
    if (options.id) {
      this.loadMerchantDetail(options.id)
    } else {
      wx.showToast({ title: '参数错误', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
    }
  },

  onShareAppMessage() {
    const { merchant } = this.data
    return {
      title: merchant ? merchant.name : '居美建材家居广场 - 商家详情',
      path: `/pages/merchants/detail?id=${merchant ? merchant._id : ''}`
    }
  },

  // 加载商家详情（从后端 API）
  loadMerchantDetail(id) {
    this.setData({ loading: true, error: false })
    request.get('/api/merchants/' + id)
      .then(res => {
        const m = getData(res) || {}
        m.logo = getItemImage(m)
        if (Array.isArray(m.images)) {
          m.images = m.images.map(img => (typeof img === 'string' && img.startsWith('http') ? img : fullUrl(img)))
        }
        this.setData({ merchant: m, loading: false })
      })
      .catch(() => {
        wx.showToast({ title: '加载失败', icon: 'none' })
        this.setData({ loading: false, error: true })
      })
  },

  // 拨打电话
  onPhoneTap() {
    const { merchant } = this.data
    if (merchant && merchant.phone) {
      wx.makePhoneCall({
        phoneNumber: merchant.phone
      })
    }
  },

  // 查看位置
  onLocationTap() {
    const { merchant } = this.data
    const loc = merchant && merchant.location
    if (loc && (loc.latitude != null || loc.longitude != null)) {
      wx.openLocation({
        latitude: Number(loc.latitude) || 31.2304,
        longitude: Number(loc.longitude) || 121.4737,
        name: merchant.name || '',
        address: merchant.address || '上海市'
      })
    } else {
      wx.showToast({
        title: '暂无位置信息',
        icon: 'none'
      })
    }
  },

  // 返回商家列表
  goBack() {
    wx.navigateBack()
  },

  // 重新加载
  onRetry() {
    const { merchant } = this.data
    if (merchant) {
      this.loadMerchantDetail(merchant._id)
    }
  }
})