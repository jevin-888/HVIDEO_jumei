const { onShareAppMessage } = require('../../utils/pageActions')
const { checkSignIn, goToInvite, loadPoints, signIn } = require('../../utils/pointActions')
// pages/user/user.js
const util = require('../../utils/util.js')
const request = require('../../utils/request.js')

Page({
  data: {
    userInfo: null,
    points: 0,
    hasSignedToday: false,
    shareClicked: false  // 标记是否点击了分享
  },

  onLoad() {},

  onShow() {
    this.loadUserInfo()
    if (util.getUserInfo() && wx.getStorageSync('token')) {
      this.loadPoints()
      this.checkSignIn()
    }
  },

  loadUserInfo() {
    const info = util.getUserInfo()
    if (info && info.avatarUrl) {
      info.avatarUrl = request.fullUrl(info.avatarUrl)
    }
    this.setData({ userInfo: info })
  },

  loadPoints,

  checkSignIn,

  goToLogin() {
    wx.navigateTo({ url: '/pages/login/login' })
  },

  goToUserInfo() {
    wx.navigateTo({ url: '/pages/user/info' })
  },

  goToMyPoints() {
    wx.navigateTo({ url: '/pages/user/points-balance' })
  },

  signIn,

  onShareAppMessage,

  inviteFriend: goToInvite,

  goToVerify() {
    wx.navigateTo({ url: '/pages/user/verify' })
  },

  goToGivePoints() {
    wx.navigateTo({ url: '/pages/user/give-points' })
  },

  goToServiceOrders() {
    wx.navigateTo({ url: '/pages/services/orders' })
  },

  goToSpecialSignups() {
    wx.navigateTo({ url: '/pages/user/special-signups' })
  },

  goToPointRecords() {
    wx.navigateTo({ url: '/pages/user/point-records' })
  },

  goToExchangeRecords() {
    wx.navigateTo({ url: '/pages/points/records' })
  },

  goToRepairman() {
    const url = wx.getStorageSync('repairmanToken') ? '/pages/repairman/orders' : '/pages/repairman/login'
    wx.navigateTo({ url })
  },

  contactService() {
    wx.navigateTo({ url: '/pages/user/contact' })
  },

  goToAbout() {
    wx.navigateTo({ url: '/pages/user/about' })
  },

  goToAgreement() {
    wx.navigateTo({ url: '/pages/user/agreement' })
  },

  goToPrivacy() {
    wx.navigateTo({ url: '/pages/user/privacy' })
  },

  showReceiveQR() {
    if (!util.checkLogin()) return
    const userInfo = util.getUserInfo()
    if (!userInfo || !userInfo.phone) {
      util.showToast('请先绑定手机号')
      return
    }

    const text = `USER_POINTS:${userInfo.phone}`

    const oldPoints = this.data.points
    this.setData({
      showQR: true
    }, () => {
      setTimeout(() => {
        this.drawQRCode(text)
      }, 100)
    })

    // 开启轮询，每3秒检查一次积分变化
    this.stopPolling()
    this.pollingTimer = setInterval(() => {
      request.get('/api/points/user-points')
        .then(res => {
          const newPoints = (res.data && res.data.points != null) ? res.data.points : 0
          if (newPoints > oldPoints) {
            this.setData({ points: newPoints })
            util.showSuccess('积分到账成功')
            setTimeout(() => this.hideReceiveQR(), 1500)
          }
        })
    }, 3000)
  },

  hideReceiveQR() {
    this.stopPolling()
    this.setData({
      showQR: false
    })
  },

  stopPropagation() {},

  stopPolling() {
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer)
      this.pollingTimer = null
    }
  },

  onUnload() {
    this.stopPolling()
  },

  drawQRCode(text) {
    const query = wx.createSelectorQuery()
    query.select('#receiveQrCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) {
          console.error('Canvas未找到')
          return
        }
        
        const canvas = res[0].node
        const size = res[0].width || 200
        const dpr = wx.getSystemInfoSync().pixelRatio
        
        canvas.width = size * dpr
        canvas.height = size * dpr
        
        const ctx = canvas.getContext('2d')
        ctx.scale(dpr, dpr)
        
        const drawQrcode = require('../../utils/weapp-qrcode.js')
        
        try {
          const mockCtx = {
            setFillStyle: function(style) { ctx.fillStyle = style },
            fillRect: function(x, y, w, h) { ctx.fillRect(x, y, w, h) },
            draw: function(reserve, cb) { 
              if (typeof reserve === 'function') reserve()
              if (typeof cb === 'function') cb() 
            }
          }

          drawQrcode({
            ctx: mockCtx,
            width: size,
            height: size,
            text: text,
            background: '#ffffff',
            foreground: '#000000'
          })
        } catch (err) {
          console.error('二维码生成失败:', err)
        }
      })
  },

  logout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗?',
      success: (res) => {
        if (res.confirm) {
          util.clearUserInfo()
          this.setData({ userInfo: null, points: 0, hasSignedToday: false })
          util.showSuccess('已退出登录')
        }
      }
    })
  }
})

