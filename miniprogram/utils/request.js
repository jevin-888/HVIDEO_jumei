// utils/request.js

function getBaseUrl() {
  try {
    const app = getApp()
    // 在开发环境中使用本地服务器
    return (app.globalData && app.globalData.apiBaseUrl) || 'http://localhost:3000'
  } catch (e) {
    // 在生产环境中使用远程服务器
    return 'https://mjm.jumei2023.com'
  }
}


// 普通用户与维修员独立选择令牌；刷新使用单个共享 Promise，最多重试一次。
let refreshing = null
let redirecting = false

function expireSession(auth) {
  const repairman = auth === 'repairman'
  wx.removeStorageSync(repairman ? 'repairmanToken' : 'token')
  wx.removeStorageSync(repairman ? 'repairmanInfo' : 'userInfo')
  if (!repairman) {
    const app = getApp()
    if (app && app.globalData) Object.assign(app.globalData, {
      userInfo: null, isLogin: false, openid: null, token: null
    })
  }
  if (redirecting) return
  redirecting = true
  wx.reLaunch({
    url: repairman ? '/pages/repairman/login' : '/pages/login/login',
    complete: () => { redirecting = false }
  })
}

function refreshToken() {
  if (refreshing) return refreshing
  refreshing = new Promise((resolve, reject) => {
    wx.login({
      success: async result => {
        try {
          if (!result.code) throw new Error('获取登录态失败')
          const response = await request({
            url: '/api/auth/wx-login', method: 'POST',
            data: { code: result.code }, auth: 'none'
          })
          const { token, userInfo } = response.data
          if (!token) throw new Error('登录接口未返回令牌')
          wx.setStorageSync('token', token)
          wx.setStorageSync('userInfo', userInfo)
          const app = getApp()
          if (app && app.globalData) Object.assign(app.globalData, {
            token, userInfo, openid: userInfo && userInfo.openid, isLogin: true
          })
          resolve(token)
        } catch (err) { reject(err) }
      },
      fail: reject
    })
  }).finally(() => { refreshing = null })
  return refreshing
}

function request(options) {
  const { auth = 'user', retried = false, ...config } = options
  const method = (config.method || 'GET').toUpperCase()
  const header = { ...config.header }
  const token = auth === 'none' ? '' : wx.getStorageSync(auth === 'repairman' ? 'repairmanToken' : 'token')
  if (token) header.Authorization = `Bearer ${token}`
  if (method === 'POST' || method === 'PUT') header['content-type'] = 'application/json'
  const data = method === 'GET' ? { ...config.data, _t: Date.now() } : config.data
  const url = config.url.startsWith('http') ? config.url : `${getBaseUrl()}${config.url}`
  return new Promise((resolve, reject) => {
    wx.request({
      ...config, method, header, data, url,
      success: async ({ statusCode, data: body }) => {
        try {
          if (statusCode === 401 || (body && body.code === 401)) {
            if (auth === 'user' && !retried) {
              try { await refreshToken() } catch (err) {
                expireSession(auth)
                throw err
              }
              resolve(await request({ ...options, retried: true }))
              return
            }
            if (auth !== 'none') expireSession(auth)
            throw body || new Error('登录已过期')
          }
          if (statusCode >= 200 && statusCode < 300 && body && body.code === 0) {
            resolve(body)
            return
          }
          const error = body && typeof body === 'object' ? body : { message: '接口响应格式错误' }
          wx.showToast({ title: error.message || '请求失败', icon: 'none' })
          throw error
        } catch (err) { reject(err) }
      },
      fail: err => {
        wx.showToast({ title: '网络错误，请稍后重试', icon: 'none' })
        reject(err)
      }
    })
  })
}

const get = (url, data = {}) => request({ url, method: 'GET', data })
const post = (url, data = {}) => request({ url, method: 'POST', data })
const put = (url, data = {}) => request({ url, method: 'PUT', data })
const del = (url, data = {}) => request({ url, method: 'DELETE', data })

// 上传文件（小程序端用 image-mini 接口，需登录）
const uploadFile = (filePath, onProgress, auth = 'user') => {
  return new Promise((resolve, reject) => {
    const token = wx.getStorageSync(auth === 'repairman' ? 'repairmanToken' : 'token')
    const uploadTask = wx.uploadFile({
      url: `${getBaseUrl()}/api/upload/image-mini`,
      filePath,
      name: 'file',
      header: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        try {
          const data = JSON.parse(res.data)
          if (data.code === 0) {
            resolve(data.data)
          } else {
            wx.showToast({
              title: data.message || '上传失败',
              icon: 'none'
            })
            reject(data)
          }
        } catch (err) {
          reject(err)
        }
      },
      fail: (error) => {
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        })
        reject(error)
      }
    })

    // 监听上传进度
    if (onProgress && typeof onProgress === 'function') {
      uploadTask.onProgressUpdate((res) => {
        onProgress(res)
      })
    }
  })
}

// 批量上传文件
const uploadFiles = async (files, onProgress) => {
  const results = []
  const total = files.length

  for (let i = 0; i < files.length; i++) {
    try {
      const result = await uploadFile(
        files[i].filePath || files[i],
        (progress) => {
          if (onProgress) {
            onProgress({
              current: i + 1,
              total,
              progress: (i / total * 100) + (progress.progress / total)
            })
          }
        }
      )
      results.push({ success: true, data: result })
    } catch (error) {
      results.push({ success: false, error })
    }
  }

  return results
}

// 将相对路径转为完整URL（供小程序 image 组件使用）
const fullUrl = (url) => {
  if (!url) return ''
  if (typeof url !== 'string') return ''
  const u = String(url).trim()
  if (u.startsWith('http')) return u
  const base = getBaseUrl().replace(/\/$/, '')
  return u.startsWith('/') ? base + u : base + '/' + u
}

module.exports = {
  request,
  get,
  post,
  put,
  del,
  uploadFile,
  uploadFiles,
  fullUrl
}
