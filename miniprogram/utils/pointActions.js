const request = require('./request')
const util = require('./util')

function checkSignIn() {
  if (!wx.getStorageSync('token')) return Promise.resolve()
  return request.get('/api/points/sign-in-status')
    .then(res => this.setData({ hasSignedToday: res.data.hasSignedToday }))
    .catch(() => {})
}

function goToInvite() {
  if (!util.checkLogin()) return
  wx.navigateTo({ url: '/pages/user/invite' })
}

function loadPoints() {
  if (!wx.getStorageSync('token')) return Promise.resolve()
  return request.get('/api/points/user-points')
    .then(res => this.setData({ points: res.data.points == null ? 0 : res.data.points }))
    .catch(() => {})
}

async function signIn() {
  if (this._signing || !util.checkLogin()) return
  if (this.data.hasSignedToday) { util.showToast('今天已经签到过了'); return }
  this._signing = true
  wx.showLoading({ title: '签到中...', mask: true })
  try {
    const res = await request.post('/api/points/sign-in')
    this.setData({ hasSignedToday: true })
    util.showSuccess(res.message || '签到成功')
    await this.loadPoints()
    if (this.loadPointRecords) await this.loadPointRecords()
  } catch (_) { /* 请求层统一提示失败 */ }
  finally { wx.hideLoading(); this._signing = false }
}

module.exports = { checkSignIn, goToInvite, loadPoints, signIn }
