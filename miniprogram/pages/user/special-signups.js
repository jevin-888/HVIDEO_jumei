// pages/user/special-signups.js
const util = require('../../utils/util.js')

Page({
  data: {
    tabs: [
      { id: 'all', name: '全部' },
      { id: 'product', name: '特价产品' },
      { id: 'activity', name: '特惠活动' }
    ],
    activeTab: 'all',
    signups: [],
    loading: false,
    showQrModal: false,
    qrCodeText: '',
    currentSignup: null
  },

  onLoad() {
    this.loadSignups()
  },

  onShow() {
    this.loadSignups()
  },

  onPullDownRefresh() {
    this.loadSignups()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  switchTab(e) {
    const activeTab = e.currentTarget.dataset.id
    this.setData({ activeTab })
    this.filterSignups()
  },

  loadSignups() {
    if (!util.checkLogin()) return
    this.setData({ loading: true })
    const request = require('../../utils/request.js')
    request.get('/api/products/signups/my')
      .then(res => {
        const list = Array.isArray(res.data) ? res.data : []
        const statusMap = { 0: '待确认', 1: '已确认', 2: '已取消', 3: '已核销' }
        const allSignups = list.map(item => ({
          ...item,
          statusText: statusMap[item.status] || '待确认',
          createTimeText: item.createTime ? util.formatDate(new Date(item.createTime)) : ''
        }))
        this.allSignups = allSignups
        this.filterSignups()
        
        // 如果当前正打开着某个核销码，同步更新其状态
        if (this.data.showQrModal && this.data.currentSignup) {
          const latest = allSignups.find(s => s._id === this.data.currentSignup._id)
          if (latest) {
            this.setData({ currentSignup: latest })
            // 如果状态变成了已核销，可以考虑自动关闭弹窗或提示
            if (latest.status == 3) {
              util.showSuccess('核销完成')
              setTimeout(() => this.hideQrModal(), 1500)
            }
          }
        }
        
        this.setData({ loading: false })
      })
      .catch(() => { this.setData({ loading: false }) })
  },

  filterSignups() {
    const { activeTab } = this.data
    let signups = this.allSignups || []
    if (activeTab !== 'all') {
      signups = signups.filter(item => item.type === activeTab)
    }
    this.setData({ signups })
  },

  showVerifyCode(e) {
    const item = e.currentTarget.dataset.item
    if (!item || item.status != 1) {
      util.showToast(item && item.status == 3 ? '该记录已核销' : '当前状态不可核销')
      return
    }
    const type = item.type || 'product'
    const id = item._id
    
    // 生成核销码内容: SIGNUP:type:id
    const qrData = `SIGNUP:${type}:${id}`
    
    this.setData({
      currentSignup: item,
      qrCodeText: qrData,
      showQrModal: true
    }, () => {
      setTimeout(() => {
        this.drawQRCode(qrData)
      }, 100)
    })

    // 开启轮询，每3秒检查一次状态
    this.stopPolling()
    this.pollingTimer = setInterval(() => {
      this.loadSignups()
    }, 3000)
  },

  hideQrModal() {
    this.stopPolling()
    this.setData({ showQrModal: false, qrCodeText: '' })
  },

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
    const query = wx.createSelectorQuery().in(this)
    query.select('#signupQrCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0]) {
          this.drawQRCodeOldApi(text)
          return
        }

        const canvas = res[0].node
        const size = res[0].width || 200
        const dpr = wx.getSystemInfoSync().pixelRatio || 1
        canvas.width = size * dpr
        canvas.height = size * dpr

        const ctx = canvas.getContext('2d')
        ctx.scale(dpr, dpr)
        const drawQrcode = require('../../utils/weapp-qrcode.js')
        const qrcodeCtx = {
          setFillStyle: function(style) { ctx.fillStyle = style },
          fillRect: function(x, y, w, h) { ctx.fillRect(x, y, w, h) },
          draw: function(reserve, cb) {
            if (typeof reserve === 'function') reserve()
            if (typeof cb === 'function') cb()
          }
        }

        try {
          drawQrcode({
            ctx: qrcodeCtx,
            width: size,
            height: size,
            text,
            background: '#ffffff',
            foreground: '#000000'
          })
        } catch (err) {
          this.drawQRCodeOldApi(text)
        }
      })
  },

  drawQRCodeOldApi(text) {
    const drawQrcode = require('../../utils/weapp-qrcode.js')
    const sysInfo = wx.getSystemInfoSync()
    const size = 400 * (sysInfo.windowWidth / 750)
    drawQrcode({
      canvasId: 'signupQrCanvas',
      _this: this,
      text,
      width: size,
      height: size,
      foreground: '#000000',
      background: '#ffffff'
    })
  },

  preventClose() {
    // 阻止冒泡
  }
})
