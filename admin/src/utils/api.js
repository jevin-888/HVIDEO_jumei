import api from './request'

/**
 * 部门管理相关API
 */
export const departmentApi = {
  // 获取部门列表
  getList(params) {
    return api.get('/admin/departments', { params })
  },

  // 添加部门
  add(data) {
    return api.post('/admin/departments', data)
  },

  // 更新部门
  update(id, data) {
    return api.put(`/admin/departments/${id}`, data)
  },

  // 删除部门
  delete(id) {
    return api.delete(`/admin/departments/${id}`)
  }
}

/**
 * 管理员管理相关API
 */
export const adminApi = {
  // 获取管理员列表
  getList(params) {
    return api.get('/admin/admins', { params })
  },

  // 添加管理员
  add(data) {
    return api.post('/admin/admins', data)
  },

  // 更新管理员
  update(id, data) {
    return api.put(`/admin/admins/${id}`, data)
  },

  // 删除管理员
  delete(id) {
    return api.delete(`/admin/admins/${id}`)
  }
}

/**
 * 角色管理相关API
 */
export const roleApi = {
  // 获取角色列表
  getList(params) {
    return api.get('/admin/roles', { params })
  },

  // 添加角色
  add(data) {
    return api.post('/admin/roles', data)
  },

  // 更新角色
  update(id, data) {
    return api.put(`/admin/roles/${id}`, data)
  },

  // 删除角色
  delete(id) {
    return api.delete(`/admin/roles/${id}`)
  }
}

/**
 * 操作日志相关API
 */
export const operationLogApi = {
  // 获取操作日志列表
  getList(params) {
    return api.get('/logs/operations', { params })
  }
}

/**
 * 登录日志相关API
 */
export const loginLogApi = {
  // 获取登录日志列表
  getList(params) {
    return api.get('/logs/login', { params })
  }
}

/**
 * 平台信息相关API
 */
export const platformApi = {
  // 获取平台信息
  getInfo() {
    return api.get('/admin/platform/info')
  },

  // 更新平台信息（后端：PUT /api/admin/platform/info）
  updateInfo(data) {
    return api.put('/admin/platform/info', data)
  },

  // 获取轮播图列表（后端：GET /api/admin/banners）
  getBanners(params) {
    return api.get('/admin/banners', { params })
  },

  // 新增轮播图
  addBanner(data) {
    return api.post('/admin/banners', data)
  },

  // 更新轮播图
  updateBanner(id, data) {
    return api.put(`/admin/banners/${id}`, data)
  },

  // 删除轮播图
  deleteBanner(id) {
    return api.delete(`/admin/banners/${id}`)
  }
}

/**
 * 会员管理相关API
 */
export const memberApi = {
  // 获取会员列表
  getList(params) {
    return api.get('/admin/members', { params })
  },

  // 获取会员详情
  getDetail(id) {
    return api.get(`/admin/members/${id}`)
  },

  // 更新会员信息
  update(id, data) {
    return api.put(`/admin/members/${id}`, data)
  },

  // 删除会员
  delete(id) {
    return api.delete(`/admin/members/${id}`)
  }
}

/**
 * 商家管理相关API（后端：/api/admin/merchants）
 */
export const merchantApi = {
  getList(params) {
    return api.get('/admin/merchants', { params })
  },

  // 添加商家
  add(data) {
    return api.post('/admin/merchants', data)
  },

  // 更新商家
  update(id, data) {
    return api.put(`/admin/merchants/${id}`, data)
  },

  // 删除商家
  delete(id) {
    return api.delete(`/admin/merchants/${id}`)
  }
}

/**
 * 活动管理相关API
 */
export const activityApi = {
  getList(params) {
    return api.get('/admin/activities', { params })
  },
  add(data) {
    return api.post('/admin/activities', data)
  },
  update(id, data) {
    return api.put(`/admin/activities/${id}`, data)
  },
  delete(id) {
    return api.delete(`/admin/activities/${id}`)
  },
  getSignups(params) {
    return api.get('/admin/activity-signups', { params })
  },
  // 更新报名记录
  updateSignup(id, data) {
    return api.put(`/admin/activity-signups/${id}`, data)
  },
  // 删除报名记录
  deleteSignup(id) {
    return api.delete(`/admin/activity-signups/${id}`)
  }
}

/**
 * 特价产品相关API
 */
export const specialProductApi = {
  // 获取特价产品列表
  getList(params) {
    return api.get('/special-products', { params })
  },

  // 添加特价产品
  add(data) {
    return api.post('/special-products', data)
  },

  // 更新特价产品
  update(id, data) {
    return api.put(`/special-products/${id}`, data)
  },

  // 删除特价产品
  delete(id) {
    return api.delete(`/special-products/${id}`)
  },

  // 获取报名列表
  getSignups(params) {
    return api.get('/special-signups', { params })
  },
  // 更新报名记录 (用于核销等状态变更)
  updateSignup(id, data) {
    return api.put(`/special-signups/${id}`, data)
  },
  // 删除报名记录
  deleteSignup(id) {
    return api.delete(`/special-signups/${id}`)
  }
}

/**
 * 系统配置相关API
 */
export const systemApi = {
  getConfig() {
    return api.get('/admin/config')
  },

  updateConfig(data) {
    return api.put('/admin/config', data)
  },

  getStats() {
    return api.get('/admin/stats')
  },

  getRecentOrders() {
    return api.get('/service-manage/orders', { params: { limit: 5 } })
  }
}

/**
 * 数据库管理相关API
 */
export const databaseApi = {
  // 获取备份列表
  getBackups() {
    return api.get('/admin/database/backups')
  },

  // 创建备份
  createBackup() {
    return api.post('/admin/database/backup')
  },

  // 还原备份
  restoreBackup(fileName) {
    return api.post('/admin/database/restore', { fileName })
  },

  // 删除备份
  deleteBackup(fileName) {
    return api.delete(`/admin/database/backups/${fileName}`)
  }
}

/**
 * 图片上传（管理端）
 */
export const uploadApi = {
  image(file) {
    const form = new FormData()
    form.append('file', file)
    return api.post('/upload/image', form, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  }
}

/**
 * 认证相关API
 */
export const authApi = {
  // 管理员登录
  login(data) {
    return api.post('/auth/admin/login', data)
  },

  // 获取当前用户信息
  getCurrent() {
    return api.get('/auth/admin/me')
  }
}

/**
 * 积分商品相关API
 */
export const pointProductApi = {
  // 获取积分商品列表
  getList(params) {
    return api.get('/points-manage/products', { params })
  },
  // 添加积分商品
  add(data) {
    return api.post('/points-manage/products', data)
  },
  // 更新积分商品
  update(id, data) {
    return api.put(`/points-manage/products/${id}`, data)
  },
  // 删除积分商品
  delete(id) {
    return api.delete(`/points-manage/products/${id}`)
  }
}

/**
 * 积分分类相关API
 */
export const pointCategoryApi = {
  getList(params) {
    return api.get('/points-manage/categories', { params })
  },
  add(data) {
    return api.post('/points-manage/categories', data)
  },
  update(id, data) {
    return api.put(`/points-manage/categories/${id}`, data)
  },
  delete(id) {
    return api.delete(`/points-manage/categories/${id}`)
  }
}

/**
 * 积分兑换记录API
 */
export const pointExchangeApi = {
  getList(params) {
    return api.get('/points-manage/exchange-records', { params })
  },
  verify(id) {
    return api.post(`/points-manage/exchange-records/${id}/verify`)
  }
}

/**
 * 积分记录/统计API
 */
export const pointRecordApi = {
  getList(params) {
    return api.get('/points-manage/point-records', { params })
  },
  getStatistics() {
    return api.get('/points-manage/statistics')
  },
  getTrend(days = 7) {
    return api.get('/points-manage/statistics/trend', { params: { days } })
  }
}

// 导出原始axios实例供特殊情况使用
export { api }
