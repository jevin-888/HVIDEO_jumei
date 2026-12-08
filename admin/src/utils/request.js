import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/store/user'

// 所有后台 API 共用同一个认证、响应与错误处理入口。
const request = axios.create({ baseURL: '/api', timeout: 30000 })

request.interceptors.request.use(config => {
  const { token } = useUserStore()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

function rejectRequest(error) {
  const body = error.response?.data
  if (error.response?.status === 401 || body?.code === 401) useUserStore().logout()
  // 403 是权限不足，不清除有效的登录态。
  ElMessage.error(body?.message || error.message || '网络错误')
  return Promise.reject(error)
}

request.interceptors.response.use(response => {
  const body = response.data
  if (!body || body.code !== 0) {
    const error = new Error(body?.message || '接口响应格式错误')
    error.response = response
    return rejectRequest(error)
  }
  return body
}, rejectRequest)

export default request
