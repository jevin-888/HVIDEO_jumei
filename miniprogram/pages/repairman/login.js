const request = require('../../utils/request.js')

Page({
  data: {
    mode: 'login',
    name: '',
    phone: '',
    password: '',
    specialty: '',
    submitting: false
  },

  onLoad() {
    if (wx.getStorageSync('repairmanToken')) {
      wx.redirectTo({ url: '/pages/repairman/orders' })
    }
  },

  switchMode() {
    this.setData({ mode: this.data.mode === 'login' ? 'register' : 'login' })
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [field]: e.detail.value })
  },

  submit() {
    if (this.data.submitting) return
    const phone = String(this.data.phone || '').trim()
    const password = String(this.data.password || '').trim()
    const name = String(this.data.name || '').trim()
    const specialty = String(this.data.specialty || '').trim()
    if (!phone) {
      wx.showToast({ title: '请输入手机号', icon: 'none' })
      return
    }
    if (!password) {
      wx.showToast({ title: '请输入密码', icon: 'none' })
      return
    }
    if (this.data.mode === 'register' && !name) {
      wx.showToast({ title: '请输入姓名', icon: 'none' })
      return
    }
    this.setData({ submitting: true })
    wx.showLoading({ title: this.data.mode === 'login' ? '登录中...' : '注册中...', mask: true })
    const url = this.data.mode === 'login' ? '/api/repairmen/login' : '/api/repairmen/register'
    const data = this.data.mode === 'login' ? { phone, password } : { name, phone, password, specialty }
    request.request({ url, data, method: 'POST', auth: 'none' }).then(res => {
      wx.hideLoading()
      wx.setStorageSync('repairmanToken', res.data.token)
      wx.setStorageSync('repairmanInfo', res.data.repairman)
      wx.redirectTo({ url: '/pages/repairman/orders' })
    }).catch(err => {
      wx.hideLoading()
      wx.showToast({ title: (err && err.message) || '操作失败', icon: 'none' })
    }).finally(() => {
      this.setData({ submitting: false })
    })
  }
})
