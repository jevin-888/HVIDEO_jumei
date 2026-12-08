// pages/login/login.js
const util = require('../../utils/util.js')
const { post } = require('../../utils/request.js')

Page({
  data: {
    openid: '',
    userInfo: null,
    phone: '',
    agreed: false,
    showProfileUpdate: false,
    profileAvatarUrl: '',
    profileNickName: ''
  },

  onLoad(options) {
    let inviteCode = options.inviteCode || ''
    
    // 如果是通过小程序码(太阳码)进入，参数在 scene 中
    if (options.scene) {
      inviteCode = decodeURIComponent(options.scene)
    }

    if (inviteCode) {
      this.setData({ inviteCode })
      wx.setStorageSync('pendingInviteCode', inviteCode)
    }

    const userInfo = util.getUserInfo()
    const token = wx.getStorageSync('token')
    if (userInfo && token && userInfo.openid) {
      const needProfile = userInfo.phone && (!userInfo.nickName || userInfo.nickName === '微信用户' || !userInfo.avatarUrl)
      this.setData({
        userInfo,
        openid: userInfo.openid,
        agreed: true,
        showProfileUpdate: !!needProfile,
        profileNickName: (userInfo.nickName && userInfo.nickName !== '微信用户') ? userInfo.nickName : '',
        profileAvatarUrl: userInfo.avatarUrl || ''
      })
      if (userInfo.phone && !needProfile) {
        setTimeout(() => this.goHome(), 1500)
      }
    }
  },

  // 返回上一页
  goBack() {
    const pages = getCurrentPages()
    if (pages.length > 1) {
      wx.navigateBack()
    } else {
      wx.switchTab({ url: '/pages/index/index' })
    }
  },

  // 微信登录：code 换 token（后端 API）
  async wxLogin() {
    if (!this.data.agreed) {
      util.showToast('请先阅读并同意用户协议')
      return
    }
    wx.showLoading({ title: '登录中...', mask: true })
    wx.login({
      success: async (res) => {
        if (!res.code) {
          wx.hideLoading()
          util.showError('获取登录态失败')
          return
        }
        try {
          const inviteCode = this.data.inviteCode || wx.getStorageSync('pendingInviteCode')
          const result = await post('/api/auth/wx-login', { 
            code: res.code,
            inviteCode: inviteCode
          })
          if (result.code === 0) {
            wx.setStorageSync('token', result.data.token)
            wx.removeStorageSync('pendingInviteCode')
            const userInfo = result.data.userInfo || {}
            util.setUserInfo(userInfo)
            this.setData({ 
              userInfo, 
              openid: userInfo.openid,
              profileNickName: (userInfo.nickName && userInfo.nickName !== '微信用户') ? userInfo.nickName : '',
              profileAvatarUrl: userInfo.avatarUrl || ''
            })
            util.showSuccess('认证成功')
            
            // 1. 如果没有手机号，停留显示手机号绑定 (WXML已处理条件)
            if (!userInfo.phone) {
              return
            }

            // 2. 如果有手机号但昵称是默认的，提示完善资料
            if (!userInfo.nickName || userInfo.nickName === '微信用户' || !userInfo.avatarUrl) {
              this.setData({ showProfileUpdate: true })
            } else {
              // 3. 资料完整，直接进入
              setTimeout(() => this.goHome(), 1500)
            }
          } else {
            util.showError(result.message || '登录失败')
          }
        } catch (err) {
          console.error(err)
          const msg = (err && err.message) || (err.data && err.data.message) || '网络错误，请稍后重试'
          util.showError(msg)
        } finally {
          wx.hideLoading()
        }
      },
      fail: () => {
        wx.hideLoading()
        util.showError('网络错误，请稍后重试')
      }
    })
  },

  onChooseAvatar(e) {
    const { avatarUrl } = e.detail
    const request = require('../../utils/request.js')
    
    wx.showLoading({ title: '上传中...' })
    request.uploadFile(avatarUrl)
      .then(res => {
        wx.hideLoading()
        this.setData({
          profileAvatarUrl: request.fullUrl(res.url)
        })
      })
      .catch(err => {
        wx.hideLoading()
        util.showError('头像上传失败')
      })
  },

  onNicknameInput(e) {
    this.setData({ profileNickName: e.detail.value })
  },

  onNicknameBlur(e) {
    this.setData({ profileNickName: e.detail.value })
  },

  async submitProfile() {
    const { profileNickName, profileAvatarUrl, openid } = this.data
    if (!profileNickName || !profileAvatarUrl) {
      util.showToast('请上传头像并输入昵称')
      return
    }

    wx.showLoading({ title: '保存中...', mask: true })
    try {
      const result = await post('/api/auth/bind-phone', {
        openid,
        userInfo: {
          nickName: profileNickName,
          avatarUrl: profileAvatarUrl
        }
      })
      if (result.code === 0) {
        wx.setStorageSync('token', result.data.token)
        const newUserInfo = result.data.userInfo
        util.setUserInfo(newUserInfo)
        this.setData({ 
          userInfo: newUserInfo,
          showProfileUpdate: false 
        })
        util.showSuccess('资料已更新')
        setTimeout(() => this.goHome(), 1000)
      } else {
        util.showError(result.message || '更新失败')
      }
    } catch (err) {
      util.showError('更新失败，请稍后重试')
    } finally {
      wx.hideLoading()
    }
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value })
  },

  async bindPhoneManual() {
    if (!util.validatePhone(this.data.phone)) {
      util.showToast('请输入正确的手机号')
      return
    }
    
    wx.showLoading({ title: '绑定中...' })
    try {
      const result = await post('/api/auth/bind-phone', {
        openid: this.data.openid,
        phone: this.data.phone
      })
      if (result.code === 0) {
        const userInfo = result.data.userInfo
        util.setUserInfo(userInfo)
        this.setData({ userInfo })
        util.showSuccess('绑定成功')
        // 绑定成功后检查是否需要完善资料
        if (!userInfo.nickName || userInfo.nickName === '微信用户' || !userInfo.avatarUrl) {
          this.setData({ showProfileUpdate: true })
        } else {
          setTimeout(() => this.goHome(), 1500)
        }
      } else {
        util.showError(result.message || '绑定失败')
      }
    } catch (err) {
      util.showError('绑定失败')
    } finally {
      wx.hideLoading()
    }
  },

  getPhoneNumber(e) {
    // 之前绑定的旧逻辑，暂时保留引用防报错或改为手动输入手机号
    this.bindPhoneManual()
  },

  // 切换同意协议
  toggleAgree() {
    this.setData({
      agreed: !this.data.agreed
    })
  },

  // 用户协议
  goToAgreement() {
    wx.navigateTo({
      url: '/pages/user/agreement'
    })
  },

  // 隐私政策
  goToPrivacy() {
    wx.navigateTo({
      url: '/pages/user/privacy'
    })
  },

  // 进入首页
  goHome() {
    wx.switchTab({
      url: '/pages/index/index'
    })
  }
})
