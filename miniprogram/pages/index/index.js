const { goToSignup } = require('../../utils/pageActions')
const { getFirstServiceImage } = require('../../utils/dataField')
// pages/index/index.js
const util = require('../../utils/util.js')
const request = require('../../utils/request.js')
const { fullUrl } = require('../../utils/request.js')
const { getList, getData, getItemImage, getItemId } = require('../../utils/dataField.js')

const PLACEHOLDER_IMAGE = '/images/empty.png'
// 商场默认坐标（天津市静海区静文路188号），无经纬度时用于打开地图
const DEFAULT_MALL_LAT = 38.9358
const DEFAULT_MALL_LNG = 116.9276

const { resolveEmoji, resolveIcon } = require('../../utils/iconResolve.js')

Page({
  data: {
    banners: [],
    mallInfo: {},
    merchants: [],
    floorMerchants: [],
    viewType: 'all', // all: 全部, floor: 按楼层
    activities: [],
    specialProducts: [],
    serviceColumns: [],
    servicePages: [],
    serviceScrollCurrent: 0,
    serviceLoading: true
  },

  onLoad(options) {
    this.loadMallInfo()
    this.loadMerchants()
    this.loadServiceData()
    this.loadActivities()
    this.loadSpecialProducts()
    
    // 处理邀请码（只在第一次进入时处理）
    if (options.inviteCode || options.scene) {
      this.handleInviteCode(options)
    }
  },

  onShow() {
    this.loadBanners()
    if (this._serviceDataLoaded) this.loadServiceData()
  },

  onPullDownRefresh() {
    this.loadBanners()
    this.loadMallInfo()
    this.loadMerchants()
    this.loadServiceData()
    this.loadActivities()
    this.loadSpecialProducts()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  // 加载轮播图（从后端 API）
  loadBanners() {
    request.get('/api/banners')
      .then(res => {
        const raw = getList(res)
        const list = raw.map(item => ({ ...item, image: getItemImage(item) || PLACEHOLDER_IMAGE }))
        this.setData({ banners: list })
      })
      .catch(() => {
        this.setData({ banners: [] })
      })
  },

  // 加载商场信息（从后端 API）
  loadMallInfo() {
    request.get('/api/mall-info')
      .then(res => {
        const info = getData(res) || {}
        if (info && typeof info === 'object' && Object.keys(info).length > 0) {
          const lat = info.latitude != null && info.latitude !== '' ? Number(info.latitude) : null
          const lng = info.longitude != null && info.longitude !== '' ? Number(info.longitude) : null
          if (lat == null || lng == null || Number.isNaN(lat) || Number.isNaN(lng)) {
            info.latitude = DEFAULT_MALL_LAT
            info.longitude = DEFAULT_MALL_LNG
          }
          this.setData({ mallInfo: info })
        }
      })
      .catch(() => {
        this.setData({
          mallInfo: {
            name: '居美建材家居广场',
            address: '天津市静海区静文路188号',
            phone: '400-666-8888',
            businessHours: '9:00-21:00',
            latitude: DEFAULT_MALL_LAT,
            longitude: DEFAULT_MALL_LNG
          }
        })
      })
  },

  // 加载商家列表（从后端 API）
  loadMerchants() {
    request.get('/api/merchants', { page: 1, limit: 100 })
      .then(res => {
        const raw = getList(res)
        const list = raw.map(item => ({ ...item, logo: getItemImage(item) || PLACEHOLDER_IMAGE }))
        this.setData({ merchants: list })
        this.processFloorMerchants(list)
      })
      .catch(() => {
        this.setData({ merchants: [], floorMerchants: [] })
      })
  },

  // 处理按楼层分类的商家
  processFloorMerchants(merchants) {
    const floors = {}
    merchants.forEach(merchant => {
      if (!floors[merchant.floor]) {
        floors[merchant.floor] = []
      }
      floors[merchant.floor].push(merchant)
    })

    const floorMerchants = Object.keys(floors).map(floor => ({
      floor,
      merchants: floors[floor]
    })).sort((a, b) => a.floor.localeCompare(b.floor))

    this.setData({
      floorMerchants
    })
  },

  // 加载活动列表（从后端 API）
  loadActivities() {
    request.get('/api/activities')
      .then(res => {
        const raw = getList(res).slice(0, 4)
        const list = raw.map(item => {
          const img = getItemImage(item) || (item.image ? fullUrl(item.image) : '') || PLACEHOLDER_IMAGE
          return { ...item, image: img }
        })
        if (list.length === 0) {
          list.push({ _id: '_placeholder', title: '暂无活动', image: PLACEHOLDER_IMAGE, isPlaceholder: true })
        }
        this.setData({ activities: list })
      })
      .catch(() => {
        this.setData({
          activities: [{ _id: '_placeholder', title: '暂无活动', image: PLACEHOLDER_IMAGE, isPlaceholder: true }]
        })
      })
  },

  // 加载特价产品（从后端 API）
  loadSpecialProducts() {
    request.get('/api/products', { page: 1, limit: 6 })
      .then(res => {
        const raw = getList(res)
        const list = raw.map(item => ({ ...item, image: getItemImage(item) || PLACEHOLDER_IMAGE }))
        this.setData({ specialProducts: list })
      })
      .catch(() => {
        this.setData({ specialProducts: [] })
      })
  },

  // 加载维修保养服务：列式布局，每列 = 分类 + 最多2个项目；优先用「全部服务」页缓存，保证多页数据
  loadServiceData() {
    this.setData({ serviceLoading: true })
    const app = getApp()
    const cacheCat = app.globalData && app.globalData.serviceCategoriesCache
    const cacheList = app.globalData && app.globalData.serviceListCache
    if (Array.isArray(cacheCat) && cacheCat.length > 0) {
      this._buildServicePages(cacheCat, Array.isArray(cacheList) ? cacheList : [])
    }

    Promise.all([
      request.get('/api/services/categories'),
      require('../../utils/serviceCatalog').loadServices()
    ])
      .then(([catRes, listRes]) => {
        const rawCategories = getList(catRes)
        const allServices = listRes
        if (app.globalData) {
          app.globalData.serviceCategoriesCache = rawCategories
          app.globalData.serviceListCache = allServices
        }
        const next = this._buildServicePages(rawCategories, allServices, true)
        this._serviceDataLoaded = true
        this.setData({
          serviceColumns: next.columns,
          servicePages: next.pages,
          serviceScrollCurrent: Math.min(this.data.serviceScrollCurrent, Math.max(0, next.pages.length - 1)),
          serviceLoading: false
        })
      })
      .catch(() => {
        this.setData({
          serviceColumns: [],
          servicePages: [],
          serviceLoading: false
        })
      })
  },

  _buildServicePages(rawCategories, allServices, skipSetData) {
    const seenNames = new Set()
    const categories = rawCategories.filter(c => {
      const name = (c.name || '未命名').trim()
      if (seenNames.has(name)) return false
      seenNames.add(name)
      return true
    })
    const categoryIdToName = {}
    rawCategories.forEach(c => {
      const id = getItemId(c)
      if (id != null) categoryIdToName[String(id)] = (c.name || '未命名').trim()
    })
    

    const byCategoryName = {}
    allServices.slice().sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0) || Number(a._id || a.id) - Number(b._id || b.id)).forEach(s => {
      if (Number(s.showOnHome ?? 1) !== 1) return
      const cid = (s.categoryId && typeof s.categoryId === 'object' && s.categoryId._id != null)
        ? s.categoryId._id
        : (s.categoryId ?? s.category_id)
      if (cid == null || cid === '') return
      const name = categoryIdToName[String(cid)]
      if (!name) return
      if (!byCategoryName[name]) byCategoryName[name] = []
      const { emoji } = resolveIcon(s.icon || s.emoji || '')
      const firstImg = getFirstServiceImage(s)
      byCategoryName[name].push({
        id: s._id ?? s.id,
        name: s.name || '未命名',
        emoji,
        iconUrl: firstImg ? fullUrl(firstImg) : '',
        isCategory: false
      })
    })
    // 第一页：每列 = 分类名 + 2 个 item；第二页起：每列 3 个 item
    const colsPerPage = 5
    const categoryList = categories.slice(0, colsPerPage)
    const columnsBase = categoryList.map((c, i) => {
      const name = (c.name || '未命名').trim()
      const allItems = byCategoryName[name] || []
      return {
        category: {
          id: c._id ?? c.id,
          name,
          emoji: resolveEmoji(c.icon || ''),
          iconUrl: resolveIcon(c.icon || '').iconUrl,
          isCategory: true
        },
        allItems,
        gradientClass: 'service-col-bg-' + (i % 5)
      }
    })
    const firstPageCount = 2
    const restPageCount = 3
    const extraPagesPerCol = col => Math.max(0, Math.ceil(((col.allItems.length || 0) - firstPageCount) / restPageCount))
    const extraPages = Math.max(0, ...columnsBase.map(extraPagesPerCol))
    const maxItemPages = Math.min(2, 1 + extraPages)
    const pages = []
    for (let p = 0; p < maxItemPages; p++) {
      const start = p === 0 ? 0 : firstPageCount + (p - 1) * restPageCount
      const count = p === 0 ? firstPageCount : restPageCount
      const end = start + count
      pages.push(columnsBase.map(col => ({
        id: col.category.id,
        category: col.category,
        items: (col.allItems || []).slice(start, end),
        gradientClass: col.gradientClass
      })))
    }
    if (skipSetData) return { columns: pages[0] || [], pages }
    this._serviceDataLoaded = true
    this.setData({
      serviceColumns: pages[0] || [],
      servicePages: pages,
      serviceLoading: false
    })
  },

  // 切换查看方式
  switchViewType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      viewType: type
    })
  },

  // 轮播图点击
  onBannerTap(e) {
    const item = e.currentTarget.dataset.item
    if (!item || !item.link || this._bannerNavigating) return
    const url = String(item.link).trim()
    const path = url.split('?')[0]
    if (!/^\/pages\/[\w-]+\/[\w-]+$/.test(path)) {
      util.showToast('该轮播图跳转页面未配置正确')
      return
    }
    this._bannerNavigating = true
    const isTab = ['/pages/index/index', '/pages/merchants/list', '/pages/points/points', '/pages/user/user'].includes(path)
    wx[isTab ? 'switchTab' : 'navigateTo']({
      url: isTab ? path : url,
      fail: () => util.showToast('页面跳转失败，请重试'),
      complete: () => { this._bannerNavigating = false }
    })
  },

  // 搜索
  onSearch() {
    wx.showToast({
      title: '搜索功能开发中',
      icon: 'none'
    })
  },

  // 打开位置（无经纬度时使用默认坐标，确保有地址即可打开地图）
  openLocation() {
    const { latitude, longitude, name, address } = this.data.mallInfo
    const lat = latitude != null && latitude !== '' ? Number(latitude) : DEFAULT_MALL_LAT
    const lng = longitude != null && longitude !== '' ? Number(longitude) : DEFAULT_MALL_LNG
    const hasAddress = (name && name.trim()) || (address && address.trim())
    if (hasAddress && !Number.isNaN(lat) && !Number.isNaN(lng)) {
      util.openLocation(lat, lng, name || '居美建材家居广场', address || '')
    } else {
      util.showToast('暂无位置信息')
    }
  },

  // 拨打电话
  makePhoneCall() {
    const { phone } = this.data.mallInfo
    if (phone) {
      util.makePhoneCall(phone)
    } else {
      util.showToast('暂无电话信息')
    }
  },

  // 商家详情
  goToMerchantDetail(e) {
    const item = e.currentTarget.dataset.item
    wx.navigateTo({
      url: `/pages/merchants/detail?id=${item._id}`
    })
  },

  // 查看全部商家
  goToMerchants() {
    wx.switchTab({
      url: '/pages/merchants/list'
    })
  },

  // 活动详情
  goToActivityDetail(e) {
    const item = e.currentTarget.dataset.item
    if (item && item.isPlaceholder) return
    const id = item._id || item.id
    wx.navigateTo({
      url: `/pages/activities/detail?id=${id}`
    })
  },

  // 查看更多活动
  goToActivities() {
    wx.navigateTo({
      url: '/pages/activities/list'
    })
  },

  // 产品详情
  goToProductDetail(item) {
    if (!util.checkLogin()) return
    const id = item._id || item.id
    wx.navigateTo({
      url: `/pages/products/signup?id=${id}`
    })
  },

  // 报名特价产品
  goToSignup,

  // 查看更多特价产品
  goToSpecialProducts() {
    wx.navigateTo({
      url: '/pages/products/list'
    })
  },

  // 全部服务：跳转到服务列表页
  goToServices() {
    wx.navigateTo({
      url: '/pages/services/services',
      fail: (err) => {
        wx.showToast({ title: '页面跳转失败', icon: 'none' })
      }
    })
  },

  // 点击服务类别：服务项进详情，分类项进列表筛选
  onServiceSwiperChange(e) {
    const current = e.detail.current
    if (this.data.serviceScrollCurrent !== current) {
      this.setData({ serviceScrollCurrent: current })
    }
  },

  onServiceTouchMove() {
  },

  goToServiceCategory(e) {
    const item = e.currentTarget.dataset.item
    if (!item || !item.id) return
    if (item.isCategory) {
      wx.navigateTo({
        url: `/pages/services/services?category=${item.id}`
      })
    } else {
      wx.navigateTo({
        url: `/pages/services/detail?id=${item.id}&name=${encodeURIComponent(item.name || '')}`
      })
    }
  },

  // 积分商城
  goToPoints() {
    wx.switchTab({
      url: '/pages/points/points'
    })
  },

  // 我的积分
  goToMyPoints() {
    if (!util.checkLogin()) {
      return
    }
    wx.navigateTo({
      url: '/pages/user/points-balance'
    })
  },

  // 联系客服
  contactService() {
    const { phone } = this.data.mallInfo
    if (phone) {
      util.makePhoneCall(phone)
    } else {
      util.showToast('暂无客服电话')
    }
  },

  // 商场信息
  goToMallInfo() {
    wx.showToast({
      title: '商场信息功能开发中',
      icon: 'none'
    })
  },

  // 商场画册
  goToMallAlbum() {
    wx.showToast({
      title: '商场画册功能开发中',
      icon: 'none'
    })
  },

  // 限时活动
  goToFlashSale() {
    wx.navigateTo({
      url: '/pages/activities/list'
    })
  },

  // 周边服务
  goToNearby() {
    wx.showToast({
      title: '周边服务功能开发中',
      icon: 'none'
    })
  },

  // 环境展示
  goToEnvironment() {
    wx.showToast({
      title: '环境展示功能开发中',
      icon: 'none'
    })
  },



  // 图片加载失败：静默替换为占位图，避免 404 重复请求与渲染层报错
  onImageError(e) {
    const { type, index } = e.currentTarget.dataset
    const idx = index
    if (type === 'banner' && typeof idx === 'number' && this.data.banners[idx]) {
      this.setData({ [`banners[${idx}].image`]: PLACEHOLDER_IMAGE })
      return
    }
    if (type === 'activity' && typeof idx === 'number' && this.data.activities[idx]) {
      this.setData({ [`activities[${idx}].image`]: PLACEHOLDER_IMAGE })
    }
  },

  // 处理邀请码
  async handleInviteCode(options) {
    if (!options || (!options.inviteCode && !options.scene)) {
      return
    }

    const inviteCode = options.inviteCode || decodeURIComponent(options.scene)
    
    // 检查是否已经处理过该邀请码（防止重复加积分）
    const processedInviteKey = `processed_invite_${(util.getUserInfo() || {}).openid || 'guest'}_${inviteCode}`
    const alreadyProcessed = wx.getStorageSync(processedInviteKey)
    if (alreadyProcessed) {
      return
    }

    // 检查是否已登录
    const token = wx.getStorageSync('token')
    if (!token) {
      // 未登录，跳转到登录页，携带邀请码
      wx.navigateTo({
        url: `/pages/login/login?inviteCode=${encodeURIComponent(inviteCode)}`,
        fail: () => {
          console.error('跳转到登录页失败')
        }
      })
      return
    }

    // 已登录，处理邀请（只处理一次）
    try {
      const userInfo = util.getUserInfo()
      if (!userInfo || !userInfo.openid) {
        console.error('用户信息不完整')
        return
      }

      // 调用邀请接口
      const request = require('../../utils/request.js')
      const result = await request.post('/api/points/invite', {
        inviterOpenid: inviteCode
      })
      
      // 标记为已处理
      wx.setStorageSync(processedInviteKey, true)
      
      if (result && result.code === 0 && result.data && result.data.invited) {
        util.showSuccess((result.message || '邀请成功') + '！')
      }
    } catch (err) {
      console.error('处理邀请码失败:', err)
      // 静默失败，不影响用户体验
    }
  },


})
