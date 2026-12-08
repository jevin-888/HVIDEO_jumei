// 统一响应格式
const success = (data = null, message = '操作成功') => {
  return {
    code: 0,
    data,
    message
  }
}

const error = (message = '操作失败', code = -1) => {
  return {
    code,
    message
  }
}

// 分页响应
const pagination = (list, total, page = 1, limit = 10) => {
  return {
    code: 0,
    data: {
      list,
      total: Number(total),
      page: parseInt(page),
      limit: parseInt(limit),
      pages: Math.ceil(total / limit)
    },
    message: '操作成功'
  }
}

module.exports = {
  success,
  error,
  pagination
}
