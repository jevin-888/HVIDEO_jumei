<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>轮播图管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增轮播图
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="类型">
          <select v-model="filterType" class="filter-native-select">
            <option v-for="opt in typeOptions" :key="opt.value || 'ph'" :value="opt.value">{{ opt.label }}</option>
          </select>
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
        <template #empty>
          <div class="table-empty">暂无数据</div>
        </template>
        <el-table-column prop="imgUrl" label="图片" width="120">
          <template #default="{ row }">
            <el-image
              v-if="row.imgUrl"
              :src="row.imgUrl"
              class="thumb-banner"
              fit="cover"
            />
            <span v-else class="no-image">暂无图片</span>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" />
        <el-table-column prop="link" label="跳转页面" width="140">
          <template #default="{ row }">
            <span v-if="row.link">{{ getLinkLabel(row.link) }}</span>
            <span v-else class="no-image">不跳转</span>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="类型" width="100" />
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status ? 'success' : 'danger'">
              {{ row.status ? '启用' : '禁用' }}
            </el-tag>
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
      width="600px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="图片" prop="imgUrl">
          <el-upload
            class="avatar-uploader"
            action="#"
            :show-file-list="false"
            :before-upload="beforeUpload"
          >
            <img v-if="form.imgUrl" :src="form.imgUrl" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入标题" />
        </el-form-item>
        <el-form-item label="跳转页面" prop="link">
          <el-select v-model="form.link" placeholder="选择点击后跳转的页面" clearable class="full-width">
            <el-option label="不跳转" value="" />
            <el-option-group label="主要页面">
              <el-option label="首页" value="/pages/index/index" />
              <el-option label="商家列表" value="/pages/merchants/list" />
              <el-option label="积分商城" value="/pages/points/points" />
              <el-option label="个人中心" value="/pages/user/user" />
            </el-option-group>
            <el-option-group label="服务">
              <el-option label="服务列表" value="/pages/services/services" />
              <el-option label="服务分类" value="/pages/services/category" />
              <el-option label="我的服务订单" value="/pages/services/orders" />
            </el-option-group>
            <el-option-group label="积分">
              <el-option label="积分规则" value="/pages/points/rules" />
              <el-option label="积分记录" value="/pages/points/records" />
            </el-option-group>
            <el-option-group label="活动 & 产品">
              <el-option label="活动列表" value="/pages/activities/list" />
              <el-option label="特价产品" value="/pages/products/list" />
              <el-option label="特价报名" value="/pages/products/signup" />
            </el-option-group>
            <el-option-group label="用户相关">
              <el-option label="个人信息" value="/pages/user/info" />
              <el-option label="积分余额" value="/pages/user/points-balance" />
              <el-option label="邀请好友" value="/pages/user/invite" />
              <el-option label="联系我们" value="/pages/user/contact" />
              <el-option label="关于我们" value="/pages/user/about" />
            </el-option-group>
          </el-select>
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="form.type" placeholder="请选择类型" class="full-width">
            <el-option label="首页" value="home" />
            <el-option label="活动" value="activity" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio :label="1">启用</el-radio>
            <el-radio :label="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { platformApi, uploadApi } from '@/utils/api'

const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('新增轮播图')
const formRef = ref()

const linkLabels = {
  '/pages/index/index': '首页',
  '/pages/merchants/list': '商家列表',
  '/pages/points/points': '积分商城',
  '/pages/user/user': '个人中心',
  '/pages/services/services': '服务列表',
  '/pages/services/category': '服务分类',
  '/pages/services/orders': '我的服务订单',
  '/pages/points/rules': '积分规则',
  '/pages/points/records': '积分记录',
  '/pages/activities/list': '活动列表',
  '/pages/products/list': '特价产品',
  '/pages/products/signup': '特价报名',
  '/pages/user/info': '个人信息',
  '/pages/user/points-balance': '积分余额',
  '/pages/user/invite': '邀请好友',
  '/pages/user/contact': '联系我们',
  '/pages/user/about': '关于我们'
}
const getLinkLabel = (link) => linkLabels[link] || link

const searchForm = reactive({})
const filterType = ref('')
const filterStatus = ref('')
const typeOptions = [
  { label: '请选择', value: '' },
  { label: '首页', value: 'home' },
  { label: '活动', value: 'activity' }
]
const statusOptions = [
  { label: '请选择', value: '' },
  { label: '启用', value: '1' },
  { label: '禁用', value: '0' }
]

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const tableData = ref([])

const form = reactive({
  _id: '',
  imgUrl: '',
  title: '',
  link: '',
  type: 'home',
  sort: 0,
  status: 1
})

const formRules = {
  imgUrl: [{ required: true, message: '请上传图片', trigger: 'blur' }],
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }]
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const loadData = async () => {
  loading.value = true
  try {
    const params = { page: pagination.page, limit: pagination.limit, type: filterType.value || undefined }
    if (filterStatus.value !== '') params.status = Number(filterStatus.value)
    const res = await platformApi.getBanners(params)
    const data = res.data || {}
    tableData.value = Array.isArray(data.list) ? data.list : (Array.isArray(data) ? data : [])
    pagination.total = Number(data.total) || 0
  } catch (error) {
    ElMessage.error(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  filterType.value = ''
  filterStatus.value = ''
  pagination.page = 1
  loadData()
}

const beforeUpload = async (file) => {
  try {
    const res = await uploadApi.image(file)
    form.imgUrl = res.data?.url || res.data?.path || ''
    ElMessage.success('上传成功')
  } catch (e) {
    ElMessage.error(e?.message || '上传失败')
  }
  return false
}

const handleAdd = () => {
  dialogTitle.value = '新增轮播图'
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑轮播图'
  form._id = row._id
  form.imgUrl = row.imgUrl || ''
  form.title = row.title || ''
  form.link = row.link || ''
  form.type = row.type || 'home'
  form.sort = row.sort ?? 0
  form.status = row.status ?? 1
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该轮播图吗？', '提示', { type: 'warning' })
    await platformApi.deleteBanner(row._id)
    ElMessage.success('删除成功')
    loadData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '删除失败')
    }
  }
}

const handleSubmit = async () => {
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (form._id) {
          await platformApi.updateBanner(form._id, form)
        } else {
          await platformApi.addBanner(form)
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
  Object.assign(form, { _id: '', imgUrl: '', title: '', link: '', type: 'home', sort: 0, status: 1 })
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

.full-width {
  width: 100%;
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
    display: block;
  }
}

.thumb-banner {
  width: 100px;
  height: 60px;
  display: block;
}

.no-image {
  display: inline-block;
  width: 100px;
  height: 60px;
  line-height: 60px;
  text-align: center;
  background: #f5f7fa;
  color: #909399;
  font-size: 12px;
}

.table-empty {
  min-height: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  font-size: 14px;
}
</style>
