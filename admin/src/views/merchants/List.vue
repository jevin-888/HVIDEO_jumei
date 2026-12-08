<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>商家管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增商家
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="请输入商家名称" clearable />
        </el-form-item>
        <el-form-item label="楼层">
          <select v-model="filterFloor" class="filter-native-select">
            <option v-for="opt in floorOptions" :key="opt.value || 'placeholder'" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </el-form-item>
        <el-form-item label="分类">
          <select v-model="filterCategory" class="filter-native-select">
            <option v-for="opt in categoryFilterOptions" :key="opt.value || 'placeholder'" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </el-form-item>
        <el-form-item label="状态">
          <select v-model="filterStatus" class="filter-native-select">
            <option v-for="opt in statusOptions" :key="opt.value || 'placeholder'" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="name" label="商家名称" />
        <el-table-column prop="floor" label="楼层" width="100" />
        <el-table-column label="分类" width="160">
          <template #default="{ row }">
            <span>{{ formatTags(row.tags) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="logo" label="Logo" width="120">
          <template #default="{ row }">
            <el-image
              v-if="row.logo"
              :src="row.logo"
              style="width: 80px; height: 60px"
              fit="cover"
            >
              <template #error>
                <span class="img-error-text">暂无</span>
              </template>
            </el-image>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="电话" />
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
        <el-form-item label="商家名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入商家名称" />
        </el-form-item>
        <el-form-item label="楼层" prop="floor">
          <el-select v-model="form.floor" placeholder="请选择楼层" class="full-width">
            <el-option label="1F层" value="1F" />
            <el-option label="2F层" value="2F" />
            <el-option label="3F层" value="3F" />
            <el-option label="4F层" value="4F" />
            <el-option label="5F层" value="5F" />
          </el-select>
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
        <el-form-item label="电话" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入电话" />
        </el-form-item>
        <el-form-item label="分类标签">
          <el-select
            v-model="form.tags"
            multiple
            filterable
            allow-create
            default-first-option
            placeholder="选择或输入分类，如：新中式、现代、简约"
            class="full-width"
          >
            <el-option
              v-for="opt in categoryTagOptions"
              :key="opt"
              :label="opt"
              :value="opt"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="3"
            placeholder="请输入描述"
          />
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
import { imageUpload } from '@/utils/upload'
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { merchantApi } from '@/utils/api'

const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('新增商家')
const formRef = ref()

const searchForm = reactive({
  keyword: ''
})

// 楼层、状态用独立 ref 绑定，避免 el-form :model 导致选中不显示
const filterFloor = ref('')
const filterCategory = ref('')
const filterStatus = ref('')

const floorOptions = [
  { label: '请选择', value: '' },
  { label: '1F层', value: '1F' },
  { label: '2F层', value: '2F' },
  { label: '3F层', value: '3F' },
  { label: '4F层', value: '4F' },
  { label: '5F层', value: '5F' }
]
const statusOptions = [
  { label: '请选择', value: '' },
  { label: '启用', value: '1' },
  { label: '禁用', value: '0' }
]
const categoryTagOptions = ['新中式', '自然原木', '现代', '简约', '欧美范儿']
const categoryFilterOptions = [
  { label: '全部', value: '' },
  ...categoryTagOptions.map((c) => ({ label: c, value: c }))
]

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const tableData = ref([])

const form = reactive({
  _id: '',
  name: '',
  floor: '',
  logo: '',
  phone: '',
  description: '',
  tags: [],
  sort: 0,
  status: 1
})

const formRules = {
  name: [{ required: true, message: '请输入商家名称', trigger: 'blur' }],
  floor: [{ required: true, message: '请选择楼层', trigger: 'change' }]
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const loadData = async () => {
  loading.value = true
  try {
    // 构建筛选参数
    const params = {
      page: pagination.page,
      limit: pagination.limit
    }
    
    // 只传递非空的筛选条件
    if (searchForm.keyword) {
      params.keyword = searchForm.keyword
    }
    if (filterFloor.value) {
      params.floor = filterFloor.value
    }
    if (filterCategory.value) {
      params.category = filterCategory.value
    }
    if (filterStatus.value !== '') {
      params.status = Number(filterStatus.value)
    }

    const res = await merchantApi.getList(params)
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
  filterFloor.value = ''
  filterCategory.value = ''
  filterStatus.value = ''
  pagination.page = 1
  loadData()
}

const formatTags = (tags) => {
  if (!tags) return '-'
  if (Array.isArray(tags)) return tags.join('、')
  if (typeof tags === 'string') {
    try {
      const arr = JSON.parse(tags)
      return Array.isArray(arr) ? arr.join('、') : tags
    } catch {
      return tags
    }
  }
  return '-'
}

const beforeUpload = imageUpload(form, 'logo')

const handleAdd = () => {
  dialogTitle.value = '新增商家'
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑商家'
  let tags = row.tags
  if (typeof tags === 'string') {
    try {
      tags = JSON.parse(tags) || []
    } catch {
      tags = tags ? [tags] : []
    }
  }
  Object.assign(form, { ...row, tags: Array.isArray(tags) ? tags : [] })
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该商家吗？', '提示', { type: 'warning' })
    await merchantApi.delete(row._id)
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
          await merchantApi.update(form._id, form)
        } else {
          await merchantApi.add(form)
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
  Object.assign(form, { _id: '', name: '', floor: '', logo: '', phone: '', description: '', tags: [], sort: 0, status: 1 })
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

.img-error-text {
  font-size: 12px;
  color: #999;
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
</style>
