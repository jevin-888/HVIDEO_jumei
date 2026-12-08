// utils/util.js

const formatTime = date => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const minute = date.getMinutes()
  const second = date.getSeconds()

  return `${[year, month, day].map(formatNumber).join('/')} ${[hour, minute, second].map(formatNumber).join(':')}`
}

const formatDate = date => {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()

  return `${[year, month, day].map(formatNumber).join('-')}`
}

const formatNumber = n => {
  n = n.toString()
  return n[1] ? n : `0${n}`
}

// 防抖函数
const debounce = (func, wait) => {
  let timeout
  return function(...args) {
    clearTimeout(timeout)
    timeout = setTimeout(() => {
      func.apply(this, args)
    }, wait)
  }
}

// 节流函数
const throttle = (func, wait) => {
  let timeout
  return function(...args) {
    if (!timeout) {
      timeout = setTimeout(() => {
        timeout = null
        func.apply(this, args)
      }, wait)
    }
  }
}

// 手机号验证
const validatePhone = phone => {
  return /^1[3-9]\d{9}$/.test(phone)
}

// 显示加载
const showLoading = (title = '加载中...') => {
  wx.showLoading({
    title,
    mask: true
  })
}

// 隐藏加载
const hideLoading = () => {
  wx.hideLoading()
}

// 显示提示
const showToast = (title, icon = 'none', duration = 2000) => {
  wx.showToast({
    title,
    icon,
    duration
  })
}

// 显示成功提示
const showSuccess = (title, duration = 2000) => {
  wx.showToast({
    title,
    icon: 'success',
    duration
  })
}

// 显示错误提示
const showError = (title, duration = 2000) => {
  wx.showToast({
    title,
    icon: 'none',
    duration
  })
}

// 显示确认对话框
const showConfirm = (content, title = '提示') => {
  return new Promise((resolve) => {
    wx.showModal({
      title,
      content,
      success: (res) => {
        resolve(res.confirm)
      },
      fail: () => {
        resolve(false)
      }
    })
  })
}

// 预览图片
const previewImage = (urls, current = 0) => {
  wx.previewImage({
    urls,
    current: typeof current === 'number' ? urls[current] : current
  })
}

// 拨打电话
const makePhoneCall = (phoneNumber) => {
  wx.makePhoneCall({
    phoneNumber
  })
}

// 复制文本
const copyText = (text) => {
  wx.setClipboardData({
    data: text,
    success: () => {
      showSuccess('复制成功')
    }
  })
}

// 打开位置
const openLocation = (latitude, longitude, name, address) => {
  wx.openLocation({
    latitude,
    longitude,
    name,
    address
  })
}

// 选择图片
const chooseImage = (count = 1, sizeType = ['compressed'], sourceType = ['album', 'camera']) => {
  return new Promise((resolve, reject) => {
    wx.chooseImage({
      count,
      sizeType,
      sourceType,
      success: resolve,
      fail: reject
    })
  })
}

// 选择位置
const chooseLocation = () => {
  return new Promise((resolve, reject) => {
    wx.chooseLocation({
      success: resolve,
      fail: reject
    })
  })
}


// 上传图片（走自建后端）
const uploadImage = (filePath) => {
  const request = require('./request.js')
  return request.uploadFile(filePath).then(data => (data && data.url) ? { fileID: data.url, url: data.url } : data)
}

// 检查登录状态；会员相关功能统一要求先绑定手机号
const checkLogin = (options = {}) => {
  const requirePhone = options.requirePhone !== false
  const userInfo = wx.getStorageSync('userInfo')
  const token = wx.getStorageSync('token')
  if (!userInfo || !userInfo.openid || !token) {
    wx.navigateTo({
      url: '/pages/login/login'
    })
    return false
  }
  if (requirePhone && !userInfo.phone) {
    showToast('请先绑定手机号')
    wx.navigateTo({
      url: '/pages/login/login'
    })
    return false
  }
  return true
}

// 获取用户信息
const getUserInfo = () => {
  return wx.getStorageSync('userInfo')
}

// 保存用户信息
const setUserInfo = (userInfo) => {
  wx.setStorageSync('userInfo', userInfo)
  const app = getApp()
  app.globalData.userInfo = userInfo
  app.globalData.isLogin = true
  app.globalData.openid = userInfo.openid
}

// 清除用户信息（含 token）
const clearUserInfo = () => {
  wx.removeStorageSync('userInfo')
  wx.removeStorageSync('token')
  const app = getApp()
  if (app && app.globalData) {
    app.globalData.userInfo = null
    app.globalData.isLogin = false
    app.globalData.openid = null
    app.globalData.unionid = null
  }
}

// 计算距离
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371 // 地球半径，单位km
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  const distance = R * c // 单位km

  if (distance < 1) {
    return (distance * 1000).toFixed(0) + 'm'
  }
  return distance.toFixed(2) + 'km'
}

// 生成唯一ID
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2)
}

// 格式化文件大小
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i]
}

// 时间友好显示
const timeAgo = (timestamp) => {
  const now = Date.now()
  const diff = now - timestamp

  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  const month = 30 * day
  const year = 12 * month

  if (diff < minute) {
    return '刚刚'
  } else if (diff < hour) {
    return Math.floor(diff / minute) + '分钟前'
  } else if (diff < day) {
    return Math.floor(diff / hour) + '小时前'
  } else if (diff < month) {
    return Math.floor(diff / day) + '天前'
  } else if (diff < year) {
    return Math.floor(diff / month) + '个月前'
  } else {
    return Math.floor(diff / year) + '年前'
  }
}

// 倒计时格式化
const formatCountdown = (seconds) => {
  const days = Math.floor(seconds / (24 * 3600))
  const hours = Math.floor((seconds % (24 * 3600)) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)

  if (days > 0) {
    return `${days}天${hours}时${minutes}分`
  }
  if (hours > 0) {
    return `${hours}时${minutes}分${secs}秒`
  }
  if (minutes > 0) {
    return `${minutes}分${secs}秒`
  }
  return `${secs}秒`
}

module.exports = {
  formatTime,
  formatDate,
  formatNumber,
  debounce,
  throttle,
  validatePhone,
  showLoading,
  hideLoading,
  showToast,
  showSuccess,
  showError,
  showConfirm,
  previewImage,
  makePhoneCall,
  copyText,
  openLocation,
  chooseLocation,
  chooseImage,
  uploadImage,
  checkLogin,
  getUserInfo,
  setUserInfo,
  clearUserInfo,
  calculateDistance,
  generateId,
  formatFileSize,
  timeAgo,
  formatCountdown
}
