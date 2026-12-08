// components/custom-tabbar/custom-tabbar.js
Component({
  data: {
    selected: 0,
    tabList: [
      {
        pagePath: '/pages/index/index',
        text: '首页',
        iconName: 'home'
      },
      {
        pagePath: '/pages/merchants/list',
        text: '品牌',
        iconName: 'service'
      },
      {
        pagePath: '/pages/points/points',
        text: '会员',
        iconName: 'points'
      },
      {
        pagePath: '/pages/user/user',
        text: '我的',
        iconName: 'user'
      }
    ]
  },

  lifetimes: {
    attached() {
      this.updateSelected()
    }
  },

  pageLifetimes: {
    show() {
      this.updateSelected()
    }
  },

  methods: {
    updateSelected() {
      const pages = getCurrentPages()
      const currentPage = pages[pages.length - 1]
      const route = currentPage.route || currentPage.__route__

      const selected = this.data.tabList.findIndex(item => item.pagePath === '/' + route)
      if (selected !== -1 && selected !== this.data.selected) {
        this.setData({ selected })
      }
    },

    switchTab(e) {
      const index = e.currentTarget.dataset.index
      const path = e.currentTarget.dataset.path

      if (index === this.data.selected) {
        return
      }

      wx.switchTab({
        url: path
      })
    }
  }
})
