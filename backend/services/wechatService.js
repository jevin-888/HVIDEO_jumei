const axios = require('axios')

let cachedToken = null
let tokenExpiry = 0

/**
 * 获取微信 Access Token
 */
async function getAccessToken() {
  const appId = process.env.WX_APPID
  const secret = process.env.WX_SECRET
  
  if (!appId || !secret) {
    throw new Error('微信小程序参数未配置')
  }

  // 检查缓存
  if (cachedToken && Date.now() < tokenExpiry) {
    return cachedToken
  }

  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appId}&secret=${secret}`
  const res = await axios.get(url)
  
  if (res.data.errcode) {
    throw new Error('获取微信Token失败: ' + (res.data.errmsg || '未知错误'))
  }

  cachedToken = res.data.access_token
  // 提前 5 分钟过期以保证安全
  tokenExpiry = Date.now() + (res.data.expires_in - 300) * 1000
  
  return cachedToken
}

/**
 * 生成小程序码 (GetUnlimitedQRCode)
 * @param {string} scene 场景值，最大 32 个字符 (例如邀请码)
 * @param {string} page 页面路径 (例如 pages/login/login)
 */
async function getMiniProgramCode(scene, page = 'pages/login/login') {
  try {
    const token = await getAccessToken()
    const url = `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${token}`
    
    const res = await axios.post(url, {
      scene,
      page,
      width: 430,
      check_path: false, // 如果页面还没发布，设为 false
      env_version: 'release' // 可以是 release, trial, develop
    }, {
      responseType: 'arraybuffer'
    })

    // 检查是否返回了 JSON 错误 (通常是 Buffer)
    if (res.headers['content-type'].includes('application/json')) {
      const data = JSON.parse(Buffer.from(res.data).toString())
      if (data.errcode) {
        throw new Error(`生成小程序码失败: ${data.errmsg}`)
      }
    }

    return res.data // 返回 Buffer
  } catch (err) {
    console.error('[wechatService] getMiniProgramCode error:', err.message)
    throw err
  }
}

/**
 * 生成小程序 URL Scheme
 * @param {string} query 参数 (例如 inviteCode=XYZ)
 * @param {string} path 页面路径 (例如 pages/login/login)
 */
async function generateURLScheme(query, path = 'pages/login/login') {
  try {
    const token = await getAccessToken()
    const url = `https://api.weixin.qq.com/wxa/generatescheme?access_token=${token}`
    
    const res = await axios.post(url, {
      jump_wxa: {
        path,
        query,
        env_version: 'release'
      },
      is_expire: true,
      expire_type: 1,
      expire_interval: 30 // 有效期 30 天
    })

    if (res.data.errcode) {
      throw new Error(`生成 URL Scheme 失败: ${res.data.errmsg}`)
    }

    return res.data.openlink // 返回 weixin://dl/business/?t=...
  } catch (err) {
    console.error('[wechatService] generateURLScheme error:', err.message)
    throw err
  }
}

module.exports = {
  getAccessToken,
  getMiniProgramCode,
  generateURLScheme
}
