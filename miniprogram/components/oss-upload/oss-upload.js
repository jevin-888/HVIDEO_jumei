// components/oss-upload/oss-upload.js
const storage = require('../../utils/storage.js')

Component({
  properties: {
    maxCount: {
      type: Number,
      value: 9
    },
    maxSize: {
      type: Number,
      value: 10 * 1024 * 1024 // 10MB
    },
    folder: {
      type: String,
      value: 'uploads'
    },
    fileList: {
      type: Array,
      value: []
    }
  },

  data: {
    uploading: false
  },

  methods: {
    // 选择图片
    chooseImage() {
      const { maxCount, fileList } = this.data

      if (fileList.length >= maxCount) {
        wx.showToast({
          title: `最多上传${maxCount}张图片`,
          icon: 'none'
        })
        return
      }

      const count = maxCount - fileList.length

      wx.chooseImage({
        count,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera'],
        success: (res) => {
          this.uploadImages(res.tempFilePaths)
        }
      })
    },

    // 上传图片
    uploadImages(filePaths) {
      const { maxSize, folder, fileList } = this.data

      this.setData({
        uploading: true
      })

      wx.showLoading({
        title: '上传中...',
        mask: true
      })

      const uploadPromises = filePaths.map(filePath => {
        return new Promise((resolve, reject) => {
          // 检查文件大小
          wx.getFileInfo({
            filePath,
            success: (fileInfo) => {
              if (fileInfo.size > maxSize) {
                reject(new Error('文件过大'))
              } else {
                resolve(filePath)
              }
            },
            fail: () => resolve(filePath)
          })
        })
      })

      Promise.all(uploadPromises)
        .then(paths => {
          return storage.uploadImages(paths, folder)
        })
        .then(results => {
          const newFiles = results.map(item => ({
            url: item.url,
            name: item.name
          }))

          const updatedFileList = [...fileList, ...newFiles]
          this.setData({
            fileList: updatedFileList,
            uploading: false
          })

          this.triggerEvent('change', {
            fileList: updatedFileList
          })

          wx.hideLoading()
          wx.showToast({
            title: '上传成功',
            icon: 'success'
          })
        })
        .catch(err => {
          console.error('上传失败:', err)
          this.setData({
            uploading: false
          })
          wx.hideLoading()
          wx.showToast({
            title: err.message || '上传失败',
            icon: 'none'
          })
        })
    },

    // 预览图片
    previewImage(e) {
      const { index } = e.currentTarget.dataset
      const { fileList } = this.data
      const urls = fileList.map(item => item.url)
      wx.previewImage({
        current: urls[index],
        urls
      })
    },

    // 删除图片
    deleteImage(e) {
      const { index } = e.currentTarget.dataset
      const { fileList } = this.data

      wx.showModal({
        title: '提示',
        content: '确定要删除这张图片吗?',
        success: (res) => {
          if (res.confirm) {
            fileList.splice(index, 1)
            this.setData({
              fileList
            })
            this.triggerEvent('change', {
              fileList
            })
          }
        }
      })
    },

    // 获取文件列表
    getFileList() {
      return this.data.fileList
    },

    // 清空文件列表
    clear() {
      this.setData({
        fileList: []
      })
      this.triggerEvent('change', {
        fileList: []
      })
    }
  }
})
