/**
 * 前后端字段统一：从接口 res 和列表项 item 中安全取 list/data、图片、ID 等，
 * 兼容后端可能返回的多种键名（如 imgUrl/imgurl、coverImage/coverimage、_id/id）。
 */

const { fullUrl } = require('./request.js')

/**
 * 从接口响应中取列表（兼容 { data: [] } 与 { data: { list: [] } }）
 * @param {object} res 接口返回的 res（已 resolve 的 data 整体）
 * @returns {array}
 */
function getList(res) {
  if (!res || typeof res !== 'object') return []
  
  // 检查常见的列表格式
  if (Array.isArray(res.data)) return res.data
  if (res.data && Array.isArray(res.data.list)) return res.data.list
  
  
  return []
}

/**
 * 从接口响应中取单条数据
 * @param {object} res
 * @returns {object}
 */
function getData(res) {
  if (!res || typeof res !== 'object') return null
  return res.data != null ? res.data : null
}

/**
 * 从列表项取图片 URL（兼容 imgUrl、coverImage、image 及小写变体）
 * @param {object} item
 * @returns {string} 已通过 fullUrl 处理的完整 URL，无则返回 ''
 */
function getItemImage(item) {
  if (!item || typeof item !== 'object') return ''
  const url = item.imgUrl || item.imgurl || item.coverImage || item.coverimage || item.image || item.logo || ''
  return fullUrl(url)
}

/**
 * 从列表项取主键 ID（兼容 _id、id）
 * @param {object} item
 * @returns {string|number|null}
 */
function getItemId(item) {
  if (!item || typeof item !== 'object') return null
  return item._id != null ? item._id : (item.id != null ? item.id : null)
}

/**
 * 从列表项取名称（兼容 name、title）
 * @param {object} item
 * @returns {string}
 */
function getItemName(item) {
  if (!item || typeof item !== 'object') return ''
  return item.name || item.title || ''
}

module.exports = {
  getList,
  getData,
  getItemImage,
  getItemId,
  getItemName
}

const getFirstServiceImage = (s) => {
          if (s.firstImage && String(s.firstImage).trim()) return String(s.firstImage).trim()
          const raw = s.images ?? s.Images
          if (Array.isArray(raw) && raw.length > 0) {
            const first = raw[0]
            return typeof first === 'string' ? first : (first && (first.url || first.path || first.src)) || ''
          }
          if (typeof raw === 'string' && raw) {
            try {
              const arr = JSON.parse(raw)
              if (Array.isArray(arr) && arr.length > 0) {
                const first = arr[0]
                return typeof first === 'string' ? first : (first && (first.url || first.path || first.src)) || ''
              }
            } catch (e) {}
          }
          return s.image || s.coverImage || s.imgUrl || ''
        }
module.exports.getFirstServiceImage = getFirstServiceImage
