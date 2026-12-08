<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <span>活动报名记录</span>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="请输入姓名或电话" clearable />
        </el-form-item>
        <el-form-item label="活动">
          <select v-model="searchForm.activityId" class="filter-native-select">
            <option value="">请选择活动</option>
            <option v-for="a in activityOptions" :key="a._id ?? a.id" :value="a._id ?? a.id">{{ a.title }}</option>
          </select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column label="报名顾客信息" min-width="210">
          <template #default="{ row }">
            <div class="signup-user-cell">
              <span class="signup-user-name">{{ row.name || '-' }}</span>
              <span class="signup-user-phone">{{ row.phone || '-' }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="activityTitle" label="活动名称" min-width="160" />
        <el-table-column prop="status" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)" size="small">{{ getStatusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="报名时间" width="180" align="center">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right" align="center">
          <template #default="{ row }">
            <el-button v-if="row.status === 0" size="small" type="success" @click="handleConfirm(row)">确认</el-button>
            <el-button v-if="row.status < 3" size="small" type="primary" @click="handleComplete(row)">核销</el-button>
            <el-button v-if="row.status === 0" size="small" type="warning" link @click="handleCancel(row)">取消</el-button>
            <el-button size="small" type="danger" link @click="handleDelete(row)">删除</el-button>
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
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import dayjs from 'dayjs'
import { activityApi } from '@/utils/api'

const loading = ref(false)
let autoRefreshTimer = null

const searchForm = reactive({
  keyword: '',
  activityId: ''
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const tableData = ref([])
const activityOptions = ref([])

const formatDate = (date) => {
  return date ? dayjs(date).format('YYYY-MM-DD HH:mm:ss') : ''
}

const getStatusText = (status) => {
  const map = { 0: '待确认', 1: '已确认', 2: '已取消', 3: '已核销' }
  return map[status] || '未知'
}

const getStatusType = (status) => {
  const map = { 0: 'warning', 1: 'success', 2: 'info', 3: 'primary' }
  return map[status] || ''
}

const handleConfirm = async (row) => {
  try {
    await activityApi.updateSignup(row._id, { status: 1 })
    ElMessage.success('已确认报名')
    loadData()
  } catch (err) {
    ElMessage.error('确认失败')
  }
}

const handleComplete = async (row) => {
  try {
    await activityApi.updateSignup(row._id, { status: 3 })
    ElMessage.success('核销成功')
    loadData()
  } catch (err) {
    ElMessage.error('核销失败')
  }
}

const handleCancel = async (row) => {
  try {
    await activityApi.updateSignup(row._id, { status: 2 })
    ElMessage.success('已取消报名')
    loadData()
  } catch (err) {
    ElMessage.error('取消失败')
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm('确定要删除该报名记录吗?', '警告', {
    type: 'warning'
  }).then(async () => {
    try {
      await activityApi.deleteSignup(row._id)
      ElMessage.success('删除成功')
      loadData()
    } catch (error) {}
  })
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await activityApi.getSignups({
      page: pagination.page,
      limit: pagination.limit,
      ...searchForm
    })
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
  searchForm.activityId = ''
  pagination.page = 1
  loadData()
}

onMounted(async () => {
  try {
    const res = await activityApi.getList({ limit: 500 })
    activityOptions.value = res.data?.list || (Array.isArray(res.data) ? res.data : [])
  } catch (_) {}
  loadData()
  
  // 启动自动刷新：每30秒刷新一次
  autoRefreshTimer = setInterval(() => {
    loadData()
  }, 30000)
})

// 组件卸载时清除定时器
onUnmounted(() => {
  if (autoRefreshTimer) {
    clearInterval(autoRefreshTimer)
  }
})
</script>

<style lang="scss" scoped>
.search-form {
  margin-bottom: 20px;
}

.signup-user-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  line-height: 1.35;
}

.signup-user-name {
  font-weight: 500;
  color: #303133;
}

.signup-user-phone {
  color: #606266;
  font-family: monospace;
}
</style>
