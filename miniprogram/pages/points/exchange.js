// pages/points/exchange.js
const util = require('../../utils/util.js')

Page({
  data: {
    product: null,
    userPoints: 0,
    remainingPoints: 0,
    insufficient: false,
    formData: {
      name: '',
      phone: ''
    },
    submitting: false,
    userInfo: null
  },

  onLoad(options) {
    if (options.id && options.points) {
      this.loadProductDetail(options.id)
      this.loadUserPoints()
    }
    this.loadUserInfo()
  },

  loadProductDetail(id) {
    const request = require('../../utils/request.js')
    const { getData, getItemImage } = require('../../utils/dataField.js')
    request.get('/api/points/products/' + id)
      .then(res => {
        const p = getData(res) || {}
        p.image = getItemImage(p)
        this.setData({ product: p })
        this.calculateRemaining()
      })
      .catch(() => { })
  },

  loadUserPoints() {
    if (!wx.getStorageSync('token')) return
    const request = require('../../utils/request.js')
    const { getData } = require('../../utils/dataField.js')
    request.get('/api/points/user-points')
      .then(res => {
        const data = getData(res) || {}
        const points = data.points != null ? data.points : 0
        this.setData({ userPoints: points })
        this.calculateRemaining()
      })
      .catch(() => { })
  },

  // 计算剩余积分
  calculateRemaining() {
    const { userPoints, product } = this.data
    if (product) {
      const remaining = userPoints - product.points
      this.setData({
        remainingPoints: remaining,
        insufficient: remaining < 0
      })
    }
  },

  // 加载用户信息
  loadUserInfo() {
    const userInfo = util.getUserInfo()
    this.setData({
      userInfo
    })
    if (userInfo) {
      this.setData({
        'formData.name': userInfo.nickName || '',
        'formData.phone': userInfo.phone || ''
      })
    }
  },

  // 姓名输入
  onNameInput(e) {
    this.setData({
      'formData.name': e.detail.value
    })
  },

  // 电话输入
  onPhoneInput(e) {
    this.setData({
      'formData.phone': e.detail.value
    })
  },

  submitExchange() {
    if (!util.checkLogin()) return
    const { formData, product, insufficient } = this.data
    if (insufficient) { util.showError('积分不足'); return }
    if (!formData.name) { util.showToast('请输入姓名'); return }
    if (!formData.phone) { util.showToast('请输入手机号'); return }
    if (!util.validatePhone(formData.phone)) { util.showToast('请输入正确的手机号'); return }
    if (!product || !product._id) { util.showError('商品信息异常'); return }
    this.setData({ submitting: true })
    const request = require('../../utils/request.js')
    request.post('/api/points/exchange', {
      productId: product._id,
      name: formData.name,
      phone: formData.phone
    })
      .then(() => {
        this.setData({ submitting: false })
        util.showSuccess('兑换成功')
        setTimeout(() => wx.redirectTo({ url: '/pages/points/records' }), 1500)
      })
      .catch(() => { this.setData({ submitting: false }) })
  }
})
