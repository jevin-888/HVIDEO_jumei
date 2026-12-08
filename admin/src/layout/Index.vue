<template>
  <el-container class="admin-container">
    <el-aside width="200px" class="sidebar">
      <div class="logo">
        <h2>居美管理后台</h2>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="#304156"
        text-color="#bfcbd9"
        active-text-color="#ff6b35"
      >
        <el-menu-item index="/dashboard">
          <el-icon><HomeFilled /></el-icon>
          <span>首页</span>
        </el-menu-item>
        
        <el-sub-menu index="system">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>系统管理</span>
          </template>
          <el-menu-item index="/system/departments">部门管理</el-menu-item>
          <el-menu-item index="/system/roles">角色管理</el-menu-item>
          <el-menu-item index="/system/admins">管理员管理</el-menu-item>
          <el-menu-item index="/system/operation-logs">操作日志</el-menu-item>
          <el-menu-item index="/system/login-logs">登录日志</el-menu-item>
          <el-menu-item index="/system/database">数据库管理</el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="platform">
          <template #title>
            <el-icon><Platform /></el-icon>
            <span>平台管理</span>
          </template>
          <el-menu-item index="/platform/info">平台信息</el-menu-item>
          <el-menu-item index="/platform/banners">轮播图管理</el-menu-item>
          <el-menu-item index="/platform/payment">收款设置</el-menu-item>
        </el-sub-menu>

        <el-menu-item index="/members/list">
          <el-icon><User /></el-icon>
          <span>会员管理</span>
        </el-menu-item>

        <el-menu-item index="/merchants/list">
          <el-icon><Shop /></el-icon>
          <span>商家管理</span>
        </el-menu-item>

        <el-sub-menu index="activities">
          <template #title>
            <el-icon><Flag /></el-icon>
            <span>特惠活动</span>
          </template>
          <el-menu-item index="/activities/list">活动列表</el-menu-item>
          <el-menu-item index="/activities/signups">活动报名</el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="products">
          <template #title>
            <el-icon><Goods /></el-icon>
            <span>特价产品</span>
          </template>
          <el-menu-item index="/products/special">特价产品</el-menu-item>
          <el-menu-item index="/products/signups">报名记录</el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="services">
          <template #title>
            <el-icon><Tools /></el-icon>
            <span>服务管理</span>
          </template>
          <el-menu-item index="/services/categories">服务分类</el-menu-item>
          <el-menu-item index="/services/list">服务管理</el-menu-item>
          <el-menu-item index="/services/orders" class="service-order-menu-item">
            <span class="menu-badge-row">
              <span>服务订单</span>
              <span v-if="serviceOrderCount > 0" class="service-order-badge">{{ serviceOrderCount > 99 ? '99+' : serviceOrderCount }}</span>
            </span>
          </el-menu-item>
          <el-menu-item index="/services/reviews">服务评价</el-menu-item>
          <el-menu-item index="/services/repairmen">维修员管理</el-menu-item>
        </el-sub-menu>

        <el-sub-menu index="points">
          <template #title>
            <el-icon><Coin /></el-icon>
            <span>积分商城</span>
          </template>
          <el-menu-item index="/points/categories">商品分类</el-menu-item>
          <el-menu-item index="/points/products">积分商品</el-menu-item>
          <el-menu-item index="/points/exchange-records">兑换记录</el-menu-item>
          <el-menu-item index="/points/records">积分明细</el-menu-item>
          <el-menu-item index="/points/statistics">积分统计</el-menu-item>
          <el-menu-item index="/points/point-rules">积分规则</el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/dashboard' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-if="currentTitle && route.path !== '/dashboard'">{{ currentTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-dropdown @command="handleCommand">
            <span class="user-info">
              <el-icon><UserFilled /></el-icon>
              {{ userStore.userInfo?.username || userStore.userInfo?.name || '管理员' }}
              <el-icon class="el-icon--right"><arrow-down /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/store/user'
import request from '@/utils/request'
import {
  HomeFilled,
  Setting,
  Platform,
  User,
  Shop,
  Flag,
  Goods,
  Tools,
  Coin,
  UserFilled
} from '@element-plus/icons-vue'

const route = useRoute()
const userStore = useUserStore()

const activeMenu = computed(() => route.path)
const currentTitle = computed(() => route.meta?.title || '')
const serviceOrderCount = ref(0)
let serviceOrderTimer = null

const loadServiceOrderCount = async () => {
  try {
    const res = await request.get('/service-manage/orders', {
      params: {
        page: 1,
        limit: 1,
        status: 0
      }
    })
    serviceOrderCount.value = Number(res.data?.total || 0)
  } catch (e) {
    serviceOrderCount.value = 0
  }
}

const handleCommand = (command) => {
  if (command === 'logout') {
    userStore.logout()
  }
}

onMounted(() => {
  loadServiceOrderCount()
  serviceOrderTimer = window.setInterval(loadServiceOrderCount, 60000)
})

onUnmounted(() => {
  if (serviceOrderTimer) {
    window.clearInterval(serviceOrderTimer)
    serviceOrderTimer = null
  }
})
</script>

<style lang="scss" scoped>
.sidebar {
  background-color: #304156;
  height: 100vh;
  overflow-y: auto;

  .logo {
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: #2b3a4b;
    color: #fff;

    h2 {
      font-size: 18px;
      font-weight: 500;
    }
  }

  .el-menu {
    border-right: none;
  }

  .service-order-menu-item {
    position: relative;
  }

  .menu-badge-row {
    display: flex;
    align-items: center;
  }

  .service-order-badge {
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    margin-left: 8px;
    box-sizing: border-box;
    border-radius: 9px;
    background: #f56c6c;
    color: #fff;
    font-size: 12px;
    line-height: 18px;
    text-align: center;
    font-weight: 500;
  }
}

.header {
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;

  .header-right {
    .user-info {
      display: flex;
      align-items: center;
      cursor: pointer;
      color: #606266;
    }
  }
}

.main-content {
  background-color: #f0f2f5;
  padding: 20px;
}
</style>
