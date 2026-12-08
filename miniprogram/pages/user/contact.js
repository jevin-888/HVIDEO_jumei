const { makePhoneCall } = require('../../utils/pageActions')
Page({
  data: {
    servicePhone: '400-666-8888',
    faqList: [
      {
        id: 1,
        question: '如何获取积分?',
        answer: '您可以通过以下方式获取积分:线下消费、每日签到、分享活动、邀请好友注册。各项积分以积分规则页展示的当前配置为准。',
        expanded: false
      },
      {
        id: 2,
        question: '积分有效期是多久?',
        answer: '积分有效期为1年,从获取积分之日开始计算。有效期届满后积分将自动清零。',
        expanded: false
      },
      {
        id: 3,
        question: '如何预约维保服务?',
        answer: '进入"维保服务"页面,选择服务分类和服务项目,点击"预约服务"按钮,填写预约信息并提交即可。',
        expanded: false
      },
      {
        id: 4,
        question: '积分商品如何兑换?',
        answer: '进入"积分商城",选择您想要的商品,点击"兑换"按钮,确认兑换信息后即可完成兑换。兑换成功后可到店核销。',
        expanded: false
      },
      {
        id: 5,
        question: '如何查看我的订单?',
        answer: '进入"我的"页面,点击"服务订单"可以查看您的维保服务订单,点击"兑换记录"可以查看积分兑换记录。',
        expanded: false
      }
    ]
  },

  onLoad(options) {
    this.loadServicePhone()
  },

  async loadServicePhone() {
    try {
      const request = require('../../utils/request.js')
      const res = await request.get('/api/mall-info')
      if (res && res.data) {
        const info = res.data
        const phone = info.phone || info.servicePhone
        if (phone) {
          this.setData({ servicePhone: phone })
        }
      }
    } catch (err) {
      console.error('加载客服电话失败:', err)
    }
  },

  contactWechat() {
    wx.showToast({
      title: '请添加客服微信',
      icon: 'none'
    })
  },

  makePhoneCall,

  goToFeedback() {
    wx.showToast({
      title: '请直接联系客服',
      icon: 'none'
    })
  },

  toggleFaq(e) {
    const index = e.currentTarget.dataset.index
    const faqList = this.data.faqList
    faqList[index].expanded = !faqList[index].expanded
    
    this.setData({
      faqList: faqList
    })
  }
})
