<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <span>服务订单管理</span>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="订单号">
          <el-input v-model="searchForm.orderNo" placeholder="请输入订单号" clearable />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="searchForm.phone" placeholder="请输入手机号" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <select v-model="filterStatus" class="filter-native-select">
            <option v-for="opt in orderStatusOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
          </select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="orderNo" label="订单号" />
        <el-table-column prop="contactName" label="联系人" width="120">
          <template #default="{ row }">
            {{ row.contactName || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="contactPhone" label="手机号" width="130">
          <template #default="{ row }">
            {{ row.contactPhone || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="userName" label="用户" />
        <el-table-column prop="serviceName" label="服务名称" />
        <el-table-column prop="price" label="价格" width="100">
          <template #default="{ row }">
            ¥{{ row.price }}
          </template>
        </el-table-column>
        <el-table-column prop="address" label="地址" min-width="200">
          <template #default="{ row }">
            {{ row.address || '-' }}
          </template>
        </el-table-column>
        <el-table-column label="维修师傅" width="180">
          <template #default="{ row }">
            <div v-if="row.repairmanName">
              {{ row.repairmanName }}
              <span v-if="row.repairmanSpecialty" style="color: #909399; font-size: 12px;">（{{ row.repairmanSpecialty }}）</span>
            </div>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.createTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleDetail(row)">详情</el-button>
            <template v-if="row.status === 0">
              <el-button type="primary" link @click="handleDispatch(row)">派单</el-button>
              <el-button type="danger" link @click="handleCancel(row)">取消</el-button>
            </template>
            <template v-else-if="row.status === 1">
              <el-button type="danger" link @click="handleCancel(row)">取消</el-button>
            </template>
            <template v-else-if="row.status === 2">
              <el-button type="primary" link @click="handleUpdate(row)">更新状态</el-button>
            </template>
            <template v-else-if="row.status === 3">
              <el-button type="success" link @click="handleComplete(row)">完成</el-button>
              <el-button type="danger" link @click="handleCancel(row)">取消</el-button>
            </template>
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

    <el-dialog v-model="detailVisible" title="订单详情" width="600px">
      <el-descriptions v-if="currentOrder" :column="1" border>
        <el-descriptions-item label="订单号">{{ currentOrder.orderNo }}</el-descriptions-item>
        <el-descriptions-item label="联系人">{{ currentOrder.contactName }}</el-descriptions-item>
        <el-descriptions-item label="电话">{{ currentOrder.contactPhone }}</el-descriptions-item>
        <el-descriptions-item label="地址">{{ currentOrder.address || '-' }}</el-descriptions-item>
        <el-descriptions-item label="服务">{{ currentOrder.serviceName }}</el-descriptions-item>
        <el-descriptions-item label="维修员">{{ currentOrder.repairmanName || '-' }}</el-descriptions-item>
        <el-descriptions-item label="维修员电话">{{ currentOrder.repairmanPhone || '-' }}</el-descriptions-item>
        <el-descriptions-item label="维修员工种">{{ currentOrder.repairmanSpecialty || '-' }}</el-descriptions-item>
        <el-descriptions-item label="金额">¥{{ currentOrder.amount ?? currentOrder.finalPrice }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ getStatusText(currentOrder.status) }}</el-descriptions-item>
        <el-descriptions-item label="预约时间">{{ formatDate(currentOrder.appointmentTime) }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ formatDate(currentOrder.createTime) }}</el-descriptions-item>
        <el-descriptions-item label="备注">{{ currentOrder.remark || '-' }}</el-descriptions-item>
        <el-descriptions-item label="客户问题照片">
          <div v-if="currentOrder.images?.length" class="order-photos">
            <el-image
              v-for="(image, index) in currentOrder.images"
              :key="index"
              :src="image"
              :preview-src-list="currentOrder.images"
              :initial-index="index"
              preview-teleported
              fit="cover"
            />
          </div>
          <span v-else>暂无照片</span>
        </el-descriptions-item>
        <el-descriptions-item label="维修照片存档">
          <div v-if="repairPhotos.length" class="order-photos">
            <div v-for="(photo, index) in repairPhotos" :key="photo.label" class="repair-photo">
              <el-image
                :src="photo.url"
                :preview-src-list="repairPhotos.map(item => item.url)"
                :initial-index="index"
                preview-teleported
                fit="cover"
              />
              <span>{{ photo.label }}</span>
            </div>
          </div>
          <span v-else>暂无照片</span>
        </el-descriptions-item>
        <el-descriptions-item label="评价评分">
          <el-rate v-if="currentOrder.rating" v-model="currentOrder.rating" disabled />
          <span v-else>-</span>
        </el-descriptions-item>
        <el-descriptions-item label="评价内容">{{ currentOrder.review || currentOrder.content || '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>

    <el-dialog v-model="statusVisible" :title="statusDialogTitle" width="400px">
      <el-form label-width="80px">
        <el-form-item label="状态" v-if="updateMode === 'status'">
          <el-select v-model="updateStatus" placeholder="请选择" class="full-width">
            <el-option
              v-for="opt in updateStatusOptions"
              :key="opt.value"
              :label="opt.label"
              :value="opt.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="维修师傅" v-if="updateMode === 'dispatch'">
          <el-select v-model="updateRepairmanId" placeholder="请选择维修员" class="full-width" clearable>
            <el-option
              v-for="rm in repairmenList"
              :key="rm._id"
              :label="rm.name + (rm.specialty ? ' - ' + rm.specialty : '') + ' (' + rm.phone + ')'"
              :value="rm._id"
            >
              <span>{{ rm.name }}</span>
              <span v-if="rm.specialty" style="color: #909399; font-size: 12px; margin-left: 8px;">{{ rm.specialty }}</span>
              <span style="color: #606266; font-size: 12px; float: right;">{{ rm.phone }}</span>
            </el-option>
          </el-select>
        </el-form-item>
        <el-form-item label="工种" v-if="updateMode === 'dispatch'">
          <el-input :model-value="selectedRepairmanSpecialty" disabled placeholder="选择维修师傅后自动显示工种" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="updateRemark" type="textarea" :rows="2" placeholder="选填" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="statusVisible = false">取消</el-button>
        <el-button type="primary" @click="submitStatusUpdate">{{ updateMode === 'dispatch' ? '确认派单' : '确定' }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import { getServiceOrders, updateServiceOrder } from '@/api/service'
import request from '@/utils/request'

const loading = ref(false)

const searchForm = reactive({
  orderNo: '',
  phone: ''
})
const filterStatus = ref('')
const orderStatusOptions = [
  { label: '请选择', value: '' },
  { label: '待接单', value: '0' },
  { label: '待维修', value: '1' },
  { label: '维修中', value: '2' },
  { label: '待付款', value: '3' },
  { label: '已完成', value: '5' },
  { label: '已取消', value: '6' }
]

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const tableData = ref([])
const detailVisible = ref(false)
const currentOrder = ref(null)
const repairPhotos = computed(() => [
  { label: '维修前', url: currentOrder.value?.repairBeforeImage },
  { label: '维修后', url: currentOrder.value?.repairAfterImage }
].filter(photo => photo.url))
const statusVisible = ref(false)
const updateStatus = ref(0)
const updateRemark = ref('')
const updateRepairmanId = ref(null)
const updateMode = ref('status')
const repairmenList = ref([])
let updatingOrderId = null
const statusDialogTitle = computed(() => updateMode.value === 'dispatch' ? '派单' : '更新订单状态')
const updateStatusOptions = computed(() => {
  if (!currentOrder.value) return []
  if (currentOrder.value.status === 2) {
    return [
      { label: '待付款', value: 3 },
      { label: '已取消', value: 6 }
    ]
  }
  if (currentOrder.value.status === 3) {
    return [
      { label: '已完成', value: 5 },
      { label: '已取消', value: 6 }
    ]
  }
  return []
})

const selectedRepairmanSpecialty = computed(() => {
  if (!updateRepairmanId.value) return ''
  const rm = repairmenList.value.find(r => r._id === updateRepairmanId.value)
  return rm?.specialty || ''
})

const formatDate = (date) => {
  return date ? dayjs(date).format('YYYY-MM-DD HH:mm:ss') : ''
}

const getStatusText = (status) => {
  const statusMap = {
    0: '待接单',
    1: '已接单',
    2: '维修中',
    3: '待付款',
    4: '待评价',
    5: '已完成',
    6: '已取消'
  }
  return statusMap[status] || '未知'
}

const getStatusType = (status) => {
  const typeMap = {
    0: 'info',
    1: 'warning',
    2: 'warning',
    3: 'warning',
    4: 'warning',
    5: 'success',
    6: 'danger'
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
    const params = { 
      page: pagination.page, 
      limit: pagination.limit, 
      orderNo: searchForm.orderNo,
      phone: searchForm.phone
    }
    if (filterStatus.value !== '') params.status = Number(filterStatus.value)
    const res = await getServiceOrders(params)
    tableData.value = res.data.list || []
    pagination.total = res.data.total || 0
  } catch (error) {
    ElMessage.error(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const fetchRepairmen = async () => {
  try {
    const res = await request.get('/repairmen/all')
    if (res.code === 0) {
      repairmenList.value = res.data || []
    } else {
      ElMessage.error('获取维修员列表失败')
    }
  } catch (e) {
    console.error('获取维修员失败', e)
    ElMessage.error('获取维修员列表失败：' + (e.message || '网络错误'))
  }
}

const resetSearch = () => {
  searchForm.orderNo = ''
  searchForm.phone = ''
  filterStatus.value = ''
  pagination.page = 1
  loadData()
}

const handleDetail = (row) => {
  currentOrder.value = row
  detailVisible.value = true
}

const handleUpdate = (row) => {
  updatingOrderId = row._id
  currentOrder.value = row
  updateStatus.value = row.status === 2 ? 3 : row.status ?? 0
  updateRemark.value = row.remark || ''
  updateRepairmanId.value = row.repairman_id || null
  updateMode.value = 'status'
  statusVisible.value = true
}

const handleDispatch = (row) => {
  updatingOrderId = row._id
  currentOrder.value = row
  updateStatus.value = 1
  updateRemark.value = row.remark || ''
  updateRepairmanId.value = row.repairman_id || null
  updateMode.value = 'dispatch'
  statusVisible.value = true
  fetchRepairmen()
}

const handleCancel = async (row) => {
  try {
    await updateServiceOrder(row._id, { status: 6, remark: row.remark || '' })
    ElMessage.success('订单已取消')
    loadData()
  } catch (e) {
    ElMessage.error(e?.message || '取消失败')
  }
}

const handleComplete = async (row) => {
  try {
    await updateServiceOrder(row._id, { status: 5, remark: row.remark || '' })
    ElMessage.success('订单已完成')
    loadData()
  } catch (e) {
    ElMessage.error(e?.message || '完成失败')
  }
}

const submitStatusUpdate = async () => {
  if (updatingOrderId == null) return
  try {
    const payload = { 
      status: updateStatus.value, 
      remark: updateRemark.value 
    }
    
    if (updateMode.value === 'dispatch') {
      if (!updateRepairmanId.value) {
        ElMessage.warning('请选择维修师傅')
        return
      }
      const rm = repairmenList.value.find(r => r._id === updateRepairmanId.value)
      if (rm) {
        payload.repairman_id = rm._id
        payload.repairmanName = rm.name
        payload.repairmanPhone = rm.phone
        payload.repairmanSpecialty = rm.specialty || ''
      }
    }
    
    await updateServiceOrder(updatingOrderId, payload)
    ElMessage.success('更新成功')
    statusVisible.value = false
    loadData()
  } catch (e) {
    ElMessage.error(e?.message || '更新失败')
  }
}

onMounted(() => {
  loadData()
  fetchRepairmen()
})
</script>

<style lang="scss" scoped>
.pagination-wrap {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.full-width {
  width: 100%;
}

.order-photos {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;

  .el-image {
    width: 80px;
    height: 80px;
    border-radius: 4px;
  }
}

.repair-photo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}
</style>
