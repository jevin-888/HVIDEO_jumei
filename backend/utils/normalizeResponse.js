/**
 * 统一 API 响应字段：将数据库返回的 snake_case / 小写字段转为前端约定的 camelCase，
 * 保证小程序能稳定拿到 list、图片、ID 等字段。
 */

/**
 * 将 snake_case 键名转为 camelCase
 * @param {string} key
 * @returns {string}
 */
function toCamelKey(key) {
  if (typeof key !== 'string') return key
  return key.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
}

/**
 * 已知的「小写键 -> 前端 camelCase」映射（MySQL 等可能返回小写列名）
 */
const LOWER_TO_CAMEL = {
  _id: '_id',
  imgurl: 'imgUrl',
  coverimage: 'coverImage',
  createtime: 'createTime',
  updatetime: 'updateTime',
  starttime: 'startTime',
  endtime: 'endTime',
  viewcount: 'viewCount',
  businesshours: 'businessHours',
  categoryname: 'categoryName',
  categoryid: 'categoryId',
  merchantid: 'merchantId',
  productid: 'productId',
  userid: 'userId',
  serviceid: 'serviceId',
  originalprice: 'originalPrice',
  specialprice: 'specialPrice',
  isrecommended: 'isRecommended',
  exchangecount: 'exchangeCount',
  servicename: 'serviceName',
  serviceimage: 'serviceImage',
  serviceprice: 'servicePrice',
  orderno: 'orderNo',
  verifycode: 'verifyCode',
  paytime: 'payTime',
  usetime: 'useTime',
  productname: 'productName',
  productimage: 'productImage',
  contactname: 'contactName',
  contactphone: 'contactPhone',
  appointmenttime: 'appointmentTime',
  completetime: 'completeTime',
  finalprice: 'finalPrice',
  verifyopenid: 'verifyOpenid',
  verifytime: 'verifyTime'
}

function normalizeKey(key) {
  if (typeof key !== 'string') return key
  const lower = key.toLowerCase()
  if (LOWER_TO_CAMEL[lower]) return LOWER_TO_CAMEL[lower]
  return toCamelKey(key)
}

/**
 * 递归规范化对象的所有键名（只处理一层键，值若是对象不再递归，避免破坏 JSON 等）
 * @param {object} obj 数据库行或普通对象
 * @param {boolean} deep 是否递归子对象（默认 false，只规范顶层键）
 * @returns {object}
 */
function normalizeItem(obj, deep = false) {
  if (obj === null || obj === undefined) return obj
  if (Array.isArray(obj)) return obj.map(item => normalizeItem(item, deep))
  if (typeof obj !== 'object') return obj

  const out = {}
  for (const [key, value] of Object.entries(obj)) {
    const newKey = normalizeKey(key)
    let newVal = value
    if (deep && value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
      newVal = normalizeItem(value, true)
    }
    out[newKey] = newVal
  }
  return out
}

/**
 * 规范化列表：每项键名统一为 camelCase
 * @param {array} list
 * @returns {array}
 */
function normalizeList(list) {
  if (!Array.isArray(list)) return list
  return list.map(item => normalizeItem(item))
}

module.exports = {
  toCamelKey,
  normalizeKey,
  normalizeItem,
  normalizeList
}
