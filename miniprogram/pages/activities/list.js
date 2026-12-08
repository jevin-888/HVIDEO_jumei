// pages/activities/list.js
const request = require('../../utils/request.js')
const { getList, getItemImage, getItemId } = require('../../utils/dataField.js')

const PLACEHOLDER_IMAGE = '/images/empty.png'

Page({
  data: {
    activities: [],
    loading: true
  },

  onLoad() {
    this.loadActivities()
  },

  onShow() {
    this.loadActivities()
  },

  onPullDownRefresh() {
    this.loadActivities(() => wx.stopPullDownRefresh())
  },

  onShareAppMessage() {
    return {
      title: '居美建材家居广场 - 特惠活动',
      path: '/pages/activities/list'
    }
  },

  // 加载活动列表（从后端 API）
  loadActivities(callback) {
    this.setData({ loading: true })
    request.get('/api/activities')
      .then(res => {
        const raw = getList(res)
        const list = raw.map(item => ({
          ...item,
          description: item.content || item.detail || item.description || '',
          image: getItemImage(item) || PLACEHOLDER_IMAGE
        }))
        this.setData({ activities: list, loading: false })
        callback && callback()
      })
      .catch(() => {
        wx.showToast({ title: '加载失败', icon: 'none' })
        this.setData({ activities: [], loading: false })
        callback && callback()
      })
  },

  // 查看活动详情
  onActivityTap(e) {
    const item = e.currentTarget.dataset.item
    const id = getItemId(item)
    if (id == null) return
    wx.navigateTo({
      url: `/pages/activities/detail?id=${id}`
    })
  },

  // 返回首页
  goToHome() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  },

  // 活动图加载失败时使用占位图
  onImageError(e) {
    const index = e.currentTarget.dataset.index
    if (typeof index === 'number' && this.data.activities[index]) {
      this.setData({ [`activities[${index}].image`]: PLACEHOLDER_IMAGE })
    }
  }
})
