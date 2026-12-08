const { error } = require('../utils/response')

// 分页参数只接受十进制正整数；禁止数组、对象、截断浮点和旧参数别名。
module.exports = function apiContract(req, res, next) {
  if (req.query.pageSize !== undefined) {
    return res.status(400).json(error('分页参数请使用 limit', 400))
  }
  for (const key of ['page', 'limit']) {
    if (req.query[key] === undefined) continue
    const value = req.query[key]
    if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) ||
        !Number.isSafeInteger(Number(value)) ||
        Number(value) > (key === 'limit' ? 500 : 1000000)) {
      return res.status(400).json(error(`${key} 必须为 1 到 ${key === 'limit' ? 500 : 1000000} 的整数`, 400))
    }
    req.query[key] = Number(value)
  }
  if (req.method === 'POST' && req.body && req.body._id) {
    return res.status(400).json(error('更新请使用 PUT 并在路径中指定 ID', 400))
  }
  next()
}
