const { getFirstServiceImage } = require('../../utils/dataField')
// pages/services/services.js
const request = require('../../utils/request.js')
const { fullUrl } = require('../../utils/request.js')
const { getList, getItemId } = require('../../utils/dataField.js')
const { resolveIcon } = require('../../utils/iconResolve.js')

const TAB_COLORS = [
  { color: '#00C853', bg: '#E8F5E9' },
  { color: '#2979FF', bg: '#E3F2FD' },
  { color: '#00BFA5', bg: '#E0F2F1' },
  { color: '#448AFF', bg: '#E3F2FD' },
  { color: '#FF9800', bg: '#FFF3E0' }
]

Page({
  data: {
    currentMainTab: '',
    currentSubTab: 0,
    mainTabs: [],
    categoryList: [{ id: 'loading', name: '加载中', items: [] }],
    loading: true
  },

  onLoad(options) {
    this._loadOptions = options || {}
    this.loadServices()
  },

  onShow() {
    if (this.data.loading) return
    this.loadServices()
  },

  loadServices() {
    this.setData({ loading: true })
    const options = this._loadOptions || {}
    const selectedCategory = this.data.currentMainTab || options.category
    Promise.all([
      request.get('/api/services/categories'),
      require('../../utils/serviceCatalog').loadServices()
    ])
      .then(([catRes, listRes]) => {
        const rawCategories = getList(catRes)
        const allServices = listRes
        const app = getApp()
        if (app.globalData) {
          app.globalData.serviceCategoriesCache = rawCategories
          app.globalData.serviceListCache = allServices
        }
        const seenNames = new Set()
        const categories = rawCategories.filter(c => {
          const name = (c.name || '未命名').trim()
          if (seenNames.has(name)) return false
          seenNames.add(name)
          return true
        })

        const mainTabs = categories.map((c, i) => {
          const { emoji, iconUrl } = resolveIcon(c.icon || '')
          return {
            id: c._id ?? c.id,
            name: c.name || '未命名',
            icon: emoji,
            iconUrl,
            color: TAB_COLORS[i % TAB_COLORS.length].color,
            bg: TAB_COLORS[i % TAB_COLORS.length].bg
          }
        })

        const categoryIdToName = {}
        rawCategories.forEach(c => {
          const id = getItemId(c)
          if (id != null) categoryIdToName[String(id)] = (c.name || '未命名').trim()
        })

        // 取服务的第一张图为「名称图标」：优先用接口返回的 firstImage，否则从 images 解析
        

        const byCategoryName = {}
        allServices.slice().sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0) || (Number(a._id ?? a.id) || 0) - (Number(b._id ?? b.id) || 0)).forEach(s => {
          const cid =
            s.categoryId && typeof s.categoryId === 'object' && s.categoryId._id != null
              ? s.categoryId._id
              : s.categoryId ?? s.category_id
          if (cid == null || cid === '') return
          const name = categoryIdToName[String(cid)]
          if (!name) return
          if (!byCategoryName[name]) byCategoryName[name] = []
          const firstImg = getFirstServiceImage(s)
          const { emoji, iconUrl } = resolveIcon(s.icon || s.emoji || '')
          const listIconUrl = firstImg ? fullUrl(firstImg) : (iconUrl || '')
          byCategoryName[name].push({
            id: s._id ?? s.id,
            name: s.name || '未命名',
            image: firstImg,
            iconUrl: listIconUrl,
            emoji
          })
        })

        const categoryList =
          categories.length > 0
            ? categories.map(c => {
                const name = (c.name || '未命名').trim()
                return {
                  id: c._id ?? c.id,
                  name,
                  items: byCategoryName[name] || []
                }
              })
            : [{ id: 'empty', name: '暂无分类', items: [] }]

        let currentMainTab = mainTabs[0] && mainTabs[0].id
        let currentSubTab = 0
        if (selectedCategory != null && selectedCategory !== '') {
          const optId = String(selectedCategory)
          const idx = categories.findIndex(c => String(getItemId(c)) === optId)
          if (idx >= 0) {
            currentSubTab = idx
            currentMainTab = categories[idx]._id ?? categories[idx].id
          }
        }

        this.setData({
          mainTabs,
          categoryList,
          currentMainTab: currentMainTab || (mainTabs[0] && mainTabs[0].id),
          currentSubTab,
          loading: false
        })
      })
      .catch(() => {
        this.setData({
          mainTabs: [],
          categoryList: [],
          loading: false
        })
      })
  },

  switchMainTab(e) {
    const id = e.currentTarget.dataset.id
    const idx = (this.data.mainTabs || []).findIndex(t => t.id === id)
    this.setData({ currentMainTab: id, currentSubTab: idx >= 0 ? idx : 0 })
  },

  switchSubTab(e) {
    const index = e.currentTarget.dataset.index
    this.setData({ currentSubTab: index })
  },

  goToDetail(e) {
    const item = e.currentTarget.dataset.item
    if (!item || !item.id) return
    wx.navigateTo({
      url: `/pages/services/detail?id=${item.id}&name=${encodeURIComponent(item.name || '')}`
    })
  },

  onSearchInput() {},

  onIconError(e) {
    const idx = e.currentTarget.dataset.index
    if (idx == null || idx < 0) return
    const tabs = this.data.mainTabs || []
    if (idx >= tabs.length) return
    this.setData({ [`mainTabs[${idx}].iconUrl`]: '' })
  }
})
