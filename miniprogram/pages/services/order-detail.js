// pages/services/order-detail.js
const util = require('../../utils/util.js')
const { serviceOrderStatusText } = require('../../utils/config.js')
const request = require('../../utils/request.js')

Page({
  data: {
    order: null,
    statusDesc: '',
    paymentQrVisible: false,
    paymentQrCode: '',
    paymentRemark: ''
  },

  onLoad(options) {
    if (options.id) {
      this.loadOrderDetail(options.id)
    }
  },

  // 加载订单详情
  loadOrderDetail(id) {
    wx.showLoading({ title: '加载中...', mask: true })
    request.get(`/api/services/orders/${id}`).then(res => {
      wx.hideLoading()
      if (res && res.code === 0 && res.data) {
        const order = res.data
        this.setData({
          order: {
            ...order,
            statusText: serviceOrderStatusText[order.status] || '未知',
            createTimeText: util.formatDate(new Date(order.createTime)),
            completeTimeText: order.completeTime ? util.formatDate(new Date(order.completeTime)) : '',
            // 修正字段映射，匹配wxml中的变量名
            name: order.contactName,
            phone: order.contactPhone,
            serviceTime: order.appointmentTime ? util.formatDate(new Date(order.appointmentTime)) : '',
            orderId: order.orderNo,
            serviceImage: request.fullUrl(order.serviceImage),
            images: (Array.isArray(order.images) ? order.images : []).map(request.fullUrl).filter(Boolean),
            repairBeforeImage: request.fullUrl(order.repairBeforeImage),
            repairAfterImage: request.fullUrl(order.repairAfterImage)
          },
          statusDesc: order.needsRepairPhotos ? '等待维修师傅存档维修照片' : this.getStatusDesc(order.status)
        })
      } else {
        util.showError((res && res.message) || '加载失败')
        wx.navigateBack()
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('加载订单详情失败:', err)
      util.showError('网络错误,请稍后重试')
      wx.navigateBack()
    })
  },

  // 获取状态描述
  getStatusDesc(status) {
    const descMap = {
      0: '请耐心等待，项目经理会尽快联系您',
      1: '项目经理已接单，正在安排上门服务',
      2: '维修师傅正在为您服务中',
      3: '服务已完成，请确认并支付费用',
      4: '订单已完结',
      5: '订单已完结',
      6: '订单已取消'
    }
    return descMap[status] || ''
  },

  // 预览图片
  previewImage(e) {
    const index = e.currentTarget.dataset.index
    util.previewImage(this.data.order.images, index)
  },

  previewRepairImage(e) {
    const { repairBeforeImage, repairAfterImage } = this.data.order
    const url = e.currentTarget.dataset.url
    if (url) wx.previewImage({ urls: [repairBeforeImage, repairAfterImage].filter(Boolean), current: url })
  },

  // 完成订单
  completeOrder() {
    wx.showModal({
      title: '确认完成',
      content: '请确认您已完成支付，确认订单已完成吗？',
      success: (res) => {
        if (!res.confirm) return
        wx.showLoading({ title: '提交中...', mask: true })
        request.put(`/api/services/orders/${this.data.order._id}/complete`)
          .then(() => {
            wx.hideLoading()
            util.showSuccess('订单已完成')
            this.loadOrderDetail(this.data.order._id)
          })
          .catch(err => {
            wx.hideLoading()
            util.showError((err && err.message) || '操作失败')
          })
      }
    })
  },

  // 评价订单
  reviewOrder() {
    wx.navigateTo({
      url: `/pages/services/order-review?id=${this.data.order._id}`
    })
  },

  // 拨打维修师傅电话
  callRepairman(e) {
    const phone = e.currentTarget.dataset.phone
    if (phone) {
      wx.makePhoneCall({
        phoneNumber: phone
      })
    }
  },

  // 打开扫码支付
  openPaymentQrCode() {
    const order = this.data.order
    if (order?.status !== 3 || order.needsRepairPhotos) return
    request.get('/api/payment-config').then(res => {
      const config = res.data || {}
      const qrCode = request.fullUrl(config.paymentQrCode || '')
      if (!qrCode) {
        wx.showToast({ title: '暂未设置收款码', icon: 'none' })
        return
      }
      this.setData({
        paymentQrVisible: true,
        paymentQrCode: qrCode,
        paymentRemark: config.paymentRemark || '请扫码支付维修费用'
      })
    }).catch(err => {
      wx.showToast({ title: (err && err.message) || '收款码加载失败', icon: 'none' })
    })
  },

  // 预览二维码
  previewPaymentQrCode() {
    if (!this.data.paymentQrCode) return
    wx.previewImage({
      urls: [this.data.paymentQrCode],
      current: this.data.paymentQrCode
    })
  },

  // 关闭支付弹窗
  closePaymentQrCode() {
    this.setData({
      paymentQrVisible: false,
      paymentQrCode: '',
      paymentRemark: ''
    })
  }
})
