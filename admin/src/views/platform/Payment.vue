<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <span>收款设置</span>
      </template>

      <el-form label-width="120px" class="form-max-w">
        <el-form-item label="收款码">
          <el-upload
            class="avatar-uploader"
            action="#"
            :show-file-list="false"
            :before-upload="beforeUpload"
          >
            <img v-if="form.paymentQrCode" :src="fullUrl(form.paymentQrCode)" class="qr-preview" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
          <div class="form-tip">用于维修师傅完成作业选择扫码支付时展示给客户</div>
        </el-form-item>
        <el-form-item label="收款说明">
          <el-input v-model="form.paymentRemark" type="textarea" :rows="3" placeholder="例如：请客户扫码支付维修费用" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" @click="handleSubmit">保存</el-button>
          <el-button @click="loadData">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { systemApi, uploadApi } from '@/utils/api'

const loading = ref(false)
const form = reactive({
  paymentQrCode: '',
  paymentRemark: ''
})

const fullUrl = (url) => {
  if (!url) return ''
  if (url.startsWith('http')) return url
  return url
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await systemApi.getConfig()
    const config = res.data?.payment_config || {}
    form.paymentQrCode = config.paymentQrCode || ''
    form.paymentRemark = config.paymentRemark || ''
  } catch (e) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const beforeUpload = async (file) => {
  try {
    const res = await uploadApi.image(file)
    form.paymentQrCode = res.data?.url || res.data?.path || ''
    ElMessage.success('上传成功')
  } catch (e) {
    ElMessage.error(e?.message || '上传失败')
  }
  return false
}

const handleSubmit = async () => {
  loading.value = true
  try {
    await systemApi.updateConfig({
      payment_config: {
        paymentQrCode: form.paymentQrCode,
        paymentRemark: form.paymentRemark
      }
    })
    ElMessage.success('保存成功')
  } catch (e) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<style scoped>
.form-max-w {
  max-width: 720px;
}
.avatar-uploader {
  :deep(.el-upload) {
    border: 1px dashed var(--el-border-color);
    border-radius: 8px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: var(--el-transition-duration-fast);
  }
  :deep(.el-upload:hover) {
    border-color: var(--el-color-primary);
  }
}
.avatar-uploader-icon {
  width: 180px;
  height: 180px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 36px;
  color: #8c939d;
}
.qr-preview {
  width: 180px;
  height: 180px;
  object-fit: contain;
  display: block;
}
.form-tip {
  margin-top: 8px;
  color: #909399;
  font-size: 12px;
}
</style>
