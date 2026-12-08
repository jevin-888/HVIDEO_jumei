const request = require('../../utils/request.js')
const util = require('../../utils/util.js')

const statusText = {
  1: '已接单',
  2: '维修中',
  3: '待付款',
  4: '待评价',
  5: '已完成',
  6: '已取消'
}

const repairmanRequest = (method, url, data) => request.request({
  method, url, data, auth: 'repairman'
})

Page({
  data: {
    orders: [],
    loading: false,
    paymentQrVisible: false,
    paymentQrCode: '',
    paymentRemark: '',
    pendingFinishOrderId: '',
    passwordModalVisible: false,
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  },

  onLoad() {
    if (!wx.getStorageSync('repairmanToken')) {
      wx.redirectTo({ url: '/pages/repairman/login' })
    }
  },

  onShow() {
    if (wx.getStorageSync('repairmanToken')) this.loadOrders()
  },

  onPullDownRefresh() {
    this.loadOrders().finally(() => wx.stopPullDownRefresh())
  },

  loadOrders() {
    const requestId = (this.ordersRequestId || 0) + 1
    this.ordersRequestId = requestId
    this.setData({ loading: true })
    return repairmanRequest('get', '/api/repairmen/me/orders').then(res => {
      if (requestId !== this.ordersRequestId) return
      const list = Array.isArray(res.data) ? res.data : []
      const orders = list.map(item => ({
        ...item,
        statusText: statusText[item.status] || '未知',
        amountText: item.amount != null ? Number(item.amount).toFixed(2) : (item.finalPrice != null ? Number(item.finalPrice).toFixed(2) : '0.00'),
        appointmentTimeText: item.appointmentTime ? util.formatDate(new Date(item.appointmentTime)) : '未预约',
        problemImages: (Array.isArray(item.images) ? item.images : []).map(request.fullUrl).filter(Boolean),
        repairBeforeUrl: request.fullUrl(item.repairBeforeImage || ''),
        repairAfterUrl: request.fullUrl(item.repairAfterImage || ''),
        photosReady: Boolean(item.repairBeforeImage && item.repairAfterImage),
        canTakeBefore: item.status === 1 || item.status === 2 || (item.status === 3 && !item.repairBeforeImage),
        canTakeAfter: item.status === 2 || (item.status === 3 && !item.repairAfterImage)
      }))
      this.setData({ orders, loading: false })
    }).catch(err => {
      if (requestId !== this.ordersRequestId) return
      this.setData({ loading: false })
      wx.showToast({ title: (err && err.message) || '加载失败', icon: 'none' })
    })
  },

  startOrder(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '开始作业',
      content: '确认进入作业中吗？',
      success: (res) => {
        if (!res.confirm) return
        repairmanRequest('put', `/api/repairmen/me/orders/${id}/start`).then(() => {
          wx.showToast({ title: '已开始' })
          this.loadOrders()
        }).catch(err => wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' }))
      }
    })
  },

  chooseRepairPhoto(e) {
    const { stage, id: orderId } = e.currentTarget.dataset
    if (!orderId || this.uploadingPhoto) return
    this.uploadingPhoto = true
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['camera'],
      fail: err => {
        this.uploadingPhoto = false
        if (!err.errMsg?.includes('cancel')) wx.showToast({ title: '无法拍照，请检查相机权限', icon: 'none' })
      },
      success: async result => {
        wx.showLoading({ title: '上传并存档中', mask: true })
        try {
          const uploaded = await request.uploadFile(result.tempFilePaths[0], null, 'repairman')
          if (!uploaded || !uploaded.url) throw new Error('照片上传失败')
          await repairmanRequest('put', `/api/repairmen/me/orders/${orderId}/repair-photos`, { stage, url: uploaded.url })
          await this.loadOrders()
          wx.showToast({ title: '照片已存档' })
        } catch (err) {
          wx.showToast({ title: (err && err.message) || '照片上传失败', icon: 'none' })
        } finally {
          this.uploadingPhoto = false
          wx.hideLoading()
        }
      }
    })
  },

  previewOrderImage(e) {
    const { url, urls } = e.currentTarget.dataset
    if (url) wx.previewImage({ urls: urls || [url], current: url })
  },

  showPaymentQrCode(e) {
    const orderId = e.currentTarget.dataset.id
    const order = this.data.orders.find(item => String(item._id) === String(orderId))
    if (!order || !order.photosReady) {
      wx.showToast({ title: '请先完成维修前、维修后照片存档', icon: 'none' })
      return
    }
    if (this.paymentBusy) return
    this.paymentBusy = true
    request.request({ method: 'GET', url: '/api/payment-config', auth: 'none' }).then(async res => {
      const config = res.data || {}
      const paymentQrCode = request.fullUrl(config.paymentQrCode || '')
      if (!paymentQrCode) throw new Error('后台未设置收款码')
      await repairmanRequest('put', `/api/repairmen/me/orders/${orderId}/pending-pay`, { paymentMethod: 'qrcode' })
      this.setData({
        paymentQrVisible: true,
        paymentQrCode,
        paymentRemark: config.paymentRemark || '请客户扫码支付维修费用',
        pendingFinishOrderId: orderId
      })
      await this.loadOrders()
    }).catch(err => wx.showToast({ title: (err && err.message) || '收款码加载失败', icon: 'none' }))
      .finally(() => { this.paymentBusy = false })
  },

  previewPaymentQrCode() {
    if (!this.data.paymentQrCode) return
    wx.previewImage({
      urls: [this.data.paymentQrCode],
      current: this.data.paymentQrCode
    })
  },

  closePaymentQrCode() {
    this.setData({
      paymentQrVisible: false,
      paymentQrCode: '',
      paymentRemark: '',
      pendingFinishOrderId: ''
    })
  },

  confirmPaymentFinish() {
    const id = this.data.pendingFinishOrderId
    if (!id || this.paymentBusy) return
    this.paymentBusy = true
    repairmanRequest('put', `/api/repairmen/me/orders/${id}/finish`, { paymentMethod: 'qrcode' }).then(() => {
      wx.showToast({ title: '已完成' })
      this.closePaymentQrCode()
      return this.loadOrders()
    }).catch(err => wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' }))
      .finally(() => { this.paymentBusy = false })
  },

  callPhone(e) {
    const phone = e.currentTarget.dataset.phone
    if (phone) wx.makePhoneCall({ phoneNumber: phone })
  },

  showPasswordModal() {
    this.setData({
      passwordModalVisible: true,
      oldPassword: '',
      newPassword: '',
      confirmPassword: ''
    })
  },

  closePasswordModal() {
    this.setData({ passwordModalVisible: false })
  },

  onPasswordInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [field]: e.detail.value })
  },

  submitPassword() {
    const { oldPassword, newPassword, confirmPassword } = this.data
    if (!oldPassword || !newPassword || !confirmPassword) {
      wx.showToast({ title: '请填写完整', icon: 'none' })
      return
    }
    if (newPassword.length < 6) {
      wx.showToast({ title: '新密码至少6位', icon: 'none' })
      return
    }
    if (newPassword !== confirmPassword) {
      wx.showToast({ title: '两次密码不一致', icon: 'none' })
      return
    }
    repairmanRequest('put', '/api/repairmen/me/password', { oldPassword, newPassword }).then(() => {
      wx.showToast({ title: '修改成功' })
      this.closePasswordModal()
    }).catch(err => wx.showToast({ title: (err && err.message) || '修改失败', icon: 'none' }))
  },

  logout() {
    wx.removeStorageSync('repairmanToken')
    wx.removeStorageSync('repairmanInfo')
    wx.redirectTo({ url: '/pages/repairman/login' })
  }
})
