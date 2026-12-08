// pages/services/orders.js
const util = require('../../utils/util.js')
const request = require('../../utils/request.js')
const { fullUrl } = require('../../utils/request.js')
const { getList } = require('../../utils/dataField.js')
const { serviceOrderStatusText } = require('../../utils/config.js')

Page({
  data: {
    orders: [],
    currentStatus: '',
    loading: false,
    paymentQrVisible: false,
    paymentQrCode: '',
    paymentRemark: '',
    paymentAmount: ''
  },

  onShow() { if (util.checkLogin()) this.loadOrders() },

  onPullDownRefresh() { this.loadOrders().finally(() => wx.stopPullDownRefresh()) },

  loadOrders() {
    if (this._loadingOrders) return this._loadingOrders
    this.setData({ loading: true })
    // 不传递status给后端，在前端进行筛选
    const query = { page: 1, limit: 50 }
    this._loadingOrders = (async () => {
      const list = []
      for (let page = 1; ; page++) {
        const res = await request.get('/api/services/orders', { ...query, page })
        list.push(...getList(res))
        if (list.length >= res.data.total || !res.data.list.length) return { data: list }
      }
    })()
      .then(res => {
        const list = getList(res)
        let orders = list.map(item => ({
          ...item,
          status: Number(item.status),
          serviceName: item.serviceName || '该服务已下架',
          serviceRemoved: !!item.serviceRemoved,
          serviceImage: fullUrl(item.serviceImage || ''),
          statusText: serviceOrderStatusText[item.status] || '未知',
          createTimeText: util.timeAgo(new Date(item.createTime || 0).getTime()),
          // 字段映射：后端字段 -> 前端显示字段
          name: item.contactName || item.name || '',
          phone: item.contactPhone || item.phone || '',
          serviceTime: item.appointmentTime ? util.formatDate(new Date(item.appointmentTime)) : (item.serviceTime || '未预约')
        }))
        
        // 前端筛选
        if (this.data.currentStatus !== '') {
          if (this.data.currentStatus === '4') {
            // 显示状态4和5（订单已完结）
            orders = orders.filter(item => item.status === 4 || item.status === 5)
          } else {
            orders = orders.filter(item => item.status === Number(this.data.currentStatus))
          }
        }
        
        this.setData({ orders, loading: false })
      })
      .catch((err) => {
        console.error('加载订单失败:', err)
        this.setData({ loading: false })
        
        // 显示详细错误信息
        let errorMsg = '加载失败'
        if (err && err.message) {
          errorMsg = err.message
        } else if (err && err.data && err.data.message) {
          errorMsg = err.data.message
        }
        
        wx.showModal({
          title: '错误',
          content: errorMsg,
          showCancel: false
        })
      }).finally(() => { this._loadingOrders = null })
    return this._loadingOrders
  },

  // 切换状态
  switchStatus(e) {
    const status = String(e.currentTarget.dataset.status)
    this.setData({
      currentStatus: status
    })
    this.loadOrders()
  },

  // 订单详情
  goToDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/services/order-detail?id=${id}`
    })
  },

  // 完成订单
  completeOrder(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认完成',
      content: '确认该服务订单已完成吗？',
      success: (res) => {
        if (!res.confirm) return
        wx.showLoading({ title: '提交中...', mask: true })
        request.put(`/api/services/orders/${id}/complete`)
          .then(() => {
            wx.hideLoading()
            util.showSuccess('订单已完成')
            this.loadOrders()
          })
          .catch(err => {
            wx.hideLoading()
            util.showError((err && err.message) || '操作失败')
          })
      }
    })
  },

  // 评价订单
  reviewOrder(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/services/order-review?id=${id}`
    })
  },

  // 阻止冒泡
  stopPropagation() {
  },

  // 打开扫码支付
  openPaymentQrCode(e) {
    const id = e.currentTarget.dataset.id
    const order = this.data.orders.find(o => String(o._id) === String(id))
    if (order?.status !== 3 || order.needsRepairPhotos) return
    const amount = order.amount ?? order.finalPrice
    request.get('/api/payment-config').then(res => {
      const config = res.data || {}
      const qrCode = fullUrl(config.paymentQrCode || '')
      if (!qrCode) {
        wx.showToast({ title: '暂未设置收款码', icon: 'none' })
        return
      }
      this.setData({
        paymentQrVisible: true,
        paymentQrCode: qrCode,
        paymentRemark: config.paymentRemark || '请扫码支付维修费用',
        paymentAmount: amount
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
      paymentRemark: '',
      paymentAmount: ''
    })
  }
})
