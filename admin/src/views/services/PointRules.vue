<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <span>积分规则配置</span>
      </template>

      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="150px"
        class="form-max-w-600"
      >
        <el-form-item label="每日签到积分" prop="signInPoints">
          <el-input-number v-model="form.signInPoints" :min="0" :max="1000000" :precision="0" />
        </el-form-item>
        <el-form-item label="分享活动积分" prop="sharePoints">
          <el-input-number v-model="form.sharePoints" :min="0" :max="1000000" :precision="0" />
        </el-form-item>
        <el-form-item label="邀请好友积分" prop="invitePoints">
          <el-input-number v-model="form.invitePoints" :min="0" :max="1000000" :precision="0" />
        </el-form-item>
        <el-form-item label="服务评价积分" prop="serviceReviewPoints">
          <el-input-number v-model="form.serviceReviewPoints" :min="0" :max="1000000" :precision="0" />
        </el-form-item>
        <el-form-item label="产品评价积分" prop="productReviewPoints">
          <el-input-number v-model="form.productReviewPoints" :min="0" :max="1000000" :precision="0" />
        </el-form-item>
        <el-form-item label="消费积分比例" prop="consumeRate">
          <el-input-number v-model="form.consumeRate" :min="0" :precision="2" />
          <span class="form-hint">1元 = {{ form.consumeRate }}积分</span>
        </el-form-item>
        <el-form-item label="积分有效期(天)" prop="validDays">
          <el-input-number v-model="form.validDays" :min="0" :max="1000000" :precision="0" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="loading">
            保存
          </el-button>
          <el-button @click="loadData">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getPointRules, savePointRules } from '@/api/service'

const loading = ref(false)
const formRef = ref()

const form = reactive({
  signInPoints: 1,
  sharePoints: 5,
  invitePoints: 20,
  serviceReviewPoints: 10,
  productReviewPoints: 10,
  consumeRate: 1,
  validDays: 365
})

const formRules = {
  signInPoints: [{ required: true, message: '请输入签到积分', trigger: 'blur' }],
  sharePoints: [{ required: true, message: '请输入分享积分', trigger: 'blur' }],
  invitePoints: [{ required: true, message: '请输入邀请积分', trigger: 'blur' }]
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getPointRules()
    if (res.data) {
      Object.assign(form, res.data)
    }
  } catch (error) {
    // 请求拦截器统一显示一次错误提示。
  } finally {
    loading.value = false
  }
}

const handleSubmit = async () => {
  if (loading.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      loading.value = true
      try {
        await savePointRules(form)
        ElMessage.success('保存成功')
        await loadData()
      } catch (error) {
        // 请求拦截器统一显示一次错误提示。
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
