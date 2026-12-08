const express = require('express')
const router = express.Router()
const fs = require('fs')
const path = require('path')
const bannerService = require('../services/bannerService')
const mallInfoService = require('../services/mallInfoService')
const configService = require('../services/configService')
const { success, error } = require('../utils/response')
const { normalizeList, normalizeItem } = require('../utils/normalizeResponse')

// 小程序/前台用：轮播图列表（仅启用）
router.get('/banners', async (req, res) => {
  try {
    const result = await bannerService.findAll({
      where: { status: 1 },
      sort: 'sort ASC',
      limit: 100
    })
    res.json(success(normalizeList(result.list)))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

// 小程序/前台用：商场信息（单条）
router.get('/mall-info', async (req, res) => {
  try {
    const result = await mallInfoService.findAll({ limit: 1 })
    const info = result.list[0] || {}
    res.json(success(normalizeItem(info)))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

const uploadsDir = process.env.UPLOADS_DIR || path.join(__dirname, '../uploads')

function getUploadFilePath(url) {
  if (!url || typeof url !== 'string') return null
  if (/^https?:\/\//i.test(url)) return null

  const cleanUrl = url.split('?')[0].split('#')[0]
  const match = cleanUrl.match(/(?:^|\/)(?:api\/)?uploads\/([^/\\]+)$/)
  if (!match) return null

  const fileName = path.basename(match[1])
  if (!fileName || fileName !== match[1]) return null
  return path.join(uploadsDir, fileName)
}

function sanitizePaymentConfig(config) {
  if (!config || typeof config !== 'object') return {}
  const sanitized = { ...config }
  const paymentQrPath = getUploadFilePath(sanitized.paymentQrCode)

  if (paymentQrPath && !fs.existsSync(paymentQrPath)) {
    sanitized.paymentQrCode = ''
  }

  return sanitized
}

router.get('/payment-config', async (req, res) => {
  try {
    const config = await configService.get('payment_config')
    res.json(success(sanitizePaymentConfig(config)))
  } catch (err) {
    res.status(500).json(error(err.message))
  }
})

module.exports = router
