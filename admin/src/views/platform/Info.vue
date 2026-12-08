<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <span>平台信息设置</span>
      </template>

      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="120px"
        class="form-max-w"
      >
        <el-form-item label="平台名称" prop="platformName">
          <el-input v-model="form.platformName" placeholder="请输入平台名称" />
        </el-form-item>
        <el-form-item label="Logo">
          <el-upload
            class="avatar-uploader"
            action="#"
            :show-file-list="false"
            :before-upload="beforeUpload"
          >
            <img v-if="form.logo" :src="form.logo" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        <el-form-item label="公司名称" prop="companyName">
          <el-input v-model="form.companyName" placeholder="请输入公司名称" />
        </el-form-item>
        <el-form-item label="客服电话" prop="servicePhone">
          <el-input v-model="form.servicePhone" placeholder="请输入客服电话" />
        </el-form-item>
        <el-form-item label="地址" prop="address">
          <el-input v-model="form.address" placeholder="请输入地址" />
        </el-form-item>
        <el-form-item label="地图选点">
          <el-button type="primary" @click="mapPickerVisible = true">地图选点</el-button>
          <div class="form-tip">点击地图、选择搜索结果或拖动标记，坐标会自动回填。确认后点击页面“保存”。</div>
        </el-form-item>
        <el-form-item label="经度" prop="longitude">
          <el-input v-model.trim="form.longitude" placeholder="请输入经度，范围 -180 至 180" />
        </el-form-item>
        <el-form-item label="纬度" prop="latitude">
          <el-input v-model.trim="form.latitude" placeholder="请输入纬度，范围 -90 至 90" />
          <div class="form-tip">用于小程序「打开位置」。请使用腾讯或高德地图的 GCJ-02 坐标，经纬度需同时填写。</div>
        </el-form-item>
        <el-form-item label="营业时间" prop="businessHours">
          <el-input v-model="form.businessHours" placeholder="例如：09:00-18:00" />
        </el-form-item>
        <el-form-item label="平台描述">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="请输入平台描述"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="loading">
            保存
          </el-button>
          <el-button @click="loadData">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
    <BaiduLocationPicker
      v-model="mapPickerVisible"
      :longitude="form.longitude"
      :latitude="form.latitude"
      :address="form.address"
      @select="applyMapLocation"
    />
  </div>
</template>

<script setup>
import { imageUpload } from '@/utils/upload'
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { platformApi } from '@/utils/api'
import BaiduLocationPicker from './BaiduLocationPicker.vue'

const formRef = ref()
const loading = ref(false)
const mapPickerVisible = ref(false)

const form = reactive({
  platformName: '',
  logo: '',
  companyName: '',
  description: '',
  servicePhone: '',
  address: '',
  latitude: '',
  longitude: '',
  businessHours: ''
})

const validateCoordinate = (rule, value, callback) => {
  const other = rule.field === 'longitude' ? form.latitude : form.longitude
  const limit = rule.field === 'longitude' ? 180 : 90
  if (value === '' && other === '') return callback()
  if (value === '' || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) || Math.abs(Number(value)) > limit) {
    return callback(new Error(`请输入 -${limit} 至 ${limit} 之间的有效${rule.field === 'longitude' ? '经度' : '纬度'}`))
  }
  callback()
}

const formRules = {
  platformName: [{ required: true, message: '请输入平台名称', trigger: 'blur' }],
  companyName: [{ required: true, message: '请输入公司名称', trigger: 'blur' }],
  longitude: [{ validator: validateCoordinate, trigger: 'blur' }],
  latitude: [{ validator: validateCoordinate, trigger: 'blur' }]
}

const applyMapLocation = ({ longitude, latitude }) => {
  form.longitude = longitude
  form.latitude = latitude
  formRef.value.clearValidate(['longitude', 'latitude'])
  ElMessage.success('地图坐标已自动回填，请核对后保存')
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await platformApi.getInfo()
    if (res.data) {
      const d = res.data
      form.platformName = d.name ?? d.platformName ?? ''
      form.companyName = d.companyName ?? d.name ?? ''
      form.servicePhone = d.phone ?? d.servicePhone ?? ''
      form.address = d.address ?? ''
      form.latitude = d.latitude != null ? String(d.latitude) : ''
      form.longitude = d.longitude != null ? String(d.longitude) : ''
      form.businessHours = d.businessHours ?? ''
      form.description = d.description ?? ''
      form.logo = d.logo ?? ''
    }
  } catch (error) {
    ElMessage.error(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const beforeUpload = imageUpload(form, 'logo')

const handleSubmit = async () => {
  await formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        await platformApi.updateInfo({
          name: form.platformName,
          platformName: form.platformName,
          companyName: form.companyName,
          phone: form.servicePhone,
          servicePhone: form.servicePhone,
          address: form.address,
          latitude: form.latitude,
          longitude: form.longitude,
          businessHours: form.businessHours,
          description: form.description,
          logo: form.logo
        })
        ElMessage.success('保存成功')
      } catch (error) {
        ElMessage.error(error.message || '保存失败')
      } finally {
        loading.value = false
      }
    }
  })
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
.form-max-w {
  :deep(.el-textarea__inner) {
    resize: none;
  }
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
}
.avatar-uploader {
  :deep(.el-upload) {
    border: 1px dashed #d9d9d9;
    border-radius: 6px;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: all 0.3s;

    &:hover {
      border-color: #409eff;
    }
  }

  .avatar-uploader-icon {
    font-size: 28px;
    color: #8c939d;
    width: 178px;
    height: 178px;
    line-height: 178px;
    text-align: center;
  }

  .avatar {
    width: 178px;
    height: 178px;
    display: block;
  }
}
</style>
