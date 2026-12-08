// pages/user/verify.js
const util = require('../../utils/util.js')
const { exchangeStatusText } = require('../../utils/config.js')

Page({
  data: {
    exchangeInfo: null,
    signupInfo: null, // 新增报名核销信息
    verifyType: 'exchange', // exchange, product, activity
    verifying: false
  },

  onLoad() {
    this.checkPermission()
  },

  // 检查权限
  checkPermission() {
    if (!util.checkLogin()) {
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }
    const request = require('../../utils/request.js')
    request.get('/api/users/profile')
      .then(res => {
        const userInfo = res.data || util.getUserInfo()
        util.setUserInfo(userInfo)
        this.assertVerifier(userInfo)
      })
      .catch(() => {
        this.assertVerifier(util.getUserInfo())
      })
  },

  assertVerifier(userInfo) {
    if (userInfo && userInfo.isVerifier) return
    wx.showModal({
      title: '提示',
      content: '您没有核销权限',
      showCancel: false,
      success: () => {
        wx.navigateBack()
      }
    })
  },

  normalizeExchangeCode(result) {
    const raw = String(result || '').trim()
    if (raw.startsWith('EXCHANGE:')) {
      return raw.substring('EXCHANGE:'.length)
    }
    const type = this.getQueryParam(raw, 'type')
    const code = this.getQueryParam(raw, 'code')
    if (type === 'exchange' && code) return code
    return raw
  },

  getQueryParam(text, name) {
    const queryStart = text.indexOf('?')
    const query = queryStart >= 0 ? text.substring(queryStart + 1) : text
    const pairs = query.split('&')
    for (let i = 0; i < pairs.length; i++) {
      const pair = pairs[i]
      const eqIndex = pair.indexOf('=')
      if (eqIndex <= 0) continue
      const key = this.safeDecode(pair.substring(0, eqIndex))
      if (key === name) return this.safeDecode(pair.substring(eqIndex + 1))
    }
    return ''
  },

  safeDecode(value) {
    try {
      return decodeURIComponent(String(value || '').replace(/\+/g, ' '))
    } catch (_) {
      return String(value || '')
    }
  },

  // 启动扫码
  startScan() {
    wx.scanCode({
      success: (res) => {
        this.onScanCode({ detail: { result: res.result } })
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.indexOf('cancel') < 0) {
          util.showError('扫码失败')
        }
      }
    })
  },

  // 扫码结果处理
  onScanCode(e) {
    const { result } = e.detail
    if (!result) {
      util.showToast('扫码失败,请重试')
      return
    }

    if (result.startsWith('USER_POINTS:')) {
      const parts = result.split(':')
      if (parts.length === 2) {
        wx.navigateTo({
          url: `/pages/user/give-points?phone=${parts[1]}`
        })
      } else {
        util.showError('无效的赠分码')
      }
      return
    }

    if (result.startsWith('SIGNUP:')) {
      const parts = result.split(':')
      if (parts.length === 3) {
        this.loadSignupInfo(parts[1], parts[2])
      } else {
        util.showError('无效的核销码')
      }
    } else {
      this.loadExchangeInfo(this.normalizeExchangeCode(result))
    }
  },

  // 加载报名记录信息
  loadSignupInfo(type, id) {
    wx.showLoading({ title: '加载中...', mask: true })
    const request = require('../../utils/request.js')
    request.get(`/api/verify/signup/${type}/${id}`).then(res => {
      wx.hideLoading()
      if (res && res.code === 0 && res.data) {
        const info = res.data
        this.setData({
          verifyType: type,
          exchangeInfo: null, // 清空兑换信息
          signupInfo: {
            ...info,
            createTimeText: info.createTime ? util.formatDate(new Date(info.createTime)) : '',
            verifyTimeText: info.verifyTime ? util.formatDate(new Date(info.verifyTime)) : ''
          }
        })
      } else {
        util.showError((res && res.message) || '加载失败')
      }
    }).catch(err => {
      wx.hideLoading()
      util.showError('网络错误')
    })
  },

  // 加载兑换信息
  loadExchangeInfo(exchangeId) {
    wx.showLoading({ title: '加载中...', mask: true })
    const request = require('../../utils/request.js')
    request.get(`/api/verify/exchange/${encodeURIComponent(exchangeId)}`).then(res => {
      wx.hideLoading()
      if (res && res.code === 0 && res.data) {
        const info = res.data
        this.setData({
          exchangeInfo: {
            ...info,
            _id: info._id,
            statusText: exchangeStatusText[info.status] || '未知',
            createTimeText: util.formatDate(new Date(info.createTime)),
            verifyTimeText: info.verifyTime ? util.formatDate(new Date(info.verifyTime)) : ''
          }
        })
      } else {
        util.showError((res && res.message) || '加载失败')
      }
    }).catch(err => {
      wx.hideLoading()
      console.error('加载兑换信息失败:', err)
      util.showError('网络错误,请稍后重试')
    })
  },

  // 确认核销
  confirmVerify() {
    const { exchangeInfo, signupInfo, verifyType } = this.data
    const info = exchangeInfo || signupInfo

    if (!info) return

    // 检查状态
    if (verifyType === 'exchange') {
      if (info.status != 0) return util.showError('该项已核销')
    } else if (verifyType === 'product') {
      if (info.status == 3) return util.showError('该项已核销')
    } else if (verifyType === 'activity') {
      if (info.status == 3) return util.showError('该项已核销')
    }

    wx.showModal({
      title: '确认核销',
      content: `确认核销【${info.productName}】吗?`,
      success: (res) => {
        if (res.confirm) {
          this.performVerify()
        }
      }
    })
  },

  // 执行核销
  performVerify() {
    const { exchangeInfo, signupInfo, verifyType } = this.data
    const info = exchangeInfo || signupInfo
    if (!info) return

    this.setData({ verifying: true })
    wx.showLoading({ title: '核销中...', mask: true })

    const request = require('../../utils/request.js')
    let url = `/api/verify/exchange/${info._id}`
    let data = {}

    if (verifyType !== 'exchange') {
      url = `/api/verify/signup/${info._id}`
      data = { type: verifyType }
    }

    request.post(url, data).then(res => {
      wx.hideLoading()
      this.setData({ verifying: false })
      if (res && res.code === 0) {
        util.showSuccess('核销成功')
        // 刷新信息
        if (verifyType === 'exchange') {
          this.loadExchangeInfo(info.exchangeId || info._id)
        } else {
          this.loadSignupInfo(verifyType, info._id)
        }
      } else {
        util.showError((res && res.message) || '核销失败')
      }
    }).catch(err => {
      wx.hideLoading()
      this.setData({ verifying: false })
      util.showError('网络错误')
    })
  }
})
