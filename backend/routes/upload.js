const express = require('express')
const router = express.Router()
const path = require('path')
const fs = require('fs')
const multer = require('multer')
const { authenticate, requireAdmin } = require('../middleware/auth')
const { success, error } = require('../utils/response')

const uploadDir = process.env.UPLOADS_DIR || path.join(__dirname, '../uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = (file.originalname && path.extname(file.originalname)) || ''
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`
    cb(null, name)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(jpe?g|png|gif|webp)$/i.test(file.originalname)
    if (allowed) cb(null, true)
    else cb(new Error('仅支持 jpg/png/gif/webp'))
  }
})

const respondUpload = (req, res) => {
  try {
    if (!req.file || !req.file.filename) {
      return res.status(400).json(error('请选择图片文件', 400))
    }
    const url = `/api/uploads/${req.file.filename}`
    res.json(success({ url, path: url }, '上传成功'))
  } catch (err) {
    res.status(500).json(error(err.message || '上传失败'))
  }
}

router.post('/image', authenticate, requireAdmin, upload.single('file'), respondUpload)
router.post('/image-mini', authenticate, upload.single('file'), respondUpload)

module.exports = router
