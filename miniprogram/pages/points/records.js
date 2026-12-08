// pages/points/records.js
const util = require('../../utils/util.js')
const { fullUrl } = require('../../utils/request.js')
const { exchangeStatusText } = require('../../utils/config.js')

Page({
  data: {
    records: [],
    currentStatus: '',
    loading: false,
    loadError: false,
    showQR: false,
    qrImage: '',
    verifyCode: '',
    qrLoadError: false
  },

  onLoad() {
    this.loadRecords()
  },

  onShow() {
    this.loadRecords()
  },

  onPullDownRefresh() {
    this.loadRecords()
    setTimeout(() => {
      wx.stopPullDownRefresh()
    }, 1000)
  },

  loadRecords() {
    if (!util.checkLogin()) return
    this.setData({ loading: true, loadError: false })
    const request = require('../../utils/request.js')
    const query = { page: 1, limit: 50 }
    if (this.data.currentStatus !== '') query.status = this.data.currentStatus
    request.get('/api/points/exchange-records', query)
      .then(res => {
        const list = res.data.list
        const records = list.map(item => ({
          ...item,
          productImage: fullUrl(item.productImage || ''),
          statusText: exchangeStatusText[item.status] || '未知',
          createTimeText: util.formatDate(new Date(item.createTime || 0))
        }))
        if (this.data.showQR && this.data.currentRecord) {
          const latest = records.find(r => r._id === this.data.currentRecord._id)
          if (latest && latest.status !== 0) {
            util.showToast(latest.status === 1 ? '该记录已核销' : '当前状态不可核销')
            this.hideQRCode()
          }
        }
        this.setData({ records, loading: false, loadError: false })
      })
      .catch(() => { this.setData({ records: [], loading: false, loadError: true }) })
  },

  // 切换状态
  switchStatus(e) {
    const status = e.currentTarget.dataset.status
    this.setData({
      currentStatus: status
    })
    this.loadRecords()
  },

  // 显示核销码
  showQRCode(e) {
    const id = e.currentTarget.dataset.id
    
    // 查找对应的记录
    const record = this.data.records.find(r => r._id === id)
    
    if (!record) {
      util.showError('记录不存在')
      return
    }
    
    if (record.status !== 0) {
      util.showToast(record.status === 1 ? '该记录已核销' : '当前状态不可核销')
      return
    }
    
    // 二维码携带类型前缀，核销端可明确识别为礼品兑换码；文本核销码保持纯码便于人工输入。
    const verifyCode = record.verifyCode || `EXCHANGE_${record.exchangeId || id}`
    const qrPayload = `EXCHANGE:${verifyCode}`
    
    
    this.setData({
      showQR: true,
      verifyCode: verifyCode,
      currentRecord: record
    }, () => {
      // 延迟生成二维码，确保canvas已渲染
      setTimeout(() => {
        this.drawQRCode(qrPayload)
      }, 300)
    })
  },

  // 隐藏二维码
  hideQRCode() {
    this.setData({
      showQR: false,
      qrImage: '',
      currentRecord: null
    })
  },

  // 二维码图片加载成功
  onQrImageLoad(e) {
    this.setData({ qrLoadError: false })
  },

  // 二维码图片加载失败
  onQrImageError(e) {
    console.error('二维码加载失败:', e)
    this.setData({ qrLoadError: true })
    // 不显示错误提示，因为有备用方案
  },

  // 复制核销码
  copyVerifyCode() {
    if (!this.data.verifyCode) {
      util.showError('核销码不存在')
      return
    }
    
    wx.setClipboardData({
      data: this.data.verifyCode,
      success: () => {
        util.showSuccess('复制成功')
      }
    })
  },

  // 使用canvas绘制二维码
  drawQRCode(text) {
    try {
      const sysInfo = wx.getSystemInfoSync()
      const rpxToPx = sysInfo.windowWidth / 750
      const canvasSizeRpx = 300
      const canvasSizePx = canvasSizeRpx * rpxToPx
      
      const query = wx.createSelectorQuery().in(this)
      query.select('#qrCanvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res || !res[0]) {
            console.error('Canvas未找到，尝试旧版API')
            this._qrCanvas = null
            this.drawQRCodeOldApi(text, canvasSizePx)
            return
          }
          
          const canvas = res[0].node
          const ctx = canvas.getContext('2d')
          
          const dpr = sysInfo.pixelRatio
          canvas.width = canvasSizePx * dpr
          canvas.height = canvasSizePx * dpr
          ctx.scale(dpr, dpr)
          
          this._qrCanvas = canvas
          this.drawQRCodeNewApi(ctx, text, canvasSizePx)
        })
    } catch (err) {
      console.error('二维码绘制异常，使用旧版API:', err)
      const sysInfo = wx.getSystemInfoSync()
      const canvasSizePx = 300 * (sysInfo.windowWidth / 750)
      this._qrCanvas = null
      this.drawQRCodeOldApi(text, canvasSizePx)
    }
  },
  
  // 新版Canvas 2D API绘制二维码
  drawQRCodeNewApi(ctx, text, size) {
    // utf16转utf8
    const utf16to8 = (str) => {
      let out, i, len, c
      out = ''
      len = str.length
      for (i = 0; i < len; i++) {
        c = str.charCodeAt(i)
        if (c >= 0x0001 && c <= 0x007F) {
          out += str.charAt(i)
        } else if (c > 0x07FF) {
          out += String.fromCharCode(0xE0 | c >> 12 & 0x0F)
          out += String.fromCharCode(0x80 | c >> 6 & 0x3F)
          out += String.fromCharCode(0x80 | c >> 0 & 0x3F)
        } else {
          out += String.fromCharCode(0xC0 | c >> 6 & 0x1F)
          out += String.fromCharCode(0x80 | c >> 0 & 0x3F)
        }
      }
      return out
    }
    
    const drawQrcode = require('../../utils/weapp-qrcode.js')
    
    try {
      // 背景填充
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, size, size)
      
      // 模拟旧版ctx，适配新版Canvas API
      const fakeCtx = {
        _ctx: ctx,
        fillStyle: '',
        fillRect: function(x, y, w, h) {
          this._ctx.fillStyle = this.fillStyle
          this._ctx.fillRect(x, y, w, h)
        },
        setFillStyle: function(style) {
          this.fillStyle = style
        },
        drawImage: function() {},
        draw: function() {
        }
      }
      
      drawQrcode({
        width: size,
        height: size,
        x: 0,
        y: 0,
        typeNumber: -1,
        correctLevel: 2,
        background: '#ffffff',
        foreground: '#000000',
        text: utf16to8(text),
        ctx: fakeCtx
      })
    } catch (e) {
      console.error('新版API绘制失败，降级:', e)
      this._qrCanvas = null
      this.drawQRCodeOldApi(text, size)
    }
  },
  
  // 旧版API绘制
  drawQRCodeOldApi(text, size) {
    const drawQrcode = require('../../utils/weapp-qrcode.js')
    const actualSize = size || 200
    drawQrcode({
      canvasId: 'qrCanvas',
      _this: this,
      text: text,
      width: actualSize,
      height: actualSize,
      foreground: '#000000',
      background: '#ffffff',
      callback: () => {
      }
    })
  },
  
  

  // 保存二维码
  saveQRCode() {
    if (this._qrCanvas) {
      // 新版Canvas 2D API
      wx.canvasToTempFilePath({
        canvas: this._qrCanvas,
        success: (res) => {
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success: () => {
              util.showSuccess('保存成功')
            },
            fail: (err) => {
              console.error('保存到相册失败:', err)
              util.showError('保存失败')
            }
          })
        },
        fail: (err) => {
          console.error('生成临时文件失败:', err)
          util.showError('保存失败')
        }
      })
    } else {
      // 旧版API
      wx.canvasToTempFilePath({
        canvasId: 'qrCanvas',
        success: (res) => {
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success: () => {
              util.showSuccess('保存成功')
            },
            fail: () => {
              util.showError('保存失败')
            }
          })
        },
        fail: () => {
          util.showError('保存失败')
        }
      }, this)
    }
  },

  // 阻止冒泡
  stopPropagation() {
  }
})
