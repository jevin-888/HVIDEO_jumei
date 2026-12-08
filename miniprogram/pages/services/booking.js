// pages/services/booking.js
const util = require('../../utils/util.js')
const config = require('../../utils/config.js')
const request = require('../../utils/request.js')
const { getData, getItemImage } = require('../../utils/dataField.js')

Page({
  data: {
    service: null,
    formData: {
      name: '',
      phone: '',
      address: '',
      serviceTime: '',
      serviceTimeText: '',
      remark: '',
      images: []
    },
    submitting: false,
    bookingNotice: null,
    noticeAccepted: false,
    noticeVisible: false,
    userInfo: null
  },

  onLoad(options) {
    if (options.id) this.loadServiceDetail(options.id)
    this.loadUserInfo()
  },

  loadServiceDetail(id) {
    request.get('/api/services/' + id)
      .then(res => {
        const service = getData(res) || {}
        // 尝试从 images 数组中获取第一张图片
        let imageUrl = ''
        if (service.images && Array.isArray(service.images) && service.images.length > 0) {
          const firstImage = service.images[0]
          if (typeof firstImage === 'string') {
            imageUrl = firstImage
          } else if (firstImage && typeof firstImage === 'object') {
            imageUrl = firstImage.url || firstImage.path || firstImage.src || ''
          }
        }
        // 如果没有从 images 数组中获取到图片，尝试使用 getItemImage 函数
        if (!imageUrl) {
          imageUrl = getItemImage(service)
        }
        // 使用 fullUrl 函数将相对路径转换为完整的URL
        const { fullUrl } = require('../../utils/request.js')
        const completeImageUrl = fullUrl(imageUrl)
        this.setData({
          service: { ...service, image: completeImageUrl || service.image },
          bookingNotice: service.bookingNotice || null,
          noticeAccepted: false
        })
      })
      .catch(err => {
        console.error('获取服务详情失败:', err)
      })
  },



  loadUserInfo() {
    const userInfo = util.getUserInfo()
    this.setData({ userInfo: userInfo || null })
    if (userInfo) {
      this.setData({
        'formData.name': userInfo.nickName || '',
        'formData.phone': userInfo.phone || ''
      })
    }
  },

  // 姓名输入
  onNameInput(e) {
    this.setData({
      'formData.name': e.detail.value
    })
  },

  // 电话输入
  onPhoneInput(e) {
    this.setData({
      'formData.phone': e.detail.value
    })
  },

  onRemarkInput(e) {
    this.setData({ 'formData.remark': e.detail.value })
  },

  showBookingNotice() {
    if (!this.data.bookingNotice) {
      util.showToast('下单须知尚未加载，请稍后重试')
      return
    }
    this.setData({ noticeVisible: true })
  },

  toggleNoticeAccepted() {
    if (this.data.noticeAccepted) this.setData({ noticeAccepted: false })
    else this.showBookingNotice()
  },

  acceptBookingNotice() {
    if (!this.data.bookingNotice || !this.data.noticeVisible) return
    this.setData({ noticeAccepted: true, noticeVisible: false })
  },

  declineBookingNotice() {
    this.setData({ noticeAccepted: false, noticeVisible: false })
  },

  // 选择地址
  chooseLocation() {
    wx.showActionSheet({
      itemList: ['定位选择', '手写输入'],
      success: (res) => {
        if (res.tapIndex === 0) {
          // 定位选择
          util.chooseLocation().then(res => {
            // 定位后允许用户补充门牌号等详细信息
            wx.showModal({
              title: '补充详细地址',
              placeholderText: '请输入门牌号、楼栋号等详细信息',
              editable: true,
              success: (modalRes) => {
                let fullAddress = res.address
                if (modalRes.confirm && modalRes.content) {
                  fullAddress = `${res.address} ${modalRes.content}`
                }
                this.setData({
                  'formData.address': fullAddress
                })
              }
            })
          }).catch(err => {
            console.error('选择地址失败:', err)
            util.showToast('定位失败，请尝试手写输入')
          })
        } else if (res.tapIndex === 1) {
          // 手写输入
          wx.showModal({
            title: '手写输入地址',
            placeholderText: '请输入详细地址',
            editable: true,
            success: (res) => {
              if (res.confirm && res.content) {
                this.setData({
                  'formData.address': res.content
                })
              }
            }
          })
        }
      }
    })
  },


  // 显示日期选择器
  showDatePicker() { this.pickDate() },

  // 选择日期
  pickDate() {
    const that = this
    const today = new Date()
    const dates = []
    for (let i = 0; i < 6; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + i)
      const weekday = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()]
      dates.push(`${date.getMonth() + 1}月${date.getDate()}日 ${weekday}`)
    }

    wx.showActionSheet({
      itemList: dates,
      success: (res) => {
        const selectedDate = dates[res.tapIndex]
        // 选择日期后，继续选择时间段
        setTimeout(() => {
          that.pickTimeSlotForDate(selectedDate)
        }, 300)
      },
      fail: (err) => {
        console.error('pickDate showActionSheet fail:', err)
      }
    })
  },

  // 为指定日期选择时间段
  pickTimeSlotForDate(dateStr) {
    const that = this
    const timeSlots = config.timeSlots

    wx.showActionSheet({
      itemList: timeSlots,
      success: (res) => {
        const slot = timeSlots[res.tapIndex]
        that.setData({
          'formData.serviceTime': `${dateStr} ${slot}`,
          'formData.serviceTimeText': `${dateStr} ${slot}`
        })
      },
      fail: (err) => {
        console.error('pickTimeSlotForDate showActionSheet fail:', err)
      }
    })
  },



  // 选择图片
  chooseImage() {
    util.chooseImage(1, ['compressed'], ['album', 'camera']).then(res => {
      const images = this.data.formData.images
      images.push(res.tempFilePaths[0])
      this.setData({
        'formData.images': images
      })
    }).catch(err => {
      console.error('选择图片失败:', err)
    })
  },

  // 预览图片
  previewImage(e) {
    const index = e.currentTarget.dataset.index
    util.previewImage(this.data.formData.images, index)
  },

  // 删除图片
  deleteImage(e) {
    const index = e.currentTarget.dataset.index
    const images = this.data.formData.images
    images.splice(index, 1)
    this.setData({
      'formData.images': images
    })
  },

  // 提交预约
  async submitBooking() {
    if (this.data.submitting || !util.checkLogin()) return
    const { formData, service } = this.data
    
    
    if (!formData.name) { util.showToast('请输入联系人姓名'); return }
    if (!formData.phone) { util.showToast('请输入联系电话'); return }
    if (!util.validatePhone(formData.phone)) { util.showToast('请输入正确的手机号'); return }
    if (!formData.serviceTime) { util.showToast('请选择上门时间'); return }
    if (!this.data.noticeAccepted || !this.data.bookingNotice) {
      util.showToast('请先阅读并同意《下单须知》')
      this.showBookingNotice()
      return
    }
    if (!service || !(service._id || service.id)) { 
      console.error('服务信息异常:', service)
      util.showToast('服务信息异常'); 
      return 
    }
    
    // 确保使用正确的 serviceId
    const serviceId = service._id || service.id
    
    this.setData({ submitting: true })
    
    try {
      // 上传图片
      const images = []
      this.uploadedProblemImages ||= new Map()
      for (const filePath of formData.images) {
        let url = this.uploadedProblemImages.get(filePath)
        if (!url) {
          try {
            const uploaded = await util.uploadImage(filePath)
            url = uploaded && uploaded.url
          } catch (err) {
            throw new Error('问题照片上传失败，请重试')
          }
          if (!url) throw new Error('问题照片上传失败，请重试')
          this.uploadedProblemImages.set(filePath, url)
        }
        images.push(url)
      }
      
      // 提交预约
      const submitData = {
        serviceId: Number(serviceId),  // 确保是数字类型
        name: formData.name,
        phone: formData.phone,
        address: formData.address,
        serviceTime: formData.serviceTime,
        remark: formData.remark,
        noticeAccepted: true,
        noticeVersion: this.data.bookingNotice.version,
        images: images
      }
      await request.post('/api/services/orders', submitData)
      
      this.setData({ submitting: false })
      util.showSuccess('预约成功')
      setTimeout(() => wx.redirectTo({ url: '/pages/services/orders' }), 1500)
    } catch (err) {
      console.error('提交预约失败:', err)
      console.error('错误详情:', JSON.stringify(err))
      this.setData({ submitting: false })
      
      // 显示详细错误信息
      const errorMsg = (err && err.message) || '预约失败，请稍后重试'
      console.error('错误提示:', errorMsg)
      
      wx.showModal({
        title: '预约失败',
        content: errorMsg,
        showCancel: false,
        confirmText: '我知道了'
      })
    }
  }


})
