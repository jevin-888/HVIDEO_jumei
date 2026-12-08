// pages/user/point-records.js
const util = require('../../utils/util.js')

Page({
  data: {
    records: [],
    currentType: '',
    loading: false,
    hasMore: true,
    page: 1,
    pageSize: 20
  },

  onLoad() {
    this.loadRecords()
  },

  onPullDownRefresh() {
    this.setData({
      page: 1,
      hasMore: true,
      records: []
    })
    this.loadRecords()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  loadRecords() {
    if (!this.data.hasMore || this.data.loading) return
    if (!util.checkLogin()) return
    this.setData({ loading: true })
    const request = require('../../utils/request.js')
    const { fullUrl } = require('../../utils/request.js')
    const params = {
      page: this.data.page,
      limit: this.data.pageSize
    }
    if (this.data.currentType) {
      params.type = this.data.currentType
    }
    request.get('/api/points/records', params)
      .then(res => {
        const list = res.data.list
        const records = list.map(item => ({
          ...item,
          createTimeText: util.formatDate(new Date(item.createTime || 0)),
          receiptImage: fullUrl(item.receipt_image)
        }))
        this.setData({
          records: this.data.page === 1 ? records : [...this.data.records, ...records],
          hasMore: this.data.page < res.data.pages,
          loading: false
        })
      })
      .catch(() => { this.setData({ loading: false }) })
  },

  // 预览小票图片
  previewReceipt(e) {
    const url = e.currentTarget.dataset.url
    if (url) {
      wx.previewImage({
        urls: [url],
        current: url
      })
    }
  },

  // 切换类型
  switchType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      currentType: type,
      page: 1,
      hasMore: true,
      records: []
    })
    this.loadRecords()
  },

  // 加载更多
  loadMore() {
    if (this.data.loading || !this.data.hasMore) return
    this.setData({
      page: this.data.page + 1
    })
    this.loadRecords()
  },

  // 触底加载
  onReachBottom() {
    this.loadMore()
  }
})
