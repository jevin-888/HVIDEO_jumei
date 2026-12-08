<template>
  <div class="dashboard">
    <el-row :gutter="20">
      <el-col :span="6" v-for="stat in stats" :key="stat.title">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" :style="{ backgroundColor: stat.color }">
              <el-icon :size="30"><component :is="stat.icon" /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stat.value }}</div>
              <div class="stat-title">{{ stat.title }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="dashboard-row">
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>最近订单</span>
          </template>
          <el-table :data="recentOrders" class="full-width">
            <el-table-column prop="orderNo" label="订单号" />
            <el-table-column prop="userName" label="用户" />
            <el-table-column prop="amount" label="金额" />
            <el-table-column prop="status" label="状态" />
          </el-table>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>系统公告</span>
          </template>
          <el-empty description="暂无公告" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { User, Shop, Document, Coin } from '@element-plus/icons-vue'
import { systemApi } from '@/utils/api'

const stats = ref([
  { title: '总用户数', value: '0', icon: User, color: '#409EFF' },
  { title: '商家数量', value: '0', icon: Shop, color: '#67C23A' },
  { title: '订单总数', value: '0', icon: Document, color: '#E6A23C' },
  { title: '积分总数', value: '0', icon: Coin, color: '#F56C6C' }
])

const recentOrders = ref([])
const statusMap = { 0: '待处理', 1: '已预约', 2: '进行中', 3: '已完成', 4: '已取消', 5: '已完成', 6: '已关闭' }

onMounted(async () => {
  try {
    const res = await systemApi.getStats()
    const d = res.data || {}
    stats.value[0].value = String(d.totalUsers ?? 0)
    stats.value[1].value = String(d.totalMerchants ?? 0)
    stats.value[2].value = String(d.totalOrders ?? 0)
    stats.value[3].value = String(d.totalPoints ?? 0)
  } catch (_) {}

  try {
    const res = await systemApi.getRecentOrders()
    const data = res.data || {}
    const list = data.list || (Array.isArray(data) ? data : [])
    recentOrders.value = list.map(o => ({
      orderNo: o.orderNo,
      userName: o.contactName || '-',
      amount: o.amount ?? o.finalPrice,
      status: statusMap[o.status] ?? o.status
    }))
  } catch (_) {}
})
</script>

<style lang="scss" scoped>
.dashboard {
  .dashboard-row {
    margin-top: 20px;
  }

  .full-width {
    width: 100%;
  }

  .stat-card {
    .stat-content {
      display: flex;
      align-items: center;

      .stat-icon {
        width: 60px;
        height: 60px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        margin-right: 15px;
      }

      .stat-info {
        flex: 1;

        .stat-value {
          font-size: 24px;
          font-weight: bold;
          color: #303133;
          margin-bottom: 5px;
        }

        .stat-title {
          font-size: 14px;
          color: #909399;
        }
      }
    }
  }
}
</style>
