// pages/services/category.js
const request = require('../../utils/request.js')
const { getList, getItemId } = require('../../utils/dataField.js')
const { resolveIcon } = require('../../utils/iconResolve.js')

Page({
  data: {
    categories: [],
    loading: false
  },

  onLoad() {
    this.loadCategories()
  },

  loadCategories() {
    this.setData({ loading: true })
    request.get('/api/services/categories')
      .then(res => {
        const list = getList(res)
        const seenIds = new Set()
        const categories = list.filter(c => {
          const id = getItemId(c)
          if (id == null || seenIds.has(id)) return false
          seenIds.add(id)
          return true
        }).map(c => {
          const { emoji, iconUrl } = resolveIcon(c.icon || '')
          return {
            id: getItemId(c),
            name: c.name || '未命名',
            emoji,
            iconUrl,
            desc: c.desc || c.description || '点击查看服务详情'
          }
        })
        this.setData({ categories, loading: false })
      })
      .catch(() => {
        this.setData({ categories: [], loading: false })
      })
  },

  selectCategory(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/services/services?category=${id}`
    })
  }
})
