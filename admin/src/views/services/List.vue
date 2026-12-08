<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>服务管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增服务
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="请输入服务名称" clearable />
        </el-form-item>
        <el-form-item label="分类">
          <select v-model="searchForm.category_id" class="filter-native-select">
            <option value="">请选择</option>
            <option v-for="c in categoryOptions" :key="c._id" :value="c._id">{{ c.name }}</option>
          </select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="name" label="服务名称" />
        <el-table-column prop="categoryName" label="分类" width="120">
          <template #default="{ row }">
            {{ getCategoryDisplay(row) }}
          </template>
        </el-table-column>
        <el-table-column prop="price" label="定金" width="100">
          <template #default="{ row }">
            ¥{{ row.price }}
          </template>
        </el-table-column>
        <el-table-column prop="images" label="图片" width="120">
          <template #default="{ row }">
            <el-image
              v-if="getFirstImage(row.images)"
              :src="getFirstImage(row.images)"
              style="width: 100px; height: 60px"
              fit="cover"
            />
          </template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="首页展示" width="100"><template #default="{ row }">{{ Number(row.showOnHome ?? 1) === 1 ? "显示" : "隐藏" }}</template></el-table-column>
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
      width="700px"
      @close="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="formRules"
        label-width="100px"
      >
        <el-form-item label="服务名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入服务名称" />
        </el-form-item>
        <el-form-item label="分类" prop="category_id">
          <el-select v-model="form.category_id" placeholder="请选择分类" clearable class="full-width" value-key="_id">
            <el-option v-for="c in categoryOptions" :key="c._id" :label="c.name" :value="numberId(c._id)" />
          </el-select>
          <div v-if="categoryOptions.length === 0" class="form-tip">请先在左侧「服务分类」中新增分类</div>
        </el-form-item>
        <el-form-item label="定金" prop="price">
          <el-input-number v-model="form.price" :min="0" :precision="2" />
        </el-form-item>
        <el-form-item label="图片">
          <el-upload
            action="#"
            list-type="picture-card"
            v-model:file-list="form.images"
            :before-upload="beforeUpload"
          >
            <el-icon><Plus /></el-icon>
          </el-upload>
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="请输入服务描述"
          />
        </el-form-item>
        <el-form-item label="首页展示">
          <el-switch v-model="form.showOnHome" :active-value="1" :inactive-value="0" />
          <span class="form-tip">关闭后仍可从服务分类查看</span>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :precision="0" />
          <span class="form-tip">数值越小越靠前，首页最多显示两页</span>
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
import { getServices, saveService, deleteService, getServiceCategories } from '@/api/service'
import { uploadApi } from '@/utils/api'

const loading = ref(false)
const categoryOptions = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('新增服务')
const formRef = ref()

const searchForm = reactive({
  keyword: '',
  category_id: ''
})

const pagination = reactive({
  page: 1,
  limit: 10,
  total: 0
})

const tableData = ref([])

const form = reactive({
  _id: '',
  name: '',
  category_id: null,
  price: 0,
  images: [],
  description: '',
  sort: 0,
  showOnHome: 1,
  status: 1
})

const formRules = {
  name: [{ required: true, message: '请输入服务名称', trigger: 'blur' }],
  category_id: [{ required: false }],
  price: [{ required: true, message: '请输入定金', trigger: 'blur' }]
}

function numberId(v) {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}

function getCategoryDisplay(row) {
  if (!row) return '未分类'
  const name = row.categoryName ?? row.categoryname ?? row.category_name
  return (name != null && name !== '') ? String(name) : '未分类'
}

function getFirstImage(images) {
  if (!images) return ''
  if (Array.isArray(images)) {
    const first = images[0]
    return typeof first === 'object' && first?.url ? first.url : (first || '')
  }
  if (typeof images === 'string') {
    try {
      const a = JSON.parse(images)
      return Array.isArray(a) && a[0] ? (typeof a[0] === 'string' ? a[0] : a[0]?.url || '') : ''
    } catch {
      return images
    }
  }
  return ''
}

// el-upload 需要 { uid, name, url } 对象，将 URL 字符串数组转为 file-list 格式
function urlsToFileList(urls) {
  if (!urls || !Array.isArray(urls)) return []
  return urls.map((item, i) => {
    const url = typeof item === 'string' ? item : (item?.url || '')
    return { uid: -(i + 1), name: url.split('/').pop() || `image-${i}`, url }
  })
}

// 从 file-list 提取 URL 数组供后端保存
function fileListToUrls(fileList) {
  if (!fileList || !Array.isArray(fileList)) return []
  return fileList.map(item => (typeof item === 'string' ? item : item?.url)).filter(Boolean)
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getServices({ page: pagination.page, limit: pagination.limit, ...searchForm })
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
  searchForm.category_id = ''
  pagination.page = 1
  loadData()
}

const beforeUpload = async (file) => {
  try {
    const res = await uploadApi.image(file)
    const url = res.data?.url || res.data?.path || ''
    if (!Array.isArray(form.images)) form.images = []
    form.images.push({ uid: Date.now(), name: file.name || 'image', url })
    ElMessage.success('上传成功')
  } catch (e) {
    ElMessage.error(e?.message || '上传失败')
  }
  return false
}

const handleAdd = () => {
  dialogTitle.value = '新增服务'
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑服务'
  const cid = row.category_id ?? row.category_Id
  let rawImages = row.images
  if (typeof rawImages === 'string') {
    try { rawImages = JSON.parse(rawImages || '[]') } catch { rawImages = [] }
  }
  rawImages = Array.isArray(rawImages) ? rawImages : []
  const urlList = rawImages.map(i => (typeof i === 'string' ? i : i?.url)).filter(Boolean)
  Object.assign(form, {
    ...row,
    sort: Number(row.sort) || 0,
    showOnHome: Number(row.showOnHome ?? 1),
    category_id: cid != null && cid !== '' ? numberId(cid) : null,
    images: urlsToFileList(urlList)
  })
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该服务吗？', '提示', { type: 'warning' })
    await deleteService({ _id: row._id })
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
        const payload = { ...form, images: fileListToUrls(form.images) }
        await saveService(payload)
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
  Object.assign(form, { _id: '', name: '', category_id: null, price: 0, images: [], description: '', sort: 0, showOnHome: 1, status: 1 })
  formRef.value?.resetFields()
}

function uniqueCategoriesByIdAndName(list) {
  const byId = new Map()
  const seenNames = new Set()
  for (const c of list) {
    const id = c._id ?? c.id
    const name = (c.name ?? c.Name ?? '').trim()
    if (id == null || byId.has(id)) continue
    if (seenNames.has(name)) continue
    seenNames.add(name)
    byId.set(id, { ...c, _id: id, name: c.name ?? c.Name ?? '' })
  }
  return Array.from(byId.values())
}

onMounted(async () => {
  try {
    const res = await getServiceCategories({ limit: 200 })
    const raw = res?.data?.list ?? res?.list ?? (Array.isArray(res?.data) ? res.data : []) ?? []
    categoryOptions.value = uniqueCategoriesByIdAndName(raw)
  } catch (_) {
    categoryOptions.value = []
  }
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
  .form-tip {
    font-size: 12px;
    color: var(--el-text-color-secondary);
    margin-top: 4px;
  }
}
</style>
