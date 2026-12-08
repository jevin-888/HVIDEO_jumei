Page({
  data: {
    inviteCode: '',
    rewardPoints: null,
    inviteUrl: '',
    qrcodeUrl: '',
    inviteCount: 0,
    totalPoints: 0
  },

  onLoad(options) {
    if (!wx.getStorageSync('token')) {
      wx.reLaunch({ url: '/pages/login/login' })
      return
    }
    this.loadInviteInfo()
  },

  onShow() {
    require('../../utils/request').get('/api/points/rules').then(res => this.setData({ rewardPoints: res.data.invitePoints })).catch(() => {})
  },

  onShareAppMessage() {
    const userInfo = wx.getStorageSync('userInfo')
    return {
      title: '居美建材家居广场 - 邀请你注册',
      path: '/pages/login/login?inviteCode=' + this.data.inviteCode,
      imageUrl: ''
    }
  },

  async loadInviteInfo() {
    try {
      const request = require('../../utils/request.js')
      const res = await request.get('/api/users/invite-stats')
      if (res && res.data) {
        const inviteCode = res.data.inviteCode || ''
        this.setData({
          inviteCode: inviteCode,
          inviteUrl: res.data.inviteUrl || '',
          inviteCount: res.data.inviteCount || 0,
          totalPoints: res.data.invitePoints || 0,
          // 使用后端生成的真正小程序码 (太阳码)
          qrcodeUrl: `https://mjm.jumei2023.com/api/users/invite-qrcode?code=${inviteCode}`
        })
      }
    } catch (err) {
      if (err && err.code === 401) return
      console.error('加载邀请信息失败:', err)
    }
  },

  copyInviteCode() {
    wx.setClipboardData({
      data: this.data.inviteCode,
      success: () => {
        wx.showToast({
          title: '邀请码已复制',
          icon: 'success'
        })
      }
    })
  },

  copyInviteUrl() {
    if (!this.data.inviteUrl) return
    wx.setClipboardData({
      data: this.data.inviteUrl,
      success: () => {
        wx.showToast({
          title: '链接已复制',
          icon: 'success'
        })
      }
    })
  },

  saveQRCode() {
    const { qrcodeUrl } = this.data
    if (!qrcodeUrl) {
      wx.showToast({ title: '二维码尚未生成', icon: 'none' })
      return
    }
    
    wx.showLoading({ title: '保存中...', mask: true })
    
    wx.downloadFile({
      url: qrcodeUrl,
      success: (res) => {
        if (res.statusCode === 200) {
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success: () => {
              wx.hideLoading()
              wx.showToast({ title: '已保存至相册', icon: 'success' })
            },
            fail: (err) => {
              wx.hideLoading()
              // 如果用户拒绝授权，提示去设置开启
              if (err.errMsg.indexOf('auth deny') > -1) {
                wx.showModal({
                  title: '提示',
                  content: '需要您授权保存图片到相册',
                  success: (res) => {
                    if (res.confirm) {
                      wx.openSetting()
                    }
                  }
                })
              } else {
                wx.showToast({ title: '保存失败', icon: 'none' })
              }
            }
          })
        } else {
          wx.hideLoading()
          wx.showToast({ title: '二维码下载失败', icon: 'none' })
        }
      },
      fail: (err) => {
        wx.hideLoading()
        console.error('downloadFile fail:', err)
        wx.showToast({ title: '下载失败', icon: 'none' })
      }
    })
  }
})
