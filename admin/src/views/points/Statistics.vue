<template>
  <div class="page-container">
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

    <el-card class="trend-card">
      <template #header>
        <span>积分趋势</span>
        <el-radio-group v-model="trendDays" size="small" @change="loadTrend">
          <el-radio-button :label="7">近7天</el-radio-button>
          <el-radio-button :label="14">近14天</el-radio-button>
          <el-radio-button :label="30">近30天</el-radio-button>
        </el-radio-group>
      </template>
      <div v-loading="trendLoading" class="trend-wrap">
        <el-table :data="trendData" border stripe size="small" max-height="320">
          <el-table-column prop="date" label="日期" width="120" />
          <el-table-column label="当日增加" width="140">
            <template #default="{ row }">
              <span class="text-add">+{{ row.add }}</span>
            </template>
          </el-table-column>
          <el-table-column label="当日减少" width="140">
            <template #default="{ row }">
              <span class="text-deduct">-{{ row.deduct }}</span>
            </template>
          </el-table-column>
          <el-table-column label="当日净增">
            <template #default="{ row }">
              {{ (row.add - row.deduct) >= 0 ? '+' : '' }}{{ row.add - row.deduct }}
            </template>
          </el-table-column>
        </el-table>
        <div class="trend-bars" v-if="trendData.length">
          <div class="trend-bar-item" v-for="(item, i) in trendData" :key="item.date">
            <div class="trend-bar-label">{{ item.date.slice(5) }}</div>
            <div class="trend-bar-track">
              <div class="trend-bar add" :style="{ width: barWidth(item.add) + '%' }" :title="'增加 ' + item.add" />
              <div class="trend-bar deduct" :style="{ width: barWidth(item.deduct) + '%' }" :title="'减少 ' + item.deduct" />
            </div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Coin, User, TrendCharts, DataAnalysis } from '@element-plus/icons-vue'
import { pointRecordApi } from '@/utils/api'

const stats = ref([
  { title: '总积分', value: '0', icon: Coin, color: '#409EFF' },
  { title: '用户总数', value: '0', icon: User, color: '#67C23A' },
  { title: '今日增加', value: '0', icon: TrendCharts, color: '#E6A23C' },
  { title: '今日减少', value: '0', icon: DataAnalysis, color: '#F56C6C' }
])

const trendDays = ref(7)
const trendData = ref([])
const trendLoading = ref(false)
let maxPoint = 1

const loadData = async () => {
  try {
    const res = await pointRecordApi.getStatistics()
    if (res.data) {
      stats.value[0].value = String(res.data.totalPoints ?? res.data.currentPointsInCirculation ?? 0)
      stats.value[1].value = String(res.data.totalUsers ?? res.data.userPointsAccountCount ?? 0)
      stats.value[2].value = String(res.data.todayAdd ?? 0)
      stats.value[3].value = String(res.data.todayDeduct ?? 0)
    }
  } catch (error) {
    ElMessage.error(error.message || '加载失败')
  }
}

const loadTrend = async () => {
  trendLoading.value = true
  try {
    const res = await pointRecordApi.getTrend(trendDays.value)
    trendData.value = Array.isArray(res.data) ? res.data : []
    maxPoint = Math.max(1, ...trendData.value.map(d => Math.max(d.add, d.deduct)))
  } catch (error) {
    trendData.value = []
    ElMessage.error(error.message || '加载趋势失败')
  } finally {
    trendLoading.value = false
  }
}

function barWidth(val) {
  if (!maxPoint || val <= 0) return 0
  return Math.min(100, (val / maxPoint) * 100)
}

onMounted(() => {
  loadData()
  loadTrend()
})
</script>

<style lang="scss" scoped>
.page-container {
  padding: 16px;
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
.trend-card {
  margin-top: 20px;
  :deep(.el-card__header) {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
}
.trend-wrap {
  min-height: 120px;
}
.trend-bars {
  margin-top: 16px;
  padding: 12px 0;
}
.trend-bar-item {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
  font-size: 12px;
}
.trend-bar-label {
  width: 52px;
  flex-shrink: 0;
  color: #606266;
}
.trend-bar-track {
  flex: 1;
  display: flex;
  gap: 4px;
  height: 20px;
  min-width: 0;
}
.trend-bar {
  height: 100%;
  border-radius: 4px;
  min-width: 2px;
  transition: width 0.2s;
}
.trend-bar.add {
  background: #67c23a;
}
.trend-bar.deduct {
  background: #f56c6c;
}
.text-add {
  color: #67c23a;
}
.text-deduct {
  color: #f56c6c;
}
</style>
