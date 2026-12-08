import { ElMessage } from 'element-plus'
import { uploadApi } from './api'

// Element Plus 上传钩子：由业务页指定目标字段，错误由统一请求层提示。
export function imageUpload(form, field) {
  return async file => {
    try {
      const res = await uploadApi.image(file)
      form[field] = res.data.url
      ElMessage.success('上传成功')
    } catch (_) { /* 保留原图片，接口错误已提示 */ }
    return false
  }
}
