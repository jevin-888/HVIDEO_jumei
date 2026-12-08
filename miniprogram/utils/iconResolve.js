/**
 * 小程序端图标解析：将后台配置的图标（Element Plus 名 / URL / emoji）转为可显示内容
 * 后台管理使用 Element Plus 图标名（如 House、Setting），小程序无法渲染，需映射为 emoji
 */
const { fullUrl } = require('./request.js')

// Element Plus 图标名 -> emoji 映射（与后台 Categories.vue cssIconLibrary 一致）
const ELEMENT_ICON_TO_EMOJI = {
  Tools: '🔧',
  Brush: '🧹',
  House: '🏠',
  Van: '🚐',
  Camera: '📷',
  Headset: '🎧',
  VideoCamera: '🎬',
  Picture: '🖼️',
  Document: '📄',
  Setting: '⚙️',
  User: '👤',
  Phone: '📞',
  Message: '✉️',
  Position: '📍',
  Clock: '🕐',
  Calendar: '📅'
}

const DEFAULT_EMOJI = '🔧'

/**
 * 解析图标，返回 { emoji, iconUrl }
 * @param {string} iconVal 后台存储的图标值（URL / Element Plus 名 / emoji）
 * @returns {{ emoji: string, iconUrl: string }}
 */
function resolveIcon(iconVal) {
  const emoji = resolveEmoji(iconVal)
  const v = (iconVal && String(iconVal).trim()) || ''
  const isImageUrl = v.startsWith('http') || v.startsWith('/')
  const iconUrl = isImageUrl ? fullUrl(v) : ''
  return { emoji, iconUrl }
}

/**
 * 解析为 emoji 文本（用于纯文本展示，如首页服务网格）
 * @param {string} iconVal
 * @returns {string}
 */
function resolveEmoji(iconVal) {
  if (!iconVal || typeof iconVal !== 'string') return DEFAULT_EMOJI
  const v = iconVal.trim()
  if (!v) return DEFAULT_EMOJI
  if (v.startsWith('http') || v.startsWith('/')) return DEFAULT_EMOJI
  const mapped = ELEMENT_ICON_TO_EMOJI[v]
  if (mapped) return mapped
  if (v.length <= 2 || !/^[A-Za-z]+$/.test(v)) return v
  return DEFAULT_EMOJI
}

module.exports = { resolveIcon, resolveEmoji, DEFAULT_EMOJI }
