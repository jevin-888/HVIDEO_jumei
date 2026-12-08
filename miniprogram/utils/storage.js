// utils/storage.js - 文件上传与存储（走自建后端）

const request = require('./request.js')

/**
 * 上传文件到后端
 * @param {string} filePath - 本地文件路径
 * @param {string} cloudPath - 保留参数兼容，实际使用后端路径
 * @returns {Promise} 返回 { name, url }
 */
function uploadFile(filePath, cloudPath) {
  return request.uploadFile(filePath).then(data => {
    const url = (data && data.url) ? data.url : (data && data.path) ? data.path : ''
    return {
      name: cloudPath || filePath,
      url: url,
      res: data
    }
  })
}

/**
 * 批量上传文件
 */
function uploadFiles(files) {
  return Promise.all(files.map(file => uploadFile(file.filePath, file.cloudPath)))
}

/**
 * 获取文件 URL（后端返回的已是可访问 URL，直接返回）
 * @param {string} fileID - 文件 ID 或 URL
 * @returns {Promise} 返回临时 URL
 */
function getFileUrl(fileID) {
  if (fileID && (fileID.startsWith('http://') || fileID.startsWith('https://'))) {
    return Promise.resolve(fileID)
  }
  return Promise.resolve(fileID)
}

/**
 * 生成唯一文件名
 */
function generateObjectName(originalName) {
  const ext = originalName.split('.').pop()
  const timestamp = Date.now()
  const random = Math.random().toString(36).substring(2, 8)
  return `${timestamp}_${random}.${ext}`
}

/**
 * 上传图片
 */
function uploadImage(filePath, folder = 'images') {
  const ext = filePath.split('.').pop()
  const cloudPath = `${folder}/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`
  return uploadFile(filePath, cloudPath)
}

/**
 * 批量上传图片
 */
function uploadImages(filePaths, folder = 'images') {
  const uploadTasks = filePaths.map(filePath => uploadImage(filePath, folder))
  return Promise.all(uploadTasks)
}

module.exports = {
  uploadFile,
  uploadFiles,
  getFileUrl,
  generateObjectName,
  uploadImage,
  uploadImages
}
