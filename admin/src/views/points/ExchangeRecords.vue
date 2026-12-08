<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <span>兑换记录管理</span>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="昵称、手机号或会员编号" clearable style="width: 250px" />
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
        <el-table-column prop="userName" label="会员昵称" width="120" />
        <el-table-column prop="memberCode" label="会员编号" width="150">
          <template #default="{ row }">
            {{ row.memberCode || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="verifyCode" label="核销码" width="150">
          <template #default="{ row }">
            <el-tag v-if="row.verifyCode" size="small">{{ row.verifyCode }}</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="userPhone" label="手机号" width="120" />
        <el-table-column prop="productName" label="兑换商品" />
        <el-table-column prop="points" label="消耗积分" width="100">
          <template #default="{ row }">
            {{ row.points }}积分
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="兑换时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 0" type="primary" link @click="handleVerify(row)">
              核销
            </el-button>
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
import { pointExchangeApi } from '@/utils/api'

const loading = ref(false)
let autoRefreshTimer = null

const searchForm = reactive({
  keyword: ''
})
const filterStatus = ref('')
const statusOptions = [
  { label: '请选择', value: '' },
  { label: '未核销', value: '0' },
  { label: '已核销', value: '1' },
  { label: '已取消', value: '2' }
]

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const tableData = ref([])

const formatDate = (date) => {
  return date ? dayjs(date).format('YYYY-MM-DD HH:mm:ss') : ''
}

const getStatusText = (status) => {
  const statusMap = {
    0: '未核销',
    1: '已核销',
    2: '已取消'
  }
  return statusMap[status] || '未知'
}

const getStatusType = (status) => {
  const typeMap = {
    0: 'warning',
    1: 'success',
    2: 'danger'
  }
  return typeMap[status] || ''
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
    const res = await pointExchangeApi.getList(params)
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

const handleVerify = async (row) => {
  try {
    await ElMessageBox.confirm('确定要核销该兑换记录吗？', '提示', { type: 'warning' })
    await pointExchangeApi.verify(row._id)
    ElMessage.success('核销成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '核销失败')
    }
  }
}

onMounted(() => {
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
</style>
