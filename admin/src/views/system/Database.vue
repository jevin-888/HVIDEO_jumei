<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>数据库备份与还原</span>
          <el-button type="primary" :loading="backingUp" @click="handleBackup">
            <el-icon><Download /></el-icon>
            立即备份数据库
          </el-button>
        </div>
      </template>

      <el-alert
        title="安全提示"
        type="warning"
        description="数据库还原操作将覆盖当前所有数据且不可撤销，请在还原前确保已做好当前数据的备份。"
        show-icon
        :closable="false"
        style="margin-bottom: 20px"
      />

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="fileName" label="备份文件名" min-width="200" />
        <el-table-column prop="size" label="大小" width="120">
          <template #default="{ row }">
            {{ formatSize(row.size) }}
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="备份时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="success" link @click="handleRestore(row)">还原</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import { databaseApi } from '@/utils/api'

const loading = ref(false)
const backingUp = ref(false)
const tableData = ref([])

const formatSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatDate = (date) => {
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await databaseApi.getBackups()
    tableData.value = res.data || []
  } catch (error) {
    ElMessage.error('获取备份列表失败')
  } finally {
    loading.value = false
  }
}

const handleBackup = async () => {
  backingUp.value = true
  try {
    await databaseApi.createBackup()
    ElMessage.success('备份成功')
    loadData()
  } catch (error) {
    ElMessage.error(error.message || '备份失败')
  } finally {
    backingUp.value = false
  }
}

const handleRestore = (row) => {
  ElMessageBox.confirm(
    `确定要还原备份 [${row.fileName}] 吗？这可能会导致当前数据丢失！`,
    '极其重要提示',
    {
      confirmButtonText: '确定还原',
      cancelButtonText: '取消',
      type: 'warning',
      confirmButtonClass: 'el-button--danger'
    }
  ).then(async () => {
    loading.value = true
    try {
      await databaseApi.restoreBackup(row.fileName)
      ElMessage({
        message: '数据库还原成功',
        type: 'success',
        duration: 5000
      })
      // 还原后可能需要重新登录或刷新页面，因为用户数据等可能已变
      setTimeout(() => {
        window.location.reload()
      }, 2000)
    } catch (error) {
      ElMessage.error(error.message || '还原失败')
    } finally {
      loading.value = false
    }
  }).catch(() => {})
}

const handleDelete = (row) => {
  ElMessageBox.confirm('确定要删除该备份文件吗？', '提示', {
    type: 'warning'
  }).then(async () => {
    try {
      await databaseApi.deleteBackup(row.fileName)
      ElMessage.success('删除成功')
      loadData()
    } catch (error) {}
  }).catch(() => {})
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
}
</style>
