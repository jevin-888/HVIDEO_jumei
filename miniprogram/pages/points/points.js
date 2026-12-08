const { checkSignIn, goToInvite, loadPoints, signIn } = require('../../utils/pointActions')
// pages/points/points.js
const util = require('../../utils/util.js')
const request = require('../../utils/request.js')
const { fullUrl } = require('../../utils/request.js')
const { getList, getItemImage } = require('../../utils/dataField.js')

Page({
  data: {
    points: 0,
    hasSignedToday: false,
    categories: [],
    currentCategoryId: '',
    currentCategoryName: '',
    products: [],
    loading: false
  },

  onLoad() {
    this.loadCategories()
    if (wx.getStorageSync('token')) {
      this.loadPoints()
      this.checkSignIn()
    }
  },

  onShow() {
    // tab 页会保留滚动位置，重新进入时回到完整的积分卡片。
    wx.pageScrollTo({ scrollTop: 0, duration: 0 })
    if (wx.getStorageSync('token')) { this.loadPoints(); this.checkSignIn() }
  },

  onPullDownRefresh() {
    this.loadPoints()
    this.loadCategories()
    setTimeout(() => wx.stopPullDownRefresh(), 1000)
  },

  loadPoints,

  checkSignIn,

  loadCategories() {
    request.get('/api/points/product-categories')
      .then(res => {
        const categories = getList(res)
        // 在分类前面添加"全部"选项
        const allCategory = { _id: '', name: '全部' }
        const categoriesWithAll = [allCategory, ...categories]
        this.setData({ categories: categoriesWithAll })
        if (!this.data.currentCategoryId) {
          // 默认选择"全部"
          this.setData({
            currentCategoryId: '',
            currentCategoryName: '全部'
          })
        }
        this.loadProducts()
      })
      .catch(() => {
        const allCategory = { _id: '', name: '全部' }
        this.setData({ categories: [allCategory], currentCategoryId: '', currentCategoryName: '全部' })
        this.loadProducts()
      })
  },

  // 选择分类
  selectCategory(e) {
    const id = e.currentTarget.dataset.id
    const category = this.data.categories.find(item => item._id === id)
    this.setData({
      currentCategoryId: id,
      currentCategoryName: category ? category.name : ''
    })
    this.loadProducts()
  },

  loadProducts() {
    this.setData({ loading: true })
    const query = { page: 1, limit: 50 }
    if (this.data.currentCategoryId) query.categoryId = this.data.currentCategoryId
    request.get('/api/points/products', query)
      .then(res => {
        const raw = getList(res)
        const products = raw.map(item => ({ ...item, image: getItemImage(item) || fullUrl(item.image || '') }))
        this.setData({ products, loading: false })
      })
      .catch(() => { this.setData({ products: [], loading: false }) })
  },

  // 我的积分
  goToMyPoints() {
    wx.navigateTo({
      url: '/pages/user/points-balance'
    })
  },

  signIn,

  shareApp() {
    wx.showShareMenu({ withShareTicket: true })
    if (wx.getStorageSync('token')) {
      request.post('/api/points/share').then(() => this.loadPoints()).catch(() => { })
    }
    util.showToast('请点击右上角分享')
  },

  // 邀请好友 - 使用小程序分享
  inviteFriend: goToInvite,

  // 积分规则
  goToRules() {
    wx.navigateTo({
      url: '/pages/points/rules'
    })
  },

  // 全部分类 - 选择全部商品
  goToAllCategories() {
    this.setData({
      currentCategoryId: '',
      currentCategoryName: '全部'
    })
    this.loadProducts()
  },

  // 商品详情
  goToDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/points/detail?id=${id}`
    })
  },

  // 分享 - 携带邀请码
  onShareAppMessage() {
    const util = require('../../utils/util.js')
    const userInfo = util.getUserInfo()
    const inviteCode = userInfo && userInfo.openid ? userInfo.openid : ''
    
    return {
      title: '居美建材家居广场 - 邀请你加入，注册享积分奖励！',
      path: inviteCode ? `/pages/index/index?inviteCode=${inviteCode}` : '/pages/index/index',
      imageUrl: ''
    }
  },

  // 分享到朋友圈
  onShareTimeline() {
    const util = require('../../utils/util.js')
    const userInfo = util.getUserInfo()
    const inviteCode = userInfo && userInfo.openid ? userInfo.openid : ''
    
    return {
      title: '居美建材家居广场 - 注册享积分奖励',
      query: inviteCode ? `inviteCode=${inviteCode}` : ''
    }
  }
})
