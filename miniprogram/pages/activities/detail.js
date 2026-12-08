// pages/activities/detail.js
const util = require('../../utils/util.js')
const request = require('../../utils/request.js')
const { getData, getItemImage, getItemId } = require('../../utils/dataField.js')

Page({
  data: {
    activity: null,
    loading: true,
    error: false,
    showSignupModal: false,
    signupForm: {
      name: '',
      phone: ''
    }
  },

  onLoad(options) {
    if (options.id) {
      this.loadActivityDetail(options.id)
    } else {
      wx.showToast({ title: '参数错误', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1500)
    }
  },

  onShareAppMessage() {
    const { activity } = this.data
    return {
      title: activity ? activity.title : '居美建材家居广场 - 活动详情',
      path: `/pages/activities/detail?id=${activity ? activity._id : ''}`
    }
  },

  // 加载活动详情（从后端 API）
  loadActivityDetail(id) {
    this.setData({ loading: true, error: false })
    request.get('/api/activities/' + id)
      .then(res => {
        const a = getData(res) || {}
        a.image = getItemImage(a)
        a.content = a.content || a.detail || a.description || ''
        this.setData({ activity: a, loading: false })
      })
      .catch(() => {
        wx.showToast({ title: '加载失败', icon: 'none' })
        this.setData({ loading: false, error: true })
      })
  },

  // 打开报名弹窗
  onSignupTap() {
    if (!util.checkLogin()) return
    const { activity } = this.data
    if (activity) {
      if (activity.status === '已结束') {
        wx.showToast({
          title: '活动已结束',
          icon: 'none'
        })
        return
      }
      const userInfo = util.getUserInfo() || {}
      this.setData({
        showSignupModal: true,
        signupForm: {
          name: userInfo.nickName && userInfo.nickName !== '微信用户' ? userInfo.nickName : '',
          phone: userInfo.phone || ''
        }
      })
    }
  },

  // 关闭报名弹窗
  onCloseSignupModal() {
    this.setData({ showSignupModal: false })
  },

  // 提交报名（后端 API）
  onSubmitSignup(e) {
    const { activity } = this.data
    const formData = e.detail.value || {}
    if (!formData.name || !formData.phone) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' })
      return
    }
    const phoneRegex = /^1[3-9]\d{9}$/
    if (!phoneRegex.test(String(formData.phone).trim())) {
      wx.showToast({ title: '手机号格式错误', icon: 'none' })
      return
    }
    wx.showLoading({ title: '报名中...' })
    request.post('/api/activities/' + getItemId(activity) + '/signup', {
      name: formData.name.trim(),
      phone: formData.phone.trim(),
      remark: (formData.remark || '').trim()
    }).then(() => {
      wx.hideLoading()
      this.setData({ showSignupModal: false })
      wx.showToast({ title: '报名成功', icon: 'success' })
      this.loadActivityDetail(activity._id)
    }).catch(() => {
      wx.hideLoading()
    })
  },

  // 返回活动列表
  goBack() {
    wx.navigateBack()
  },

  // 重新加载
  onRetry() {
    const { activity } = this.data
    if (activity) {
      this.loadActivityDetail(activity._id)
    }
  }
})
