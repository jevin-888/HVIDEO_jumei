// pages/user/info.js
const util = require('../../utils/util.js')
const request = require('../../utils/request.js')

Page({
  data: {
    userInfo: null,
    formData: { nickName: '', avatarUrl: '', phone: '' }
  },

  onLoad() {
    this.loadUserInfo()
  },

  onShow() {
    this.loadUserInfo()
  },

  loadUserInfo() {
    const local = util.getUserInfo()
    if (local) {
      this.setData({
        userInfo: local,
        'formData.nickName': local.nickName || '',
        'formData.avatarUrl': local.avatarUrl || '',
        'formData.phone': local.phone || ''
      })
    }
    if (!wx.getStorageSync('token')) return
    request.get('/api/users/profile')
      .then(res => {
        const userInfo = res.data || {}
        if (userInfo.avatarUrl) userInfo.avatarUrl = request.fullUrl(userInfo.avatarUrl)
        util.setUserInfo(userInfo)
        this.setData({
          userInfo,
          'formData.nickName': userInfo.nickName || '',
          'formData.avatarUrl': userInfo.avatarUrl || '',
          'formData.phone': userInfo.phone || ''
        })
        // 没有头像时提示用户授权
        if (!userInfo.avatarUrl) {
          wx.showToast({ title: '点击头像可使用微信头像', icon: 'none', duration: 2500 })
        }
      })
      .catch(() => {})
  },

  // 微信官方头像选择
  onChooseAvatar(e) {
    const { avatarUrl } = e.detail
    if (!avatarUrl) return
    // 先立即显示选中的头像（临时路径）
    this.setData({ 'formData.avatarUrl': avatarUrl })
    // 后台上传到服务器
    wx.showLoading({ title: '上传中...' })
    request.uploadFile(avatarUrl)
      .then(data => {
        // 转为完整 URL 才能在 image 组件里显示
        const url = (data && data.url) ? request.fullUrl(data.url) : avatarUrl
        this.setData({ 'formData.avatarUrl': url })
        wx.hideLoading()
      })
      .catch(() => {
        // 上传失败保留临时路径，保存时再试
        wx.hideLoading()
      })
  },

  // 昵称输入（type="nickname" 会自动填入微信昵称）
  onNickNameInput(e) {
    this.setData({ 'formData.nickName': e.detail.value })
  },

  onNickNameBlur(e) {
    this.setData({ 'formData.nickName': e.detail.value })
  },

  onPhoneInput(e) {
    this.setData({ 'formData.phone': e.detail.value })
  },

  saveEdit() {
    const { nickName, avatarUrl, phone } = this.data.formData
    if (!String(nickName).trim()) {
      wx.showToast({ title: '请输入昵称', icon: 'none' })
      return
    }
    const cleanPhone = String(phone || '').trim()
    if (!util.validatePhone(cleanPhone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    wx.showLoading({ title: '保存中...' })
    request.put('/api/users/profile', {
      nickName: nickName.trim(),
      avatarUrl: avatarUrl || '',
      phone: cleanPhone
    })
      .then(res => {
        wx.hideLoading()
        // 用服务器返回的最新数据更新本地缓存
        const updated = res.data || { ...this.data.userInfo, nickName: nickName.trim(), avatarUrl, phone: cleanPhone }
        util.setUserInfo(updated)
        this.setData({
          userInfo: updated,
          'formData.phone': updated.phone || cleanPhone
        })
        wx.showToast({ title: '保存成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 1500)
      })
      .catch(() => wx.hideLoading())
  }
})
