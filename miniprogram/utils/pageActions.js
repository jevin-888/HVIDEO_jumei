const util = require('./util')

function goToSignup(e) {
        const item = e.currentTarget.dataset.item

        if (!util.checkLogin()) {
            return
        }

        wx.navigateTo({
            url: `/pages/products/signup?id=${item._id}`
        })
    }

function makePhoneCall() {
    wx.makePhoneCall({
      phoneNumber: this.data.servicePhone,
      fail: (err) => {
        wx.showToast({
          title: '拨打失败',
          icon: 'none'
        })
      }
    })
  }

function onShareAppMessage() {
    // 携带邀请码
    const userInfo = util.getUserInfo()
    const inviteCode = userInfo && userInfo.openid ? userInfo.openid : ''
    
    return {
      title: '居美建材家居广场 - 邀请你加入',
      path: inviteCode ? `/pages/index/index?inviteCode=${inviteCode}` : '/pages/index/index',
      imageUrl: '' // 可以设置分享图片
    }
  }

module.exports = { goToSignup, makePhoneCall, onShareAppMessage }
