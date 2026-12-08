<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>特惠活动管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增活动
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="请输入活动标题" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <select v-model="filterStatus" class="filter-native-select">
            <option v-for="opt in statusOptions" :key="opt.value || 'ph'" :value="opt.value">{{ opt.label }}</option>
          </select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="coverImage" label="封面" width="120">
          <template #default="{ row }">
            <el-image
              v-if="row.coverImage"
              :src="row.coverImage"
              style="width: 100px; height: 60px"
              fit="cover"
              :preview-src-list="[row.coverImage]"
            >
              <template #error>
                <span style="color:#999">加载失败</span>
              </template>
            </el-image>
            <span v-else style="color:#999">无图片</span>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="活动标题" min-width="160" />
        <el-table-column prop="location" label="地点" width="150" />
        <el-table-column label="活动时间" width="200">
          <template #default="{ row }">
            <div v-if="row.startTime" style="font-size:12px">
              {{ formatDate(row.startTime) }}
            </div>
            <div v-if="row.endTime" style="font-size:12px; color:#999">
              ~ {{ formatDate(row.endTime) }}
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'info'">
              {{ row.status ? '已发布' : '草稿' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="报名限额" width="100">
          <template #default="{ row }">
            {{ row.isSignupRequired ? (row.maxSignup || '不计上限') : '无需报名' }}
          </template>
        </el-table-column>
        <el-table-column prop="signupCount" label="已报名" width="100">
          <template #default="{ row }">
            <el-tag type="info">{{ row.signupCount || 0 }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="报名顾客信息" width="130" align="center">
          <template #default="{ row }">
            <el-button
              type="primary"
              link
              :disabled="!row.signupCount"
              @click="handleViewSignups(row)"
            >
              查看明细
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.limit"
        :total="pagination.total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadData"
        @current-change="loadData"
        class="pagination-wrap"
      />
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="700px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="活动标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入活动标题" />
        </el-form-item>
        <el-form-item label="封面图片" prop="coverImage">
          <el-upload
            class="avatar-uploader"
            action="#"
            :show-file-list="false"
            :before-upload="beforeUpload"
          >
            <img v-if="form.coverImage" :src="form.coverImage" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        <el-form-item label="活动地点">
          <el-input v-model="form.location" placeholder="请输入活动地点" />
        </el-form-item>
        <el-form-item label="开始时间">
          <el-date-picker
            v-model="form.startTime"
            type="datetime"
            placeholder="选择开始时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="结束时间">
          <el-date-picker
            v-model="form.endTime"
            type="datetime"
            placeholder="选择结束时间"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="活动详情">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="6"
            placeholder="请输入活动详细内容"
          />
        </el-form-item>
        <el-form-item label="报名人数上限">
          <el-input-number v-model="form.maxSignup" :min="0" />
          <div class="tip-text">设置为 0 表示不限制人数</div>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio :label="1">已发布</el-radio>
            <el-radio :label="0">草稿</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="signupDialogVisible"
      :title="signupDialogTitle"
      width="620px"
    >
      <el-table :data="signupDetails" v-loading="signupDetailsLoading" border>
        <el-table-column prop="name" label="顾客姓名" min-width="120">
          <template #default="{ row }">{{ row.name || '-' }}</template>
        </el-table-column>
        <el-table-column prop="phone" label="电话" min-width="140">
          <template #default="{ row }">{{ row.phone || '-' }}</template>
        </el-table-column>
        <el-table-column prop="createTime" label="报名时间" width="170">
          <template #default="{ row }">{{ formatDate(row.createTime) }}</template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { imageUpload } from '@/utils/upload'
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { activityApi } from '@/utils/api'

const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('新增活动')
const formRef = ref()
const signupDialogVisible = ref(false)
const signupDialogTitle = ref('报名顾客信息')
const signupDetailsLoading = ref(false)
const signupDetails = ref([])

const searchForm = reactive({
  keyword: ''
})
const filterStatus = ref('')
const statusOptions = [
  { label: '请选择', value: '' },
  { label: '已发布', value: '1' },
  { label: '草稿', value: '0' }
]

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const tableData = ref([])

const form = reactive({
  _id: '',
  title: '',
  coverImage: '',
  location: '',
  startTime: '',
  endTime: '',
  content: '',
  isSignupRequired: 0,
  maxSignup: 0,
  status: 1
})

const formRules = {
  title: [{ required: true, message: '请输入活动标题', trigger: 'blur' }]
}

const formatDate = (str) => {
  if (!str) return ''
  const d = new Date(str)
  return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const loadData = async () => {
  loading.value = true
  try {
    const params = { page: pagination.page, limit: pagination.limit, keyword: searchForm.keyword }
    if (filterStatus.value !== '') params.status = Number(filterStatus.value)
    const res = await activityApi.getList(params)
    tableData.value = res.data.list || []
    pagination.total = res.data.total || 0
  } catch (error) {
    ElMessage.error(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchForm.keyword = ''
  filterStatus.value = ''
  pagination.page = 1
  loadData()
}

const beforeUpload = imageUpload(form, 'coverImage')

const handleAdd = () => {
  dialogTitle.value = '新增活动'
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑活动'
  form._id = row._id
  form.title = row.title ?? ''
  form.coverImage = row.coverImage ?? ''
  form.location = row.location ?? ''
  form.startTime = row.startTime ?? ''
  form.endTime = row.endTime ?? ''
  form.content = row.content ?? row.description ?? ''
  form.isSignupRequired = row.isSignupRequired ?? 0
  form.maxSignup = row.maxSignup ?? 0
  form.status = row.status ?? 1
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    const id = row._id ?? row.id
    if (!id) {
      ElMessage.error('无法获取活动ID')
      return
    }
    await ElMessageBox.confirm('确定要删除该活动吗？', '提示', { type: 'warning' })
    await activityApi.delete(id)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '删除失败')
    }
  }
}

const handleViewSignups = async (row) => {
  signupDialogTitle.value = `${row.title || '活动'} - 报名顾客信息`
  signupDialogVisible.value = true
  signupDetails.value = []
  signupDetailsLoading.value = true
  try {
    const res = await activityApi.getSignups({
      activityId: row._id,
      page: 1,
      limit: 500
    })
    signupDetails.value = res.data?.list || []
  } catch (error) {
    ElMessage.error(error.message || '报名明细加载失败')
  } finally {
    signupDetailsLoading.value = false
  }
}

const handleSubmit = async () => {
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (form._id) {
          await activityApi.update(form._id, form)
        } else {
          await activityApi.add(form)
        }
        ElMessage.success('操作成功')
        dialogVisible.value = false
        loadData()
      } catch (error) {
        ElMessage.error(error.message || '操作失败')
      }
    }
  })
}

const resetForm = () => {
  Object.assign(form, {
    _id: '', title: '', coverImage: '', location: '',
    startTime: '', endTime: '', content: '',
    isSignupRequired: 1, maxSignup: 0, status: 1
  })
  formRef.value?.resetFields()
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
.page-container {
  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .search-form {
    margin-bottom: 20px;
  }
}

.pagination-wrap {
  margin-top: 20px;
  justify-content: flex-end;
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
    height: 100px;
    line-height: 100px;
    text-align: center;
  }

  .avatar {
    width: 178px;
    height: 100px;
    object-fit: cover;
    display: block;
  }
}

.tip-text {
  font-size: 12px;
  color: #999;
  margin-left: 10px;
  display: inline-block;
}
</style>
