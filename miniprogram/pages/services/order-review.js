// pages/services/order-review.js
const util = require('../../utils/util.js')
const request = require('../../utils/request.js')

Page({
  data: {
    orderId: '',
    order: null,
    rating: 5,
    review: '',
    submitting: false,
    stars: [1, 2, 3, 4, 5]
  },

  onLoad(options) {
    if (!options.id) {
      util.showError('订单信息缺失')
      setTimeout(() => wx.navigateBack(), 800)
      return
    }
    this.setData({ orderId: options.id })
    this.loadOrder(options.id)
  },

  loadOrder(id) {
    wx.showLoading({ title: '加载中...', mask: true })
    request.get(`/api/services/orders/${id}`)
      .then(res => {
        wx.hideLoading()
        const order = res.data || null
        if (!order) {
          util.showError('订单不存在')
          setTimeout(() => wx.navigateBack(), 800)
          return
        }
        if (order.status !== 5) {
          util.showError('订单完成后才能评价')
          setTimeout(() => wx.navigateBack(), 800)
          return
        }
        if (order.review) {
          util.showToast('该订单已评价')
          setTimeout(() => wx.navigateBack(), 800)
          return
        }
        this.setData({ order })
      })
      .catch(() => {
        wx.hideLoading()
        util.showError('加载失败')
        setTimeout(() => wx.navigateBack(), 800)
      })
  },

  selectRating(e) {
    const rating = Number(e.currentTarget.dataset.rating)
    this.setData({ rating })
  },

  onReviewInput(e) {
    this.setData({ review: e.detail.value })
  },

  submitReview() {
    if (this.data.submitting) return
    const review = String(this.data.review || '').trim()
    if (!this.data.rating) {
      util.showToast('请选择评分')
      return
    }
    if (!review) {
      util.showToast('请输入评价内容')
      return
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: '提交中...', mask: true })
    request.post(`/api/services/orders/${this.data.orderId}/review`, {
      rating: this.data.rating,
      review
    })
      .then(() => {
        wx.hideLoading()
        util.showSuccess('评价成功')
        setTimeout(() => wx.navigateBack(), 1000)
      })
      .catch(err => {
        wx.hideLoading()
        util.showError((err && err.message) || '评价失败')
      })
      .finally(() => {
        this.setData({ submitting: false })
      })
  }
})
