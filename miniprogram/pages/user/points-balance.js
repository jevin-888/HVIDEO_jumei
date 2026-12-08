const { onShareAppMessage } = require('../../utils/pageActions')
const { checkSignIn, goToInvite, loadPoints, signIn } = require('../../utils/pointActions')
// pages/user/points-balance.js
const util = require('../../utils/util.js')
const request = require('../../utils/request.js')

Page({
  data: {
    points: 0,
    hasSignedToday: false,
    records: []
  },

  onLoad() {
    if (util.checkLogin()) {
      this.loadPoints()
      this.checkSignIn()
      this.loadPointRecords()
    }
  },

  onShow() {
    if (wx.getStorageSync('token')) { this.loadPoints(); this.checkSignIn() }
  },

  onPullDownRefresh() {
    this.loadPoints()
    this.checkSignIn()
    this.loadPointRecords()
    setTimeout(() => wx.stopPullDownRefresh(), 1000)
  },

  loadPoints,

  checkSignIn,

  loadPointRecords() {
    return request.get('/api/points/records', { page: 1, limit: 10 })
      .then(res => {
        const list = res.data.list
        const records = list.map(item => ({
          ...item,
          createTimeText: util.formatDate(new Date(item.createTime || 0))
        }))
        this.setData({ records })
      })
      .catch(() => {})
  },

  goToSignIn: signIn,

  goToShare() {
    wx.showShareMenu({ withShareTicket: true })
    util.showToast('请点击右上角分享，奖励以当前积分规则为准')
  },

  // 邀请好友 - 使用小程序分享
  goToInvite,

  // 全部明细
  goToAllRecords() {
    wx.navigateTo({
      url: '/pages/user/point-records'
    })
  },

  // 分享 - 携带邀请码
  onShareAppMessage,

  // 分享到朋友圈
  onShareTimeline() {
    const userInfo = util.getUserInfo()
    const inviteCode = userInfo && userInfo.openid ? userInfo.openid : ''
    
    return {
      title: '居美建材家居广场 - 欢迎加入',
      query: inviteCode ? `inviteCode=${inviteCode}` : ''
    }
  }
})
