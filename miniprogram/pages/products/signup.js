// pages/products/signup.js
const request = require('../../utils/request.js')
const util = require('../../utils/util.js')
const { getData, getItemImage } = require('../../utils/dataField.js')

const PLACEHOLDER_IMAGE = '/images/empty.png'

Page({
    data: {
        product: null,
        formData: {
            name: '',
            phone: ''
        }
    },

    onLoad(options) {
        if (options.id) {
            this.loadProduct(options.id)
        } else if (options.product) {
            try {
                const raw = JSON.parse(decodeURIComponent(options.product))
                const product = this.normalizeProduct(raw)
                this.setData({ product })
            } catch (e) {
                console.error('解析商品数据失败:', e)
            }
        }
    },

    // 统一商品展示格式（含图片）
    normalizeProduct(raw) {
        if (!raw) return null
        const image = getItemImage(raw) || PLACEHOLDER_IMAGE
        const name = raw.name || raw.title || '特价商品'
        const price = raw.specialPrice != null ? `¥${raw.specialPrice}` : (raw.price || '¥0')
        const description = raw.description || '限时特价，数量有限，先到先得！'
        
        // 处理报名名额和已报名人数
        // n.sold 是后端映射的 sales
        const current = raw.sold || raw.sales || 0
        const stock = raw.stock !== null && raw.stock !== undefined ? Number(raw.stock) : null
        const isUnlimited = stock === null
        const max = isUnlimited ? 0 : (current + stock)

        return {
            ...raw,
            id: raw._id || raw.id,
            _id: raw._id || raw.id,
            name,
            price,
            image,
            description,
            current,
            max,
            isUnlimited,
            isFull: !isUnlimited && stock <= 0
        }
    },

    // 从后端 API 加载商品详情
    loadProduct(id) {
        wx.showLoading({ title: '加载中...', mask: true })
        request.get(`/api/products/${id}`)
            .then(res => {
                const raw = getData(res)
                const product = raw ? this.normalizeProduct(raw) : null
                this.setData({ product })
            })
            .catch(() => {
                this.setData({ product: null })
                wx.showToast({ title: '加载失败，请重试', icon: 'none' })
            })
            .finally(() => {
                wx.hideLoading()
            })
    },

    // 商品图加载失败时使用占位图
    onImageError() {
        const product = this.data.product
        if (product && product.image !== PLACEHOLDER_IMAGE) {
            this.setData({
                'product.image': PLACEHOLDER_IMAGE
            })
        }
    },

    // 输入姓名
    onNameInput(e) {
        this.setData({
            'formData.name': e.detail.value
        })
    },

    // 输入电话
    onPhoneInput(e) {
        this.setData({
            'formData.phone': e.detail.value
        })
    },

    // 提交报名
    submitSignup() {
        if (!util.checkLogin()) return
        const { name, phone } = this.data.formData

        // 验证表单
        if (!name) {
            wx.showToast({
                title: '请输入姓名',
                icon: 'none'
            })
            return
        }

        if (!phone) {
            wx.showToast({
                title: '请输入电话',
                icon: 'none'
            })
            return
        }

        if (!/^1[3-9]\d{9}$/.test(phone)) {
            wx.showToast({
                title: '请输入正确的手机号',
                icon: 'none'
            })
            return
        }

        const productId = this.data.product && (this.data.product.id || this.data.product._id)
        if (!productId) {
            wx.showToast({ title: '商品信息异常', icon: 'none' })
            return
        }

        wx.showLoading({ title: '提交中...', mask: true })
        request.post(`/api/products/${productId}/signup`, { name, phone })
            .then(res => {
                if (res && res.code === 0) {
                    wx.showModal({
                        title: '报名成功',
                        content: '我们已收到您的报名信息，稍后会有工作人员与您联系。',
                        showCancel: false,
                        success: () => wx.navigateBack()
                    })
                } else {
                    wx.showToast({ title: (res && res.message) || '提交失败', icon: 'none' })
                }
            })
            .catch(err => {
                console.error('报名提交失败:', err)
                wx.showToast({ title: '提交失败，请稍后重试', icon: 'none' })
            })
            .finally(() => {
                wx.hideLoading()
            })
    },

})
