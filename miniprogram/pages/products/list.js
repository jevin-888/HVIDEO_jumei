const { goToSignup } = require('../../utils/pageActions')
// pages/products/list.js
const request = require('../../utils/request.js')
const { getList, getItemImage } = require('../../utils/dataField.js')

const PLACEHOLDER_IMAGE = '/images/empty.png'

Page({
    data: {
        products: [],
        loading: false
    },

    onLoad() {
        this.loadProducts()
    },

    onPullDownRefresh() {
        this.loadProducts()
        setTimeout(() => {
            wx.stopPullDownRefresh()
        }, 1000)
    },

    // 加载特价商品列表（从后端 API）
    loadProducts() {
        this.setData({ loading: true })
        request.get('/api/products', { page: 1, limit: 20 })
            .then(res => {
                const raw = getList(res)
                const list = raw.map(item => ({ ...item, image: getItemImage(item) || PLACEHOLDER_IMAGE }))
                this.setData({
                    products: list,
                    loading: false
                })
            })
            .catch(() => {
                this.setData({ products: [], loading: false })
            })
    },

    // 跳转详情
    goToDetail(e) {
        const item = e.currentTarget.dataset.item
        wx.navigateTo({
            url: `/pages/products/signup?id=${item._id}`
        })
    },

    // 报名
    goToSignup,

    // 商品图加载失败时使用占位图
    onImageError(e) {
        const index = e.currentTarget.dataset.index
        if (typeof index === 'number' && this.data.products[index]) {
            this.setData({ [`products[${index}].image`]: PLACEHOLDER_IMAGE })
        }
    }
})
