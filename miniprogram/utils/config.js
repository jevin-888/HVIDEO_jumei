// 页面展示常量；积分规则从 /api/points/rules 读取。
const serviceOrderStatusText = {
  0: '待接单',
  1: '已接单',
  2: '维修中',
  3: '待付款',
  4: '订单已完结',
  5: '订单已完结',
  6: '已取消'
}

const exchangeStatusText = {
  0: '未核销',
  1: '已核销',
  2: '已取消'
}

const timeSlots = [
  '09:00-12:00',
  '12:00-14:00',
  '14:00-17:00',
  '17:00-19:00',
  '19:00-21:00'
]

module.exports = { serviceOrderStatusText, exchangeStatusText, timeSlots }
