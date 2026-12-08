import request from '@/utils/request'

// 获取服务分类列表
export function getServiceCategories(params) {
    return request({
        url: '/service-manage/categories',
        method: 'get',
        params
    })
}

// 保存服务分类 (新增或更新)
export function saveServiceCategory(data) {
    const { _id, ...payload } = data
    return _id
        ? request.put(`/service-manage/categories/${_id}`, payload)
        : request.post('/service-manage/categories', payload)
}

// 删除服务分类
export function deleteServiceCategory(data) {
    return request({
        url: `/service-manage/categories/${data._id}`,
        method: 'delete'
    })
}

// 获取服务列表
export function getServices(params) {
    return request({
        url: '/service-manage/services',
        method: 'get',
        params
    })
}

// 保存服务 (新增或更新)
export function saveService(data) {
    const { _id, ...payload } = data
    return _id
        ? request.put(`/service-manage/services/${_id}`, payload)
        : request.post('/service-manage/services', payload)
}

// 删除服务
export function deleteService(data) {
    return request({
        url: `/service-manage/services/${data._id}`,
        method: 'delete'
    })
}

// 获取服务订单列表
export function getServiceOrders(params) {
    return request({
        url: '/service-manage/orders',
        method: 'get',
        params
    })
}

// 更新服务订单（状态等）
export function updateServiceOrder(id, data) {
    return request({
        url: `/service-manage/orders/${id}`,
        method: 'put',
        data
    })
}

// 获取服务评价列表
export function getServiceReviews(params) {
    return request({
        url: '/service-manage/reviews',
        method: 'get',
        params
    })
}

// 删除服务评价
export function deleteServiceReview(data) {
    return request({
        url: `/service-manage/reviews/${data._id}`,
        method: 'delete'
    })
}

// 保存积分规则
export function savePointRules(data) {
    return request({
        url: '/points-manage/rules',
        method: 'put',
        data
    })
}

// 获取积分规则
export function getPointRules() {
    return request({
        url: '/points/rules',
        method: 'get'
    })
}
