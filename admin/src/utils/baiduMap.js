let loadingMap

export function loadBaiduMap() {
  if (window.BMap) return Promise.resolve(window.BMap)
  if (loadingMap) return loadingMap
  const key = import.meta.env.VITE_BAIDU_MAP_AK?.trim()
  if (!key) return Promise.reject(new Error('地图服务尚未配置，请联系管理员配置百度地图浏览器端 AK'))

  loadingMap = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    const callback = '__jumeiBaiduMapReady'
    const finish = (error) => {
      clearTimeout(timer)
      delete window[callback]
      script.onerror = null
      if (error) {
        script.remove()
        loadingMap = undefined
        reject(error)
      } else {
        resolve(window.BMap)
      }
    }
    const timer = setTimeout(() => finish(new Error('地图加载超时，请检查网络和地图授权域名后重试')), 15000)
    window[callback] = () => finish(window.BMap ? null : new Error('地图服务加载失败'))
    script.onerror = () => finish(new Error('地图服务加载失败，请检查网络后重试'))
    script.src = `https://api.map.baidu.com/api?v=3.0&ak=${encodeURIComponent(key)}&callback=${callback}`
    script.async = true
    document.head.appendChild(script)
  })
  return loadingMap
}

// 百度地图使用 BD-09，微信导航使用 GCJ-02；仅在地图边界转换。
export function baiduToGcj02(longitude, latitude) {
  const x = longitude - 0.0065
  const y = latitude - 0.006
  const xPi = Math.PI * 3000 / 180
  const radius = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * xPi)
  const angle = Math.atan2(y, x) - 0.000003 * Math.cos(x * xPi)
  return { longitude: radius * Math.cos(angle), latitude: radius * Math.sin(angle) }
}

export function gcj02ToBaidu(longitude, latitude) {
  const xPi = Math.PI * 3000 / 180
  const radius = Math.sqrt(longitude * longitude + latitude * latitude) + 0.00002 * Math.sin(latitude * xPi)
  const angle = Math.atan2(latitude, longitude) + 0.000003 * Math.cos(longitude * xPi)
  return { longitude: radius * Math.cos(angle) + 0.0065, latitude: radius * Math.sin(angle) + 0.006 }
}
