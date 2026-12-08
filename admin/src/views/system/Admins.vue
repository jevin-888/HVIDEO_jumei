<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>管理员管理</span>
          <el-button type="primary" @click="handleAdd">
            <el-icon><Plus /></el-icon>
            新增管理员
          </el-button>
        </div>
      </template>

      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="searchForm.keyword" placeholder="请输入用户名" clearable />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" v-loading="loading" border>
        <el-table-column prop="username" label="用户名" />
        <el-table-column prop="name" label="姓名" />
        <el-table-column prop="role" label="角色" />
        <el-table-column label="部门">
          <template #default="{ row }">
            {{ departmentMap[row.department_id] || row.department_id || '-' }}
          </template>
        </el-table-column>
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
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" :disabled="!!form._id" />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            :placeholder="form._id ? '留空则不修改，不少于6位' : '请输入密码，不少于6位'"
          />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item label="角色" prop="role">
          <el-select v-model="form.role" placeholder="请选择角色" class="full-width">
            <el-option v-for="r in roleOptions" :key="r._id" :label="r.name" :value="r.code || r.name" />
          </el-select>
        </el-form-item>
        <el-form-item label="部门" prop="department_id">
          <el-select v-model="form.department_id" placeholder="请选择部门" clearable class="full-width">
            <el-option v-for="d in departmentOptions" :key="d._id" :label="d.name" :value="d._id" />
          </el-select>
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
import { adminApi, roleApi, departmentApi } from '@/utils/api'

const loading = ref(false)
const dialogVisible = ref(false)
const dialogTitle = ref('新增管理员')
const formRef = ref()

const searchForm = reactive({ keyword: '' })
const pagination = reactive({ page: 1, limit: 10, total: 0 })
const tableData = ref([])

const roleOptions = ref([])
const departmentOptions = ref([])
const departmentMap = ref({})

const form = reactive({
  _id: '',
  username: '',
  name: '',
  password: '',
  role: 'admin',
  department_id: null,
  status: 1
})

const formRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  password: [
    {
      validator: (rule, val, cb) => {
        if (!form._id) {
          if (!val) return cb(new Error('请输入密码'))
          if (val.length < 6) return cb(new Error('密码长度不能少于6位'))
        } else if (val && val.length < 6) {
          return cb(new Error('密码长度不能少于6位'))
        }
        cb()
      },
      trigger: 'blur'
    }
  ]
}

const handleSearch = () => {
  pagination.page = 1
  loadData()
}

const loadData = async () => {
  loading.value = true
  try {
    const res = await adminApi.getList({ page: pagination.page, limit: pagination.limit, keyword: searchForm.keyword })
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
  dialogTitle.value = '新增管理员'
  resetForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  dialogTitle.value = '编辑管理员'
  form._id = row._id
  form.username = row.username
  form.name = row.name
  form.role = row.role || 'admin'
  form.department_id = row.department_id ?? null
  form.status = row.status ?? 1
  form.password = ''
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除该管理员吗？', '提示', { type: 'warning' })
    await adminApi.delete(row._id)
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
          const payload = { name: form.name, role: form.role, department_id: form.department_id, status: form.status }
          if (form.password) payload.password = form.password
          await adminApi.update(form._id, payload)
        } else {
          await adminApi.add({ username: form.username, name: form.name, password: form.password, role: form.role, department_id: form.department_id, status: form.status })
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
  Object.assign(form, { _id: '', username: '', name: '', password: '', role: 'admin', department_id: null, status: 1 })
  formRef.value?.resetFields()
}

onMounted(async () => {
  try {
    const [rRes, dRes] = await Promise.all([roleApi.getList({ limit: 500 }), departmentApi.getList({ limit: 500 })])
    roleOptions.value = Array.isArray(rRes.data) ? rRes.data : (rRes.data?.list || [])
    const list = dRes.data?.list || (Array.isArray(dRes.data) ? dRes.data : [])
    departmentOptions.value = list
    departmentMap.value = Object.fromEntries((list || []).map(d => [d._id, d.name]))
  } catch (_) {}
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
</style>
