// pages/points/detail.js
const util = require('../../utils/util.js')
const { fullUrl } = require('../../utils/request.js')
const { getData, getItemImage } = require('../../utils/dataField.js')

Page({
  data: {
    product: null,
    productImages: []
  },

  onLoad(options) {
    if (options.id) {
      this.loadProductDetail(options.id)
    }
  },

  loadProductDetail(id) {
    wx.showLoading({ title: '加载中...', mask: true })
    const request = require('../../utils/request.js')
    request.get('/api/points/products/' + id)
      .then(res => {
        wx.hideLoading()
        const product = getData(res) || {}
        const mainImg = getItemImage(product)
        let images = mainImg ? [mainImg] : []
        if (product.images && product.images.length) images = images.concat(product.images.map(img => (typeof img === 'string' && img.startsWith('http') ? img : fullUrl(img))))
        this.setData({ product, productImages: images.length ? images : [] })
      })
      .catch(() => {
        wx.hideLoading()
        util.showError('加载失败')
        wx.navigateBack()
      })
  },

  // 预览图片
  previewImage(e) {
    const index = e.currentTarget.dataset.index
    util.previewImage(this.data.productImages, index)
  },

  // 兑换商品
  goToExchange() {
    if (!util.checkLogin()) {
      return
    }

    const product = this.data.product

    if (product.stock <= 0) {
      util.showError('库存不足')
      return
    }

    wx.navigateTo({
      url: `/pages/points/exchange?id=${product._id}&points=${product.points}`
    })
  }
})
