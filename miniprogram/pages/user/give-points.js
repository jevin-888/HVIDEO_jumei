// pages/user/give-points.js
const util = require('../../utils/util.js')

Page({
  data: {
    formData: {
      phone: '',
      points: ''
    },
    receiptImages: [],
    submitting: false
  },

  onLoad(options) {
    if (options && options.phone) {
      this.setData({
        'formData.phone': options.phone
      })
    }
    this.checkPermission()
  },

  // 检查权限
  checkPermission() {
    const userInfo = util.getUserInfo()
    if (!userInfo) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    // 允许 积分管理员 或 核销员 赠送积分
    if (!userInfo.isPointsAdmin && !userInfo.isVerifier) {
      wx.showModal({
        title: '提示',
        content: '您没有赠送积分权限',
        showCancel: false,
        success: () => {
          wx.navigateBack()
        }
      })
      return
    }
  },

  // 手机号输入
  onPhoneInput(e) {
    this.setData({
      'formData.phone': e.detail.value
    })
  },

  // 积分输入
  onPointsInput(e) {
    this.setData({
      'formData.points': e.detail.value
    })
  },

  // 选择小票
  chooseReceipt() {
    util.chooseImage(1, ['compressed'], ['album', 'camera']).then(res => {
      const images = this.data.receiptImages
      images.push(res.tempFilePaths[0])
      this.setData({
        receiptImages: images
      })
    }).catch(err => {
      console.error('选择图片失败:', err)
    })
  },

  // 预览图片
  previewImage(e) {
    const index = e.currentTarget.dataset.index
    util.previewImage(this.data.receiptImages, index)
  },

  // 删除图片
  deleteImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.receiptImages
    images.splice(index, 1)
    this.setData({
      receiptImages: images
    })
  },

  // 提交赠送
  submitGive() {
    const { formData, receiptImages } = this.data
    const userInfo = util.getUserInfo()

    if (!formData.phone) {
      util.showToast('请输入用户手机号')
      return
    }

    if (!util.validatePhone(formData.phone)) {
      util.showToast('请输入正确的手机号')
      return
    }

    if (!formData.points) {
      util.showToast('请输入赠送积分')
      return
    }

    const points = parseFloat(formData.points)
    if (isNaN(points) || points <= 0) {
      util.showToast('请输入正确的积分数量')
      return
    }

    if (receiptImages.length === 0) {
      util.showToast('请上传消费小票')
      return
    }

    this.setData({
      submitting: true
    })

    const request = require('../../utils/request.js')
    const app = getApp()
    const baseUrl = app.globalData.apiBaseUrl || ''

    util.uploadImage(receiptImages[0]).then(res => {
      const receiptUrl = (res && res.url) ? res.url : (res && res.fileID) ? res.fileID : ''
      return request.post('/api/verify/give-points', {
        userPhone: formData.phone,
        points: points,
        receiptImage: receiptUrl ? (receiptUrl.startsWith('http') ? receiptUrl : baseUrl + receiptUrl) : ''
      })
    }).then(res => {
      this.setData({ submitting: false })
      if (res && res.code === 0) {
        util.showSuccess('积分赠送成功')
        setTimeout(() => this.resetForm(), 1500)
      } else {
        util.showError((res && res.message) || '赠送失败')
      }
    }).catch(err => {
      this.setData({ submitting: false })
      console.error('赠送失败:', err)
      util.showError('赠送失败,请稍后重试')
    })
  },

  // 重置表单
  resetForm() {
    this.setData({
      formData: {
        phone: '',
        points: ''
      },
      receiptImages: []
    })
  }
})
