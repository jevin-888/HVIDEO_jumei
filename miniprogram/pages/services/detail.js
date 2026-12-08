// pages/services/detail.js
const util = require('../../utils/util.js')
const { fullUrl } = require('../../utils/request.js')
const { getData } = require('../../utils/dataField.js')

Page({
  data: {
    service: null,
    serviceImages: [],
    serviceOptions: [],
    selectedOption: 0,
    displayPrice: '',
    currentImageIndex: 0,
    imageHeights: [],
    swiperHeight: 400
  },

  onSwiperChange(e) {
    const index = e.detail.current
    this.setData({
      currentImageIndex: index,
      swiperHeight: this.data.imageHeights[index] || 400
    })
  },

  // 轮播宽度占满页面（750rpx），按原图比例设置容器高度。
  onImageLoad(e) {
    const { index, src } = e.currentTarget.dataset
    const { width, height } = e.detail
    if (src !== this.data.serviceImages[index] || !(width > 0 && height > 0)) return
    const imageHeight = Math.ceil(750 * height / width)
    if (!Number.isFinite(imageHeight) || imageHeight <= 0) return
    const update = { [`imageHeights[${index}]`]: imageHeight }
    if (Number(index) === this.data.currentImageIndex) update.swiperHeight = imageHeight
    this.setData(update)
  },

  onLoad(options) {
    if (options.id) {
      this.loadServiceDetail(options.id)
    } else if (options.category) {
      wx.redirectTo({ url: '/pages/services/services' })
    }
  },

  // 选择服务选项
  selectOption(e) {
    const index = e.currentTarget.dataset.index
    const opts = this.data.serviceOptions || []
    const price = opts[index] && opts[index].price != null ? opts[index].price : 0
    const displayPrice = (price === null || price === undefined || isNaN(price)) ? '' : Number(price).toFixed(2)
    this.setData({
      selectedOption: index,
      displayPrice
    })
  },

  // 加载服务详情（后端 API）
  loadServiceDetail(id) {
    wx.showLoading({ title: '加载中...', mask: true })
    const request = require('../../utils/request.js')
    request.get('/api/services/' + id)
      .then(res => {
        wx.hideLoading()
        const service = getData(res) || {}
        let rawImages = service.images
        if (typeof rawImages === 'string' && rawImages) {
          try { rawImages = JSON.parse(rawImages) } catch (e) { rawImages = [] }
        }
        if (!Array.isArray(rawImages)) rawImages = []
        // 过滤出有效的图片URL - 2026-02-24 修改：避免文字被当作图片处理
        const validImages = rawImages.filter(img => {
          if (typeof img !== 'string') return false
          const trimmed = img.trim()
          // 只保留以 http 开头的完整URL或看起来像图片路径的字符串
          return trimmed.startsWith('http') || trimmed.includes('.jpg') || trimmed.includes('.jpeg') || trimmed.includes('.png') || trimmed.includes('.gif') || trimmed.includes('.webp')
        })
        const toFullUrl = (img) => (typeof img === 'string' && img.startsWith('http') ? img : fullUrl(img))
        // 构建轮播图数组：第一张图片是名称图标，不参与轮播；从第二张开始作为轮播图 - 2026-02-24 修改
        const displayImages = validImages.length > 1 ? validImages.slice(1).map(toFullUrl) : []
        // 如果没有轮播图（只有一张或没有图片），使用占位图 - 2026-02-24 修改
        const serviceImages = displayImages.length ? displayImages : ['/images/empty.png']
        let serviceOptions = Array.isArray(service.options) ? service.options : (Array.isArray(service.serviceOptions) ? service.serviceOptions : [])
        if (serviceOptions.length === 0) {
          const p = service.price != null ? Number(service.price) : null
          serviceOptions = [{ id: service._id || service.id, name: service.name || '默认服务', price: p }]
        } else {
          serviceOptions = serviceOptions.map((opt, i) => ({
            id: opt.id ?? opt._id ?? i,
            name: opt.name || '选项' + (i + 1),
            price: opt.price != null ? Number(opt.price) : (service.price != null ? Number(service.price) : 0)
          }))
        }
        const price = serviceOptions[0] && serviceOptions[0].price != null ? serviceOptions[0].price : (service.price != null ? Number(service.price) : null)
        const displayPrice = (price === null || price === undefined || isNaN(price)) ? '' : Number(price).toFixed(2)
        this.setData({
          service,
          serviceImages,
          currentImageIndex: 0,
          imageHeights: [],
          swiperHeight: 400,
          serviceOptions,
          selectedOption: 0,
          displayPrice
        })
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
    util.previewImage(this.data.serviceImages, index)
  },

  // 图片加载失败（如 404），将对应项替换为占位图
  onImageError(e) {
    const { index, src } = e.currentTarget.dataset
    if (index == null || index < 0) return
    const images = [...(this.data.serviceImages || [])]
    if (index < images.length && src === images[index] && src !== '/images/empty.png') {
      images[index] = '/images/empty.png'
      const update = { serviceImages: images, [`imageHeights[${index}]`]: 0 }
      if (Number(index) === this.data.currentImageIndex) update.swiperHeight = 400
      this.setData(update)
    }
  },

  // 预约服务
  goToBooking() {
    if (!util.checkLogin()) return
    const service = this.data.service
    if (!service || !(service._id || service.id)) return
    const opts = this.data.serviceOptions || []
    const option = opts[this.data.selectedOption]
    wx.navigateTo({
      url: `/pages/services/booking?id=${service._id || service.id}&option=${encodeURIComponent(option ? option.name : '')}`
    })
  }
})
