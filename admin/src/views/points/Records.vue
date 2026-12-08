<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <span>积分明细</span>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="昵称/手机号/编号" clearable />
        </el-form-item>
        <el-form-item label="类型">
          <select v-model="searchForm.type" class="filter-native-select">
            <option v-for="opt in typeOptions" :key="opt.value || 'ph'" :value="opt.value">{{ opt.label }}</option>
          </select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column label="用户" min-width="200">
          <template #default="{ row }">
            <div class="user-info-cell">
              <div class="user-name">{{ row.userName || '未知用户' }}</div>
              <div class="user-sub-info" v-if="row.userPhone || row.memberCode">
                <span class="user-phone">{{ row.userPhone }}</span>
                <span class="user-divider" v-if="row.userPhone && row.memberCode">|</span>
                <span class="user-code">{{ row.memberCode }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 'add' ? 'success' : 'danger'">
              {{ row.type === 'add' ? '增加' : '扣除' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="points" label="积分" width="100">
          <template #default="{ row }">
            <span :style="{ color: row.type === 'add' ? '#67c23a' : '#f56c6c' }">
              {{ row.type === 'add' ? '+' : '-' }}{{ row.points }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="原因" min-width="250" />
        <el-table-column label="小票" width="100">
          <template #default="{ row }">
            <img
              v-if="row.receipt_image"
              :src="getFullUrl(row.receipt_image)"
              style="width: 60px; height: 60px; object-fit: cover; cursor: pointer; border-radius: 4px"
              @click="showPreview(getFullUrl(row.receipt_image))"
            />
            <span v-else class="no-receipt">无</span>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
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

    <!-- 自定义图片预览弹窗 -->
    <div v-if="previewVisible" class="preview-overlay" @click="previewVisible = false">
      <div class="preview-content" @click.stop>
        <span class="preview-close" @click="previewVisible = false">&times;</span>
        <img :src="previewImageUrl" class="preview-image" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import { pointRecordApi } from '@/utils/api'

const loading = ref(false)
const previewVisible = ref(false)
const previewImageUrl = ref('')

const searchForm = reactive({
  keyword: '',
  type: ''
})
const typeOptions = [
  { label: '请选择', value: '' },
  { label: '增加', value: 'add' },
  { label: '扣除', value: 'subtract' }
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

const getFullUrl = (url) => {
  if (!url) return ''
  if (url.startsWith('http')) return url
  const base = import.meta.env.VITE_API_URL || window.location.origin
  return url.startsWith('/') ? base + url : base + '/' + url
}

const showPreview = (url) => {
  previewImageUrl.value = url
  previewVisible.value = true
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await pointRecordApi.getList({ page: pagination.page, limit: pagination.limit, ...searchForm })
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
  searchForm.type = ''
  pagination.page = 1
  loadData()
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
.search-form {
  margin-bottom: 20px;
}
.user-info-cell {
  .user-name {
    font-weight: bold;
    color: #303133;
  }
  .user-sub-info {
    font-size: 12px;
    color: #909399;
    margin-top: 4px;
    .user-divider {
      margin: 0 5px;
      color: #dcdfe6;
    }
  }
}
.no-receipt {
  color: #909399;
  font-size: 12px;
}

/* 自定义图片预览样式 */
.preview-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.preview-content {
  position: relative;
  max-width: 90%;
  max-height: 90%;
}

.preview-close {
  position: absolute;
  top: -40px;
  right: 0;
  color: white;
  font-size: 40px;
  cursor: pointer;
  line-height: 1;
}

.preview-close:hover {
  opacity: 0.8;
}

.preview-image {
  max-width: 100%;
  max-height: 85vh;
  display: block;
}
</style>
