const request = require('../../utils/request')
Page({
  data: { rules: null },
  onShow() {
    request.get('/api/points/rules').then(res => this.setData({ rules: res.data })).catch(() => {})
  }
})
