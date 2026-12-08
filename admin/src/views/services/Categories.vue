<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>服务分类管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增分类
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="请输入分类名称" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="name" label="分类名称" />
        <el-table-column prop="icon" label="图标" width="100">
          <template #default="{ row }">
            <!-- 优先显示上传的图片（支持完整 URL 或相对路径 /api/uploads/xxx） -->
            <img 
              v-if="row.icon && (row.icon.startsWith('http') || row.icon.startsWith('/'))" 
              :src="row.icon" 
              class="category-icon-img" 
              @error="handleImageError(row)"
            />
            <!-- 否则显示 Element Plus 图标 -->
            <el-icon v-else-if="isElementIcon(row.icon)" class="category-icon-css">
              <component :is="row.icon" />
            </el-icon>
            <i v-else-if="row.icon" :class="row.icon" class="category-icon-css"></i>
            <!-- 未设置图标 -->
            <span v-else class="text-muted">未设置</span>
          </template>
        </el-table-column>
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
        <el-form-item label="分类名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="图标" prop="icon">
          <div class="icon-selector">
            <div class="icon-preview">
              <el-upload
                class="avatar-uploader"
                action="#"
                :show-file-list="false"
                :before-upload="beforeUpload"
              >
                <!-- 优先显示上传的图片（支持完整 URL 或相对路径） -->
                <img 
                  v-if="form.icon && (form.icon.startsWith('http') || form.icon.startsWith('/'))" 
                  :src="form.icon" 
                  class="avatar" 
                />
                <!-- 否则显示 Element Plus 图标（支持预览） -->
                <el-icon v-else-if="isElementIcon(form.icon)" class="avatar-icon-css">
                  <component :is="form.icon" />
                </el-icon>
                <i v-else-if="form.icon" :class="form.icon" class="avatar-icon-css"></i>
                <!-- 默认上传图标 -->
                <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
              </el-upload>
              <div class="upload-tip">建议尺寸 64×64 或 128×128</div>
            </div>
            <div class="icon-library-btn">
              <el-button type="primary" @click="openIconLibrary">
                <el-icon><Plus /></el-icon>
                选择图标库
              </el-button>
              <el-button @click="openCssIconLibrary">
                <el-icon><Picture /></el-icon>
                CSS 图标
              </el-button>
            </div>
          </div>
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

    <!-- 图标库选择对话框 -->
    <el-dialog
      v-model="iconLibraryVisible"
      title="选择图标"
      width="600px"
    >
      <div class="icon-library">
        <div class="icon-category">
          <el-tabs v-model="activeIconCategory">
            <el-tab-pane label="基础图标" name="basic">
              <div class="icon-grid">
                <div
                  v-for="icon in iconLibrary.basic"
                  :key="icon.id"
                  class="icon-item"
                  @click="selectIcon(icon.url)"
                >
                  <img :src="icon.url" :alt="icon.name" class="icon-img" />
                  <span class="icon-name">{{ icon.name }}</span>
                </div>
              </div>
            </el-tab-pane>
            <el-tab-pane label="服务图标" name="service">
              <div class="icon-grid">
                <div
                  v-for="icon in iconLibrary.service"
                  :key="icon.id"
                  class="icon-item"
                  @click="selectIcon(icon.url)"
                >
                  <img :src="icon.url" :alt="icon.name" class="icon-img" />
                  <span class="icon-name">{{ icon.name }}</span>
                </div>
              </div>
            </el-tab-pane>
            <el-tab-pane label="工具图标" name="tool">
              <div class="icon-grid">
                <div
                  v-for="icon in iconLibrary.tool"
                  :key="icon.id"
                  class="icon-item"
                  @click="selectIcon(icon.url)"
                >
                  <img :src="icon.url" :alt="icon.name" class="icon-img" />
                  <span class="icon-name">{{ icon.name }}</span>
                </div>
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>
      </div>
      <template #footer>
        <el-button @click="iconLibraryVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- Element Plus 图标库选择对话框 -->
    <el-dialog
      v-model="cssIconLibraryVisible"
      title="选择图标"
      width="600px"
    >
      <div class="css-icon-library">
        <div class="css-icon-grid">
          <div
            v-for="icon in cssIconLibrary.icons"
            :key="icon.id"
            class="css-icon-item"
            @click="selectCssIcon(icon.iconName)"
          >
            <el-icon class="css-icon-preview"><component :is="icon.iconName" /></el-icon>
            <span class="css-icon-name">{{ icon.name }}</span>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="cssIconLibraryVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Picture } from '@element-plus/icons-vue'
import { getServiceCategories, saveServiceCategory, deleteServiceCategory } from '@/api/service'
import { uploadApi } from '@/utils/api'

const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('新增分类')
const formRef = ref()

// 图标库相关
const iconLibraryVisible = ref(false)
const activeIconCategory = ref('basic')

// Element Plus 图标库（支持预览）
const cssIconLibraryVisible = ref(false)
const ELEMENT_ICON_NAMES = ['Tools', 'Brush', 'House', 'Van', 'Camera', 'Headset', 'VideoCamera', 'Picture', 'Document', 'Setting', 'User', 'Phone', 'Message', 'Position', 'Clock', 'Calendar']
const cssIconLibrary = reactive({
  icons: [
    { id: 1, name: '工具', iconName: 'Tools' },
    { id: 2, name: '清洁', iconName: 'Brush' },
    { id: 3, name: '家', iconName: 'House' },
    { id: 4, name: '汽车', iconName: 'Van' },
    { id: 5, name: '相机', iconName: 'Camera' },
    { id: 6, name: '音乐', iconName: 'Headset' },
    { id: 7, name: '视频', iconName: 'VideoCamera' },
    { id: 8, name: '图片', iconName: 'Picture' },
    { id: 9, name: '文档', iconName: 'Document' },
    { id: 10, name: '设置', iconName: 'Setting' },
    { id: 11, name: '用户', iconName: 'User' },
    { id: 12, name: '电话', iconName: 'Phone' },
    { id: 13, name: '邮件', iconName: 'Message' },
    { id: 14, name: '位置', iconName: 'Position' },
    { id: 15, name: '时间', iconName: 'Clock' },
    { id: 16, name: '日历', iconName: 'Calendar' }
  ]
})

const isElementIcon = (val) => val && !val.startsWith('http') && ELEMENT_ICON_NAMES.includes(val)

const searchForm = reactive({ keyword: '' })
const pagination = reactive({ page: 1, limit: 10, total: 0 })
const tableData = ref([])

const form = reactive({
  _id: '',
  name: '',
  icon: '',
  sort: 0,
  status: 1
})

const formRules = {
  name: [{ required: true, message: '请输入分类名称', trigger: 'blur' }]
}

// 图标库数据（使用 Iconify CDN，稳定可访问）
const ICONIFY = 'https://api.iconify.design'
const iconLibrary = reactive({
  basic: [
    { id: 1, name: '默认', url: `${ICONIFY}/mdi/star-outline.svg` },
    { id: 2, name: '家庭', url: `${ICONIFY}/mdi/home-outline.svg` },
    { id: 3, name: '工具', url: `${ICONIFY}/mdi/toolbox-outline.svg` },
    { id: 4, name: '清洁', url: `${ICONIFY}/mdi/broom.svg` },
    { id: 5, name: '维修', url: `${ICONIFY}/mdi/hammer-wrench.svg` },
    { id: 6, name: '安装', url: `${ICONIFY}/mdi/cog-outline.svg` },
    { id: 7, name: '设置', url: `${ICONIFY}/mdi/cog.svg` },
    { id: 8, name: '用户', url: `${ICONIFY}/mdi/account-outline.svg` },
    { id: 9, name: '电话', url: `${ICONIFY}/mdi/phone-outline.svg` },
    { id: 10, name: '位置', url: `${ICONIFY}/mdi/map-marker-outline.svg` },
    { id: 11, name: '商店', url: `${ICONIFY}/mdi/store-outline.svg` },
    { id: 12, name: '日历', url: `${ICONIFY}/mdi/calendar-outline.svg` }
  ],
  service: [
    { id: 13, name: '综合维修', url: `${ICONIFY}/mdi/hammer-wrench.svg` },
    { id: 14, name: '家政保洁', url: `${ICONIFY}/mdi/broom.svg` },
    { id: 15, name: '装修服务', url: `${ICONIFY}/mdi/format-paint.svg` },
    { id: 16, name: '家电维修', url: `${ICONIFY}/mdi/washing-machine.svg` },
    { id: 17, name: '上门安装', url: `${ICONIFY}/mdi/truck-delivery-outline.svg` },
    { id: 18, name: '管道疏通', url: `${ICONIFY}/mdi/pipe.svg` },
    { id: 19, name: '水电', url: `${ICONIFY}/mdi/lightning-bolt-outline.svg` },
    { id: 20, name: '开锁', url: `${ICONIFY}/mdi/lock-open-outline.svg` },
    { id: 21, name: '搬家', url: `${ICONIFY}/mdi/dolly.svg` },
    { id: 22, name: '空调', url: `${ICONIFY}/mdi/air-conditioner.svg` },
    { id: 23, name: '防水', url: `${ICONIFY}/mdi/water-outline.svg` },
    { id: 24, name: '除甲醛', url: `${ICONIFY}/mdi/molecule.svg` }
  ],
  tool: [
    { id: 25, name: '螺丝刀', url: `${ICONIFY}/mdi/screwdriver.svg` },
    { id: 26, name: '扳手', url: `${ICONIFY}/mdi/wrench.svg` },
    { id: 27, name: '锤子', url: `${ICONIFY}/mdi/hammer.svg` },
    { id: 28, name: '电钻', url: `${ICONIFY}/mdi/power.svg` },
    { id: 29, name: '钳子', url: `${ICONIFY}/mdi/pliers.svg` },
    { id: 30, name: '水平仪', url: `${ICONIFY}/mdi/scale.svg` },
    { id: 31, name: '尺子', url: `${ICONIFY}/mdi/ruler.svg` },
    { id: 32, name: '刷子', url: `${ICONIFY}/mdi/brush.svg` },
    { id: 33, name: '刀具', url: `${ICONIFY}/mdi/knife.svg` },
    { id: 34, name: '梯子', url: `${ICONIFY}/mdi/ladder.svg` },
    { id: 35, name: '油漆', url: `${ICONIFY}/mdi/palette-outline.svg` },
    { id: 36, name: '工具箱', url: `${ICONIFY}/mdi/toolbox.svg` }
  ]
})

const beforeUpload = async (file) => {
  try {
    const res = await uploadApi.image(file)
    form.icon = res.data?.url || res.data?.path || ''
    ElMessage.success('上传成功')
  } catch (e) {
    ElMessage.error(e?.message || '上传失败')
  }
  return false
}

// 打开图标库
const openIconLibrary = () => {
  iconLibraryVisible.value = true
}

// 选择图标
const selectIcon = (url) => {
  form.icon = url
  iconLibraryVisible.value = false
  ElMessage.success('图标选择成功')
}

// 打开 CSS 图标库
const openCssIconLibrary = () => {
  cssIconLibraryVisible.value = true
}

// 选择 Element Plus 图标
const selectCssIcon = (iconName) => {
  form.icon = iconName
  cssIconLibraryVisible.value = false
  ElMessage.success('图标选择成功')
}

// 图片加载失败处理
const handleImageError = (row) => {
  // 图片加载失败时的处理逻辑
  console.warn('Image load failed:', row.icon)
  // 这里可以添加逻辑，将图片 URL 替换为 CSS 类名
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await getServiceCategories({ page: pagination.page, limit: pagination.limit, keyword: searchForm.keyword })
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
  pagination.page = 1
  loadData()
}

const handleAdd = () => {
  dialogTitle.value = '新增分类'
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑分类'
  Object.assign(form, row)
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该分类吗？', '提示', { type: 'warning' })
    await deleteServiceCategory({ _id: row._id })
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
        await saveServiceCategory(form)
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
  Object.assign(form, { _id: '', name: '', icon: '', sort: 0, status: 1 })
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
.category-icon-img {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  object-fit: cover;
}
.category-icon-css {
  font-size: 24px;
  color: var(--el-color-primary);
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.text-muted {
  color: #999;
  font-size: 12px;
}
.avatar-uploader {
  :deep(.el-upload) {
    border: 1px dashed var(--el-border-color);
    border-radius: 8px;
    cursor: pointer;
    overflow: hidden;
  }
  .avatar {
    width: 80px;
    height: 80px;
    display: block;
    object-fit: cover;
  }
  .avatar-icon-css {
    width: 80px;
    height: 80px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 40px;
    color: var(--el-color-primary);
  }
  .avatar-uploader-icon {
    width: 80px;
    height: 80px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    color: #8c939d;
  }
}
.upload-tip {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}

/* 图标选择器样式 */
.icon-selector {
  display: flex;
  align-items: flex-start;
  gap: 20px;
  
  .icon-preview {
    flex: 1;
  }
  
  .icon-library-btn {
    display: flex;
    align-items: flex-start;
    padding-top: 8px;
  }
}

/* 图标库样式 */
.icon-library {
  .icon-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
    margin-top: 20px;
  }
  
  .icon-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16px;
    border: 1px solid var(--el-border-color);
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s;
    
    &:hover {
      border-color: var(--el-color-primary);
      box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    }
    
    .icon-img {
      width: 60px;
      height: 60px;
      object-fit: contain;
      margin-bottom: 8px;
    }
    
    .icon-name {
      font-size: 12px;
      color: #666;
      text-align: center;
    }
  }
}

/* 响应式调整 */
/* CSS 图标库样式 */
.css-icon-library {
  .css-icon-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 20px;
    margin-top: 20px;
  }
  
  .css-icon-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16px;
    border: 1px solid var(--el-border-color);
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s;
    
    &:hover {
      border-color: var(--el-color-primary);
      box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    }
    
    .css-icon-preview {
      font-size: 32px;
      color: var(--el-color-primary);
      margin-bottom: 8px;
    }
    
    .css-icon-name {
      font-size: 12px;
      color: #666;
      text-align: center;
    }
  }
}

@media (max-width: 768px) {
  .icon-selector {
    flex-direction: column;
    
    .icon-library-btn {
      padding-top: 12px;
      display: flex;
      gap: 10px;
    }
  }
  
  .icon-library .icon-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .css-icon-library .css-icon-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
