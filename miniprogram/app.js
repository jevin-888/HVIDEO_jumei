// app.js
App({
  onLaunch() {
    // API 基础 URL：使用已配置的合法域名
    // 本地调试时在微信开发者工具勾选：详情 -> 本地设置 -> 不校验合法域名
    this.globalData.apiBaseUrl = 'https://mjm.jumei2023.com'

    // 检查登录状态
    this.checkLoginStatus()
  },

  onShow() {
    // 应用显示
  },

  onHide() {
    // 应用隐藏
  },

  // 检查登录状态
  checkLoginStatus() {
    const userInfo = wx.getStorageSync('userInfo')
    if (userInfo && userInfo.openid) {
      this.globalData.userInfo = userInfo
      this.globalData.isLogin = true
    }
  },

  // 全局数据
  globalData: {
    apiBaseUrl: 'https://mjm.jumei2023.com',
    userInfo: null,
    isLogin: false,
    token: null,
    openid: null,
    unionid: null,
    serviceCategoriesCache: null,
    serviceListCache: null
  }
})
