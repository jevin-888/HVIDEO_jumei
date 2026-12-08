<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <span>会员列表</span>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="请输入用户昵称、手机号或编号" clearable style="width: 250px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="avatarUrl" label="头像" width="80">
          <template #default="{ row }">
            <el-avatar :src="row.avatarUrl" :size="50" />
          </template>
        </el-table-column>
        <el-table-column prop="nickname" label="昵称" width="200" show-overflow-tooltip />
        <el-table-column prop="memberCode" label="会员编号" width="180" />
        <el-table-column prop="phone" label="手机号" width="150" />
        <el-table-column prop="points" label="积分" width="100" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'">
              {{ row.status ? '正常' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="isVerifier" label="核销员" width="100">
          <template #default="{ row }">
            <el-tag :type="row.isVerifier ? 'primary' : 'info'">
              {{ row.isVerifier ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="info" link @click="handleDetail(row)">详情</el-button>
            <el-button 
              v-if="row.status" 
              type="warning" 
              link 
              @click="handleToggleStatus(row, 0)">
              停用
            </el-button>
            <el-button 
              v-else 
              type="success" 
              link 
              @click="handleToggleStatus(row, 1)">
              启用
            </el-button>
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

    <!-- 编辑弹窗 -->
    <el-dialog
      v-model="editVisible"
      title="编辑会员信息"
      width="500px"
      append-to-body
    >
      <el-form :model="editForm" label-width="80px">
        <el-form-item label="核销权限">
          <el-switch v-model="editForm.isVerifier" active-text="设置为核销员" inactive-text="普通会员" />
          <div style="font-size: 12px; color: #999; margin-top: 5px;">开启后该会员可在小程序端扫码核销活动和产品</div>
        </el-form-item>
        <el-form-item label="昵称">
          <el-input v-model="editForm.nickname" placeholder="请输入昵称" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="editForm.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="editForm.status">
            <el-radio :label="1">正常</el-radio>
            <el-radio :label="0">停用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitEdit">确定</el-button>
      </template>
    </el-dialog>

    <!-- 详情抽屉 -->
    <el-drawer
      v-model="detailVisible"
      title="会员详情"
      size="600px"
      destroy-on-close
    >
      <div v-if="currentRow" class="detail-container">
        <div class="user-info-card">
          <el-avatar :src="currentRow.avatarUrl" :size="64" />
          <div class="info-text">
            <h3>{{ currentRow.nickname }}</h3>
            <p>编号: {{ currentRow.memberCode || '-' }}</p>
            <p>手机: {{ currentRow.phone || '-' }}</p>
            <p>当前积分: <span class="points">{{ currentRow.points }}</span></p>
          </div>
        </div>

        <el-divider content-position="left">积分变动记录</el-divider>
        
        <el-table :data="pointLogs" v-loading="loadingLogs" size="small" border>
          <el-table-column prop="reason" label="原因" />
          <el-table-column prop="change" label="变动" width="100">
            <template #default="{ row }">
              <span :class="row.type === 'add' ? 'text-success' : 'text-danger'">
                {{ row.type === 'add' ? '+' : '-' }}{{ row.points }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="时间" width="160">
            <template #default="{ row }">
              {{ formatDate(row.createTime) }}
            </template>
          </el-table-column>
        </el-table>

        <div class="drawer-pagination">
          <el-pagination
            v-model:current-page="logPagination.page"
            :page-size="logPagination.limit"
            :total="logPagination.total"
            layout="prev, pager, next"
            small
            @current-change="loadPointLogs"
          />
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { memberApi, pointRecordApi } from '@/utils/api'
import dayjs from 'dayjs'

const loading = ref(false)
const submitting = ref(false)

const searchForm = reactive({
  keyword: ''
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const tableData = ref([])

// 编辑相关
const editVisible = ref(false)
const editForm = reactive({
  _id: '',
  nickname: '',
  phone: '',
  status: 1,
  isVerifier: false
})

// 详情相关
const detailVisible = ref(false)
const currentRow = ref(null)
const pointLogs = ref([])
const loadingLogs = ref(false)
const logPagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const loadData = async () => {
  loading.value = true
  try {
    const params = { page: pagination.page, limit: pagination.limit, keyword: searchForm.keyword || undefined }
    const res = await memberApi.getList(params)
    const data = res.data || {}
    tableData.value = Array.isArray(data.list) ? data.list : []
    pagination.total = Number(data.total) || 0
  } catch (error) {
    ElMessage.error(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchForm.keyword = ''
  pagination.page = 1
  loadData()
}

// 打开编辑
const handleEdit = (row) => {
  editForm._id = row._id
  editForm.nickname = row.nickname
  editForm.phone = row.phone
  editForm.status = row.status
  editForm.isVerifier = !!row.isVerifier
  editVisible.value = true
}

// 提交编辑
const submitEdit = async () => {
  if (!editForm.nickname) return ElMessage.warning('请输入昵称')
  if (!/^1[3-9]\d{9}$/.test(String(editForm.phone || '').trim())) {
    return ElMessage.warning('请输入正确的手机号')
  }
  submitting.value = true
  try {
    await memberApi.update(editForm._id, {
      nickname: editForm.nickname,
      phone: String(editForm.phone || '').trim(),
      status: editForm.status,
      isVerifier: editForm.isVerifier
    })
    ElMessage.success('更新成功')
    editVisible.value = false
    loadData()
  } catch (error) {
    ElMessage.error(error.message || '更新失败')
  } finally {
    submitting.value = false
  }
}

// 查看详情
const handleDetail = (row) => {
  currentRow.value = row
  detailVisible.value = true
  logPagination.page = 1
  loadPointLogs()
}

// 加载积分记录
const loadPointLogs = async () => {
  if (!currentRow.value) return
  loadingLogs.value = true
  try {
    const res = await pointRecordApi.getList({
      page: logPagination.page,
      limit: logPagination.limit,
      userId: currentRow.value._id
    })
    pointLogs.value = res.data.list || []
    logPagination.total = res.data.total || 0
  } catch (error) {
    ElMessage.error('加载积分记录失败')
  } finally {
    loadingLogs.value = false
  }
}

const formatDate = (val) => {
  return val ? dayjs(val).format('YYYY-MM-DD HH:mm:ss') : '-'
}

const handleToggleStatus = async (row, status) => {
  const action = status === 1 ? '启用' : '停用'
  try {
    await ElMessageBox.confirm(`确定要${action}该会员吗？`, '提示', { type: 'warning' })
    await memberApi.update(row._id, { status })
    ElMessage.success(`${action}成功`)
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || `${action}失败`)
    }
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该会员吗？此操作不可恢复！', '警告', { type: 'error' })
    await memberApi.delete(row._id)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '删除失败')
    }
  }
}

onMounted(() => {
  loadData()
})
</script>

<style lang="scss" scoped>
.search-form {
  margin-bottom: 20px;
}

.user-info-card {
  display: flex;
  align-items: center;
  gap: 20px;
  background: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;

  .info-text {
    h3 {
      margin: 0 0 10px 0;
      color: #333;
    }
    p {
      margin: 5px 0;
      font-size: 14px;
      color: #666;
    }
    .points {
      color: #f56c6c;
      font-weight: bold;
      font-size: 18px;
    }
  }
}

.text-success { color: #67c23a; }
.text-danger { color: #f56c6c; }

.drawer-pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
}
</style>
