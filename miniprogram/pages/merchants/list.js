// pages/merchants/list.js
const request = require('../../utils/request.js')
const { getList, getItemImage } = require('../../utils/dataField.js')

const PLACEHOLDER_IMAGE = '/images/empty.png'

Page({
  data: {
    merchants: [],
    allMerchants: [],
    currentFloor: 'all',
    currentCategory: 'all',
    searchKeyword: '',
    floors: [],
    categories: [],
    loading: false
  },

  onLoad(options) {
    this.loadMerchants()
  },

  onShow() {
  },

  onPullDownRefresh() {
    this.loadMerchants(() => {
      wx.stopPullDownRefresh()
    })
  },

  onShareAppMessage() {
    return {
      title: '居美建材家居广场 - 合作品牌商家',
      path: '/pages/merchants/list'
    }
  },

  // 加载商家列表（从后端 API）
  async loadMerchants(callback) {
    this.setData({ loading: true })
    try {
        const raw = []
        for (let page = 1; ; page++) {
          const response = await request.get('/api/merchants', { page, limit: 200 })
          const batch = getList(response)
          raw.push(...batch)
          if (batch.length < 200 || raw.length >= Number(response.data.total)) break
        }
        const list = raw.map(item => {
          const tags = this.parseMerchantTags(item.tags)
          return { ...item, tags, logo: getItemImage(item) || PLACEHOLDER_IMAGE }
        })
        const { floors, categories } = this.extractFiltersFromMerchants(list)
        this.setData({
          merchants: list,
          allMerchants: list,
          floors,
          categories,
          loading: false
        }, () => {
          this.filterMerchants()
        })
        callback && callback()
    } catch (err) {
        this.setData({ merchants: [], allMerchants: [], floors: [], categories: [], loading: false })
        callback && callback()
    }
  },

  // 从商家列表中提取楼层和分类（云端数据）
  extractFiltersFromMerchants(merchants) {
    const floorSet = new Set()
    const categorySet = new Set()
    ;(merchants || []).forEach(m => {
      if (m.floor && String(m.floor).trim()) {
        floorSet.add(String(m.floor).trim())
      }
      let tags = m.tags
      if (typeof tags === 'string' && tags.trim()) {
        try {
          tags = JSON.parse(tags)
        } catch {
          categorySet.add(tags.trim())
          tags = null
        }
      }
      if (Array.isArray(tags)) {
        tags.forEach(tag => {
          if (tag != null && String(tag).trim()) categorySet.add(String(tag).trim())
        })
      }
    })
    const floors = Array.from(floorSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    let categories = Array.from(categorySet).sort()
    if (categories.length === 0) {
      categories = ['新中式', '自然原木', '现代', '简约', '欧美范儿']
    }
    return { floors, categories }
  },

  // 解析商家的 tags（兼容数组和 JSON 字符串）
  parseMerchantTags(tags) {
    if (Array.isArray(tags)) return tags
    if (typeof tags === 'string' && tags.trim()) {
      try {
        const parsed = JSON.parse(tags)
        return Array.isArray(parsed) ? parsed : [tags]
      } catch {
        return [tags]
      }
    }
    return []
  },

  // 筛选商家（前端筛选）
  filterMerchants() {
    let filtered = this.data.allMerchants
    if (this.data.currentFloor !== 'all') {
      filtered = filtered.filter(m => m.floor === this.data.currentFloor)
    }
    if (this.data.currentCategory !== 'all') {
      const cat = this.data.currentCategory
      filtered = filtered.filter(m => {
        const tags = this.parseMerchantTags(m.tags)
        return tags.some(t => String(t).trim() === cat)
      })
    }
    if (this.data.searchKeyword) {
      const keyword = this.data.searchKeyword.toLowerCase()
      filtered = filtered.filter(m => {
        const tags = this.parseMerchantTags(m.tags)
        return (m.name && m.name.toLowerCase().includes(keyword)) ||
          (m.description && m.description.toLowerCase().includes(keyword)) ||
          tags.some(tag => String(tag).toLowerCase().includes(keyword))
      })
    }
    this.setData({ merchants: filtered })
  },

  // 切换楼层
  onFloorChange(e) {
    const floor = e.currentTarget.dataset.floor
    this.setData({
      currentFloor: floor
    }, () => {
      this.filterMerchants()
    })
  },

  // 切换分类
  onCategoryChange(e) {
    const category = e.currentTarget.dataset.category
    this.setData({
      currentCategory: category
    }, () => {
      this.filterMerchants()
    })
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({
      searchKeyword: e.detail.value
    }, () => {
      this.filterMerchants()
    })
  },

  // 点击搜索图标
  onSearch() {
    // 可以添加搜索页面跳转
  },

  // 查看商家详情
  onMerchantTap(e) {
    const item = e.currentTarget.dataset.item
    wx.navigateTo({
      url: `/pages/merchants/detail?id=${item._id}`
    })
  },

  // 返回
  goBack() {
    wx.navigateBack()
  },

  // 商家 logo 加载失败时使用占位图
  onImageError(e) {
    const index = e.currentTarget.dataset.index
    if (typeof index === 'number' && this.data.merchants[index]) {
      this.setData({ [`merchants[${index}].logo`]: PLACEHOLDER_IMAGE })
    }
  },

  // 拨打电话
  onPhoneTap(e) {
    const phone = e.currentTarget.dataset.phone
    if (phone) {
      wx.makePhoneCall({
        phoneNumber: phone
      })
    }
  }
})